class Role < ApplicationRecord
  belongs_to :hospital
  has_many :hospital_memberships, dependent: :restrict_with_exception

  validate :permissions_are_known

  validates :code,
            presence: true,
            length: { maximum: 100 },
            format: { with: /\A[a-z][a-z0-9_]*\z/ }
  validates :name, presence: true, length: { maximum: 100 }

  private

  def permissions_are_known
    Array(permissions).each do |permission|
      unless Authorization::Permissions.valid?(permission)
        errors.add(:permissions, "contains unknown permission #{permission}")
      end
    end
  end
end
