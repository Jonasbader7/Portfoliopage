-- Aggregated, identifier-free analytics (hourly counters, no raw IP or per-visitor IDs).
CREATE TABLE IF NOT EXISTS analytics_hourly (
  hour TEXT NOT NULL,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  detail TEXT NOT NULL,
  source TEXT NOT NULL,
  device TEXT NOT NULL,
  browser TEXT NOT NULL,
  country TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (hour,site,event,detail,source,device,browser,country,region,city)
);
CREATE INDEX IF NOT EXISTS idx_analytics_hour ON analytics_hourly(hour);
-- The former security log with full IP addresses was removed on 17.12.2026.
-- Running this file again deletes its table; the worker no longer writes to it.
DROP TABLE IF EXISTS security_access;
