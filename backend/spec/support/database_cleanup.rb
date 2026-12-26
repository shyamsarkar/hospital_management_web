require "pg"

module DatabaseCleanup
  TABLES = %w[
    audit_events devices facilities auth_sessions hospital_memberships roles users hospitals
  ].freeze

  def self.clear!
    connection = migration_connection
    connection.exec("BEGIN")
    connection.exec("TRUNCATE TABLE #{TABLES.join(', ')}")
    connection.exec("COMMIT")
  ensure
    connection&.finish
  end

  def self.migration_connection
    config = ApplicationRecord.connection_db_config.configuration_hash
    PG.connect(
      host: config[:host],
      port: config[:port],
      dbname: config.fetch(:database),
      user: ENV.fetch("MH_API_MIGRATION_DB_USERNAME"),
      password: ENV.fetch("MH_API_MIGRATION_DB_PASSWORD")
    )
  end
end
