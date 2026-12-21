/**
 * Vercel Serverless Entry Point
 *
 * Vercel requires the default export of this file to be a Node.js
 * HTTP handler (i.e. an Express app instance — which implements
 * the (req, res) interface).
 *
 * We call createExpressApp() directly here and pass ensureReady as
 * the onReady hook so the DB connects on demand, reconnects if
 * disconnected, and never permanently caches failed connection promises.
 *
 * We deliberately do NOT import from server.js so app.listen() and
 * setInterval() are never started inside serverless invocations.
 */

import { assertRequiredEnv, env } from "../src/config/env.js";
import { connectDb } from "../src/db/connect.js";
import { createExpressApp } from "../src/app.js";
import { ensureDefaultAdmin } from "../src/seed/ensureDefaultAdmin.js";
import { seedBins } from "../src/seed/seedBins.js";

let seedPromise = null;

async function ensureReady() {
  assertRequiredEnv();
  await connectDb();

  if (!seedPromise) {
    seedPromise = (async () => {
      if (env.seedDefaultAdmin) await ensureDefaultAdmin();
      await seedBins();
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

const app = createExpressApp({ onReady: ensureReady });

export default app;
