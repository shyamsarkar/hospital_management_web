require "rails_helper"

RSpec.describe Tenancy::HospitalContext, type: :service do
  let(:hospital_id) { "11111111-1111-4111-8111-111111111111" }
  let(:user_id) { "22222222-2222-4222-8222-222222222222" }

  it "rejects malformed hospital context before opening a transaction" do
    expect do
      described_class.with(hospital_id: "not-a-uuid") { nil }
    end.to raise_error(described_class::InvalidContext, "hospital_id must be a UUID")
  end

  it "sets only transaction-local server context" do
    connection = instance_double(ActiveRecord::ConnectionAdapters::AbstractAdapter, transaction_open?: false)
    allow(ApplicationRecord).to receive(:connection).and_return(connection)
    allow(ApplicationRecord).to receive(:transaction).and_yield
    allow(connection).to receive(:quote) { |value| "'#{value}'" }
    allow(connection).to receive(:select_value)

    described_class.with(hospital_id: hospital_id, user_id: user_id) { :inside_context }

    expect(connection).to have_received(:select_value).with(
      "SELECT set_config('app.current_hospital_id', '#{hospital_id}', true)"
    )
    expect(connection).to have_received(:select_value).with(
      "SELECT set_config('app.is_platform_super_admin', 'false', true)"
    ).twice
    expect(connection).to have_received(:select_value).with(
      "SELECT set_config('app.current_hospital_id', '', true)"
    )
  end

  it "requires an explicit user id for global super-admin context" do
    expect do
      described_class.with_super_admin(user_id: nil) { nil }
    end.to raise_error(described_class::InvalidContext, "user_id must be a UUID")
  end

  it "supports a user-only context while the server derives a hospital selection" do
    connection = instance_double(ActiveRecord::ConnectionAdapters::AbstractAdapter, transaction_open?: false)
    allow(ApplicationRecord).to receive(:connection).and_return(connection)
    allow(ApplicationRecord).to receive(:transaction).and_yield
    allow(connection).to receive(:quote) { |value| "'#{value}'" }
    allow(connection).to receive(:select_value)

    described_class.with_user(user_id: user_id) { :memberships_only }

    expect(connection).to have_received(:select_value).with(
      "SELECT set_config('app.current_hospital_id', '', true)"
    ).twice
    expect(connection).to have_received(:select_value).with(
      "SELECT set_config('app.current_user_id', '#{user_id}', true)"
    )
  end
end
