require "rack/attack"

module Authentication
  # NOTE: In-process ActiveSupport::Cache::MemoryStore is NOT shared across
  # multiple Puma worker processes or hosts. Production multi-process/multi-host
  # deployments require a shared atomic store (e.g., Redis or Solid Cache).
  module LoginThrottle
    WINDOW = 15.minutes

    module_function

    def normalize_email(email)
      return nil unless email.is_a?(String)

      email.strip.downcase.presence
    end

    def account_key(email)
      normalized = normalize_email(email)
      "auth/login/failed/account/#{normalized}" if normalized
    end

    def ip_key(ip)
      normalized = ip.to_s.strip
      "auth/login/failed/ip/#{normalized}" if normalized.present?
    end

    def record_failure(email:, ip:)
      increment(account_key(email))
      increment(ip_key(ip))
    end

    def increment(key)
      return if key.blank?

      cache.increment(key, 1, expires_in: WINDOW)
    end

    # Only clear the authenticated account's failure counter.
    # Never clear the IP-wide counter, because doing so lets an attacker with
    # one valid account reset password-spraying history for a shared IP.
    def clear_success(email:)
      key = account_key(email)
      cache.delete(key) if key.present?
    end

    def cache
      Rack::Attack.cache.store
    end
  end
end
