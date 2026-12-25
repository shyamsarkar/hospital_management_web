require "rack/attack"

module Authentication
  module LoginThrottle
    WINDOW = 15.minutes

    module_function

    def normalize_email(email)
      email.to_s.strip.downcase.presence
    end

    def account_key(email)
      normalized = normalize_email(email)
      "auth/login/failed/account/#{normalized}" if normalized
    end

    def ip_key(ip)
      "auth/login/failed/ip/#{ip.to_s.strip}"
    end

    def record_failure(email:, ip:)
      increment(account_key(email))
      increment(ip_key(ip))
    end

    def increment(key)
      return if key.blank?

      count = cache.read(key).to_i + 1
      cache.write(key, count, expires_in: WINDOW)
      count
    end

    def clear_success(email:, ip:)
      cache.delete(account_key(email))
      cache.delete(ip_key(ip))
    end

    def cache
      Rack::Attack.cache.store
    end
  end
end
