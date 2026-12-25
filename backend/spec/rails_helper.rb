# This file is copied to spec/ when you run 'rails generate rspec:install'
require "spec_helper"
ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
# Prevent database truncation if the environment is production
abort("The Rails environment is running in production mode!") if Rails.env.production?
require "rspec/rails"

# Disable ActiveRecord fixture/transaction support after rspec-rails defines
# these settings but before any example groups load. This milestone has no
# table-backed examples; the suite must stay runnable on machines without a
# reachable PostgreSQL server (fixture setup would otherwise pin a database
# connection for every example and fail them all).
# Re-enable these flags when model/database-backed specs are introduced.
RSpec.configure do |config|
  config.use_active_record = false
  config.use_transactional_fixtures = false
end

# rspec-rails registers ActiveRecord::TestFixtures into example groups while
# `require 'rspec/rails'` runs, so flipping `use_active_record` afterwards
# cannot unregister those hooks. Prepend this shim so fixture setup becomes a
# no-op while ActiveRecord spec support is disabled; restoring model specs only
# requires re-enabling the flags above (the shim then defers to `super`).
module SkipFixturesWithoutActiveRecord
  def setup_fixtures(*)
    return if active_record_spec_support_disabled?

    super
  end

  def teardown_fixtures(*)
    return if active_record_spec_support_disabled?

    super
  end

  private

  def active_record_spec_support_disabled?
    RSpec.configuration.respond_to?(:use_active_record?) &&
      !RSpec.configuration.use_active_record?
  end
end
ActiveSupport.on_load(:active_record_fixtures) { prepend SkipFixturesWithoutActiveRecord }
# Add additional requires below this line. Rails is not loaded until this point!

# Requires supporting ruby files with custom matchers and macros, etc, in
# spec/support/ and its subdirectories. Files matching `spec/**/*_spec.rb` are
# run as spec files by default. This means that files in spec/support that end
# in _spec.rb will both be required and run as specs, causing the specs to be
# run twice. It is recommended that you do not name files matching this glob to
# end with _spec.rb. You can configure this pattern with the --pattern
# option on the command line or in ~/.rspec, .rspec or `.rspec-local`.
#
# The following line is provided for convenience purposes. It has the downside
# of increasing the boot-up time by auto-requiring all files in the support
# directory. Alternatively, in the individual `*_spec.rb` files, manually
# require only the support files necessary.
#
# Rails.root.glob('spec/support/**/*.rb').sort_by(&:to_s).each { |f| require f }

# Ensures that the test database schema matches the current schema file.
# If there are pending migrations it will invoke `db:test:prepare` to
# recreate the test database by loading the schema.
# When PostgreSQL is not reachable locally, schema maintenance is skipped
# with a note instead of aborting; request specs still run and the health
# endpoint exercises the real connection-failure path.
begin
  ActiveRecord::Migration.maintain_test_schema!
rescue ActiveRecord::PendingMigrationError => e
  abort e.to_s.strip
rescue ActiveRecord::ActiveRecordError, PG::Error => e
  puts "NOTE: PostgreSQL unavailable (#{e.class.name}); test-schema maintenance skipped."
end
RSpec.configure(&:filter_rails_from_backtrace!)

# Table-backed examples are retained for the tenancy milestone, but this
# repository cannot currently require PostgreSQL to be running for every unit
# and request spec. They run automatically as soon as a test database exists.
module DatabaseSupport
  def self.available?
    ApplicationRecord.connection.execute("SELECT 1")
    true
  rescue ActiveRecord::ActiveRecordError, PG::Error
    false
  end
end

RSpec.configure do |config|
  config.before(:each, :database) do
    skip "PostgreSQL is unavailable for this database-backed example" unless DatabaseSupport.available?
  end
end
