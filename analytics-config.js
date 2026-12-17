/* Public analytics endpoint only. Keep all admin credentials out of GitHub.
   Counts are aggregate and no cookies or visitor IDs are used.
   The Cloudflare Worker stores no IP addresses. */
window.JB_ANALYTICS_CONFIG = Object.freeze({
  endpoint: "https://jonas-portfolio-analytics.jonas-bader-analytics.workers.dev/collect"
});
