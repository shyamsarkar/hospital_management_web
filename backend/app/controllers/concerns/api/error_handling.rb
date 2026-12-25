# Centralized error handling shared by all API controllers.
#
# Every failure renders the same JSON envelope:
#   { "error": { "code": ..., "message": ..., "request_id": ... } }
#
# Internal exception classes and messages are logged server-side only; response
# bodies never leak stack traces, environment details, or connection strings.
module Api
  class UnauthorizedError < StandardError; end
  class ForbiddenError < StandardError; end
  class ConflictError < StandardError; end

  module ErrorHandling
    extend ActiveSupport::Concern

    included do
      rescue_from StandardError, with: :render_internal_error
      rescue_from ActiveRecord::RecordNotFound, with: :render_record_not_found
      rescue_from ActiveRecord::RecordInvalid, with: :render_record_invalid
      rescue_from ActionController::ParameterMissing, with: :render_parameter_missing
      rescue_from ActionDispatch::Http::Parameters::ParseError, with: :render_bad_request
      rescue_from Api::ConflictError, with: :render_conflict
    end

    private

    def render_unauthorized(_exception)
      render_json_error(:unauthorized, "unauthorized", "Authentication is required.")
    end

    def render_forbidden(_exception)
      render_json_error(:forbidden, "permission_denied", "You do not have permission for this operation.")
    end

    def render_conflict(_exception)
      render_json_error(:conflict, "state_conflict", "The requested device operation conflicts with its current state.")
    end

    def render_record_invalid(_exception)
      render_json_error(:unprocessable_entity, "validation_error", "The supplied device data is invalid.")
    end

    def render_json_error(status, code, message)
      render(
        json: {
          error: {
            code: code,
            message: message,
            request_id: request.request_id
          }
        },
        status: status
      )
    end

    def render_internal_error(exception)
      Rails.logger.error("[#{request.request_id}] #{exception.class.name}: #{exception.message}")
      render_json_error(
        :internal_server_error,
        "internal_error",
        "An unexpected error occurred. Quote the request_id when reporting this failure."
      )
    end

    def render_record_not_found(_exception)
      render_json_error(:not_found, "resource_not_found", "The requested resource does not exist.")
    end

    def render_parameter_missing(_exception)
      render_json_error(
        :unprocessable_entity,
        "validation_error",
        "A required parameter is missing."
      )
    end

    def render_bad_request(_exception)
      render_json_error(:bad_request, "bad_request", "The request body is malformed.")
    end
  end
end
