# Centralized 404 envelope for requests under /api that match no route.
module Api
  module V1
    class ErrorsController < BaseController
      def not_found
        render_json_error(:not_found, "route_not_found", "No API route matches this request.")
      end
    end
  end
end
