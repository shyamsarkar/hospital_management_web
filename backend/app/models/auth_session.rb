class AuthSession < ApplicationRecord
  belongs_to :user
  belongs_to :hospital, optional: true

  enum :client_type, { web: "web", desktop: "desktop" }, validate: true

  validates :token_digest, :last_used_at, :expires_at, presence: true

  scope :active, -> { where(revoked_at: nil).where("expires_at > ?", Time.current) }

  def active?
    revoked_at.nil? && expires_at > Time.current
  end
end
