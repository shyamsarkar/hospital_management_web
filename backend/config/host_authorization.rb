require "ipaddr"

module HostAuthorizationConfig
  class InvalidHostsError < ArgumentError; end

  HOSTNAME_PATTERN = /\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\z/i

  module_function

  def parse!(raw_hosts)
    hosts = raw_hosts.to_s.split(",").map(&:strip).reject(&:empty?)
    if hosts.empty?
      raise InvalidHostsError,
            "MH_API_ALLOWED_HOSTS must list at least one approved hostname or IP address in production."
    end

    hosts.each { |host| validate_host!(host) }
    hosts
  end

  def validate_host!(host)
    return if valid_ip?(host) || HOSTNAME_PATTERN.match?(host)

    raise InvalidHostsError,
          "Invalid MH_API_ALLOWED_HOSTS entry: #{host.inspect}. " \
          "Provide exact hostnames or IP addresses without schemes, paths, or wildcards."
  end

  def valid_ip?(value)
    IPAddr.new(value)
    true
  rescue IPAddr::InvalidAddressError
    false
  end
end
