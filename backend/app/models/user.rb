class User < ApplicationRecord
  has_secure_password validations: false

  has_many :hospital_memberships, dependent: :restrict_with_exception
  has_many :hospitals, through: :hospital_memberships

  enum :global_role,
       { none: "none", super_admin: "super_admin" },
       prefix: true,
       validate: true

  before_validation :normalize_email

  validates :email,
            presence: true,
            length: { maximum: 320 },
            format: { with: URI::MailTo::EMAIL_REGEXP }

  private

  def normalize_email
    self.email = email.strip.downcase if email.present?
  end
end
