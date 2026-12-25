class Facility < ApplicationRecord
  belongs_to :hospital
  has_many :devices, dependent: :restrict_with_exception

  enum :status, { active: "active", inactive: "inactive" }, validate: true

  validates :name, presence: true, length: { maximum: 200 }
end
