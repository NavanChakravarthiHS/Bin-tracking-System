import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { adminRouter } from "./routes/admin.js";
import { adminBinsRouter } from "./routes/adminBins.js";
import { adminCollectorsRouter } from "./routes/adminCollectors.js";
import { adminCollectionsRouter } from "./routes/adminCollections.js";
import { adminAlertsRouter } from "./routes/adminAlerts.js";
import { adminPerformanceRouter } from "./routes/adminPerformance.js";
import { collectorRouter } from "./routes/collector.js";
import { iotRouter } from "./routes/iot.js";
import { syncAllBins } from "./services/blynkService.js";
import { runAlertMonitorCycle } from "./services/alertMonitorService.js";

function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "");
}

function getRequestOrigin(req) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
    .split(",")[0]
    .trim();
  if (!host) return "";
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https")
    .split(",")[0]
    .trim();
  return normalizeOrigin(`${proto}://${host}`);
}

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) return true;
  if (req && normalized === getRequestOrigin(req)) return true;
  if (env.frontendOrigins.includes("*")) return true;
  return env.frontendOrigins.includes(normalized);
}

export function createExpressApp({ onReady } = {}) {
  const app = express();

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (isAllowedOrigin(origin, req)) {
        return callback(null, { origin: true });
      }
      return callback(new Error("Not allowed by CORS"));
    })
  );
  app.use(express.json());

  app.get("/health", async (_req, res) => {
    if (!onReady) return res.json({ ok: true });
    try {
      await onReady();
      return res.json({ ok: true, db: "connected" });
    } catch (err) {
      console.error("Health check readiness error:", err?.message || err);
      return res.status(503).json({
        ok: false,
        db: "unavailable",
        message: "Database connection failed",
      });
    }
  });

  if (onReady) {
    app.use(async (_req, _res, next) => {
      try {
        await onReady();
        next();
      } catch (err) {
        next(err);
      }
    });
  }

  app.get("/internal/sync-sensors", async (req, res) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const isVercelCron = Boolean(req.headers["x-vercel-cron"]);

    if (env.cronSecret) {
      if (token !== env.cronSecret) {
        return res.status(401).json({ message: "Unauthorized" });
      }
    } else if (env.isVercel && !isVercelCron) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await syncAllBins();
    await runAlertMonitorCycle();
    return res.json({ ok: true, syncedAt: new Date().toISOString() });
  });

  app.use("/admin", adminRouter);
  app.use("/admin", adminBinsRouter);
  app.use("/admin", adminCollectorsRouter);
  app.use("/admin", adminCollectionsRouter);
  app.use("/admin", adminAlertsRouter);
  app.use("/admin", adminPerformanceRouter);
  app.use("/collector", collectorRouter);
  app.use("/iot", iotRouter);

  app.use((err, _req, res, _next) => {
    if (err && err.message === "Not allowed by CORS") {
      return res.status(403).json({ message: "CORS: origin not allowed" });
    }
    console.error("Unhandled API error:", err?.message || err);
    const isDbOrEnvError =
      /missing required env|mongodb|querysrv|enotfound|econnrefused|server selection|buffering timed out/i.test(
        String(err?.message || "")
      );
    return res.status(isDbOrEnvError ? 503 : 500).json({
      message: isDbOrEnvError
        ? "Database service unavailable. Please check backend configuration."
        : "Internal server error",
    });
  });

  return app;
}
