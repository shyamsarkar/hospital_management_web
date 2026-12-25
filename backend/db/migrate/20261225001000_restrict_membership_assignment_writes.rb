class RestrictMembershipAssignmentWrites < ActiveRecord::Migration[8.1]
  def up
    execute "DROP POLICY memberships_insert_by_hospital_context ON hospital_memberships"
    execute "DROP POLICY memberships_update_by_hospital_context ON hospital_memberships"
    execute "DROP POLICY memberships_delete_by_hospital_context ON hospital_memberships"

    execute <<~SQL
      CREATE POLICY memberships_insert_by_super_admin ON hospital_memberships
      FOR INSERT
      WITH CHECK (hms_is_platform_super_admin());

      CREATE POLICY memberships_update_by_super_admin ON hospital_memberships
      FOR UPDATE
      USING (hms_is_platform_super_admin())
      WITH CHECK (hms_is_platform_super_admin());

      CREATE POLICY memberships_delete_by_super_admin ON hospital_memberships
      FOR DELETE
      USING (hms_is_platform_super_admin());
    SQL

    execute "GRANT USAGE ON SCHEMA public TO hms_api"
    execute "GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO hms_api"
    execute "GRANT SELECT ON ar_internal_metadata, schema_migrations TO hms_api"
  end

  def down
    execute "DROP POLICY memberships_insert_by_super_admin ON hospital_memberships"
    execute "DROP POLICY memberships_update_by_super_admin ON hospital_memberships"
    execute "DROP POLICY memberships_delete_by_super_admin ON hospital_memberships"

    execute <<~SQL
      CREATE POLICY memberships_insert_by_hospital_context ON hospital_memberships
      FOR INSERT
      WITH CHECK (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id());

      CREATE POLICY memberships_update_by_hospital_context ON hospital_memberships
      FOR UPDATE
      USING (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id())
      WITH CHECK (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id());

      CREATE POLICY memberships_delete_by_hospital_context ON hospital_memberships
      FOR DELETE
      USING (hms_is_platform_super_admin() OR hospital_id = hms_current_hospital_id());
    SQL
  end
end
