module Api
  module V1
    # rubocop:disable-next Metrics/ClassLength
    class AuthController < BaseController
      before_action :authenticate_request!, only: %i[logout me]

      def csrf
        token = SecureRandom.urlsafe_base64(32)
        cookies[:hms_csrf] = {
          value: token,
          httponly: false,
          secure: Rails.env.production?,
          same_site: :strict,
          expires: 12.hours.from_now
        }
        render json: { csrf_token: token }
      end

      # rubocop:disable-next Metrics/CyclomaticComplexity
      # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
      def login
        supplied =
          if params[:auth].present?
            # rubocop:disable-next Rails/StrongParametersExpect
            params.require(:auth).permit(:email, :password, :client_type, :hospital_id)
          else
            params.permit(:email, :password, :client_type, :hospital_id)
          end
        attributes = supplied.to_h.with_indifferent_access
        client_type = attributes[:client_type].presence || "web"
        raise Api::ForbiddenError unless %w[web desktop].include?(client_type)
        unless login_parameters_valid?(attributes)
          return render_json_error(:unprocessable_entity, "validation_error", "Login parameters are invalid.")
        end

        require_browser_csrf! if client_type == "web"

        result = Authentication::SessionService.create(
          email: attributes[:email],
          password: attributes[:password],
          client_type: client_type,
          hospital_id: attributes[:hospital_id],
          request: request
        )

        if client_type == "web"
          cookies.signed[:hms_session] = {
            value: result.fetch(:raw_token),
            httponly: true,
            secure: Rails.env.production?,
            same_site: :strict,
            expires: 12.hours.from_now
          }
        end

        render json: auth_payload(result.fetch(:session_user), result.fetch(:hospital),
                                  session_token: client_type == "desktop" ? result.fetch(:raw_token) : nil),
               status: :ok
      rescue Authentication::SessionService::InvalidCredentials
        render_json_error(:unauthorized, "invalid_credentials", "Email or password is invalid.")
      end

      def logout
        require_browser_csrf! if @auth_session.web?
        Authentication::SessionService.revoke(session: @auth_session, request: request)
        cookies.delete(:hms_session)
        cookies.delete(:hms_csrf)
        render json: { ok: true }
      end

      def me
        hint = request.headers["X-Tenant-Id"].presence
        requested_hospital = resolve_hospital_hint(hint)

        set_hospital_context(requested_hospital) do
          render json: auth_payload(@current_user, requested_hospital)
        end
      end

      private

      def login_parameters_valid?(attributes)
        email = attributes[:email].to_s.strip
        password = attributes[:password].to_s
        hospital_id = attributes[:hospital_id].to_s

        email.match?(URI::MailTo::EMAIL_REGEXP) &&
          password.present? &&
          (hospital_id.blank? || Tenancy::HospitalContext::UUID_PATTERN.match?(hospital_id))
      end

      # rubocop:disable-next Metrics/MethodLength
      def resolve_hospital_hint(hint)
        return @auth_session.hospital if hint.blank?

        if @current_user.global_role_super_admin?
          hospital = Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
            Hospital.find_by(id: hint)
          end

          raise Api::ForbiddenError if hospital.nil?

          return hospital
        end

        Tenancy::HospitalContext.with_user(user_id: @current_user.id) do
          membership = @current_user.hospital_memberships.active.find_by(hospital_id: hint)
          raise Api::ForbiddenError if membership.nil?

          membership.hospital
        end
      rescue ActiveRecord::StatementInvalid
        nil
      end

      # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
      def auth_payload(user, hospital, session_token: nil)
        memberships = if user.global_role_super_admin?
                        []
                      else
                        user.hospital_memberships.active.includes(:hospital, :role).map do |membership|
                          {
                            hospital: { id: membership.hospital.id, name: membership.hospital.name },
                            role: { id: membership.role.id, code: membership.role.code, name: membership.role.name },
                            status: membership.status
                          }
                        end
                      end

        permissions = if hospital
                        Authorization::Authorizer.new(user: user, hospital: hospital).allowed_permissions
                      elsif user.global_role_super_admin?
                        Authorization::Permissions::ALL
                      else
                        []
                      end

        payload = {
          user: { id: user.id, email: user.email, global_role: user.global_role },
          hospital: hospital && { id: hospital.id, name: hospital.name },
          memberships: memberships,
          permissions: permissions
        }
        payload[:session_token] = session_token if session_token
        payload
      end
    end
  end
end
