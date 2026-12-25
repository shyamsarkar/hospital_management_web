# Shared base for /api/v1 controllers: version header and future auth hooks.
module Api
  module V1
    class BaseController < ApplicationController
      before_action :set_api_version_header

      # Placeholder seam for Phase 3 cookie-session authentication:
      # authenticate_request! will be added here once the owner-approved
      # session/CSRF contract is implemented. No fake authentication exists.
      private

      def set_api_version_header
        response.headers["X-Api-Version"] = Api::Meta::API_VERSION
      end
    end
  end
end
