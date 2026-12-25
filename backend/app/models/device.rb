class Device < ApplicationRecord
  UUID_PATTERN = /\A[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i

  belongs_to :hospital
  belongs_to :facility, optional: true

  enum :status,
       { pending_activation: "pending_activation", active: "active", revoked: "revoked" },
       validate: true

  before_validation :normalize_metadata

  validates :client_device_id, presence: true, format: { with: UUID_PATTERN }
  validates :label, presence: true, length: { maximum: 120 }
  validates :platform, presence: true, length: { maximum: 50 }
  validates :application_version, presence: true, length: { maximum: 80 }
  validates :device_epoch, numericality: { only_integer: true, greater_than: 0 }

  validate :facility_belongs_to_hospital

  private

  def normalize_metadata
    self.label = label.strip if label.is_a?(String)
    self.platform = platform.strip.downcase if platform.is_a?(String)
    self.application_version = application_version.strip if application_version.is_a?(String)
  end

  def facility_belongs_to_hospital
    return if facility.blank? || facility.hospital_id == hospital_id

    errors.add(:facility, "must belong to the device hospital")
  end
end
