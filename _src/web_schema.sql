-- cabana28.com visit + tap counter (D1 "cabana28-web"). No cookies, no IPs stored.
CREATE TABLE IF NOT EXISTS events (
  ts INTEGER NOT NULL,          -- unix ms
  day TEXT NOT NULL,            -- YYYY-MM-DD, Fort Lauderdale time
  host TEXT NOT NULL,           -- cabana28.com or preview host
  path TEXT NOT NULL,           -- /, /menu, /links ...
  type TEXT NOT NULL,           -- pv (page view) | tap (outbound button)
  target TEXT,                  -- tap only: pickup, doordash, uber, call, directions, instagram, catering
  src TEXT NOT NULL,            -- instagram, google, facebook, tiktok, direct, other
  device TEXT NOT NULL,         -- phone, tablet, desktop
  vid TEXT NOT NULL             -- daily anonymous visitor hash (salt rotates every day, old salts deleted)
);
CREATE INDEX IF NOT EXISTS ev_day ON events(host, day);
CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
