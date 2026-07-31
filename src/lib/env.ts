import { config } from "dotenv";

config();
config({ path: ".env.local", override: true });

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const env = {
  nodeEnv: optional("NODE_ENV", "development"),
  port: Number(optional("PORT", "4000")),
  corsOrigin: optional("CORS_ORIGIN", "http://localhost:3000"),
  mongoUri: process.env.MONGODB_URI,
};
