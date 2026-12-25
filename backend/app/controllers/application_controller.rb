# Base controller for every request handled by the API backend.
#
# Inherits ActionController::API (no session/cookie middleware yet). When the
# owner-approved cookie-session authentication design lands, session and CSRF
# middleware will be re-enabled deliberately here rather than by default.
class ApplicationController < ActionController::API
  include Api::ErrorHandling
  include ActionController::Cookies

  rescue_from Api::UnauthorizedError, with: :render_unauthorized
  rescue_from Api::ForbiddenError, with: :render_forbidden
end
