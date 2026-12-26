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

    expect(database_role).to include("rolname" => "mh_api", "rolsuper" => false, "rolbypassrls" => false)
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

  it "protects system-role permissions and ownership while permitting non-system and super-admin updates" do
    custom_role = with_super_admin do
      Role.create!(
        hospital: hospital_a.fetch(:hospital),
        code: "custom_viewer",
        name: "Custom Viewer",
        system: false,
        permissions: ["hospitals.read"]
      )
    end

    Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: hospital_a.fetch(:user).id) do
      # System-role permissions update blocked
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(
            table: "roles",
            column: "permissions",
            value: '["hospitals.read","users.read"]',
            id: hospital_a.fetch(:role).id
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      # System-role name, code, hospital_id, and system flag changes blocked
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(table: "roles", column: "name", value: "Renamed", id: hospital_a.fetch(:role).id)
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(table: "roles", column: "code", value: "renamed_admin", id: hospital_a.fetch(:role).id)
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(
            table: "roles",
            column: "hospital_id",
            value: hospital_b.fetch(:hospital).id,
            id: hospital_a.fetch(:role).id
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      # Non-system role cannot be promoted to system or reassigned to another hospital
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(table: "roles", column: "system", value: true, id: custom_role.id)
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(
            table: "roles",
            column: "hospital_id",
            value: hospital_b.fetch(:hospital).id,
            id: custom_role.id
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /privileged role fields/)

      # Cross-hospital system role cannot be mutated (0 rows visible under RLS)
      expect(
        direct_update(
          table: "roles",
          column: "permissions",
          value: '["hospitals.read"]',
          id: hospital_b.fetch(:role).id
        )
      ).to eq(0)

      # Non-system role name & permissions update succeeds inside hospital context
      custom_role.update!(name: "Custom Reader", permissions: %w[hospitals.read audit_logs.read])
      expect(custom_role.reload.permissions).to eq(%w[hospitals.read audit_logs.read])
    end

    # Platform super-admin can update system-role permissions
    with_super_admin do
      hospital_a.fetch(:role).update!(permissions: %w[hospitals.read users.read])
      expect(hospital_a.fetch(:role).reload.permissions).to eq(%w[hospitals.read users.read])
    end
  end

  it "scopes audit_events strictly to the active hospital context even for multi-hospital users" do
    shared_user = hospital_a.fetch(:user)
    with_super_admin do
      HospitalMembership.create!(
        hospital: hospital_b.fetch(:hospital),
        user: shared_user,
        role: hospital_b.fetch(:role)
      )
    end

    north_event = Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: shared_user.id) do
      AuditEvent.create!(
        user: shared_user,
        hospital: hospital_a.fetch(:hospital),
        event_type: "device.registered",
        result: "success",
        source: "desktop"
      )
    end

    south_event = Tenancy::HospitalContext.with(hospital_id: hospital_b.fetch(:hospital).id, user_id: shared_user.id) do
      AuditEvent.create!(
        user: shared_user,
        hospital: hospital_b.fetch(:hospital),
        event_type: "device.registered",
        result: "success",
        source: "desktop"
      )
    end

    # Under North context, same user sees ONLY North event and cannot insert a South event
    Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: shared_user.id) do
      expect(AuditEvent.pluck(:id)).to contain_exactly(north_event.id)
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          AuditEvent.create!(
            user: shared_user,
            hospital: hospital_b.fetch(:hospital),
            event_type: "device.activated",
            result: "success",
            source: "desktop"
          )
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /row-level security policy/)
    end

    # Switching to authorized South context exposes ONLY South event
    Tenancy::HospitalContext.with(hospital_id: hospital_b.fetch(:hospital).id, user_id: shared_user.id) do
      expect(AuditEvent.pluck(:id)).to contain_exactly(south_event.id)
    end

    # Platform super-admin can read both hospital events, but cannot mutate/delete them
    with_super_admin do
      expect(AuditEvent.pluck(:id)).to contain_exactly(north_event.id, south_event.id)
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_update(table: "audit_events", column: "result", value: "failure", id: north_event.id)
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /permission denied/)
    end
  end

  it "blocks system-role and cross-hospital DELETEs while allowing unassigned custom-role deletion" do
    unassigned_system_role, unassigned_custom_role, assigned_custom_role = with_super_admin do
      sys = Role.create!(
        hospital: hospital_a.fetch(:hospital),
        code: "system_readonly",
        name: "System Readonly",
        system: true
      )
      custom = Role.create!(
        hospital: hospital_a.fetch(:hospital),
        code: "custom_temp",
        name: "Custom Temp",
        system: false
      )
      assigned = Role.create!(
        hospital: hospital_a.fetch(:hospital),
        code: "custom_assigned",
        name: "Custom Assigned",
        system: false
      )
      temp_user = User.create!(email: "temp-member@example.test")
      HospitalMembership.create!(hospital: hospital_a.fetch(:hospital), user: temp_user, role: assigned)
      [sys, custom, assigned]
    end

    Tenancy::HospitalContext.with(hospital_id: hospital_a.fetch(:hospital).id, user_id: hospital_a.fetch(:user).id) do
      # System role DELETE blocked by trigger even when unassigned
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_delete(table: "roles", id: unassigned_system_role.id)
        end
      end.to raise_error(ActiveRecord::StatementInvalid, /system roles may only be deleted/)

      # Cross-hospital role DELETE affects 0 rows under RLS
      expect(direct_delete(table: "roles", id: hospital_b.fetch(:role).id)).to eq(0)

      # Assigned non-system role DELETE blocked by FK constraint
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_delete(table: "roles", id: assigned_custom_role.id)
        end
      end.to raise_error(ActiveRecord::InvalidForeignKey)

      # Unassigned non-system role DELETE in current hospital succeeds
      expect(direct_delete(table: "roles", id: unassigned_custom_role.id)).to eq(1)
    end

    # Platform super-admin can delete an unassigned system role, but FK blocks assigned role
    with_super_admin do
      expect(Role.where(id: unassigned_custom_role.id)).not_to exist
      expect(direct_delete(table: "roles", id: unassigned_system_role.id)).to eq(1)
      expect(Role.where(id: unassigned_system_role.id)).not_to exist
      expect do
        ApplicationRecord.transaction(requires_new: true) do
          direct_delete(table: "roles", id: hospital_a.fetch(:role).id)
        end
      end.to raise_error(ActiveRecord::InvalidForeignKey)
    end
  end

  private

  def direct_delete(table:, id:)
    connection = ApplicationRecord.connection
    connection.delete("DELETE FROM #{table} WHERE id = #{connection.quote(id)}")
  end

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
