class RestrictMembershipAssignmentWrites < ActiveRecord::Migration[8.1]
  def up
    execute "DROP POLICY memberships_insert_by_hospital_context ON hospital_memberships"
    execute "DROP POLICY memberships_update_by_hospital_context ON hospital_memberships"
    execute "DROP POLICY memberships_delete_by_hospital_context ON hospital_memberships"

    execute <<~SQL
      CREATE POLICY memberships_insert_by_super_admin ON hospital_memberships
      FOR INSERT
      WITH CHECK (mh_is_platform_super_admin());

      CREATE POLICY memberships_update_by_super_admin ON hospital_memberships
      FOR UPDATE
      USING (mh_is_platform_super_admin())
      WITH CHECK (mh_is_platform_super_admin());

      CREATE POLICY memberships_delete_by_super_admin ON hospital_memberships
      FOR DELETE
      USING (mh_is_platform_super_admin());
    SQL

    execute "GRANT USAGE ON SCHEMA public TO mh_api"
    execute "GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO mh_api"
    execute "GRANT SELECT ON ar_internal_metadata, schema_migrations TO mh_api"
  end

  def down
    execute "DROP POLICY memberships_insert_by_super_admin ON hospital_memberships"
    execute "DROP POLICY memberships_update_by_super_admin ON hospital_memberships"
    execute "DROP POLICY memberships_delete_by_super_admin ON hospital_memberships"

    execute <<~SQL
      CREATE POLICY memberships_insert_by_hospital_context ON hospital_memberships
      FOR INSERT
      WITH CHECK (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id());

      CREATE POLICY memberships_update_by_hospital_context ON hospital_memberships
      FOR UPDATE
      USING (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id())
      WITH CHECK (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id());

      CREATE POLICY memberships_delete_by_hospital_context ON hospital_memberships
      FOR DELETE
      USING (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id());
    SQL
  end
end
