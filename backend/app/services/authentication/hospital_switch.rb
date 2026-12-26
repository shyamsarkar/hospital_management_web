module Authentication
  # Atomically updates an authenticated session's selected hospital context
  # without rotating tokens, extending expiry, or requiring reauthentication.
  class HospitalSwitch
    Result = Struct.new(:session, :hospital, :switched, keyword_init: true)

    def self.call(session:, user:, hospital_id:, request:)
      new(session: session, user: user, hospital_id: hospital_id, request: request).call
    end

    def initialize(session:, user:, hospital_id:, request:)
      @session = session
      @user = user
      @hospital_id = hospital_id
      @request = request
    end

    def call
      Tenancy::HospitalContext.with_super_admin(user_id: @user.id) do
        locked = lock_active_session!
        actor = User.find(locked.user_id)
        raise Api::UnauthorizedError unless actor.id == @user.id

        target = resolve_target_hospital!(actor)
        next Result.new(session: locked, hospital: target, switched: false) if locked.hospital_id == target&.id

        perform_switch!(locked, actor, target)
      end
    end

    private

    def lock_active_session!
      locked = AuthSession.lock.find(@session.id)
      now = Time.current
      raise Api::UnauthorizedError if !locked.active? || locked.last_used_at < now - SessionService::IDLE_TIMEOUT

      locked
    end

    def resolve_target_hospital!(actor)
      return ensure_super_admin_for_global!(actor) if @hospital_id.nil?

      hospital = Hospital.find_by(id: @hospital_id)
      raise Api::ForbiddenError unless hospital&.active?

      ensure_active_membership!(actor, hospital) unless actor.global_role_super_admin?

      hospital
    end

    def ensure_super_admin_for_global!(actor)
      raise Api::ForbiddenError unless actor.global_role_super_admin?

      nil
    end

    def ensure_active_membership!(actor, hospital)
      raise Api::ForbiddenError unless actor.hospital_memberships.active.exists?(hospital_id: hospital.id)
    end

    def perform_switch!(locked, actor, target)
      previous_hospital_id = locked.hospital_id
      new_hospital_id = target&.id
      locked.update!(hospital_id: new_hospital_id, last_used_at: Time.current)
      record_switch_audit!(locked, actor, previous_hospital_id, new_hospital_id)
      Result.new(session: locked, hospital: target, switched: true)
    end

    def record_switch_audit!(session, actor, previous_hospital_id, new_hospital_id)
      AuditEvent.create!(
        event_type: "auth.hospital_switched",
        result: "success",
        source: session.client_type,
        user_id: actor.id,
        hospital_id: new_hospital_id || previous_hospital_id,
        ip_address: @request.remote_ip,
        metadata: { from_hospital_id: previous_hospital_id, to_hospital_id: new_hospital_id }
      )
    end
  end
end
