class CreateIdentityAndHospitalIsolation < ActiveRecord::Migration[8.1]
  def up
    enable_extension "pgcrypto"

    create_table :hospitals, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.string :name, null: false
      t.string :status, null: false, default: "active"
      t.timestamps
    end
    add_check_constraint :hospitals,
                         "status IN ('active', 'inactive')",
                         name: "hospitals_status_is_supported"

    create_table :users, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.string :email, null: false
      t.string :global_role, null: false, default: "none"
      t.timestamps
    end

    add_index :users, "lower(email)", unique: true, name: "index_users_on_lower_email"
    add_check_constraint :users,
                         "global_role IN ('none', 'super_admin')",
                         name: "users_global_role_is_supported"

    create_table :roles, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :hospital, null: false, type: :uuid, foreign_key: true
      t.string :code, null: false
      t.string :name, null: false
      t.boolean :system, null: false, default: false
      t.timestamps
    end

    add_index :roles, %i[hospital_id code], unique: true
    add_index :roles, %i[id hospital_id], unique: true, name: "index_roles_on_id_and_hospital_id"

    create_table :hospital_memberships, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :hospital, null: false, type: :uuid, foreign_key: true
      t.references :user, null: false, type: :uuid, foreign_key: true
      t.references :role, null: false, type: :uuid, foreign_key: false
      t.string :status, null: false, default: "active"
      t.timestamps
    end

    add_index :hospital_memberships, %i[hospital_id user_id], unique: true
    add_check_constraint :hospital_memberships,
                         "status IN ('active', 'inactive')",
                         name: "hospital_memberships_status_is_supported"
    add_foreign_key :hospital_memberships,
                    :roles,
                    column: %i[role_id hospital_id],
                    primary_key: %i[id hospital_id],
                    name: "hospital_memberships_role_belongs_to_hospital"

    create_rls_context_functions
    enable_and_force_row_level_security
    create_row_level_security_policies
    protect_privileged_fields
    grant_application_role_access
  end

  def down
    drop_table :hospital_memberships
    drop_table :roles
    drop_table :users
    drop_table :hospitals

    execute "DROP FUNCTION IF EXISTS mh_protect_role_privileges()"
    execute "DROP FUNCTION IF EXISTS mh_protect_user_global_role()"
    execute "DROP FUNCTION IF EXISTS mh_is_platform_super_admin()"
    execute "DROP FUNCTION IF EXISTS mh_current_user_id()"
    execute "DROP FUNCTION IF EXISTS mh_current_hospital_id()"
  end

  private

  def create_rls_context_functions
    execute <<~SQL
      CREATE FUNCTION mh_current_hospital_id()
      RETURNS uuid
      LANGUAGE sql
      STABLE
      AS $$
        SELECT NULLIF(current_setting('app.current_hospital_id', true), '')::uuid
      $$;
    SQL

    execute <<~SQL
      CREATE FUNCTION mh_current_user_id()
      RETURNS uuid
      LANGUAGE sql
      STABLE
      AS $$
        SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid
      $$;
    SQL

    execute <<~SQL
      CREATE FUNCTION mh_is_platform_super_admin()
      RETURNS boolean
      LANGUAGE sql
      STABLE
      AS $$
        SELECT current_setting('app.is_platform_super_admin', true) = 'true'
      $$;
    SQL
  end

  def enable_and_force_row_level_security
    %w[hospitals users roles hospital_memberships].each do |table|
      execute "ALTER TABLE #{table} ENABLE ROW LEVEL SECURITY"
      execute "ALTER TABLE #{table} FORCE ROW LEVEL SECURITY"
    end
  end

  def create_row_level_security_policies
    execute <<~SQL
      CREATE POLICY hospitals_select_by_context ON hospitals
      FOR SELECT
      USING (mh_is_platform_super_admin() OR id = mh_current_hospital_id());

      CREATE POLICY hospitals_insert_by_super_admin ON hospitals
      FOR INSERT
      WITH CHECK (mh_is_platform_super_admin());

      CREATE POLICY hospitals_update_by_context ON hospitals
      FOR UPDATE
      USING (mh_is_platform_super_admin() OR id = mh_current_hospital_id())
      WITH CHECK (mh_is_platform_super_admin() OR id = mh_current_hospital_id());

      CREATE POLICY hospitals_delete_by_super_admin ON hospitals
      FOR DELETE
      USING (mh_is_platform_super_admin());
    SQL

    execute <<~SQL
      CREATE POLICY roles_by_hospital_context ON roles
      FOR ALL
      USING (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id())
      WITH CHECK (mh_is_platform_super_admin() OR hospital_id = mh_current_hospital_id());

      CREATE POLICY memberships_select_by_context ON hospital_memberships
      FOR SELECT
      USING (
        mh_is_platform_super_admin()
        OR hospital_id = mh_current_hospital_id()
        OR user_id = mh_current_user_id()
      );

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

    execute <<~SQL
      CREATE POLICY users_select_by_context ON users
      FOR SELECT
      USING (
        mh_is_platform_super_admin()
        OR id = mh_current_user_id()
        OR EXISTS (
          SELECT 1
          FROM hospital_memberships
          WHERE hospital_memberships.user_id = users.id
            AND hospital_memberships.hospital_id = mh_current_hospital_id()
        )
      );

      CREATE POLICY users_insert_by_context ON users
      FOR INSERT
      WITH CHECK (mh_is_platform_super_admin() OR mh_current_hospital_id() IS NOT NULL);

      CREATE POLICY users_update_by_context ON users
      FOR UPDATE
      USING (
        mh_is_platform_super_admin()
        OR id = mh_current_user_id()
        OR EXISTS (
          SELECT 1
          FROM hospital_memberships
          WHERE hospital_memberships.user_id = users.id
            AND hospital_memberships.hospital_id = mh_current_hospital_id()
        )
      )
      WITH CHECK (
        mh_is_platform_super_admin()
        OR id = mh_current_user_id()
        OR EXISTS (
          SELECT 1
          FROM hospital_memberships
          WHERE hospital_memberships.user_id = users.id
            AND hospital_memberships.hospital_id = mh_current_hospital_id()
        )
      );

      CREATE POLICY users_delete_by_super_admin ON users
      FOR DELETE
      USING (mh_is_platform_super_admin());
    SQL
  end

  def protect_privileged_fields
    execute <<~SQL
      CREATE FUNCTION mh_protect_user_global_role()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF NOT mh_is_platform_super_admin()
          AND (
            (TG_OP = 'INSERT' AND NEW.global_role <> 'none')
            OR (TG_OP = 'UPDATE' AND NEW.global_role IS DISTINCT FROM OLD.global_role)
          )
        THEN
          RAISE EXCEPTION 'global_role may only be changed by a platform super-admin'
            USING ERRCODE = '42501';
        END IF;

        RETURN NEW;
      END;
      $$;

      CREATE TRIGGER protect_user_global_role
      BEFORE INSERT OR UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION mh_protect_user_global_role();
    SQL

    execute <<~SQL
      CREATE FUNCTION mh_protect_role_privileges()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF TG_OP = 'DELETE' THEN
          IF NOT mh_is_platform_super_admin() AND OLD.system THEN
            RAISE EXCEPTION 'system roles may only be deleted by a platform super-admin'
              USING ERRCODE = '42501';
          END IF;

          RETURN OLD;
        END IF;

        IF NOT mh_is_platform_super_admin()
          AND (
            (TG_OP = 'INSERT' AND NEW.system)
            OR (
              TG_OP = 'UPDATE'
              AND (
                NEW.hospital_id IS DISTINCT FROM OLD.hospital_id
                OR NEW.code IS DISTINCT FROM OLD.code
                OR NEW.system IS DISTINCT FROM OLD.system
                OR (OLD.system AND NEW.name IS DISTINCT FROM OLD.name)
              )
            )
          )
        THEN
          RAISE EXCEPTION 'privileged role fields may only be changed by a platform super-admin'
            USING ERRCODE = '42501';
        END IF;

        RETURN NEW;
      END;
      $$;

      CREATE TRIGGER protect_role_privileges
      BEFORE INSERT OR UPDATE OR DELETE ON roles
      FOR EACH ROW
      EXECUTE FUNCTION mh_protect_role_privileges();
    SQL
  end

  def grant_application_role_access
    execute "GRANT USAGE ON SCHEMA public TO mh_api"
    execute "GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO mh_api"
    execute "GRANT SELECT ON schema_migrations TO mh_api"
  end
end
