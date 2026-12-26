module Api
  module V1
    # rubocop:disable-next Metrics/ClassLength
    class DevicesController < BaseController
      REGISTRATION_KEYS = %w[client_device_id facility_id label platform application_version].freeze

      wrap_parameters false

      before_action :authenticate_request!
      before_action :resolve_hospital_context!
      before_action :require_csrf_for_browser_session!, only: %i[create activate revoke]

      def create
        return invalid_registration unless valid_registration_params?

        result = register_device
        render json: Api::V1::DevicePresenter.new(result.device).as_json,
               status: result.created ? :created : :ok
      end

      def activate
        device = with_hospital_context do
          require_permission!("devices.update")
          Devices::Lifecycle.activate!(
            device: find_device!,
            actor: @current_user,
            source: @auth_session.client_type,
            request: request
          )
        end

        render json: Api::V1::DevicePresenter.new(device).as_json
      end

      def revoke
        device = with_hospital_context do
          require_permission!("devices.revoke")
          Devices::Lifecycle.revoke!(
            device: find_device!,
            actor: @current_user,
            source: @auth_session.client_type,
            request: request
          )
        end

        render json: Api::V1::DevicePresenter.new(device).as_json
      end

      private

      def register_device
        with_hospital_context do
          require_permission!("devices.register")
          Devices::Registration.call(**registration_attributes)
        end
      end

      def registration_attributes
        permitted = ActionController::Parameters.new(registration_body).permit(*REGISTRATION_KEYS)
        attributes = permitted.to_h.symbolize_keys
        attributes.merge(
          hospital: @hospital,
          facility_id: attributes[:facility_id].presence,
          actor: @current_user,
          source: @auth_session.client_type,
          request: request
        )
      end

      def resolve_hospital_context!
        hospital_id = request.headers["X-Tenant-Id"].presence || @auth_session.hospital_id
        raise Api::ForbiddenError unless Tenancy::HospitalContext::UUID_PATTERN.match?(hospital_id.to_s)

        require_active_membership!(hospital_id) unless @current_user.global_role_super_admin?

        @hospital = Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
          Hospital.find_by(id: hospital_id)
        end
        raise Api::ForbiddenError unless @hospital&.active?
      end

      def require_active_membership!(hospital_id)
        membership_exists = Tenancy::HospitalContext.with_user(user_id: @current_user.id) do
          @current_user.hospital_memberships.active.exists?(hospital_id: hospital_id)
        end
        raise Api::ForbiddenError unless membership_exists
      end

      def with_hospital_context(&)
        if @current_user.global_role_super_admin?
          with_super_admin_hospital_context(&)
        else
          with_member_hospital_context(&)
        end
      end

      def with_super_admin_hospital_context
        Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
          hospital = Hospital.find_by(id: @hospital.id, status: "active")
          raise Api::ForbiddenError if hospital.nil?

          yield
        end
      end

      def with_member_hospital_context
        Tenancy::HospitalContext.with(hospital_id: @hospital.id, user_id: @current_user.id) do
          membership = @current_user.hospital_memberships.active.find_by(hospital_id: @hospital.id)
          raise Api::ForbiddenError if membership.nil?

          hospital = Hospital.find_by(id: @hospital.id, status: "active")
          raise Api::ForbiddenError if hospital.nil?

          yield
        end
      end

      def require_permission!(permission)
        Authorization::Authorizer.new(user: @current_user, hospital: @hospital).require!(permission)
      end

      def require_csrf_for_browser_session!
        require_browser_csrf! if @auth_session.web?
      end

      def valid_registration_params?
        return false unless request.media_type == "application/json"
        return false unless valid_registration_body_keys?
        return false unless valid_registration_query_keys?

        valid_registration_values?
      end

      def valid_registration_values?
        body = registration_body
        required_strings = %i[client_device_id label platform application_version]
        required_strings.all? { |key| body[key].is_a?(String) } &&
          Device::UUID_PATTERN.match?(body[:client_device_id]) &&
          (body[:facility_id].blank? || uuid?(body[:facility_id]))
      end

      def valid_registration_body_keys?
        body_keys = registration_body.keys.map(&:to_s)
        (body_keys - REGISTRATION_KEYS).empty?
      end

      def valid_registration_query_keys?
        query_keys = request.query_parameters.keys.map(&:to_s)
        !query_keys.intersect?(REGISTRATION_KEYS)
      end

      def registration_body
        request.request_parameters.with_indifferent_access
      end

      def invalid_registration
        render_json_error(
          :unprocessable_entity,
          "validation_error",
          "Device registration parameters are invalid."
        )
      end

      def uuid?(value)
        value.is_a?(String) && Device::UUID_PATTERN.match?(value)
      end

      def find_device!
        device_id = params[:device_id]
        raise ActiveRecord::RecordNotFound unless uuid?(device_id)

        Device.find_by!(id: device_id, hospital_id: @hospital.id)
      end
    end
  end
end
