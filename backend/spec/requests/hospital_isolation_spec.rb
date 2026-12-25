require "rails_helper"
require "securerandom"

RSpec.describe "hospital row-level security", :database, type: :request do
  def with_super_admin(&)
    Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid, &)
  end

  def clear_tables
    with_super_admin do
      HospitalMembership.delete_all
      Role.delete_all
      User.delete_all
      Hospital.delete_all
    end
  end

  around do |example|
    unless DatabaseSupport.available?
      example.run
      next
    end

    clear_tables
    example.run
    clear_tables
  end

  let!(:hospital_a) { create_hospital_with_member("North Hospital", "north_admin@example.test") }
  let!(:hospital_b) { create_hospital_with_member("South Hospital", "south_admin@example.test") }

  it "does not disclose another hospital's records or permit its role mutation" do
    Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: hospital_a.fetch(:user).id) do
      expect(Hospital.where(id: hospital_a.fetch(:hospital).id)).to exist
      expect(Hospital.where(id: hospital_b.fetch(:hospital).id)).not_to exist
      expect(User.where(id: hospital_a.fetch(:user).id)).to exist
      expect(User.where(id: hospital_b.fetch(:user).id)).not_to exist
      expect(Role.where(id: hospital_a.fetch(:role).id)).to exist
      expect(Role.where(id: hospital_b.fetch(:role).id)).not_to exist
      expect(HospitalMembership.where(id: hospital_a.fetch(:membership).id)).to exist
      expect(HospitalMembership.where(id: hospital_b.fetch(:membership).id)).not_to exist

      expect do
        Role.create!(
          hospital: hospital_b.fetch(:hospital),
          code: "cross_hospital_attempt",
          name: "Cross-hospital attempt"
        )
      end.to raise_error(ActiveRecord::StatementInvalid)
    end
  end

  it "allows a signed-in user to read only their memberships before selecting a hospital" do
    Tenancy::HospitalContext.with_user(user_id: hospital_a.fetch(:user).id) do
      expect(HospitalMembership.where(user_id: hospital_a.fetch(:user).id)).to exist
      expect(HospitalMembership.where(user_id: hospital_b.fetch(:user).id)).not_to exist
      expect(Hospital.where(id: hospital_a.fetch(:hospital).id)).not_to exist
      expect(User.where(id: hospital_a.fetch(:user).id)).to exist
      expect(User.where(id: hospital_b.fetch(:user).id)).not_to exist
    end
  end

  private

  def create_hospital_with_member(name, email)
    with_super_admin do
      hospital = Hospital.create!(name: name)
      role = Role.create!(hospital: hospital, code: "administrator", name: "Administrator", system: true)
      user = User.create!(email: email)
      membership = HospitalMembership.create!(hospital: hospital, user: user, role: role)

      { hospital: hospital, role: role, user: user, membership: membership }
    end
  end
end
