import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type RequestHandler } from "express";
import helmetImport from "helmet";
import morgan from "morgan";

// helmet's declaration resolves inconsistently depending on the environment's
// module resolution (works locally, fails Vercel's isolated function
// type-check with "has no call signatures"). Cast through unknown to sidestep
// the resolution mismatch rather than fight it.
const helmet = helmetImport as unknown as (
  options?: Record<string, unknown>,
) => RequestHandler;

import type { Auth } from "./lib/auth.js";
import { env } from "./lib/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createAnalyticsRouter } from "./routes/analytics.js";
import { createCampaignsRouter } from "./routes/campaigns.js";
import { createContributionsRouter } from "./routes/contributions.js";
import { healthRouter } from "./routes/health.js";

export function createApp(auth: Auth) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

  // Better Auth reads the raw request body itself, so its handler must be
  // mounted before express.json() consumes the stream.
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({ success: true, message: "CrowdfundX API is running" });
  });

  app.use("/health", healthRouter);
  app.use("/campaigns", createCampaignsRouter(auth));
  app.use("/contributions", createContributionsRouter(auth));
  app.use("/analytics", createAnalyticsRouter(auth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
