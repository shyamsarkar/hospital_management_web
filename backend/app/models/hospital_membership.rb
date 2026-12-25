class HospitalMembership < ApplicationRecord
  belongs_to :hospital
  belongs_to :user
  belongs_to :role

  enum :status, { active: "active", inactive: "inactive" }, validate: true

  validates :user_id, uniqueness: { scope: :hospital_id }
  validate :role_belongs_to_hospital

  private

  def role_belongs_to_hospital
    return if role.blank? || hospital_id.blank? || role.hospital_id == hospital_id

    errors.add(:role, "must belong to the membership hospital")
  end
end
