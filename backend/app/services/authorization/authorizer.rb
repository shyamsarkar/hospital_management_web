module Authorization
  class Authorizer
    def initialize(user:, hospital:)
      @user = user
      @hospital = hospital
    end

    def allowed?(permission)
      return false unless Permissions.valid?(permission)
      return true if @user&.global_role_super_admin?
      return false if @hospital.blank?

      membership = @user.hospital_memberships
                        .includes(:role)
                        .find_by(hospital_id: @hospital.id, status: "active")
      Array(membership&.role&.permissions).include?(permission)
    end

    def require!(permission)
      raise Api::ForbiddenError unless allowed?(permission)
    end

    def allowed_permissions
      return Permissions::ALL if @user&.global_role_super_admin?
      return [] if @hospital.blank?

      membership = @user.hospital_memberships
                        .includes(:role)
                        .find_by(hospital_id: @hospital.id, status: "active")
      Array(membership&.role&.permissions).select { |permission| Permissions.valid?(permission) }
    end
  end
end
