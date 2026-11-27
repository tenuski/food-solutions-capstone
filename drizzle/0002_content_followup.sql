CREATE TABLE IF NOT EXISTS site_content (
  id TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  revision TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS request_reviews (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES requests(id),
  reviewer TEXT NOT NULL,
  outcome TEXT NOT NULL,
  note TEXT NOT NULL,
  revision TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS request_events (
  id TEXT PRIMARY KEY NOT NULL,
  request_id TEXT NOT NULL REFERENCES requests(id),
  kind TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS request_events_request_date ON request_events(request_id,created_at);
