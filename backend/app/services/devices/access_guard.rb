module Devices
  class AccessGuard
    # rubocop:disable-next Metrics/AbcSize, Metrics/CyclomaticComplexity
    def self.require_active!(device_id:, hospital:, device_epoch:)
      return reject unless device_id.is_a?(String) && Device::UUID_PATTERN.match?(device_id)

      device = Device.find_by(id: device_id, hospital_id: hospital.id)
      raise ActiveRecord::RecordNotFound if device.nil?

      epoch = parse_epoch(device_epoch)
      reject unless device.active? && device.device_epoch == epoch
      reject if device.facility_id.present? && !device.facility.active?

      device
    end

    def self.reject
      raise Api::ForbiddenError
    end
    private_class_method :reject

    def self.parse_epoch(value)
      return value if value.is_a?(Integer) && value.positive?
      return value.to_i if value.is_a?(String) && value.match?(/\A[1-9]\d*\z/)

      reject
    end
    private_class_method :parse_epoch
  end
end
