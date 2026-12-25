module Devices
  class Lifecycle
    # rubocop:disable-next Metrics/MethodLength
    def self.activate!(device:, actor:, source:, request:)
      Device.transaction do
        device = Device.lock.find(device.id)
        unless device.active?
          raise Api::ConflictError if device.revoked?
          raise Api::ConflictError unless facility_active?(device)

          from_status = device.status
          device.update!(status: "active", activated_at: Time.current)
          DeviceAudit.record!(
            device: device,
            event_type: "device.activated",
            from_status: from_status,
            to_status: device.status,
            actor: actor,
            source: source,
            request: request
          )
        end
      end
      device
    end

    # rubocop:disable-next Metrics/MethodLength
    def self.revoke!(device:, actor:, source:, request:)
      Device.transaction do
        device = Device.lock.find(device.id)
        unless device.revoked?
          from_status = device.status
          device.update!(status: "revoked", revoked_at: Time.current)
          DeviceAudit.record!(
            device: device,
            event_type: "device.revoked",
            from_status: from_status,
            to_status: device.status,
            actor: actor,
            source: source,
            request: request
          )
        end
      end
      device
    end

    def self.facility_active?(device)
      return true if device.facility_id.blank?

      Facility.exists?(
        id: device.facility_id,
        hospital_id: device.hospital_id,
        status: "active"
      )
    end
    private_class_method :facility_active?
  end
end
