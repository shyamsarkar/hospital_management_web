require "rack/attack"

Rack::Attack.cache.store =
  Rails.env.test? ? ActiveSupport::Cache::MemoryStore.new : Rails.cache

login_path = "/api/v1/auth/login"

Rack::Attack.blocklist("auth/login/ip-failed-attempts") do |request|
  next false unless request.path == login_path && request.post?

  key = Authentication::LoginThrottle.ip_key(request.ip)
  Rack::Attack.cache.store.read(key).to_i >= 20
end

Rack::Attack.blocklist("auth/login/account-failed-attempts") do |request|
  next false unless request.path == login_path && request.post?

  params = begin
    raw = request.body.read
    parsed = raw.present? ? JSON.parse(raw) : {}
    parsed.is_a?(Hash) ? parsed.with_indifferent_access : {}
  rescue JSON::ParserError
    {}
  ensure
    request.body.rewind if request.body.respond_to?(:rewind)
  end

  auth_params = params[:auth]
  email = if auth_params.is_a?(Hash) && auth_params[:email].is_a?(String)
            auth_params[:email]
          elsif params[:email].is_a?(String)
            params[:email]
          end
  email = Authentication::LoginThrottle.normalize_email(email)
  Rack::Attack.cache.store.read(Authentication::LoginThrottle.account_key(email)).to_i >= 5 if email.present?
end

Rack::Attack.throttled_responder = lambda do |request|
  body = {
    error: {
      code: "rate_limited",
      message: "Too many login attempts. Try again later.",
      request_id: request.env["action_dispatch.request_id"].to_s.presence || "unknown"
    }
  }

  [429, { "Content-Type" => "application/json" }, [body.to_json]]
end

Rack::Attack.blocklisted_responder = Rack::Attack.throttled_responder
