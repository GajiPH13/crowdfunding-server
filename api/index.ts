import type { VercelRequest, VercelResponse } from "@vercel/node";

import { createApp } from "../src/app.js";
import { createAuth } from "../src/lib/auth.js";
import { getDb, getMongoClient } from "../src/lib/db.js";

// Cached across warm invocations of this serverless function, mirroring the
// module-level MongoClient singleton in src/lib/db.ts.
let appPromise: ReturnType<typeof buildApp> | undefined;

async function buildApp() {
  const client = await getMongoClient();
  const db = await getDb();
  const auth = createAuth(db, client);
  return createApp(auth);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  appPromise ??= buildApp();
  const app = await appPromise;
  app(req, res);
}
