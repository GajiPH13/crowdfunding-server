# CrowdfundX — Server

Backend API for **CrowdfundX**, a modern crowdfunding platform. Built with Express.js, MongoDB, and Better Auth.

> **Status:** MVP in development. Phase 1 (project init, MongoDB), Phase 2 (Better Auth), Phase 6 (Campaign Module), and Phase 7 (Contributions) are done. See `PLAN.md` for the full roadmap.

Related repo: [crowdfunding-client](https://github.com/GajiPH13/crowdfunding-client) (Next.js frontend)

---

## Tech Stack

- Express.js 5
- MongoDB (native `mongodb` driver — no Mongoose/ODM)
- Better Auth (`@better-auth/mongo-adapter`, email/password, Google OAuth, `admin` plugin for roles)
- TypeScript (ESM, `NodeNext`)
- CORS
- Helmet
- Morgan

---

## Features

**Done:**

- MongoDB connection utility (`src/lib/db.ts`, lazy-connecting singleton `MongoClient`) + `GET /health` that pings Mongo and degrades gracefully if it's unreachable
- Global error handler + 404 middleware, consistent `{ success, message }` response shape
- Auth (`src/lib/auth.ts`, Better Auth mounted at `/api/auth/*`): email/password sign-up/sign-in, Google OAuth (once credentials are set), session cookies, `role` field on users (defaults to `"supporter"`, `admin` role recognized by the `admin` plugin)
- Campaign model (`src/models/campaign.ts`) + CRUD endpoints (`src/routes/campaigns.ts`): public list (`?creator=<id>` filter) and get-by-id; create/update/delete require auth (`src/middleware/requireAuth.ts`, using Better Auth's server-side `auth.api.getSession`), and update/delete are restricted to the campaign's creator or an `admin`. Input validated with Zod; `ZodError`s are caught by the global error handler and returned as `400` with an `issues` array. Any authenticated user can create a campaign — the "Creator" role is just a UI hint, not an authorization gate (campaign approval isn't in MVP scope per PLAN.md).
- Contribution model (`src/models/contribution.ts`) + API (`src/routes/contributions.ts`): `POST /contributions` (auth) inserts a contribution **and** increments the campaign's `raisedAmount` inside a MongoDB transaction (`session.withTransaction`), so the two writes can't go out of sync; `GET /contributions/me` (auth) uses a `$lookup` aggregation to return each contribution with its campaign's title/category/etc. already joined in.

**Planned:**

- Admin endpoints: list users + update role, list campaigns + delete campaign

Full task-by-task breakdown lives in [`PLAN.md`](../PLAN.md).

---

## Project Structure

```text
api/
  index.ts                  # Vercel serverless entrypoint — lazy-builds the same
                             # Express app (createApp/createAuth/getMongoClient),
                             # cached across warm invocations
src/
  app.ts                    # Express app: middleware, Better Auth mount, routes
  index.ts                  # local-dev entry point: connects Mongo, then app.listen()
  lib/
    env.ts                  # loads .env / .env.local, exposes typed config
    db.ts                   # MongoDB connection utility (native driver)
    auth.ts                 # Better Auth config (Mongo adapter, providers, roles)
  middleware/
    errorHandler.ts          # ApiError, notFoundHandler, errorHandler (+ ZodError -> 400)
    requireAuth.ts            # auth guard using Better Auth's server-side getSession
  models/
    campaign.ts                # Campaign interface + campaignsCollection(db) helper
    contribution.ts             # Contribution interface + contributionsCollection(db) helper
  routes/
    health.ts                # GET /health
    campaigns.ts               # Campaign CRUD
    contributions.ts            # create contribution (transaction), fetch my contributions
    # admin.ts — added in a later phase
```

---

## Data Models

**Campaign** (done)

| Field          | Description                |
| -------------- | -------------------------- |
| `title`        | Campaign title             |
| `description`  | Campaign description       |
| `category`     | Campaign category          |
| `goal`         | Funding goal               |
| `image`        | Campaign image             |
| `creator`      | Reference to creating user |
| `raisedAmount` | Amount raised so far       |
| `deadline`     | Campaign deadline          |

**Contribution** (done)

| Field         | Description                            |
| ------------- | -------------------------------------- |
| `campaignId`  | Reference to the campaign (`ObjectId`) |
| `supporterId` | Reference to the contributing user     |
| `amount`      | Contribution amount                    |
| `createdAt`   | Timestamp                              |

---

## Getting Started

```bash
npm install
cp .env.example .env.local   # then fill in MONGODB_URI, BETTER_AUTH_SECRET, etc.
npm run dev      # start dev server (tsx watch)
npm run build    # compile to dist/
npm run start    # run the compiled build
npm run lint
npm run format
```

---

## Environment Variables

| Variable               | Description                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                 | Port the API listens on                                                                                                                                    |
| `NODE_ENV`             | `development` / `production`                                                                                                                               |
| `MONGODB_URI`          | MongoDB connection string — **include a database name** (e.g. `/crowdfundx`) so this project doesn't share collections with other data on the same cluster |
| `BETTER_AUTH_SECRET`   | Better Auth session secret (32+ random chars; generate with `openssl rand -base64 32`)                                                                     |
| `BETTER_AUTH_URL`      | Base URL of this API, e.g. `http://localhost:4000`                                                                                                         |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID (leave blank to disable Google login)                                                                                               |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret                                                                                                                                 |
| `CORS_ORIGIN`          | Allowed origin for CORS + Better Auth trusted origin (the client app URL)                                                                                  |

---

## API Reference

| Resource      | Endpoints                                                                                                                                                                                                                         | Status  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Health        | `GET /health`                                                                                                                                                                                                                     | done    |
| Auth          | `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, `GET /api/auth/get-session`, `GET /api/auth/sign-in/social?provider=google` (all of Better Auth's routes are mounted at `/api/auth/*`) | done    |
| Campaigns     | `GET /campaigns` (optional `?creator=<userId>`), `GET /campaigns/:id`, `POST /campaigns` (auth), `PATCH /campaigns/:id` (creator or admin), `DELETE /campaigns/:id` (creator or admin)                                            | done    |
| Contributions | `POST /contributions` (auth), `GET /contributions/me` (auth)                                                                                                                                                                      | done    |
| Admin         | Users list/role-change use Better Auth's own admin-plugin routes (`GET /api/auth/admin/list-users`, `POST /api/auth/admin/set-role`); campaign management reuses `GET /campaigns` / `DELETE /campaigns/:id` above                | done    |
| Analytics     | `GET /analytics` (admin only) — summary stats, raised-by-category, 30-day raised-over-time series, top 6 campaigns by raisedAmount                                                                                              | done    |

State-changing auth requests (sign-in, sign-out, etc.) require an `Origin` header matching `CORS_ORIGIN` — this is Better Auth's CSRF protection, and browsers send it automatically.

---

## Roadmap

Backend-relevant phases from `PLAN.md`:

1. Project Initialization — Express server setup (CORS, Helmet, Morgan, env vars, error handler), MongoDB connection
2. Better Auth — install with MongoDB adapter, email/password + Google OAuth, session cookies, roles; auth routes
3. Campaign Module — model + CRUD API
4. Contributions — model + API
5. Admin — users and campaign management endpoints (no new server code — Better Auth's own `admin` plugin routes + the existing campaign endpoints cover it)
6. Deployment — **Vercel** (done; PLAN.md originally suggested Railway/Render, but the user explicitly asked for both repos on Vercel — see the Deployment section below for why that needed `api/index.ts`)

**Future (Phase 2, not in MVP):** Stripe payments, credits system, notifications, withdrawals, campaign approval, reports, email notifications.

---

## Deployment

Live: **https://crowdfunding-server-three.vercel.app**

Deployed as a Vercel serverless function, not a persistent process — see `api/index.ts`. It lazily builds the same Express app (`createApp`/`createAuth`/`getMongoClient`) used by local dev, caching the result in a module-level `Promise` so warm invocations reuse the same Mongo connection instead of reconnecting every request. `vercel.json` rewrites every path to that one function; Express does its own internal routing from there, unchanged.

`src/index.ts` (the `app.listen(...)` entrypoint used by `npm run dev`/`npm start`) is untouched — both entrypoints share the same `createApp`/`createAuth`/`db.ts` code, they just start it differently.

Production env vars (`vercel env ls` / Vercel dashboard → Settings → Environment Variables): all of the ones in the table above, plus `BETTER_AUTH_URL` set to this server's own URL and `CORS_ORIGIN` set to the deployed client's URL (https://crowdfunding-client-beta.vercel.app).

`vercel.json` sets `"framework": null` to disable Vercel's zero-config "Express" auto-detection. That auto-detection doesn't just default the build to `npm run build` (`tsc`, producing an unused `dist/`) — it also tries to invoke `src/app.js` *directly* as its own serverless function, separately from `api/index.ts` + the rewrite. Since `src/app.ts` exports `createApp` (a factory) rather than a default-exported app instance, that crashed with `FUNCTION_INVOCATION_FAILED` — consistently, but only for `GET /` (every other route only ever went through the rewrite). With `framework: null`, Vercel needs a non-empty `outputDirectory`, so `buildCommand` creates a placeholder `public/.keep` — deliberately not `index.html`, since a static file there would shadow `GET /` instead of reaching Express (static files resolve before rewrites).

**Google OAuth in production:** the Google Cloud Console OAuth client's Authorized redirect URIs must include `https://crowdfunding-server-three.vercel.app/api/auth/callback/google`, or Google sign-in will fail with a redirect_uri_mismatch error. This has to be added manually in Google Cloud Console — it can't be set via Vercel.

**Cross-domain session cookie:** client and server are on unrelated domains in production, so `src/lib/auth.ts` sets `advanced.defaultCookieAttributes: { sameSite: "none", secure: true }` when `NODE_ENV=production` — Better Auth's default `SameSite=Lax` is silently dropped on cross-site `fetch`/XHR calls (only sent on top-level navigations), which broke session checks immediately after login. Scoped to production only, since `localhost:3000` → `localhost:4000` is same-site and doesn't need it. This can't be verified with `curl` (it doesn't enforce `SameSite`) — only a real browser session will show the bug.

---

## Development Conventions

- TypeScript everywhere, strict mode.
- Feature-based architecture.
- Validate all inputs with Zod.
- Return consistent API response shapes.
- One task at a time, no TODOs left in completed work.
- Ensure the API builds and lints cleanly before moving to the next task.

See [`PLAN.md`](../PLAN.md) for the full AI coding guidelines and definition of done.
