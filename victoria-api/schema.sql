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

-- Every phone/browser that calls the API (allowed = used the right family key; 0 = wrong-key attempts)
CREATE TABLE IF NOT EXISTS devices (
  device TEXT NOT NULL,      -- random id the page keeps in localStorage ('' if unknown)
  ip TEXT NOT NULL,
  allowed INTEGER NOT NULL,
  ua TEXT, country TEXT, city TEXT,
  first_seen TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen TEXT NOT NULL DEFAULT (datetime('now')),
  hits INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (device, ip, allowed)
);
