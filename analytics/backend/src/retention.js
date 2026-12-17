// Daily cleanup (cron in wrangler.jsonc): counters older than 180 days, and every row left in the
// former IP log. Kept outside worker.js, whose named exports Cloudflare would treat as entry points.
// Separate statements, so a missing security_access table (new installation) cannot stop the first.
export const RETENTION_DAYS = 180;
export async function purge(db, now = Date.now()) {
  const cutoff = new Date(now - RETENTION_DAYS * 86400000).toISOString();
  await db.prepare("DELETE FROM analytics_hourly WHERE hour < ?").bind(cutoff).run();
  try { await db.prepare("DELETE FROM security_access").bind().run(); } catch (_) { /* table already gone */ }
}
