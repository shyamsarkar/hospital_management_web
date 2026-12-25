require "rails_helper"
require "securerandom"
require_relative "../support/database_cleanup"

RSpec.describe "hospital row-level security", :database, type: :request do
  def with_super_admin(&)
    Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid, &)
  end

  def clear_tables
    DatabaseCleanup.clear!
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
        ApplicationRecord.transaction(requires_new: true) do
          Role.create!(
            hospital: hospital_b.fetch(:hospital),
            code: "cross_hospital_attempt",
            name: "Cross-hospital attempt"
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid)

      expect(
        direct_update(table: "hospitals", column: "name", value: "Modified", id: hospital_b.fetch(:hospital).id)
      ).to eq(0)
      expect(
        direct_update(table: "users", column: "email", value: "modified@example.test", id: hospital_b.fetch(:user).id)
      ).to eq(0)
      expect(
        direct_update(table: "roles", column: "name", value: "Modified", id: hospital_b.fetch(:role).id)
      ).to eq(0)
      expect(
        direct_update(
          table: "hospital_memberships",
          column: "status",
          value: "inactive",
          id: hospital_b.fetch(:membership).id
        )
      ).to eq(0)
    end
  end

  it "does not reuse cached facility query results across hospital contexts" do
    facility_a, facility_b = with_super_admin do
      [
        Facility.create!(hospital: hospital_a.fetch(:hospital), name: "North Facility"),
        Facility.create!(hospital: hospital_b.fetch(:hospital), name: "South Facility")
      ]
    end

    results = ActiveRecord::Base.cache do
      [hospital_a, hospital_b].map do |hospital_context|
        Tenancy::HospitalContext.with(
          hospital_id: hospital_context.fetch(:hospital).id,
          user_id: hospital_context.fetch(:user).id
        ) do
          Facility.where(status: "active").order(:id).pluck(:id)
        end
      end
    end

    expect(results).to eq([[facility_a.id], [facility_b.id]])
  end

  it "requires the non-superuser application role and protects privileged identity fields" do
    database_role = ApplicationRecord.connection.select_one(<<~SQL.squish)
      SELECT rolname, rolsuper, rolbypassrls
      FROM pg_roles
      WHERE rolname = current_user
    SQL

    expect(database_role).to include("rolname" => "hms_api", "rolsuper" => false, "rolbypassrls" => false)
    application_owned_tables = ApplicationRecord.connection.select_values(<<~SQL.squish)
      SELECT relname
      FROM pg_class
      WHERE relname IN ('hospitals', 'users', 'roles', 'hospital_memberships')
        AND relowner = (SELECT oid FROM pg_roles WHERE rolname = current_user)
    SQL
    expect(application_owned_tables).to be_empty

    rls_tables = ApplicationRecord.connection.select_values(<<~SQL.squish)
      SELECT relname
      FROM pg_class
      WHERE relname IN ('hospitals', 'users', 'roles', 'hospital_memberships')
        AND relrowsecurity
        AND relforcerowsecurity
    SQL
    expect(rls_tables).to contain_exactly("hospitals", "users", "roles", "hospital_memberships")

    Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: hospital_a.fetch(:user).id) do
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(
            table: "users",
            column: "global_role",
            value: "super_admin",
            id: hospital_a.fetch(:user).id
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /platform super-admin/)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          User.create!(email: "attacker@example.test", global_role: "super_admin")
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /platform super-admin/)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(
            table: "roles",
            column: "system",
            value: false,
            id: hospital_a.fetch(:role).id
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      expect(
        direct_update(
          table: "hospital_memberships",
          column: "role_id",
          value: hospital_b.fetch(:role).id,
          id: hospital_a.fetch(:membership).id
        )
      ).to eq(0)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          HospitalMembership.create!(
            hospital: hospital_a.fetch(:hospital),
            user: User.create!(email: "new-member@example.test"),
            role: hospital_a.fetch(:role)
          )
        end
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

  def direct_update(table:, column:, value:, id:)
    connection = ApplicationRecord.connection
    connection.update(
      "UPDATE #{table} SET #{column} = #{connection.quote(value)} WHERE id = #{connection.quote(id)}"
    )
  end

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
