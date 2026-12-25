# Builds the GET /api/v1/health JSON payload from a Health::DbCheck result.
module Api
  module V1
    class HealthPresenter
      def initialize(db_check_result)
        @db_check_result = db_check_result
      end

      def as_json
        {
          status: status,
          application: Api::Meta::APPLICATION_NAME,
          api_version: Api::Meta::API_VERSION,
          database: {
            status: database_status,
            latency_ms: @db_check_result.latency_ms
          }
        }
      end

      private

      def status
        @db_check_result.connected? ? "ok" : "degraded"
      end

      def database_status
        @db_check_result.connected? ? "connected" : "unavailable"
      end
    end
  end
end
