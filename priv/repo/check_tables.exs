result = GanttPhoenix.Repo.query!("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name")
IO.puts("Tables in database:")
Enum.each(result.rows, fn [table] -> IO.puts("  - #{table}") end)
