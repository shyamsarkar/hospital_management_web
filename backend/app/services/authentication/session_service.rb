module Authentication
  # rubocop:disable Metrics/AbcSize, Metrics/MethodLength
  # rubocop:disable-next Metrics/ClassLength
  class SessionService
    IDLE_TIMEOUT = 30.minutes
    ABSOLUTE_TIMEOUT = 12.hours

    class InvalidCredentials < StandardError; end

    def self.create(email:, password:, client_type:, hospital_id:, request:)
      normalized_email = LoginThrottle.normalize_email(email)
      # rubocop:disable-next Metrics/BlockLength
      random_super_admin_context do
        user = User.find_by(email: normalized_email)
        raise InvalidCredentials unless user&.authenticate(password)

        membership_hospital = resolve_hospital_in_context(user, hospital_id)
        raw_token = SecureRandom.urlsafe_base64(48)
        now = Time.current
        AuthSession.create!(
          user: user,
          hospital: membership_hospital,
          token_digest: Digest::SHA256.hexdigest(raw_token),
          client_type: client_type,
          ip_address: request.remote_ip,
          user_agent: request.user_agent.to_s.slice(0, 500),
          last_used_at: now,
          expires_at: now + ABSOLUTE_TIMEOUT
        )

        AuditEvent.create!(
          event_type: "auth.login",
          result: "success",
          source: client_type,
          user: user,
          hospital: membership_hospital,
          ip_address: request.remote_ip,
          metadata: {}
        )

        LoginThrottle.clear_success(email: normalized_email)
        { raw_token: raw_token, session_user: user, hospital: membership_hospital }
      end
    rescue InvalidCredentials
      LoginThrottle.record_failure(email: normalized_email, ip: request.ip)
      random_super_admin_context do
        AuditEvent.create!(
          event_type: "auth.login",
          result: "failure",
          source: client_type,
          ip_address: request.remote_ip,
          metadata: { reason: "invalid_credentials" }
        )
      end
      raise
      # rubocop:enable Metrics/AbcSize, Metrics/MethodLength
    end

    # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
    def self.authenticate(raw_token:)
      return nil if raw_token.blank?

      digest = Digest::SHA256.hexdigest(raw_token)
      now = Time.current
      random_super_admin_context do
        candidate = AuthSession.includes(:user, :hospital).find_by(token_digest: digest)

        next nil if candidate.nil?

        candidate.reload
        next nil unless candidate.active?
        next nil if candidate.last_used_at < now - IDLE_TIMEOUT

        candidate.update!(last_used_at: now)
        candidate.user = User.find(candidate.user_id)
        candidate.hospital = Hospital.find(candidate.hospital_id) if candidate.hospital_id.present?
        candidate
      end
    end

    def self.revoke(session:, request:)
      random_super_admin_context do
        locked_session = AuthSession.lock.find(session.id)
        next locked_session if locked_session.revoked_at.present?

        locked_session.update!(revoked_at: Time.current)
        record_logout_audit!(locked_session, request)
        locked_session
      end
    end

    def self.record_logout_audit!(session, request)
      AuditEvent.create!(
        event_type: "auth.logout",
        result: "success",
        source: session.client_type,
        user_id: session.user_id,
        hospital_id: session.hospital_id,
        ip_address: request.remote_ip,
        metadata: {}
      )
    end
    private_class_method :record_logout_audit!

    def self.random_super_admin_context
      Tenancy::HospitalContext.with_super_admin(user_id: SecureRandom.uuid) do
        block_given? ? yield : nil
      end
    end

    def self.resolve_hospital_in_context(user, requested_hospital_id)
      return resolve_super_admin_hospital(requested_hospital_id) if user.global_role_super_admin?

      memberships = active_memberships_for(user)
      if requested_hospital_id.present?
        membership = memberships.find { |item| item.hospital_id == requested_hospital_id }
        raise Api::ForbiddenError if membership.nil?

        return Hospital.find_by!(id: membership.hospital_id, status: "active")
      end

      memberships.one? ? Hospital.find_by!(id: memberships.first.hospital_id, status: "active") : nil
    end

    def self.resolve_super_admin_hospital(requested_hospital_id)
      return nil if requested_hospital_id.blank?

      hospital = Hospital.find_by(id: requested_hospital_id)
      raise Api::ForbiddenError unless hospital&.active?

      hospital
    end
    private_class_method :resolve_super_admin_hospital

    def self.active_memberships_for(user)
      user.hospital_memberships
          .active
          .joins(:hospital)
          .where(hospitals: { status: "active" })
          .to_a
    end
    private_class_method :active_memberships_for
  end
end
