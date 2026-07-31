import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import type { Db, MongoClient } from "mongodb";

import { env } from "./env.js";

export function createAuth(db: Db, client: MongoClient) {
  return betterAuth({
    database: mongodbAdapter(db, { client }),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    trustedOrigins: [env.corsOrigin],
    emailAndPassword: {
      enabled: true,
    },
    // Client and server are deployed on unrelated domains in production
    // (different *.vercel.app names, not shared subdomains), so the session
    // cookie needs SameSite=None to be sent on cross-site fetch/XHR calls.
    // Left as Better Auth's default (Lax) locally, since localhost:3000 ->
    // localhost:4000 is same-site and Secure cookies aren't reliable over
    // plain HTTP in every browser.
    advanced:
      env.nodeEnv === "production"
        ? { defaultCookieAttributes: { sameSite: "none", secure: true } }
        : undefined,
    socialProviders:
      env.googleClientId && env.googleClientSecret
        ? {
            google: {
              clientId: env.googleClientId,
              clientSecret: env.googleClientSecret,
            },
          }
        : undefined,
    plugins: [
      admin({
        defaultRole: "supporter",
        adminRoles: ["admin"],
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
