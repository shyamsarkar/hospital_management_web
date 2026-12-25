class AuditEvent < ApplicationRecord
  belongs_to :user, optional: true
  belongs_to :hospital, optional: true

  enum :result, { success: "success", failure: "failure" }, validate: true

  validates :event_type, :source, presence: true
end
