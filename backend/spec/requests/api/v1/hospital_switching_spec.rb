require "rails_helper"
require "securerandom"
require_relative "../../../support/database_cleanup"

RSpec.describe "hospital switching and hospital listing", :database, type: :request do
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
  let!(:other_hospital) { with_super_admin { Hospital.create!(name: "Hospital Other", status: "active") } }
  let!(:inactive_hospital) { with_super_admin { Hospital.create!(name: "Hospital Closed", status: "inactive") } }

  let!(:north_admin_role) do
    with_super_admin do
      Role.create!(
        hospital: north,
        code: "administrator",
        name: "Administrator",
        system: true,
        permissions: %w[hospitals.read users.read devices.register]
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

  let!(:inactive_role) do
    with_super_admin do
      Role.create!(hospital: inactive_hospital, code: "staff", name: "Staff", permissions: ["hospitals.read"])
    end
  end

  let!(:multi_user) do
    with_super_admin { User.create!(email: "multi@example.test", password: "Correct-Horse-42!") }
  end

  let!(:other_user) do
    with_super_admin { User.create!(email: "other@example.test", password: "Correct-Horse-42!") }
  end

  let!(:super_admin) do
    with_super_admin do
      User.create!(email: "super@example.test", password: "Correct-Horse-42!", global_role: "super_admin")
    end
  end

  let!(:north_membership) do
    with_super_admin { HospitalMembership.create!(hospital: north, user: multi_user, role: north_admin_role) }
  end

  let!(:south_membership) do
    with_super_admin { HospitalMembership.create!(hospital: south, user: multi_user, role: south_staff_role) }
  end

  let!(:inactive_membership) do
    with_super_admin do
      HospitalMembership.create!(hospital: inactive_hospital, user: multi_user, role: inactive_role)
    end
  end

  let!(:other_role) do
    with_super_admin do
      Role.create!(hospital: other_hospital, code: "staff", name: "Staff", permissions: ["patients.read"])
    end
  end

  let!(:other_membership) do
    with_super_admin { HospitalMembership.create!(hospital: other_hospital, user: other_user, role: other_role) }
  end

  it "switches an ordinary multi-hospital user North -> South -> North without leaking permissions" do
    token = login_desktop(multi_user, hospital_id: north.id)
    original_session = Authentication::SessionService.authenticate(raw_token: token)
    original_expires_at = original_session.expires_at
    original_digest = original_session.token_digest

    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: south.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body).not_to have_key("session_token")
    expect(body.dig("hospital", "id")).to eq(south.id)
    expect(body["memberships"].size).to eq(2)
    expect(body["permissions"]).to eq(["appointments.read"])
    expect(body["permissions"]).not_to include("hospitals.read", "users.read", "devices.register")
    expect(body["global_permissions"]).to eq([])

    updated_session = Authentication::SessionService.authenticate(raw_token: token)
    expect(updated_session.id).to eq(original_session.id)
    expect(updated_session.token_digest).to eq(original_digest)
    expect(updated_session.expires_at).to be_within(1.second).of(original_expires_at)
    expect(updated_session.hospital_id).to eq(south.id)

    # Repeating South is a safe idempotent no-op (no duplicate audit event)
    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: south.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:ok)

    switch_events = with_super_admin { AuditEvent.where(event_type: "auth.hospital_switched", user: multi_user).to_a }
    expect(switch_events.size).to eq(1)
    expect(switch_events.first.hospital_id).to eq(south.id)
    expect(switch_events.first.metadata).to eq("from_hospital_id" => north.id, "to_hospital_id" => south.id)

    # Switch back to North restores North Admin permissions
    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: north.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("hospital", "id")).to eq(north.id)
    expect(response.parsed_body["permissions"]).to match_array(north_admin_role.permissions)
  end

  it "rejects unauthorized, inactive, malformed, and null switch attempts for ordinary users" do
    token = login_desktop(multi_user, hospital_id: north.id)

    # No membership
    post "/api/v1/auth/switch_hospital", params: { hospital_id: other_hospital.id }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:forbidden)

    # Inactive hospital
    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: inactive_hospital.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:forbidden)

    # Ordinary user cannot request global scope
    post "/api/v1/auth/switch_hospital", params: { hospital_id: nil }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:forbidden)

    # Inactive membership
    with_super_admin { south_membership.update!(status: "inactive") }
    post "/api/v1/auth/switch_hospital", params: { hospital_id: south.id }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:forbidden)

    # Malformed UUID, missing field, extra field, query param, malformed JSON
    post "/api/v1/auth/switch_hospital", params: { hospital_id: "not-a-uuid" }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body.dig("error", "code")).to eq("validation_error")

    post "/api/v1/auth/switch_hospital", params: {}, headers: bearer(token), as: :json
    expect(response).to have_http_status(:unprocessable_content)

    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: north.id, role: "super_admin" },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:unprocessable_content)

    post "/api/v1/auth/switch_hospital?hospital_id=#{south.id}",
         params: { hospital_id: north.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:unprocessable_content)

    post "/api/v1/auth/switch_hospital",
         params: "{invalid",
         headers: bearer(token).merge("CONTENT_TYPE" => "application/json")
    expect(response).to have_http_status(:bad_request)
  end

  it "supports Super Admin switching between global scope and active hospitals without memberships" do
    token = login_desktop(super_admin)

    # Global -> North
    post "/api/v1/auth/switch_hospital", params: { hospital_id: north.id }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body.dig("hospital", "id")).to eq(north.id)
    expect(body["memberships"]).to eq([])
    expect(body["global_permissions"]).to match_array(Authorization::Permissions::ALL)
    expect(body["permissions"]).to match_array(Authorization::Permissions::ALL)

    # Inactive hospital denied
    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: inactive_hospital.id },
         headers: bearer(token),
         as: :json
    expect(response).to have_http_status(:forbidden)

    # North -> global scope (null)
    post "/api/v1/auth/switch_hospital", params: { hospital_id: nil }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:ok)
    global_body = response.parsed_body
    expect(global_body["hospital"]).to be_nil
    expect(global_body["permissions"]).to eq([])
    expect(global_body["global_permissions"]).to match_array(Authorization::Permissions::ALL)
    expect(global_body["memberships"]).to eq([])

    # Global -> global is a no-op
    post "/api/v1/auth/switch_hospital", params: { hospital_id: nil }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:ok)

    events = with_super_admin do
      AuditEvent.where(event_type: "auth.hospital_switched", user: super_admin).order(:created_at).to_a
    end
    expect(events.size).to eq(2)
    expect(events.first.hospital_id).to eq(north.id)
    expect(events.first.metadata).to eq("from_hospital_id" => nil, "to_hospital_id" => north.id)
    expect(events.second.hospital_id).to eq(north.id)
    expect(events.second.metadata).to eq("from_hospital_id" => north.id, "to_hospital_id" => nil)

    # Verify no artificial memberships created
    expect(with_super_admin { HospitalMembership.where(user: super_admin).count }).to eq(0)
  end

  it "supports browser-cookie switching with CSRF protection and rejects missing CSRF" do
    get "/api/v1/auth/csrf"
    csrf_token = response.parsed_body.fetch("csrf_token")

    post "/api/v1/auth/login",
         params: { email: multi_user.email, password: "Correct-Horse-42!", client_type: "web", hospital_id: north.id },
         headers: { "X-CSRF-Token" => csrf_token },
         as: :json
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).not_to have_key("session_token")

    post "/api/v1/auth/switch_hospital", params: { hospital_id: south.id }, as: :json
    expect(response).to have_http_status(:forbidden)

    post "/api/v1/auth/switch_hospital",
         params: { hospital_id: south.id },
         headers: { "X-CSRF-Token" => csrf_token },
         as: :json
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).not_to have_key("session_token")
    expect(response.parsed_body.dig("hospital", "id")).to eq(south.id)
    expect(response.parsed_body["permissions"]).to eq(["appointments.read"])
  end

  it "rolls back hospital_id when switch audit fails and rejects revoked/expired sessions" do
    req = ActionDispatch::TestRequest.create
    token = login_desktop(multi_user, hospital_id: north.id)
    session = Authentication::SessionService.authenticate(raw_token: token)

    allow(AuditEvent).to receive(:create!).and_raise(ActiveRecord::StatementInvalid, "audit failed")
    expect do
      Authentication::HospitalSwitch.call(session: session, user: multi_user, hospital_id: south.id, request: req)
    end.to raise_error(ActiveRecord::StatementInvalid, "audit failed")
    allow(AuditEvent).to receive(:create!).and_call_original

    expect(Authentication::SessionService.authenticate(raw_token: token).hospital_id).to eq(north.id)

    # Revoked session cannot be switched
    Authentication::SessionService.revoke(session: session, request: req)
    post "/api/v1/auth/switch_hospital", params: { hospital_id: south.id }, headers: bearer(token), as: :json
    expect(response).to have_http_status(:unauthorized)

    # Service-level check on stale session object racing with logout
    expect do
      Authentication::HospitalSwitch.call(session: session, user: multi_user, hospital_id: south.id, request: req)
    end.to raise_error(Api::UnauthorizedError)
    expect(with_super_admin { AuthSession.find(session.id).revoked_at }).to be_present

    # Expired session cannot be switched
    token2 = login_desktop(multi_user, hospital_id: north.id)
    session2 = Authentication::SessionService.authenticate(raw_token: token2)
    with_super_admin { session2.update!(expires_at: 1.minute.ago) }
    post "/api/v1/auth/switch_hospital", params: { hospital_id: south.id }, headers: bearer(token2), as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it "serializes concurrent logout and hospital switch so a revoked session never becomes active" do
    req = ActionDispatch::TestRequest.create
    token = login_desktop(multi_user, hospital_id: north.id)
    session = Authentication::SessionService.authenticate(raw_token: token)
    ready = Queue.new
    start = Queue.new

    t_logout = Thread.new do
      ApplicationRecord.connection_pool.with_connection do
        ready << true
        start.pop
        Authentication::SessionService.revoke(session: session, request: req)
      end
    end

    t_switch = Thread.new do
      ApplicationRecord.connection_pool.with_connection do
        ready << true
        start.pop
        begin
          Authentication::HospitalSwitch.call(session: session, user: multi_user, hospital_id: south.id, request: req)
        rescue Api::UnauthorizedError
          :revoked
        end
      end
    end

    2.times { ready.pop }
    2.times { start << true }
    t_logout.join
    t_switch.join

    final = with_super_admin { AuthSession.find(session.id) }
    expect(final.revoked_at).to be_present
    expect(Authentication::SessionService.authenticate(raw_token: token)).to be_nil
  end

  it "lists only active member hospitals for ordinary users and ignores query/header manipulation" do
    token = login_desktop(multi_user, hospital_id: north.id)

    get "/api/v1/hospitals",
        params: { hospital_id: other_hospital.id, status: "inactive" },
        headers: bearer(token).merge("X-Tenant-Id" => other_hospital.id)
    expect(response).to have_http_status(:ok)

    hospitals = response.parsed_body.fetch("hospitals")
    expect(hospitals.pluck("id")).to eq([north.id, south.id])
    expect(hospitals.pluck("id")).not_to include(other_hospital.id, inactive_hospital.id)
    expect(hospitals.first).to include(
      "id" => north.id,
      "name" => "Hospital North",
      "status" => "active",
      "selectable" => true,
      "membership_status" => "active",
      "role" => { "id" => north_admin_role.id, "code" => "administrator", "name" => "Administrator" }
    )
    expect(hospitals.second).to include(
      "id" => south.id,
      "status" => "active",
      "selectable" => true,
      "membership_status" => "active",
      "role" => { "id" => south_staff_role.id, "code" => "staff", "name" => "Staff" }
    )
  end

  it "lists the full hospital directory for Super Admin with inactive hospitals marked non-selectable" do
    token = login_desktop(super_admin)

    get "/api/v1/hospitals", headers: bearer(token)
    expect(response).to have_http_status(:ok)
    hospitals = response.parsed_body.fetch("hospitals")
    expect(hospitals.size).to eq(4)

    closed = hospitals.find { |h| h["id"] == inactive_hospital.id }
    expect(closed).to include("status" => "inactive", "selectable" => false)
    expect(closed).not_to have_key("role")

    active_entry = hospitals.find { |h| h["id"] == north.id }
    expect(active_entry).to include("status" => "active", "selectable" => true)
  end

  it "requires authentication for GET /api/v1/hospitals and POST /api/v1/auth/switch_hospital" do
    get "/api/v1/hospitals"
    expect(response).to have_http_status(:unauthorized)

    post "/api/v1/auth/switch_hospital", params: { hospital_id: north.id }, as: :json
    expect(response).to have_http_status(:unauthorized)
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

  def bearer(token)
    { "Authorization" => "Bearer #{token}" }
  end
end
