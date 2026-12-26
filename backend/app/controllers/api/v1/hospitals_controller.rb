module Api
  module V1
    class HospitalsController < BaseController
      before_action :authenticate_request!

      def index
        hospitals = if @current_user.global_role_super_admin?
                      super_admin_hospitals
                    else
                      member_hospitals
                    end

        render json: { hospitals: hospitals }
      end

      private

      def super_admin_hospitals
        Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
          Hospital.order(:name, :id).map do |hospital|
            {
              id: hospital.id,
              name: hospital.name,
              status: hospital.status,
              selectable: hospital.active?
            }
          end
        end
      end

      # Uses a narrow, read-only super-admin lookup solely to read the
      # authenticated user's own active hospital and role display metadata,
      # because a single-hospital RLS context would hide the user's other
      # hospitals. Never trusts query parameters or X-Tenant-Id.
      def member_hospitals
        Tenancy::HospitalContext.with_super_admin(user_id: @current_user.id) do
          @current_user.hospital_memberships
                       .active
                       .joins(:hospital, :role)
                       .where(hospitals: { status: "active" })
                       .includes(:hospital, :role)
                       .order("hospitals.name ASC, hospitals.id ASC")
                       .map { |membership| serialize_member_hospital(membership) }
        end
      end

      def serialize_member_hospital(membership)
        hospital = membership.hospital
        role = membership.role
        {
          id: hospital.id,
          name: hospital.name,
          status: hospital.status,
          selectable: true,
          membership_status: membership.status,
          role: { id: role.id, code: role.code, name: role.name }
        }
      end
    end
  end
end
