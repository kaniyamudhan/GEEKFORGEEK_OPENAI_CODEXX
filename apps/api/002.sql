CREATE TABLE IF NOT EXISTS site_entries(
 id TEXT PRIMARY KEY, project TEXT NOT NULL, revision INTEGER NOT NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP, day TEXT NOT NULL, kind TEXT NOT NULL,
 label TEXT NOT NULL, note TEXT NOT NULL, quantity TEXT NOT NULL, amount INTEGER NOT NULL,
 FOREIGN KEY(project,revision) REFERENCES revisions(project,revision) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS entries_by_day ON site_entries(project,day);
PRAGMA user_version=2;
