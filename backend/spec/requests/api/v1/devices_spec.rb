require "rails_helper"
require "securerandom"
require_relative "../../../support/database_cleanup"

RSpec.describe "device registration and lifecycle", :database, type: :request do
  let(:device_permissions) { %w[devices.register devices.read devices.update devices.revoke] }

  def with_super_admin(&)
    Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid, &)
  end

  def clear_tables
    DatabaseCleanup.clear!
  end

  around do |example|
    unless DatabaseSupport.available?
      example.run
      next
    end

    clear_tables
    example.run
    clear_tables
  end

  let!(:hospital) { with_super_admin { Hospital.create!(name: "North Hospital") } }
  let!(:other_hospital) { with_super_admin { Hospital.create!(name: "South Hospital") } }
  let!(:facility) do
    with_super_admin { Facility.create!(hospital: hospital, name: "Main Campus") }
  end
  let!(:other_facility) do
    with_super_admin { Facility.create!(hospital: other_hospital, name: "South Campus") }
  end
  let!(:another_facility) do
    with_super_admin { Facility.create!(hospital: hospital, name: "Annex") }
  end
  let!(:role) do
    with_super_admin do
      Role.create!(
        hospital: hospital,
        code: "device_admin",
        name: "Device Administrator",
        permissions: device_permissions
      )
    end
  end
  let!(:other_hospital_role) do
    with_super_admin do
      Role.create!(
        hospital: other_hospital,
        code: "device_admin",
        name: "Device Administrator",
        permissions: device_permissions
      )
    end
  end
  let!(:user) do
    with_super_admin do
      User.create!(email: "device-admin@example.test", password: "Correct-Horse-42!")
    end
  end

  let!(:membership) do
    with_super_admin do
      HospitalMembership.create!(hospital: hospital, user: user, role: role)
    end
  end
  let!(:other_membership) do
    with_super_admin do
      HospitalMembership.create!(hospital: other_hospital, user: user, role: other_hospital_role)
    end
  end

  before do
    @token = desktop_token(user:, hospital:)
  end

  it "registers a server-owned pending device mapping and records an audit event" do
    request_params = registration_params(facility_id: facility.id)
    facility_context = with_hospital_context(hospital) do
      [
        ApplicationRecord.connection.select_value("SELECT hms_current_hospital_id()"),
        ApplicationRecord.connection.select_value("SELECT hms_is_platform_super_admin()"),
        Facility.find_by(id: facility.id, hospital_id: hospital.id, status: "active")
      ]
    end
    expect(facility_context.first).to eq(hospital.id)
    expect(facility_context.second).to be(false)
    expect(facility_context.last).to eq(facility)

    post "/api/v1/devices",
         params: request_params,
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:created), response.body
    device = response.parsed_body.fetch("device")
    expect(device).to include(
      "client_device_id" => request_params.fetch(:client_device_id),
      "hospital_id" => hospital.id,
      "facility_id" => facility.id,
      "device_epoch" => 1,
      "status" => "pending_activation"
    )
    expect(device.fetch("device_id")).not_to eq(device.fetch("client_device_id"))

    events = with_hospital_context(hospital) do
      AuditEvent.where(event_type: "device.registered", user: user).pluck(:metadata)
    end
    expect(events).to contain_exactly(
      include("device_id" => device.fetch("device_id"), "to_status" => "pending_activation")
    )
  end

  it "returns the existing mapping for a duplicate and does not silently reassign it" do
    client_device_id = SecureRandom.uuid
    params = registration_params(client_device_id:, facility_id: facility.id)
    post "/api/v1/devices",
         params:,
         headers: headers_for(hospital),
         as: :json
    original = response.parsed_body.fetch("device")

    post "/api/v1/devices",
         params:,
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("device")).to eq(original)

    post "/api/v1/devices",
         params: registration_params(client_device_id:, facility_id: another_facility.id),
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:conflict)
    expect(response.parsed_body.dig("error", "code")).to eq("state_conflict")
    expect(with_hospital_context(hospital) { Device.count }).to eq(1)
    expect(with_hospital_context(hospital) { Device.first.facility_id }).to eq(facility.id)
    expect(original.fetch("facility_id")).to eq(facility.id)
  end

  it "treats a concurrent duplicate registration as one mapping" do
    client_device_id = SecureRandom.uuid
    ready = Queue.new
    start = Queue.new

    threads = 2.times.map do
      Thread.new do
        ApplicationRecord.connection_pool.with_connection do
          ready << true
          start.pop
          Tenancy::HospitalContext.with(hospital_id: hospital.id, user_id: user.id) do
            Devices::Registration.call(
              hospital: Hospital.find(hospital.id),
              client_device_id: client_device_id,
              facility_id: nil,
              label: "Front Desk",
              platform: "linux",
              application_version: "1.0.0",
              actor: User.find(user.id),
              source: "desktop",
              request: ActionDispatch::TestRequest.create
            )
          end
        end
      end
    end
    2.times { ready.pop }
    2.times { start << true }
    results = threads.map(&:value)

    expect(results.map(&:created).count(true)).to eq(1)
    expect(results.map(&:created).count(false)).to eq(1)
    expect(with_hospital_context(hospital) { Device.count }).to eq(1)
  ensure
    threads&.each(&:join)
  end

  it "serializes concurrent activation and records one transition" do
    device = register_device
    ready = Queue.new
    start = Queue.new

    threads = 2.times.map do
      Thread.new do
        ApplicationRecord.connection_pool.with_connection do
          ready << true
          start.pop
          with_hospital_context(hospital) do
            Devices::Lifecycle.activate!(
              device: Device.find(device.fetch("device_id")),
              actor: User.find(user.id),
              source: "desktop",
              request: ActionDispatch::TestRequest.create
            )
          end
        end
      end
    end
    2.times { ready.pop }
    2.times { start << true }
    results = threads.map(&:value)

    expect(results.map(&:status)).to contain_exactly("active", "active")
    event_count = with_hospital_context(hospital) do
      AuditEvent.where(event_type: "device.activated", hospital: hospital).count
    end
    expect(event_count).to eq(1)
  ensure
    threads&.each(&:join)
  end

  it "does not allow the same desktop identity to be registered to another hospital" do
    client_device_id = SecureRandom.uuid
    post "/api/v1/devices",
         params: registration_params(client_device_id:),
         headers: headers_for(hospital),
         as: :json
    expect(response).to have_http_status(:created)

    post "/api/v1/devices",
         params: registration_params(client_device_id:),
         headers: headers_for(other_hospital),
         as: :json

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body.dig("error", "code")).to eq("resource_not_found")
    expect(with_hospital_context(hospital) { Device.count }).to eq(1)
    expect(with_hospital_context(other_hospital) { Device.count }).to eq(0)
  end

  it "rejects a facility that is not provisioned for the selected hospital" do
    post "/api/v1/devices",
         params: registration_params(facility_id: other_facility.id),
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:not_found)
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "rejects unauthorized registration and client-supplied hospital authority" do
    restricted_role = with_super_admin do
      Role.create!(
        hospital: hospital,
        code: "device_reader",
        name: "Device Reader",
        permissions: ["devices.read"]
      )
    end
    restricted_user = with_super_admin do
      User.create!(email: "device-reader@example.test", password: "Correct-Horse-42!")
    end
    with_super_admin do
      HospitalMembership.create!(hospital: hospital, user: restricted_user, role: restricted_role)
    end

    post "/api/v1/devices",
         params: registration_params,
         headers: headers_for(hospital, token: desktop_token(user: restricted_user, hospital: hospital)),
         as: :json
    expect(response).to have_http_status(:forbidden)

    post "/api/v1/devices",
         params: registration_params.merge(hospital_id: other_hospital.id),
         headers: headers_for(hospital),
         as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "does not obtain registration attributes from query parameters" do
    query = URI.encode_www_form(registration_params)
    post "/api/v1/devices?#{query}", headers: headers_for(hospital)

    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body.dig("error", "code")).to eq("validation_error")
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "rejects query registration attributes even when the JSON body is valid" do
    query = URI.encode_www_form(label: "Query Label")
    post "/api/v1/devices?#{query}",
         params: registration_params(label: "JSON Label"),
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:unprocessable_content)
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "rejects non-JSON registration bodies" do
    post "/api/v1/devices",
         params: registration_params,
         headers: headers_for(hospital)

    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body.dig("error", "code")).to eq("validation_error")
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "rejects malformed JSON registration bodies" do
    post "/api/v1/devices",
         params: "{invalid",
         headers: headers_for(hospital).merge("CONTENT_TYPE" => "application/json")

    expect(response).to have_http_status(:bad_request)
    expect(response.parsed_body.dig("error", "code")).to eq("bad_request")
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "rejects registration fields with invalid types" do
    post "/api/v1/devices",
         params: registration_params.merge(label: 42),
         headers: headers_for(hospital),
         as: :json

    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body.dig("error", "code")).to eq("validation_error")
    expect(with_hospital_context(hospital) { Device.count }).to eq(0)
  end

  it "activates a device only with update permission and audits the transition" do
    device = register_device

    patch "/api/v1/devices/#{device.fetch('device_id')}/activate",
          headers: headers_for(hospital),
          as: :json

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("device", "status")).to eq("active")
    expect(response.parsed_body.dig("device", "activated_at")).to be_present
    expect(with_hospital_context(hospital) do
      AuditEvent.where(event_type: "device.activated", hospital: hospital).count
    end).to eq(1)
  end

  it "revokes devices idempotently and rejects revoked-device access" do
    device = register_device
    patch "/api/v1/devices/#{device.fetch('device_id')}/activate",
          headers: headers_for(hospital),
          as: :json
    expect(response).to have_http_status(:ok)

    patch "/api/v1/devices/#{device.fetch('device_id')}/revoke",
          headers: headers_for(hospital),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("device", "status")).to eq("revoked")
    expect(with_hospital_context(hospital) do
      AuditEvent.where(event_type: "device.revoked", hospital: hospital).count
    end).to eq(1)

    patch "/api/v1/devices/#{device.fetch('device_id')}/revoke",
          headers: headers_for(hospital),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(with_hospital_context(hospital) do
      AuditEvent.where(event_type: "device.revoked", hospital: hospital).count
    end).to eq(1)

    expect do
      with_hospital_context(hospital) do
        Devices::AccessGuard.require_active!(
          device_id: device.fetch("device_id"),
          hospital: hospital,
          device_epoch: 1
        )
      end
    end.to raise_error(Api::ForbiddenError)

    expect do
      with_hospital_context(hospital) do
        Devices::AccessGuard.require_active!(
          device_id: device.fetch("device_id"),
          hospital: hospital,
          device_epoch: 2
        )
      end
    end.to raise_error(Api::ForbiddenError)

    patch "/api/v1/devices/#{device.fetch('device_id')}/activate",
          headers: headers_for(hospital),
          as: :json
    expect(response).to have_http_status(:conflict)
  end

  it "requires the current server epoch for active device access" do
    device = register_device
    patch "/api/v1/devices/#{device.fetch('device_id')}/activate",
          headers: headers_for(hospital),
          as: :json

    expect do
      with_hospital_context(hospital) do
        Devices::AccessGuard.require_active!(
          device_id: device.fetch("device_id"),
          hospital: hospital,
          device_epoch: "1.5"
        )
      end
    end.to raise_error(Api::ForbiddenError)

    active_device = with_hospital_context(hospital) do
      Devices::AccessGuard.require_active!(
        device_id: device.fetch("device_id"),
        hospital: hospital,
        device_epoch: "1"
      )
    end
    expect(active_device.id).to eq(device.fetch("device_id"))
  end

  it "rolls back lifecycle state changes when audit recording fails" do
    device = register_device
    allow(Devices::DeviceAudit).to receive(:record!).and_raise("audit insert failed")

    expect do
      with_hospital_context(hospital) do
        Devices::Lifecycle.activate!(
          device: Device.find(device.fetch("device_id")),
          actor: user,
          source: "desktop",
          request: ActionDispatch::TestRequest.create
        )
      end
    end.to raise_error("audit insert failed")

    status = with_hospital_context(hospital) do
      Device.find(device.fetch("device_id")).status
    end
    expect(status).to eq("pending_activation")
  end

  it "enforces forced RLS and database-level device constraints" do
    rls_tables = ApplicationRecord.connection.select_values(<<~SQL.squish)
      SELECT relname
      FROM pg_class
      WHERE relname IN ('facilities', 'devices')
        AND relrowsecurity
        AND relforcerowsecurity
    SQL
    expect(rls_tables).to contain_exactly("facilities", "devices")

    runtime_delete_grants = ApplicationRecord.connection.select_values(<<~SQL.squish)
      SELECT table_name
      FROM (VALUES ('facilities'), ('devices')) AS domain_tables(table_name)
      WHERE has_table_privilege(current_user, table_name, 'DELETE')
    SQL
    expect(runtime_delete_grants).to be_empty

    cross_hospital_facility_device = Device.new(
      hospital_id: hospital.id,
      facility_id: other_facility.id,
      client_device_id: SecureRandom.uuid,
      label: "Invalid",
      platform: "linux",
      application_version: "1.0",
      device_epoch: 1,
      status: "pending_activation"
    )
    expect do
      with_hospital_context(hospital) do
        ApplicationRecord.transaction(requires_new: true) do
          cross_hospital_facility_device.save!(validate: false)
        end
      end
    end.to raise_error(ActiveRecord::InvalidForeignKey)

    invalid_epoch_device = Device.new(
      hospital_id: hospital.id,
      client_device_id: SecureRandom.uuid,
      label: "Invalid",
      platform: "linux",
      application_version: "1.0",
      device_epoch: 0,
      status: "pending_activation"
    )
    expect do
      with_hospital_context(hospital) do
        ApplicationRecord.transaction(requires_new: true) do
          invalid_epoch_device.save!(validate: false)
        end
      end
    end.to raise_error(ActiveRecord::StatementInvalid)
  end

  def register_device(facility_id: nil)
    post "/api/v1/devices",
         params: registration_params(facility_id:),
         headers: headers_for(hospital),
         as: :json
    expect(response).to have_http_status(:created), response.body
    response.parsed_body.fetch("device")
  end

  def registration_params(client_device_id: SecureRandom.uuid, facility_id: nil, label: "Front Desk")
    {
      client_device_id:,
      facility_id:,
      label:,
      platform: "Linux",
      application_version: "1.0.0"
    }.compact
  end

  def headers_for(selected_hospital, token: @token)
    {
      "Authorization" => "Bearer #{token}",
      "X-Tenant-Id" => selected_hospital.id
    }
  end

  def desktop_token(user:, hospital:)
    Authentication::SessionService.create(
      email: user.email,
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital.id,
      request: ActionDispatch::TestRequest.create
    ).fetch(:raw_token)
  end

  def with_hospital_context(selected_hospital, &)
    Tenancy::HospitalContext.with(
      hospital_id: selected_hospital.id,
      user_id: user.id,
      &
    )
  end
end
