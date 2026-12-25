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
    grant_access
  end

  def down
    drop_table :audit_events
    drop_table :auth_sessions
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
        hms_is_platform_super_admin()
        OR user_id = hms_current_user_id()
      )
      WITH CHECK (
        hms_is_platform_super_admin()
        OR user_id = hms_current_user_id()
      );

      CREATE POLICY audit_events_by_context ON audit_events
      FOR ALL
      USING (
        hms_is_platform_super_admin()
        OR user_id = hms_current_user_id()
        OR hospital_id = hms_current_hospital_id()
      )
      WITH CHECK (
        hms_is_platform_super_admin()
        OR user_id = hms_current_user_id()
        OR hospital_id = hms_current_hospital_id()
      );
    SQL
  end

  def grant_access
    execute "GRANT SELECT, INSERT, UPDATE, DELETE ON auth_sessions, audit_events TO hms_api"
  end
end
