require "rails_helper"

RSpec.describe "API versioning", type: :routing do
  it "routes /api/v1/health to the v1 health controller" do
    expect(get: "/api/v1/health").to route_to(controller: "api/v1/health", action: "show")
  end

  it "does not expose an unversioned /health route" do
    expect do
      Rails.application.routes.recognize_path("/health", method: :get)
    end.to raise_error(ActionController::RoutingError)
  end
end
