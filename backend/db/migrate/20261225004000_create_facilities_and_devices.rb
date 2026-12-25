class CreateFacilitiesAndDevices < ActiveRecord::Migration[8.1]
  def up
    create_table :facilities, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :hospital, null: false, type: :uuid, foreign_key: true
      t.string :name, null: false, limit: 200
      t.string :status, null: false, default: "active"
      t.timestamps
    end
    add_check_constraint :facilities, "status IN ('active', 'inactive')",
                         name: "facilities_status_is_supported"
    add_index :facilities, %i[id hospital_id], unique: true,
                                               name: "index_facilities_on_id_and_hospital_id"

    create_table :devices, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :hospital, null: false, type: :uuid, foreign_key: true
      t.references :facility, null: true, type: :uuid, foreign_key: false
      t.uuid :client_device_id, null: false
      t.string :label, null: false, limit: 120
      t.string :platform, null: false, limit: 50
      t.string :application_version, null: false, limit: 80
      t.bigint :device_epoch, null: false, default: 1
      t.string :status, null: false, default: "pending_activation"
      t.datetime :activated_at
      t.datetime :revoked_at
      t.timestamps
    end
    add_index :devices, :client_device_id, unique: true
    add_index :devices, %i[hospital_id status]
    add_index :devices, %i[id hospital_id], unique: true,
                                            name: "index_devices_on_id_and_hospital_id"
    add_check_constraint :devices, "device_epoch > 0",
                         name: "devices_device_epoch_is_positive"
    add_check_constraint :devices,
                         "status IN ('pending_activation', 'active', 'revoked')",
                         name: "devices_status_is_supported"
    add_check_constraint :devices,
                         "(status = 'pending_activation' AND activated_at IS NULL AND revoked_at IS NULL) OR " \
                         "(status = 'active' AND activated_at IS NOT NULL AND revoked_at IS NULL) OR " \
                         "(status = 'revoked' AND revoked_at IS NOT NULL)",
                         name: "devices_lifecycle_timestamps_are_consistent"
    add_foreign_key :devices, :facilities,
                    column: %i[facility_id hospital_id],
                    primary_key: %i[id hospital_id],
                    name: "devices_facility_belongs_to_hospital"

    enable_and_force_row_level_security
    create_row_level_security_policies
    grant_application_role_access
  end

  def down
    execute "SELECT set_config('app.is_platform_super_admin', 'true', true)"
    if select_value("SELECT EXISTS (SELECT 1 FROM devices)") ||
       select_value("SELECT EXISTS (SELECT 1 FROM facilities)")
      raise ActiveRecord::IrreversibleMigration, "facility/device rows must be preserved before rollback"
    end

    drop_table :devices
    drop_table :facilities
  end

  private

  def enable_and_force_row_level_security
    %w[facilities devices].each do |table|
      execute "ALTER TABLE #{table} ENABLE ROW LEVEL SECURITY"
      execute "ALTER TABLE #{table} FORCE ROW LEVEL SECURITY"
    end
  end

  def create_row_level_security_policies
    execute <<~SQL
      CREATE POLICY facilities_select_by_hospital_context ON facilities
      FOR SELECT
      USING (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id());

      CREATE POLICY facilities_manage_by_super_admin ON facilities
      FOR ALL
      USING (hms_is_platform_super_admin())
      WITH CHECK (hms_is_platform_super_admin());

      CREATE POLICY devices_by_hospital_context ON devices
      FOR ALL
      USING (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id())
      WITH CHECK (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id());
    SQL
  end

  def grant_application_role_access
    execute "GRANT SELECT, INSERT, UPDATE ON facilities, devices TO hms_api"
  end
end
