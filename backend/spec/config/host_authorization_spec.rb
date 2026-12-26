require "rails_helper"
require_relative "../../config/host_authorization"

RSpec.describe HostAuthorizationConfig do
  it "accepts exact hostnames, IPv4, and IPv6 addresses" do
    hosts = described_class.parse!("api.example.com, 10.0.0.10 , ::1")
    expect(hosts).to eq(["api.example.com", "10.0.0.10", "::1"])
  end

  it "rejects missing or blank configuration" do
    expect { described_class.parse!(nil) }.to raise_error(described_class::InvalidHostsError, /must list/)
    expect { described_class.parse!("  ,  ") }.to raise_error(described_class::InvalidHostsError, /must list/)
  end

  it "rejects wildcards, schemes, paths, and whitespace inside host entries" do
    ["*", "*.example.com", "https://api.example.com", "api.example.com/path", "bad host"].each do |invalid|
      expect { described_class.parse!(invalid) }.to raise_error(described_class::InvalidHostsError, /Invalid/)
    end
  end
end
