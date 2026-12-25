# This file is loaded by the generated `.rspec` file (`--require spec_helper`)
# for every spec run, so it stays lightweight. Rails is loaded separately by
# `rails_helper.rb`, which request/model specs require explicitly.
#
# See https://rubydoc.info/gems/rspec-core/RSpec/Core/Configuration
RSpec.configure do |config|
  # rspec-expectations configuration.
  config.expect_with :rspec do |expectations|
    expectations.include_chain_clauses_in_custom_matcher_descriptions = true
  end

  # Verify that stubbed/mocked methods exist on the real objects.
  config.mock_with :rspec do |mocks|
    mocks.verify_partial_doubles = true
  end

  # Shared-context metadata applies to host group metadata (RSpec 3+ default).
  config.shared_context_metadata_behavior = :apply_to_host_groups

  # Focus-tagged runs: when nothing is tagged with :focus, all examples run.
  config.filter_run_when_matching :focus

  # Persist example status between runs to support --only-failures and
  # --next-failure. The file is gitignored.
  config.example_status_persistence_file_path = "spec/examples.txt"

  # Non-monkey-patched syntax is recommended.
  config.disable_monkey_patching!

  # Use the documentation formatter for single-file runs unless overridden.
  config.default_formatter = "doc" if config.files_to_run.one?

  # Print the slowest examples to surface performance hot spots.
  config.profile_examples = 10

  # Randomized order helps surface order dependencies; reproduce failures with
  # the printed seed value.
  config.order = :random

  # Seed global randomization from the configured seed for reproducibility.
  Kernel.srand config.seed
end
