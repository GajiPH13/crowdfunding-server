import { createApp } from "./app.js";
import { createAuth } from "./lib/auth.js";
import { getDb, getMongoClient } from "./lib/db.js";
import { env } from "./lib/env.js";

async function main() {
  const client = await getMongoClient();
  const db = await getDb();
  const auth = createAuth(db, client);
  const app = createApp(auth);

  app.listen(env.port, () => {
    console.log(`CrowdfundX API listening on port ${env.port} (${env.nodeEnv})`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
