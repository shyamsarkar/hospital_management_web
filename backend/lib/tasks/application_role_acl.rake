Rake::Task["db:schema:dump"].enhance do
  structure_file = Rails.root.join("db/structure.sql")

  File.open(structure_file, "a") do |file|
    file.puts
    file.puts "GRANT USAGE ON SCHEMA public TO hms_api;"
    file.puts "GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals, users, roles, hospital_memberships TO hms_api;"
    file.puts "GRANT SELECT, INSERT, UPDATE ON facilities, devices TO hms_api;"
    file.puts "GRANT SELECT ON ar_internal_metadata, schema_migrations TO hms_api;"
  end
end
