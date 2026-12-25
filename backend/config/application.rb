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

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually when
    # cookie-based browser authentication is implemented (Phase 3+).
    config.api_only = true

    # PostgreSQL policies and functions are part of the tenancy boundary. A
    # Ruby schema dump cannot faithfully represent them, so retain them in
    # structure.sql once PostgreSQL is provisioned.
    config.active_record.schema_format = :sql
  end
end
