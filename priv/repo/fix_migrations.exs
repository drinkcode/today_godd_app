GanttPhoenix.Repo.query!("INSERT INTO schema_migrations (version, inserted_at) VALUES ('20251103141638', NOW()), ('20251111140044', NOW())")
IO.puts("Missing migration records added")
