require "rails_helper"

RSpec.describe "GET /api/v1/health", type: :request do
  let(:connected_result) { Health::DbCheck::Result.new(connected: true, latency_ms: 12.5) }
  let(:disconnected_result) { Health::DbCheck::Result.new(connected: false, latency_ms: nil) }

  it "returns ok with application metadata when the database is reachable" do
    allow(Health::DbCheck).to receive(:call).and_return(connected_result)

    get "/api/v1/health"

    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body).to include(
      "status" => "ok",
      "application" => Api::Meta::APPLICATION_NAME,
      "api_version" => Api::Meta::API_VERSION
    )
    expect(body["database"]).to include(
      "status" => "connected",
      "latency_ms" => 12.5
    )
    expect(response.headers["X-Api-Version"]).to eq("v1")
  end

  it "returns service unavailable when database connectivity fails" do
    allow(Health::DbCheck).to receive(:call).and_return(disconnected_result)

    get "/api/v1/health"

    expect(response).to have_http_status(:service_unavailable)
    body = response.parsed_body
    expect(body["status"]).to eq("degraded")
    expect(body["database"]).to include("status" => "unavailable", "latency_ms" => nil)
  end

  it "reflects the real database state without exposing connection details" do
    get "/api/v1/health"

    expect([200, 503]).to include(response.status)
    body = response.parsed_body
    expect(body.keys).to contain_exactly("status", "application", "api_version", "database")
    expect(body.dig("database", "status")).to be_in(%w[connected unavailable])
    expect(response.body).not_to match(%r{password|postgres://}i)
  end
end
