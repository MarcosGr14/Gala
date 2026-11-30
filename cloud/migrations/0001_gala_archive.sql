CREATE TABLE gala_archive_revisions (
  revision INTEGER PRIMARY KEY CHECK (revision > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  manifest TEXT NOT NULL CHECK (json_valid(manifest))
);

CREATE TABLE gala_archive_blobs (
  digest TEXT PRIMARY KEY,
  payload TEXT NOT NULL
) WITHOUT ROWID;
