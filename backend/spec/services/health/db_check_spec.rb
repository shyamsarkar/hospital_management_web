require "rails_helper"

RSpec.describe Health::DbCheck, type: :service do
  describe ".call" do
    it "reports a connected result with non-negative latency when SELECT 1 succeeds" do
      connection = instance_double(ActiveRecord::ConnectionAdapters::AbstractAdapter)
      allow(ApplicationRecord).to receive(:connection).and_return(connection)
      allow(connection).to receive(:execute).with("SELECT 1")

      result = described_class.call

      expect(result.connected?).to be(true)
      expect(result.latency_ms).to be >= 0
    end

    it "reports a disconnected result when the connection cannot be established" do
      allow(ApplicationRecord).to receive(:connection)
        .and_raise(ActiveRecord::ConnectionNotEstablished.new("connection refused"))

      result = described_class.call

      expect(result.connected?).to be(false)
      expect(result.latency_ms).to be_nil
    end

    it "reports a disconnected result when PostgreSQL raises a native error" do
      allow(ApplicationRecord).to receive(:connection)
        .and_raise(PG::ConnectionBad.new("connection refused"))

      result = described_class.call

      expect(result.connected?).to be(false)
    end
  end
end
