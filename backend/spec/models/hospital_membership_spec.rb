require "rails_helper"

RSpec.describe HospitalMembership, :database, type: :model do
  it "rejects a role from a different hospital before persistence" do
    membership_hospital_id = "11111111-1111-4111-8111-111111111111"
    role = Role.new(hospital_id: "22222222-2222-4222-8222-222222222222")
    membership = described_class.new(hospital_id: membership_hospital_id, role: role)

    membership.valid?

    expect(membership.errors.of_kind?(:role, "must belong to the membership hospital")).to be(true)
  end
end
