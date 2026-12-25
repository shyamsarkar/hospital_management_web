# The test environment is used exclusively to run the RSpec suite. Never use
# it otherwise: the test database is scratch space that is wiped and recreated
# between runs. Do not rely on any data left there.
Rails.application.configure do
  # Settings specified here will take precedence over config/application.rb.

  # While tests run, files are not watched; reloading is unnecessary.
  config.enable_reloading = false

  # Eager loading is enabled in CI to catch eager-load problems early.
  config.eager_load = ENV["CI"].present?

  # Configure public file server for tests with cache-control for performance.
  config.public_file_server.headers = { "cache-control" => "public, max-age=3600" }

  # Show full error reports.
  config.consider_all_requests_local = true

  config.cache_store = :null_store

  # Render exception templates for rescuable exceptions and raise for others.
  config.action_dispatch.show_exceptions = :rescuable

  # Disable request forgery protection in the test environment.
  config.action_controller.allow_forgery_protection = false

  # Print deprecation notices to stderr.
  config.active_support.deprecation = :stderr

  # Raise error when a before_action's only/except options reference missing actions.
  config.action_controller.raise_on_missing_callback_actions = true
end
