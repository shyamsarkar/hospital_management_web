# Development setup

## Prerequisites

- Ruby 4.0.1 (see `.ruby-version`; managed here via asdf).
- Bundler 4.0.6.
- PostgreSQL client 16.x, plus a reachable PostgreSQL server for database work.
- Bundled gems: `bundle install` (rails 8.1.4, pg 1.7.1, puma, rack-cors, rspec-rails 8.1.1, rubocop 1.93.0, rubocop-rails, dotenv-rails).

## Environment

```bash
cp .env.example .env
# edit HMS_API_DB_* values for your local PostgreSQL server
```

Never commit `.env`. Production should use `DATABASE_URL` or managed secrets instead.

## Database workflow

```bash
bin/rails db:create            # create development/test databases (needs reachable server)
bin/rails db:prepare           # create and load/migrate as needed
bin/rails db:migrate           # apply new migrations (none exist yet)
bin/rails db:rollback STEP=1   # revert the latest migration
```

Without a reachable server these commands fail with a connection error; that is expected on machines that only run the lint/test suite.

## Running the API

```bash
bin/rails server               # http://localhost:3000
curl -i http://localhost:3000/api/v1/health
```

`database.status: "connected"` with HTTP 200 proves real connectivity; anything else means the server or database is not reachable.

## Quality commands

```bash
bundle exec rspec               # full suite (database-backed examples run once PostgreSQL is available)
bundle exec rubocop             # style + Rails cops, configured in .rubocop.yml
```

The suite is designed to run without a reachable PostgreSQL server:

- `spec/rails_helper.rb` skips test-schema maintenance with a console note when the server is unreachable.
- ActiveRecord fixture/transaction support is disabled until model specs exist; a documented shim neutralizes rspec-rails fixture setup/teardown while disabled.
- The health request spec asserts the connected payload via stubs, the disconnected payload (HTTP 503) through the real failed connection, and that responses never contain credentials or `postgres://` URLs.

## Repository boundaries

- `../frontend` — React admin portal inside this same monorepo (shared Git history; keep commits scoped to one side per task).
- Desktop Tauri application — clinical system of record; no transport is wired yet.
