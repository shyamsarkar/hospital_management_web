require "rails_helper"

RSpec.describe Api::Meta, type: :service do
  it "exposes the application name for health payloads" do
    expect(described_class::APPLICATION_NAME).to eq("Hospital Management System API")
  end

  it "pins the current API version and route prefix" do
    expect(described_class::API_VERSION).to eq("v1")
    expect(described_class::API_ROUTE_PREFIX).to eq("/api/v1")
  end
end
