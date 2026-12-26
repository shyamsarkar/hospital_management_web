module Api
  module V1
    # rubocop:disable-next Metrics/ClassLength
    class AuthController < BaseController
      before_action :authenticate_request!, only: %i[logout me switch_hospital]

      def csrf
        token = SecureRandom.urlsafe_base64(32)
        cookies[:mh_csrf] = {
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
        unless valid_login_json_object?
          return render_json_error(:bad_request, "bad_request", "The request body must be a valid JSON object.")
        end

        supplied = permit_login_params
        return render_json_error(:bad_request, "bad_request", "The request body is malformed.") if supplied.nil?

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
          cookies.signed[:mh_session] = {
            value: result.fetch(:raw_token),
            httponly: true,
            secure: Rails.env.production?,
            same_site: :strict,
            expires: 12.hours.from_now
          }
        end

        render json: Authentication::IdentitySerializer.call(
          user: result.fetch(:session_user),
          hospital: result.fetch(:hospital),
          session_token: client_type == "desktop" ? result.fetch(:raw_token) : nil
        ), status: :ok
      rescue Authentication::SessionService::InvalidCredentials
        render_json_error(:unauthorized, "invalid_credentials", "Email or password is invalid.")
      end

      def logout
        require_browser_csrf! if @auth_session.web?
        Authentication::SessionService.revoke(session: @auth_session, request: request)
        cookies.delete(:mh_session)
        cookies.delete(:mh_csrf)
        render json: { ok: true }
      end

      def me
        hint = request.headers["X-Tenant-Id"].presence
        requested_hospital = resolve_hospital_for_me(hint)

        render json: Authentication::IdentitySerializer.call(
          user: @current_user,
          hospital: requested_hospital
        )
      end

      def switch_hospital
        require_browser_csrf! if @auth_session.web?
        body = parse_switch_hospital_body
        return render_invalid_json_object if body.nil?
        return render_invalid_hospital_selection unless valid_switch_hospital_body?(body)

        result = Authentication::HospitalSwitch.call(
          session: @auth_session, user: @current_user, hospital_id: body["hospital_id"], request: request
        )
        render json: Authentication::IdentitySerializer.call(user: @current_user, hospital: result.hospital)
      end

      private

      def parse_switch_hospital_body
        return nil unless request.media_type == "application/json"

        raw = request.raw_post
        return nil if raw.blank?

        parsed = JSON.parse(raw)
        parsed.is_a?(Hash) ? parsed : nil
      rescue JSON::ParserError
        nil
      end

      def valid_switch_hospital_body?(body)
        return false if request.query_parameters.key?("hospital_id")
        return false unless body.keys == ["hospital_id"]

        value = body["hospital_id"]
        value.nil? || (value.is_a?(String) && Tenancy::HospitalContext::UUID_PATTERN.match?(value))
      end

      def render_invalid_json_object
        render_json_error(:bad_request, "bad_request", "The request body must be a valid JSON object.")
      end

      def render_invalid_hospital_selection
        render_json_error(:unprocessable_entity, "validation_error", "A valid hospital_id UUID or null is required.")
      end

      def valid_login_json_object?
        return true unless request.media_type == "application/json"

        raw = request.raw_post
        return false if raw.blank?

        JSON.parse(raw).is_a?(Hash)
      rescue JSON::ParserError
        false
      end

      def permit_login_params
        if params.key?(:auth)
          return nil unless params[:auth].is_a?(ActionController::Parameters)

          # rubocop:disable-next Rails/StrongParametersExpect
          params.require(:auth).permit(:email, :password, :client_type, :hospital_id)
        else
          params.permit(:email, :password, :client_type, :hospital_id)
        end
      end

      def login_parameters_valid?(attributes)
        email = attributes[:email].to_s.strip
        password = attributes[:password].to_s
        hospital_id = attributes[:hospital_id].to_s

        email.match?(URI::MailTo::EMAIL_REGEXP) &&
          password.present? &&
          (hospital_id.blank? || Tenancy::HospitalContext::UUID_PATTERN.match?(hospital_id))
      end

      # Resolves the selected hospital for GET /api/v1/auth/me.
      # - Explicit X-Tenant-Id hint: fail closed (403) if malformed, missing,
      #   inactive, or outside the user's active memberships.
      # - Session default (no hint): re-verify hospital is still active and
      #   membership is still active; if either became inactive, safely clear
      #   the returned context without revoking the session or leaking data.
      def resolve_hospital_for_me(hint)
        if hint.present?
          raise Api::ForbiddenError unless Tenancy::HospitalContext::UUID_PATTERN.match?(hint)

          return validate_active_hospital_access!(hint)
        end

        return nil if @auth_session.hospital_id.blank?

        validate_active_hospital_access(@auth_session.hospital_id)
      end

      def validate_active_hospital_access!(hospital_id)
        validate_active_hospital_access(hospital_id) || raise(Api::ForbiddenError)
      end

      def validate_active_hospital_access(hospital_id)
        hospital = Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
          Hospital.find_by(id: hospital_id, status: "active")
        end
        return nil if hospital.nil?
        return hospital if @current_user.global_role_super_admin?

        has_membership = Tenancy::HospitalContext.with_user(user_id: @current_user.id) do
          @current_user.hospital_memberships.active.exists?(hospital_id: hospital.id)
        end
        has_membership ? hospital : nil
      end
    end
  end
end
