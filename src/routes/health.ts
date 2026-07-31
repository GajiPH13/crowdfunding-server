import { Router } from "express";

import { env } from "../lib/env.js";
import { getDb } from "../lib/db.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.json({ success: true, status: "ok", mongo: "connected" });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: "degraded",
      mongo: "disconnected",
      ...(env.nodeEnv !== "production" && {
        error: err instanceof Error ? err.message : String(err),
      }),
    });
  }
});
