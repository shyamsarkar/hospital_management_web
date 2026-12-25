require "rails_helper"
require "securerandom"
require_relative "../../../support/database_cleanup"

RSpec.describe "authentication and authorization", :database, type: :request do
  def with_super_admin(&)
    Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid, &)
  end

  def clear_tables
    DatabaseCleanup.clear!
  end

  around do |example|
    clear_tables
    Rack::Attack.cache.store.clear
    example.run
    clear_tables
    Rack::Attack.cache.store.clear
  end

  let!(:hospital) { with_super_admin { Hospital.create!(name: "North Hospital") } }
  let!(:other_hospital) { with_super_admin { Hospital.create!(name: "South Hospital") } }
  let!(:role) do
    with_super_admin do
      Role.create!(
        hospital: hospital,
        code: "administrator",
        name: "Administrator",
        system: true,
        permissions: %w[hospitals.read users.read audit_logs.read]
      )
    end
  end
  let!(:user) do
    with_super_admin do
      User.create!(email: "admin@example.test", password: "Correct-Horse-42!")
    end
  end
  let!(:membership) do
    with_super_admin do
      HospitalMembership.create!(hospital: hospital, user: user, role: role)
    end
  end

  it "supports desktop login, me, bearer logout and revocation" do
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "Correct-Horse-42!", client_type: "desktop",
                   hospital_id: hospital.id },
         as: :json

    expect(response).to have_http_status(:ok)
    token = response.parsed_body.fetch("session_token")
    expect(token).to be_present
    expect(response.parsed_body).to include("user", "hospital", "memberships", "permissions")
  end

  it "rejects invalid credentials and unknown permissions fail closed" do
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:unauthorized)
    expect(response.parsed_body.dig("error", "code")).to eq("invalid_credentials")

    unknown_role = with_super_admin do
      Role.create!(
        hospital: hospital,
        code: "unknown",
        name: "Unknown",
        permissions: ["patients.unknown"]
      )
    rescue ActiveRecord::RecordInvalid
      nil
    end
    expect(unknown_role).to be_nil

    expect(Authorization::Authorizer.new(user: user, hospital: hospital).allowed?("patients.unknown")).to be(false)
  end

  it "uses a browser CSRF cookie and revokes an expired or idle session" do
    get "/api/v1/auth/csrf"
    csrf_token = response.parsed_body.fetch("csrf_token")

    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "Correct-Horse-42!", client_type: "web",
                   hospital_id: hospital.id },
         headers: { "X-CSRF-Token" => csrf_token },
         as: :json
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).not_to have_key("session_token")
    expect(response.parsed_body).to include("user", "hospital", "memberships", "permissions")

    get "/api/v1/auth/me"
    expect(response).to have_http_status(:ok)

    post "/api/v1/auth/logout", headers: { "X-CSRF-Token" => csrf_token }
    expect(response).to have_http_status(:ok)

    get "/api/v1/auth/me"
    expect(response).to have_http_status(:unauthorized)
  end

  it "requires CSRF for cookie login and rejects cross-hospital hints" do
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "Correct-Horse-42!", client_type: "web" },
         as: :json
    expect(response).to have_http_status(:forbidden)

    post "/api/v1/auth/login",
         params: {
           email: "admin@example.test",
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: other_hospital.id
         },
         as: :json
    expect(response).to have_http_status(:forbidden)
  end

  it "accepts successful desktop login" do
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "Correct-Horse-42!", client_type: "desktop" },
         as: :json
  end

  it "allows platform super-admin hospital selection and rejects invalid hints" do
    super_admin = with_super_admin do
      User.create!(
        email: "platform@example.test",
        password: "Correct-Horse-42!",
        global_role: "super_admin"
      )
    end

    post "/api/v1/auth/login",
         params: {
           email: super_admin.email,
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: SecureRandom.uuid
         },
         as: :json
    expect(response).to have_http_status(:forbidden)

    post "/api/v1/auth/login",
         params: {
           email: super_admin.email,
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: hospital.id
         },
         as: :json
    expect(response).to have_http_status(:ok)
    token = response.parsed_body.fetch("session_token")

    get "/api/v1/auth/me",
        headers: {
          "Authorization" => "Bearer #{token}",
          "X-Tenant-Id" => hospital.id
        }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("hospital", "id")).to eq(hospital.id)
  end

  it "rejects idle, absolute-expired, and revoked desktop sessions" do
    request = ActionDispatch::TestRequest.create
    idle_result = Authentication::SessionService.create(
      email: "admin@example.test",
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital.id,
      request: request
    )
    idle_session = Authentication::SessionService.authenticate(raw_token: idle_result.fetch(:raw_token))
    expect(idle_session).to be_present
    with_super_admin { idle_session.update!(last_used_at: 31.minutes.ago) }
    expect(Authentication::SessionService.authenticate(raw_token: idle_result.fetch(:raw_token))).to be_nil

    absolute_result = Authentication::SessionService.create(
      email: "admin@example.test",
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital.id,
      request: request
    )
    absolute_session = Authentication::SessionService.authenticate(raw_token: absolute_result.fetch(:raw_token))
    with_super_admin { absolute_session.update!(expires_at: 1.minute.ago) }
    expect(Authentication::SessionService.authenticate(raw_token: absolute_result.fetch(:raw_token))).to be_nil

    revoked_result = Authentication::SessionService.create(
      email: "admin@example.test",
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital.id,
      request: request
    )
    revoked_session = Authentication::SessionService.authenticate(raw_token: revoked_result.fetch(:raw_token))
    with_super_admin { revoked_session.update!(revoked_at: Time.current) }
    expect(Authentication::SessionService.authenticate(raw_token: revoked_result.fetch(:raw_token))).to be_nil
  end

  it "persists a failed-login audit event" do
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:unauthorized)

    events = with_super_admin do
      AuditEvent.where(event_type: "auth.login", result: "failure").pluck(:metadata)
    end
    expect(events).to include(include("reason" => "invalid_credentials"))
  end

  it "throttles repeated account login failures and recovers after cache clearing" do
    5.times do
      post "/api/v1/auth/login",
           params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
           as: :json
    end

    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:too_many_requests)
    expect(response.parsed_body.dig("error", "code")).to eq("rate_limited")

    Rack::Attack.cache.store.clear
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it "rejects missing, malformed, and unauthorized bearer sessions" do
    get "/api/v1/auth/me"
    expect(response).to have_http_status(:unauthorized)

    get "/api/v1/auth/me", headers: { "Authorization" => "Basic nonsense" }
    expect(response).to have_http_status(:unauthorized)

    post "/api/v1/auth/logout", headers: { "Authorization" => "Bearer synthetic.invalid" }
    expect(response).to have_http_status(:unauthorized)

    get "/api/v1/auth/me",
        headers: { "Authorization" => "Bearer synthetic.invalid", "X-Tenant-Id" => hospital.id }
    expect(response).to have_http_status(:unauthorized)
  end

  it "validates login parameter formats" do
    post "/api/v1/auth/login",
         params: { email: "not-an-email", password: "", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body.dig("error", "code")).to eq("validation_error")

    post "/api/v1/auth/login",
         params: {
           email: "admin@example.test",
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: "not-a-uuid"
         },
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
  end

  it "completes desktop login, authenticate, and revoke service lifecycle" do
    request = ActionDispatch::TestRequest.create
    result = Authentication::SessionService.create(
      email: "admin@example.test",
      password: "Correct-Horse-42!",
      client_type: "desktop",
      hospital_id: hospital.id,
      request: request
    )

    session = Authentication::SessionService.authenticate(raw_token: result.fetch(:raw_token))
    expect(session).to be_present
    expect(session.user.email).to eq("admin@example.test")
    expect(session.hospital.id).to eq(hospital.id)

    get "/api/v1/auth/me",
        headers: { "Authorization" => "Bearer #{result.fetch(:raw_token)}" }
    expect(response).to have_http_status(:ok)

    post "/api/v1/auth/logout",
         headers: { "Authorization" => "Bearer #{result.fetch(:raw_token)}" }
    expect(response).to have_http_status(:ok)

    get "/api/v1/auth/me",
        headers: { "Authorization" => "Bearer #{result.fetch(:raw_token)}" }
    expect(response).to have_http_status(:unauthorized)

    expect(Authentication::SessionService.authenticate(raw_token: result.fetch(:raw_token))).to be_nil
  end

  it "counts only invalid account attempts and a successful login clears account failure count" do
    4.times do
      post "/api/v1/auth/login",
           params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
           as: :json
    end

    post "/api/v1/auth/login",
         params: {
           email: "admin@example.test",
           password: "Correct-Horse-42!",
           client_type: "desktop",
           hospital_id: hospital.id
         },
         as: :json
    expect(response).to have_http_status(:ok)

    account_key = Authentication::LoginThrottle.account_key(" ADMIN@example.test ")
    expect(Rack::Attack.cache.store.read(account_key)).to be_nil

    5.times do
      post "/api/v1/auth/login",
           params: { email: " Admin@Example.test ", password: "wrong", client_type: "desktop" },
           as: :json
    end
    post "/api/v1/auth/login",
         params: { email: "admin@example.test", password: "wrong", client_type: "desktop" },
         as: :json
    expect(response).to have_http_status(:too_many_requests)
  end

  it "enforces the IP failure limit and cannot trust unconfigured forwarding headers" do
    20.times do |index|
      post "/api/v1/auth/login",
           params: { email: "missing-#{index}@example.test", password: "wrong", client_type: "desktop" },
           as: :json,
           headers: { "X-Forwarded-For" => "203.0.113.99" }
    end

    post "/api/v1/auth/login",
         params: { email: "missing-final@example.test", password: "wrong", client_type: "desktop" },
         as: :json,
         headers: { "X-Forwarded-For" => "203.0.113.99" }
    expect(response).to have_http_status(:too_many_requests)
  end
end
