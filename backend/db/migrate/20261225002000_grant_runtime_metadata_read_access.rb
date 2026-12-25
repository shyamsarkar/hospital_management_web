class GrantRuntimeMetadataReadAccess < ActiveRecord::Migration[8.1]
  def up
    execute "GRANT SELECT ON ar_internal_metadata, schema_migrations TO hms_api"
  end

  def down
    execute "REVOKE SELECT ON ar_internal_metadata, schema_migrations FROM hms_api"
  end
end
