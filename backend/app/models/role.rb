class Role < ApplicationRecord
  belongs_to :hospital
  has_many :hospital_memberships, dependent: :restrict_with_exception

  validates :code,
            presence: true,
            length: { maximum: 100 },
            format: { with: /\A[a-z][a-z0-9_]*\z/ }
  validates :name, presence: true, length: { maximum: 100 }
end
