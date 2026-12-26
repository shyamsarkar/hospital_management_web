module Devices
  class Registration
    Result = Struct.new(:device, :created, keyword_init: true)

    # rubocop:disable-next Metrics/MethodLength, Metrics/ParameterLists
    def self.call(hospital:, client_device_id:, facility_id:, label:, platform:, application_version:,
                  actor:, source:, request:)
      new(
        hospital:,
        client_device_id:,
        facility_id:,
        label:,
        platform:,
        application_version:,
        actor:,
        source:,
        request:
      ).call
    end

    # rubocop:disable-next Metrics/ParameterLists
    def initialize(hospital:, client_device_id:, facility_id:, label:, platform:, application_version:,
                   actor:, source:, request:)
      @hospital = hospital
      @client_device_id = client_device_id
      @facility_id = facility_id
      @label = label
      @platform = platform
      @application_version = application_version
      @actor = actor
      @source = source
      @request = request
    end

    def call
      existing = Device.find_by(client_device_id: @client_device_id)
      return replay(existing) if existing

      create
    rescue ActiveRecord::RecordNotUnique
      duplicate = Device.find_by(client_device_id: @client_device_id)
      raise ActiveRecord::RecordNotFound if duplicate.nil?

      replay(duplicate)
    end

    private

    def create
      device = nil
      Device.transaction(requires_new: true) do
        device = build_device!
        record_registration!(device)
        device
      end

      Result.new(device:, created: true)
    end

    def build_device!
      Device.create!(
        hospital: @hospital,
        facility: resolve_facility,
        client_device_id: @client_device_id,
        label: @label,
        platform: @platform,
        application_version: @application_version,
        device_epoch: 1,
        status: "pending_activation"
      )
    end

    def record_registration!(device)
      DeviceAudit.record!(
        device: device,
        event_type: "device.registered",
        from_status: nil,
        to_status: device.status,
        actor: @actor,
        source: @source,
        request: @request
      )
    end

    def resolve_facility
      return if @facility_id.blank?

      Facility.find_by(id: @facility_id, hospital_id: @hospital.id, status: "active") ||
        raise(ActiveRecord::RecordNotFound)
    end

    def replay(device)
      raise ActiveRecord::RecordNotFound if device.hospital_id != @hospital.id
      raise Api::ConflictError if device.revoked?
      raise Api::ConflictError if @facility_id.present? && device.facility_id != @facility_id

      Result.new(device:, created: false)
    end
  end
end
