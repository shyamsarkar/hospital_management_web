require "active_support/core_ext/integer/time"
require "ipaddr"

Rails.application.configure do
  # Settings specified here will take precedence over config/application.rb.

  # Code is not reloaded between requests.
  config.enable_reloading = false

  # Eager load code on boot for better performance and memory savings.
  config.eager_load = true

  # Full error reports are disabled; centralized JSON error envelopes are used.
  config.consider_all_requests_local = false

  # Assume all access to the app is happening through an SSL-terminating proxy.
  config.assume_ssl = true

  # Force all access to the app over SSL, use Strict-Transport-Security, secure cookies.
  config.force_ssl = true

  # Skip http-to-https redirect for the health endpoints.
  config.ssl_options = { redirect: { exclude: ->(request) { request.path.start_with?("/up", "/api/v1/health") } } }

  # Log to STDOUT with the current request id as a default log tag.
  config.log_tags = [:request_id]
  config.logger   = ActiveSupport::TaggedLogging.logger($stdout)

  # Change to "debug" to log everything (including potentially sensitive data).
  config.log_level = ENV.fetch("RAILS_LOG_LEVEL", "info")

  # Prevent health checks from clogging up the logs.
  config.silence_healthcheck_path = "/up"

  # Durable cache/queue backends (Redis, SolidCache/SolidQueue) are a later
  # deployment decision; the in-process stores below are the safe baseline.
  config.cache_store = :memory_store
  config.active_job.queue_adapter = :async

  # Enable locale fallbacks for I18n.
  config.i18n.fallbacks = true

  # Don't dump schema after migrations.
  config.active_record.dump_schema_after_migration = false

  # Only use :id for inspections.
  config.active_record.attributes_for_inspect = [:id]

  # Require explicit DNS rebinding protection in production via MH_API_ALLOWED_HOSTS.
  # Fails closed at boot if unset or invalid. Health check paths remain excluded
  # so load-balancer probes can reach /up and /api/v1/health by IP.
  require_relative "../host_authorization"
  config.hosts = HostAuthorizationConfig.parse!(ENV.fetch("MH_API_ALLOWED_HOSTS", ""))
  config.host_authorization = {
    exclude: ->(request) { request.path.start_with?("/up", "/api/v1/health") }
  }

  trusted_proxy_ips = ENV.fetch("MH_API_TRUSTED_PROXY_IPS", "")
                         .split(",")
                         .map(&:strip)
                         .reject(&:empty?)
  config.action_dispatch.trusted_proxies = trusted_proxy_ips.map { |address| IPAddr.new(address) }
end
