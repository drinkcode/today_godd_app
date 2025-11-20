result = GanttPhoenix.Repo.query!("SELECT version FROM schema_migrations ORDER BY version")
IO.puts("Current migrations in DB:")
Enum.each(result.rows, fn [version] -> IO.puts("  - #{version}") end)
