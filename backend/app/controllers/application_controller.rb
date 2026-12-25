# Base controller for every request handled by the API backend.
#
# Inherits ActionController::API (no session/cookie middleware yet). When the
# owner-approved cookie-session authentication design lands, session and CSRF
# middleware will be re-enabled deliberately here rather than by default.
class ApplicationController < ActionController::API
  include Api::ErrorHandling
end
