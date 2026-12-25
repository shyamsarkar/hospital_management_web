# Reports whether the primary PostgreSQL connection is usable.
#
# The check executes "SELECT 1" on the primary connection and measures the
# monotonic round-trip latency. Any connection or PostgreSQL failure is
# converted into a disconnected result so the health endpoint can degrade to
# HTTP 503 instead of raising. Exception details are logged server-side only
# and are never included in API responses.
module Health
  class DbCheck
    Result = Struct.new(:connected, :latency_ms, keyword_init: true) do
      def connected?
        connected
      end
    end

    def self.call
      new.call
    end

    def call
      started_at = Process.clock_gettime(Process::CLOCK_MONOTONIC)
      ApplicationRecord.connection.execute("SELECT 1")
      Result.new(connected: true, latency_ms: elapsed_ms(started_at))
    rescue ActiveRecord::ActiveRecordError, PG::Error => e
      Rails.logger.warn("[health] Database check failed: #{e.class.name}")
      Result.new(connected: false, latency_ms: nil)
    end

    private

    def elapsed_ms(started_at)
      ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - started_at) * 1000).round(2)
    end
  end
end
