module Tenancy
  # Establishes the PostgreSQL settings consumed by row-level-security policies.
  # This is server-only infrastructure: a client header must never set these
  # values. Context is transaction-local and is cleared before the connection
  # returns to the pool.
  class HospitalContext
    class InvalidContext < ArgumentError; end
    class NestedContext < StandardError; end

    UUID_PATTERN = /\A[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i

    def self.with(hospital_id:, user_id: nil, &)
      new(hospital_id: hospital_id, user_id: user_id, platform_super_admin: false).with(&)
    end

    def self.with_super_admin(user_id:, &)
      new(hospital_id: nil, user_id: user_id, platform_super_admin: true).with(&)
    end

    # Authentication uses this short-lived context to read the signed-in
    # user's memberships before it derives and verifies a hospital selection.
    def self.with_user(user_id:, &)
      new(hospital_id: nil, user_id: user_id, platform_super_admin: false, user_only: true).with(&)
    end

    def initialize(hospital_id:, user_id:, platform_super_admin:, user_only: false)
      @hospital_id = hospital_id
      @user_id = user_id
      @platform_super_admin = platform_super_admin
      @user_only = user_only
    end

    def with(&block)
      raise ArgumentError, "a block is required" unless block

      validate!
      connection = ApplicationRecord.connection
      raise NestedContext, "hospital context must own its database transaction" if connection.transaction_open?

      with_uncached_transaction(connection, &block)
    end

    private

    def with_uncached_transaction(connection, &block)
      ApplicationRecord.uncached do
        ApplicationRecord.transaction do
          apply_local_context(connection)
          block.call
        ensure
          clear_local_context(connection)
        end
      end
    end

    attr_reader :hospital_id, :user_id

    def validate!
      return validate_super_admin! if @platform_super_admin
      return validate_user_only! if @user_only

      validate_uuid!(hospital_id, "hospital_id")
      validate_uuid!(user_id, "user_id") if user_id.present?
    end

    def validate_super_admin!
      validate_uuid!(user_id, "user_id")
    end

    def validate_user_only!
      validate_uuid!(user_id, "user_id")
    end

    def validate_uuid!(value, attribute)
      return if value.is_a?(String) && UUID_PATTERN.match?(value)

      raise InvalidContext, "#{attribute} must be a UUID"
    end

    def apply_local_context(connection)
      set_config(connection, "app.current_hospital_id", hospital_id.to_s)
      set_config(connection, "app.current_user_id", user_id.to_s)
      set_config(connection, "app.is_platform_super_admin", @platform_super_admin.to_s)
    end

    def clear_local_context(connection)
      set_config(connection, "app.current_hospital_id", "")
      set_config(connection, "app.current_user_id", "")
      set_config(connection, "app.is_platform_super_admin", "false")
    end

    def set_config(connection, key, value)
      statement = "SELECT set_config(#{connection.quote(key)}, #{connection.quote(value)}, true)"
      connection.select_value(statement)
    end
  end
end
