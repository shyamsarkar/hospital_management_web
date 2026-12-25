require "rails_helper"

RSpec.describe "unmatched API routes", type: :request do
  it "renders the centralized JSON error envelope for unknown /api paths" do
    get "/api/v1/does-not-exist"

    expect(response).to have_http_status(:not_found)
    expect(response.content_type).to include("application/json")

    error = response.parsed_body.fetch("error")
    expect(error).to include(
      "code" => "route_not_found",
      "message" => "No API route matches this request."
    )
    expect(error["request_id"]).to be_a(String)
    expect(response.headers["X-Api-Version"]).to eq("v1")
  end

  it "keeps request ids unique across failures" do
    nil

    get "/api/v1/first-miss"
    first_id = response.parsed_body.fetch("error").fetch("request_id")

    get "/api/v1/second-miss"
    second_id = response.parsed_body.fetch("error").fetch("request_id")

    expect(second_id).not_to eq(first_id)
  end
end
