class Hospital < ApplicationRecord
  has_many :hospital_memberships, dependent: :restrict_with_exception
  has_many :roles, dependent: :restrict_with_exception
  has_many :users, through: :hospital_memberships

  enum :status, { active: "active", inactive: "inactive" }, validate: true

  validates :name, presence: true, length: { maximum: 200 }
end
