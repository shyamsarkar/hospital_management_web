# GET /api/v1/health — process and database connectivity status.
module Api
  module V1
    class HealthController < BaseController
      # Public, unauthenticated monitoring endpoint. Returns only status
      # metadata; never credentials, environment details, or exception data.
      def show
        check = Health::DbCheck.call
        render(
          json: Api::V1::HealthPresenter.new(check).as_json,
          status: check.connected? ? :ok : :service_unavailable
        )
      end
    end
  end
end
