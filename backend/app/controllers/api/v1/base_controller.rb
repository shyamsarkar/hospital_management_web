# Shared base for /api/v1 controllers: version header and future auth hooks.
module Api
  module V1
    class BaseController < ApplicationController
      before_action :set_api_version_header

      private

      def set_api_version_header
        response.headers["X-Api-Version"] = Api::Meta::API_VERSION
      end

      def authenticate_request!
        raw_token = bearer_token || cookies.signed[:hms_session]
        @auth_session = Authentication::SessionService.authenticate(raw_token: raw_token)
        raise Api::UnauthorizedError if @auth_session.nil?

        @current_user = @auth_session.user
      end

      def bearer_token
        authorization = request.headers["Authorization"].to_s
        authorization.delete_prefix("Bearer ").presence if authorization.start_with?("Bearer ")
      end

      def require_browser_csrf!
        return if bearer_token.present?

        csrf_cookie = cookies[:hms_csrf]
        csrf_header = request.headers["X-CSRF-Token"].to_s
        return if csrf_cookie.present? && ActiveSupport::SecurityUtils.secure_compare(csrf_cookie, csrf_header)

        raise Api::ForbiddenError
      end

      def set_hospital_context(hospital, &)
        if @current_user&.global_role_super_admin?
          Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id, &)
        elsif hospital
          Tenancy::HospitalContext.with(hospital_id: hospital.id, user_id: @current_user.id, &)
        else
          Tenancy::HospitalContext.with_user(user_id: @current_user.id, &)
        end
      end
    end
  end
end
