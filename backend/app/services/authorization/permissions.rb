module Authorization
  module Permissions
    CATALOG = {
      "hospitals" => %w[read create update manage_status],
      "users" => %w[read create update activate deactivate],
      "memberships" => %w[read create update revoke],
      "patients" => %w[read create update archive],
      "appointments" => %w[read create update cancel],
      "consultations" => %w[read create update finalize],
      "prescriptions" => %w[read create update dispense],
      "laboratory" => %w[read create update release],
      "pharmacy" => %w[read create update dispense],
      "billing" => %w[read create update refund],
      "ipd" => %w[read create update discharge],
      "devices" => %w[read register update revoke],
      "synchronization" => %w[read retry conflict_resolution],
      "reports" => %w[read export],
      "audit_logs" => %w[read export],
      "settings" => %w[read update]
    }.freeze

    ALL = CATALOG.flat_map { |resource, actions| actions.map { |action| "#{resource}.#{action}" } }.freeze

    def self.valid?(permission)
      ALL.include?(permission)
    end
  end
end
