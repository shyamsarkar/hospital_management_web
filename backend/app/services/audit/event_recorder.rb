module Audit
  # rubocop:disable Metrics/MethodLength, Metrics/ParameterLists
  module EventRecorder
    def self.record(event_type:, result:, source:, request:, user: nil, hospital: nil, metadata: {})
      Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid) do
        AuditEvent.create!(
          event_type: event_type,
          result: result,
          source: source,
          user: user,
          hospital: hospital,
          ip_address: request.remote_ip,
          metadata: metadata
        )
      end
    end
    # rubocop:enable Metrics/MethodLength, Metrics/ParameterLists
  end
end
