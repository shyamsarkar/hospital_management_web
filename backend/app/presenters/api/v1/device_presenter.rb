module Api
  module V1
    class DevicePresenter
      def initialize(device)
        @device = device
      end

      def as_json
        { device: device_attributes }
      end

      # rubocop:disable-next Metrics/MethodLength
      def device_attributes
        {
          device_id: @device.id,
          client_device_id: @device.client_device_id,
          hospital_id: @device.hospital_id,
          facility_id: @device.facility_id,
          label: @device.label,
          platform: @device.platform,
          application_version: @device.application_version,
          device_epoch: @device.device_epoch,
          status: @device.status,
          activated_at: @device.activated_at&.iso8601,
          revoked_at: @device.revoked_at&.iso8601
        }
      end
    end
  end
end
