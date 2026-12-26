Rake::Task["db:schema:dump"].enhance do
  structure_file = Rails.root.join("db/structure.sql")

  File.open(structure_file, "a") do |file|
    file.puts
    file.puts "GRANT USAGE ON SCHEMA public TO mh_api;"
    file.puts "GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO mh_api;"
    file.puts "GRANT SELECT, INSERT, UPDATE, DELETE ON auth_sessions TO mh_api;"
    file.puts "GRANT SELECT, INSERT ON audit_events TO mh_api;"
    file.puts "GRANT SELECT, INSERT, UPDATE ON facilities, devices TO mh_api;"
    file.puts "GRANT SELECT ON ar_internal_metadata, schema_migrations TO mh_api;"
  end
end
