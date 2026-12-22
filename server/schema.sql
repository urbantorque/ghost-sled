-- The service's two tables (store.ts d1Store). No name, address or account is kept in either.
CREATE TABLE IF NOT EXISTS runs (code TEXT PRIMARY KEY, record TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS daily (day TEXT NOT NULL, rider TEXT NOT NULL, number INTEGER NOT NULL, ticks INTEGER NOT NULL, record TEXT NOT NULL, PRIMARY KEY (day, rider));
CREATE INDEX IF NOT EXISTS daily_ticks ON daily (day, ticks);
