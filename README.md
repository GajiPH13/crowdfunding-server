# CrowdfundX — Server

Backend API for **CrowdfundX**, a modern crowdfunding platform. Built with Express.js, MongoDB, and Better Auth.

> **Status:** MVP in development. This repo is currently pre-scaffold — no code has been generated yet. This README describes the planned architecture and setup from the project roadmap (`PLAN.md`) so it's ready to follow once implementation starts.

Related repo: [crowdfunding-client](https://github.com/GajiPH13/crowdfunding-client) (Next.js frontend)

---

## Tech Stack

- Express.js
- MongoDB
- Better Auth (MongoDB adapter, JWT handled by Better Auth)
- TypeScript
- CORS
- Helmet
- Morgan

---

## Planned Features

- Auth routes: register, login, logout, session, current user (email/password + Google OAuth, session cookies, user roles)
- MongoDB connection utility + health check endpoint
- Campaign model and CRUD endpoints (GET, POST, PATCH, DELETE)
- Contribution model and API (create contribution, fetch my contributions)
- Admin endpoints: list users + update role, list campaigns + delete campaign
- Global error handler middleware

Full task-by-task breakdown lives in [`PLAN.md`](../PLAN.md).

---

## Project Structure (planned)

Feature-based architecture. Exact folder layout will be finalized during scaffolding (`PLAN.md` Task 3); expect roughly:

```text
src/
  routes/         # auth, campaigns, contributions, admin, health
  controllers/    # route handlers
  models/         # Campaign, Contribution, User (via Better Auth)
  middleware/     # error handler, auth guards
  lib/            # MongoDB connection utility
  types/          # shared TypeScript types
```

---

## Data Models (planned)

**Campaign**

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

**Contribution**

| Field         | Description                        |
| ------------- | ---------------------------------- |
| `campaignId`  | Reference to the campaign          |
| `supporterId` | Reference to the contributing user |
| `amount`      | Contribution amount                |
| `createdAt`   | Timestamp                          |

---

## Getting Started

> Setup commands below are the standard commands for this stack; they will apply once the project is scaffolded (`PLAN.md` Phase 1, Tasks 3–4).

```bash
npm install
npm run dev      # start dev server
npm run build    # production build
```

---

## Environment Variables

| Variable               | Description                                     |
| ---------------------- | ----------------------------------------------- |
| `PORT`                 | Port the API listens on                         |
| `MONGODB_URI`          | MongoDB connection string                       |
| `BETTER_AUTH_SECRET`   | Better Auth session secret                      |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID                          |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret                      |
| `CORS_ORIGIN`          | Allowed origin(s) for CORS (the client app URL) |

---

## API Reference (planned)

| Resource      | Endpoints                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| Health        | `GET /health`                                                                                              |
| Auth          | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/session`, `GET /auth/me`        |
| Campaigns     | `GET /campaigns`, `GET /campaigns/:id`, `POST /campaigns`, `PATCH /campaigns/:id`, `DELETE /campaigns/:id` |
| Contributions | `POST /contributions`, `GET /contributions/me`                                                             |
| Admin         | `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/campaigns`, `DELETE /admin/campaigns/:id`        |

---

## Roadmap

Backend-relevant phases from `PLAN.md`:

1. Project Initialization — Express server setup (CORS, Helmet, Morgan, env vars, error handler), MongoDB connection
2. Better Auth — install with MongoDB adapter, email/password + Google OAuth, session cookies, roles; auth routes
3. Campaign Module — model + CRUD API
4. Contributions — model + API
5. Admin — users and campaign management endpoints
6. Deployment — Railway or Render

**Future (Phase 2, not in MVP):** Stripe payments, credits system, notifications, withdrawals, campaign approval, reports, email notifications.

---

## Development Conventions

- TypeScript everywhere, strict mode.
- Feature-based architecture.
- Validate all inputs with Zod.
- Return consistent API response shapes.
- One task at a time, no TODOs left in completed work.
- Ensure the API builds and lints cleanly before moving to the next task.

See [`PLAN.md`](../PLAN.md) for the full AI coding guidelines and definition of done.
