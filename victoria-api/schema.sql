-- ponytail: one table for every log type (bp, dose, visit, ...); fields live in JSON `data`.
-- Split into real tables if you ever need SQL reports per field.
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient TEXT NOT NULL DEFAULT 'victoria',
  type TEXT NOT NULL,
  at TEXT NOT NULL,          -- ISO local date-time of the event
  data TEXT NOT NULL,        -- JSON
  created TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS entries_type_at ON entries (patient, type, at DESC);
