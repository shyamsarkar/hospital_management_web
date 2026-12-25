require "rails_helper"

RSpec.describe Api::V1::HealthPresenter, type: :presenter do
  it "builds the payload for a connected database" do
    result = Health::DbCheck::Result.new(connected: true, latency_ms: 3.2)

    payload = described_class.new(result).as_json

    expect(payload).to eq(
      status: "ok",
      application: Api::Meta::APPLICATION_NAME,
      api_version: Api::Meta::API_VERSION,
      database: { status: "connected", latency_ms: 3.2 }
    )
  end

  it "builds a degraded payload when the database is unavailable" do
    result = Health::DbCheck::Result.new(connected: false, latency_ms: nil)

    payload = described_class.new(result).as_json

    expect(payload).to eq(
      status: "degraded",
      application: Api::Meta::APPLICATION_NAME,
      api_version: Api::Meta::API_VERSION,
      database: { status: "unavailable", latency_ms: nil }
    )
  end
end
