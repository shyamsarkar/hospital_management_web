# CORS is restricted to explicitly approved web admin portal origins.
#
# The allowlist comes from HMS_API_ALLOWED_ORIGINS (comma-separated, exact
# origins only). When the variable is empty the middleware is not installed at
# all, so no cross-origin requests are permitted until origins are approved.
# credentials: true supports the planned server-managed cookie session; header
# and credential details remain subject to the owner-approved auth contract.

approved_origins = ENV.fetch("HMS_API_ALLOWED_ORIGINS", "")
                      .split(",")
                      .map(&:strip)
                      .compact_blank

if approved_origins.any?
  Rails.application.config.middleware.insert_before(0, Rack::Cors) do
    allow do
      origins(*approved_origins)
      resource "/api/*",
               headers: :any,
               methods: :any,
               credentials: true,
               max_age: 600
    end
  end
else
  Rails.logger.info("CORS disabled: HMS_API_ALLOWED_ORIGINS is empty.")
end
