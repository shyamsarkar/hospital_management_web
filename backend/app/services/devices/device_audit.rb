module Devices
  class DeviceAudit
    # rubocop:disable-next Metrics/MethodLength, Metrics/ParameterLists
    def self.record!(device:, event_type:, from_status:, to_status:, actor:, source:, request:)
      AuditEvent.create!(
        user: actor,
        hospital_id: device.hospital_id,
        event_type: event_type,
        result: "success",
        source: source,
        ip_address: request.remote_ip,
        metadata: {
          device_id: device.id,
          client_device_id: device.client_device_id,
          from_status: from_status,
          to_status: to_status
        }.compact
      )
    end
  end
end
