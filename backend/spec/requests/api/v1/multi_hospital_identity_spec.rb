require "rails_helper"
require "securerandom"
require_relative "../../../support/database_cleanup"

RSpec.describe "multi-hospital identity and authorization", :database, type: :request do
  def with_super_admin(&)
    Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid, &)
  end

  around do |example|
    DatabaseCleanup.clear!
    Rack::Attack.cache.store.clear
    example.run
    DatabaseCleanup.clear!
    Rack::Attack.cache.store.clear
  end

  let!(:north) { with_super_admin { Hospital.create!(name: "Hospital North", status: "active") } }
  let!(:south) { with_super_admin { Hospital.create!(name: "Hospital South", status: "active") } }
  let!(:inactive_hospital) { with_super_admin { Hospital.create!(name: "Hospital Closed", status: "inactive") } }

  let!(:north_admin_role) do
    with_super_admin do
      Role.create!(
        hospital: north,
        code: "administrator",
        name: "Administrator",
        system: true,
        permissions: %w[hospitals.read users.read devices.register devices.update devices.revoke]
      )
    end
  end

  let!(:south_staff_role) do
    with_super_admin do
      Role.create!(
        hospital: south,
        code: "staff",
        name: "Staff",
        system: false,
        permissions: %w[appointments.read]
      )
    end
  end

  let!(:south_doctor_role) do
    with_super_admin do
      Role.create!(
        hospital: south,
        code: "doctor",
        name: "Doctor",
        system: false,
        permissions: %w[patients.read appointments.read consultations.read]
      )
    end
  end

  let!(:multi_user) do
    with_super_admin { User.create!(email: "multi@example.test", password: "Correct-Horse-42!") }
  end

  let!(:north_only_user) do
    with_super_admin { User.create!(email: "north-only@example.test", password: "Correct-Horse-42!") }
  end

  let!(:super_admin) do
    with_super_admin do
      User.create!(email: "super@example.test", password: "Correct-Horse-42!", global_role: "super_admin")
    end
  end

  let!(:multi_north_membership) do
    with_super_admin { HospitalMembership.create!(hospital: north, user: multi_user, role: north_admin_role) }
  end

  let!(:multi_south_membership) do
    with_super_admin { HospitalMembership.create!(hospital: south, user: multi_user, role: south_staff_role) }
  end

  let!(:north_only_membership) do
    with_super_admin { HospitalMembership.create!(hospital: north, user: north_only_user, role: north_admin_role) }
  end

  it "returns both active memberships with distinct roles and permissions on multi-hospital login" do
    post "/api/v1/auth/login",
         params: { email: multi_user.email, password: "Correct-Horse-42!", client_type: "desktop" },
         as: :json

    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body["session_token"]).to be_present
    expect(body["hospital"]).to be_nil
    expect(body["permissions"]).to eq([])
    expect(body["global_permissions"]).to eq([])
    expect(body["memberships"].size).to eq(2)

    north_m = body["memberships"].find { |m| m.dig("hospital", "id") == north.id }
    south_m = body["memberships"].find { |m| m.dig("hospital", "id") == south.id }

    expect(north_m).to include(
      "hospital" => { "id" => north.id, "name" => "Hospital North", "status" => "active" },
      "role" => { "id" => north_admin_role.id, "code" => "administrator", "name" => "Administrator" },
      "status" => "active",
      "permissions" => match_array(north_admin_role.permissions)
    )
    expect(south_m).to include(
      "hospital" => { "id" => south.id, "name" => "Hospital South", "status" => "active" },
      "role" => { "id" => south_staff_role.id, "code" => "staff", "name" => "Staff" },
      "status" => "active",
      "permissions" => ["appointments.read"]
    )
    expect(south_m["permissions"]).not_to include("hospitals.read", "users.read", "devices.register")
  end

  it "auto-selects a single-hospital user and preserves web vs desktop session_token behavior" do
    get "/api/v1/auth/csrf"
    csrf_token = response.parsed_body.fetch("csrf_token")

    post "/api/v1/auth/login",
         params: { email: north_only_user.email, password: "Correct-Horse-42!", client_type: "web" },
         headers: { "X-CSRF-Token" => csrf_token },
         as: :json

    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body).not_to have_key("session_token")
    expect(body.dig("hospital", "id")).to eq(north.id)
    expect(body["memberships"].size).to eq(1)
    expect(body["permissions"]).to match_array(north_admin_role.permissions)
  end

  it "resolves /auth/me with X-Tenant-Id per hospital without combining permissions or leaking data" do
    token = login_desktop(multi_user)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => north.id }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("hospital", "id")).to eq(north.id)
    expect(response.parsed_body["permissions"]).to match_array(north_admin_role.permissions)
    expect(response.parsed_body["memberships"].size).to eq(2)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => south.id }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("hospital", "id")).to eq(south.id)
    expect(response.parsed_body["permissions"]).to eq(["appointments.read"])
    expect(response.parsed_body["permissions"]).not_to include("users.read", "devices.register")
    expect(response.parsed_body["memberships"].size).to eq(2)

    # Single-hospital user cannot access South or use malformed hint
    north_token = login_desktop(north_only_user)
    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{north_token}", "X-Tenant-Id" => south.id }
    expect(response).to have_http_status(:forbidden)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{north_token}", "X-Tenant-Id" => "not-a-uuid" }
    expect(response).to have_http_status(:forbidden)
  end

  it "updates permissions only in the hospital whose membership role changed" do
    with_super_admin { multi_south_membership.update!(role: south_doctor_role) }
    token = login_desktop(multi_user)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => south.id }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["permissions"]).to match_array(south_doctor_role.permissions)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => north.id }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["permissions"]).to match_array(north_admin_role.permissions)
  end

  it "rejects inactive hospitals and safely clears deactivated session context on /auth/me" do
    with_super_admin do
      inactive_role = Role.create!(
        hospital: inactive_hospital,
        code: "staff",
        name: "Staff",
        permissions: ["hospitals.read"]
      )
      HospitalMembership.create!(hospital: inactive_hospital, user: multi_user, role: inactive_role)
    end

    post "/api/v1/auth/login",
         params: {
           email: multi_user.email,
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: inactive_hospital.id
         },
         as: :json
    expect(response).to have_http_status(:forbidden)

    # Log in to North, then deactivate North while session remains active
    token = login_desktop(north_only_user, hospital_id: north.id)
    with_super_admin { north.update!(status: "inactive") }

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}" }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["hospital"]).to be_nil
    expect(response.parsed_body["permissions"]).to eq([])
    expect(response.parsed_body["memberships"]).to eq([])

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => north.id }
    expect(response).to have_http_status(:forbidden)
  end

  it "rejects inactive memberships without affecting the user's other active hospital memberships" do
    token = login_desktop(multi_user, hospital_id: north.id)
    with_super_admin { multi_north_membership.update!(status: "inactive") }

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}" }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["hospital"]).to be_nil
    expect(response.parsed_body["permissions"]).to eq([])
    expect(response.parsed_body["memberships"].map { |m| m.dig("hospital", "id") }).to eq([south.id])

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => north.id }
    expect(response).to have_http_status(:forbidden)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => south.id }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["permissions"]).to eq(["appointments.read"])
  end

  it "allows Super Admin login and device operations without memberships while staying hospital-scoped" do
    post "/api/v1/auth/login",
         params: { email: super_admin.email, password: "Correct-Horse-42!", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    token = body.fetch("session_token")
    expect(body["hospital"]).to be_nil
    expect(body["memberships"]).to eq([])
    expect(body["global_permissions"]).to match_array(Authorization::Permissions::ALL)
    expect(body["permissions"]).to eq([])

    # Super Admin can register, activate, and revoke in an active hospital
    client_device_id = SecureRandom.uuid
    post "/api/v1/devices",
         params: {
           client_device_id: client_device_id,
           label: "Super Admin Registered",
           platform: "linux",
           application_version: "1.0.0"
         },
         headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => north.id },
         as: :json
    expect(response).to have_http_status(:created)
    north_device_id = response.parsed_body.dig("device", "device_id")

    # Cross-hospital replay and cross-hospital activate return non-disclosing 404
    post "/api/v1/devices",
         params: {
           client_device_id: client_device_id,
           label: "Replay South",
           platform: "linux",
           application_version: "1.0.0"
         },
         headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => south.id },
         as: :json
    expect(response).to have_http_status(:not_found)

    patch "/api/v1/devices/#{north_device_id}/activate",
          headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => south.id },
          as: :json
    expect(response).to have_http_status(:not_found)

    # Inactive hospital rejected even for Super Admin
    post "/api/v1/devices",
         params: {
           client_device_id: SecureRandom.uuid,
           label: "Closed Hospital",
           platform: "linux",
           application_version: "1.0.0"
         },
         headers: { "Authorization" => "Bearer #{token}", "X-Tenant-Id" => inactive_hospital.id },
         as: :json
    expect(response).to have_http_status(:forbidden)
  end

  it "enforces hospitals_status_is_supported check constraint at the database level" do
    expect do
      with_super_admin do
        ApplicationRecord.transaction(requires_new: true) do
          conn = ApplicationRecord.connection
          conn.execute(
            "INSERT INTO hospitals (name, status, created_at, updated_at) VALUES ('Bad', 'pending', now(), now())"
          )
        end
      end
    end.to raise_error(ActiveRecord::StatementInvalid, /hospitals_status_is_supported/)
  end

  def login_desktop(target_user, hospital_id: nil)
    Authentication::SessionService.create(
      email: target_user.email,
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital_id,
      request: ActionDispatch::TestRequest.create
    ).fetch(:raw_token)
  end
end
