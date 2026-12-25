require "rails_helper"

RSpec.describe User, :database, type: :model do
  it "normalizes email addresses" do
    user = described_class.new(email: " Admin@North.Example ")

    user.valid?

    expect(user.email).to eq("admin@north.example")
  end

  it "accepts the separate global super-admin role" do
    expect(described_class.new(email: "admin@example.test", global_role: "super_admin")).to be_valid
  end
end
