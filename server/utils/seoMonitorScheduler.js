const { runLiveSeoAudit } = require("../services/seoMonitoring.service");

const enabled = process.env.SEO_MONITOR_ENABLED === "true";
const intervalMs = Number(process.env.SEO_MONITOR_INTERVAL_MS || 21600000);

let timer = null;

async function runSeoMonitorNow() {
  return runLiveSeoAudit({
    baseUrl: process.env.SEO_AUDIT_BASE_URL,
    paths: process.env.SEO_MONITOR_PATHS
      ? process.env.SEO_MONITOR_PATHS.split(",").map((routePath) => routePath.trim()).filter(Boolean)
      : undefined,
    timeoutMs: process.env.SEO_AUDIT_TIMEOUT_MS,
  });
}

function startSeoMonitor() {
  if (!enabled || timer) return timer;

  timer = setInterval(async () => {
    try {
      const result = await runSeoMonitorNow();
      console.log(`SEO monitor complete (${result.status}, failures: ${result.failureCount})`);
    } catch (error) {
      console.error("SEO monitor failed:", error.message);
    }
  }, intervalMs);

  timer.unref?.();
  console.log(`SEO monitor scheduled every ${intervalMs}ms.`);
  return timer;
}

function stopSeoMonitor() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = {
  SEO_MONITOR_ENABLED: enabled,
  SEO_MONITOR_INTERVAL_MS: intervalMs,
  runSeoMonitorNow,
  startSeoMonitor,
  stopSeoMonitor,
};
