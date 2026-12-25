require "rails_helper"

RSpec.describe Hospital, :database, type: :model do
  it "requires a name" do
    expect(described_class.new(status: "active")).not_to be_valid
  end

  it "accepts supported lifecycle statuses" do
    expect(described_class.new(name: "North Hospital", status: "active")).to be_valid
    expect(described_class.new(name: "North Hospital", status: "inactive")).to be_valid
  end
end
