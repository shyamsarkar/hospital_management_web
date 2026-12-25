require_relative "boot"

require "rails"
# Minimal framework set for an API-only backend.
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "action_controller/railtie"
require "action_view/railtie"

Bundler.require(*Rails.groups)

module HospitalManagementApi
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    config.autoload_lib(ignore: %w[assets tasks])

    # Cookie middleware is intentionally limited to authentication cookies.
    # Rails sessions are not used for application authorization state.
    config.api_only = true
    config.middleware.use ActionDispatch::Cookies
    config.middleware.use ActionDispatch::Session::CookieStore, key: "_hms_internal"
    config.middleware.use Rack::Attack

    # PostgreSQL policies and functions are part of the tenancy boundary. A
    # Ruby schema dump cannot faithfully represent them, so retain them in
    # structure.sql once PostgreSQL is provisioned.
    config.active_record.schema_format = :sql
  end
end
