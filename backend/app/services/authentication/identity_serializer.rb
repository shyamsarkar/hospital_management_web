module Authentication
  # Builds the central identity response for login and /api/v1/auth/me.
  #
  # Membership metadata is read inside a narrow, read-only super-admin lookup
  # context because a multi-hospital user's hospital and role records span
  # multiple hospitals that a single-hospital RLS context would hide (causing
  # nil associations or empty lists). That context ends immediately before
  # selected-hospital permissions are evaluated inside the selected hospital's
  # own RLS context. No client-supplied data is trusted by this serializer.
  class IdentitySerializer
    def self.call(user:, hospital:, session_token: nil)
      new(user: user, hospital: hospital, session_token: session_token).as_json
    end

    def initialize(user:, hospital:, session_token: nil)
      @user = user
      @hospital = hospital
      @session_token = session_token
    end

    def as_json
      payload = {
        user: { id: @user.id, email: @user.email, global_role: @user.global_role },
        hospital: serialized_hospital,
        memberships: serialized_memberships,
        permissions: selected_hospital_permissions,
        global_permissions: global_permissions
      }
      payload[:session_token] = @session_token if @session_token
      payload
    end

    private

    def serialized_hospital
      return nil if @hospital.blank?

      { id: @hospital.id, name: @hospital.name, status: @hospital.status }
    end

    def serialized_memberships
      return [] if @user.global_role_super_admin?

      Tenancy::HospitalContext.with_super_admin(user_id: @user.id) do
        @user.hospital_memberships
             .active
             .joins(:hospital, :role)
             .where(hospitals: { status: "active" })
             .includes(:hospital, :role)
             .order("hospitals.name ASC, hospitals.id ASC")
             .map { |membership| serialize_membership(membership) }
      end
    end

    def serialize_membership(membership)
      hospital = membership.hospital
      role = membership.role
      {
        hospital: { id: hospital.id, name: hospital.name, status: hospital.status },
        role: { id: role.id, code: role.code, name: role.name },
        status: membership.status,
        permissions: valid_permissions(role.permissions)
      }
    end

    def selected_hospital_permissions
      return [] if @hospital.blank?
      return Authorization::Permissions::ALL if @user.global_role_super_admin?

      Tenancy::HospitalContext.with(hospital_id: @hospital.id, user_id: @user.id) do
        return [] unless Hospital.exists?(id: @hospital.id, status: "active")

        Authorization::Authorizer.new(user: @user, hospital: @hospital).allowed_permissions
      end
    end

    def global_permissions
      @user.global_role_super_admin? ? Authorization::Permissions::ALL : []
    end

    def valid_permissions(raw_permissions)
      Array(raw_permissions).select { |permission| Authorization::Permissions.valid?(permission) }
    end
  end
end
