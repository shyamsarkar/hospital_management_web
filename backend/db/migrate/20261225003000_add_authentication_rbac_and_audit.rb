class AddAuthenticationRbacAndAudit < ActiveRecord::Migration[8.1]
  def up
    add_column :users, :password_digest, :string
    add_column :roles, :permissions, :jsonb, null: false, default: []

    create_table :auth_sessions, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :user, null: false, type: :uuid, foreign_key: true
      t.references :hospital, null: true, type: :uuid, foreign_key: true
      t.string :token_digest, null: false
      t.string :client_type, null: false
      t.string :ip_address
      t.string :user_agent
      t.datetime :last_used_at, null: false
      t.datetime :expires_at, null: false
      t.datetime :revoked_at
      t.timestamps
    end
    add_index :auth_sessions, :token_digest, unique: true
    add_check_constraint :auth_sessions, "client_type IN ('web', 'desktop')",
                         name: "auth_sessions_client_type_is_supported"

    create_table :audit_events, id: :uuid, default: -> { "gen_random_uuid()" } do |t|
      t.references :user, null: true, type: :uuid, foreign_key: true
      t.references :hospital, null: true, type: :uuid, foreign_key: true
      t.string :event_type, null: false
      t.string :result, null: false
      t.string :source, null: false
      t.string :ip_address
      t.jsonb :metadata, null: false, default: {}
      t.timestamps
    end
    add_check_constraint :audit_events, "result IN ('success', 'failure')",
                         name: "audit_events_result_is_supported"

    enable_and_force_row_level_security
    create_policies
    protect_system_role_permissions
    protect_audit_events_immutability
    grant_access
  end

  def down
    drop_table :audit_events
    execute "DROP FUNCTION IF EXISTS mh_prevent_audit_event_mutation()"
    drop_table :auth_sessions
    restore_role_privileges_trigger
    remove_column :roles, :permissions
    remove_column :users, :password_digest
  end

  private

  def enable_and_force_row_level_security
    %w[auth_sessions audit_events].each do |table|
      execute "ALTER TABLE #{table} ENABLE ROW LEVEL SECURITY"
      execute "ALTER TABLE #{table} FORCE ROW LEVEL SECURITY"
    end
  end

  def create_policies
    execute <<~SQL
      CREATE POLICY auth_sessions_by_context ON auth_sessions
      FOR ALL
      USING (
        mh_is_platform_super_admin()
        OR user_id = mh_current_user_id()
      )
      WITH CHECK (
        mh_is_platform_super_admin()
        OR user_id = mh_current_user_id()
      );

      CREATE POLICY audit_events_by_context ON audit_events
      FOR ALL
      USING (
        mh_is_platform_super_admin()
        OR hospital_id = mh_current_hospital_id()
      )
      WITH CHECK (
        mh_is_platform_super_admin()
        OR hospital_id = mh_current_hospital_id()
      );
    SQL
  end

  def protect_system_role_permissions
    execute <<~SQL
      CREATE OR REPLACE FUNCTION mh_protect_role_privileges()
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
                OR (OLD.system AND NEW.permissions IS DISTINCT FROM OLD.permissions)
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
    SQL
  end

  def restore_role_privileges_trigger
    execute <<~SQL
      CREATE OR REPLACE FUNCTION mh_protect_role_privileges()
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
    SQL
  end

  def protect_audit_events_immutability
    execute <<~SQL
      CREATE FUNCTION mh_prevent_audit_event_mutation()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'audit_events rows are append-only and cannot be modified or deleted'
          USING ERRCODE = '42501';
      END;
      $$;

      CREATE TRIGGER prevent_audit_event_mutation
      BEFORE UPDATE OR DELETE ON audit_events
      FOR EACH ROW
      EXECUTE FUNCTION mh_prevent_audit_event_mutation();
    SQL
  end

  def grant_access
    execute "GRANT SELECT, INSERT, UPDATE, DELETE ON auth_sessions TO mh_api"
    execute "GRANT SELECT, INSERT ON audit_events TO mh_api"
  end
end
