import { createApp } from "./app.js";
import { env } from "./lib/env.js";

const app = createApp();

app.listen(env.port, () => {
  console.log(`CrowdfundX API listening on port ${env.port} (${env.nodeEnv})`);
});
