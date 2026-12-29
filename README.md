# LendLoop

> **Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-lending web application built with **Next.js (App Router + TypeScript)**, **Clerk**, **Convex**, and **self-hosted n8n** (Docker). It demonstrates live JWT-enforced RBAC, strict public data minimization, bidirectional HMAC-SHA256 webhook authentication with replay protection, and idempotent automation write-backs.

---

## Architecture Overview

```mermaid
flowchart LR
    Visitor["Public Visitor (/)"] -->|"Read-only listPublic()\nONLY { id, name, category }"| Convex
    Member["Signed-in Member / Admin"] -->|"Clerk JWT"| NextJS["Next.js App Router"]
    NextJS -->|"ConvexProviderWithClerk\nLive JWT RBAC + Ownership Guards"| Convex["Convex Backend\n(queries, mutations, httpRouter)"]
    Convex -->|"internalAction\nPOST + HMAC-SHA256\nX-LendLoop-Signature & Timestamp"| N8N_Req["n8n: request-notification"]
    N8N_Req -->|"POST /api/n8n/notification-status\nHMAC + idempotencyKey"| Convex
    N8N_Cron["n8n: overdue-reminders\n(Daily Schedule)"] -->|"GET /api/n8n/overdue-loans\nHMAC-SHA256"| Convex
    N8N_Cron -->|"POST /api/n8n/reminder-status\nHMAC + overdue:{loanId}:{yyyy-mm-dd}"| Convex
    N8N_Req -. "On Failure" .-> N8N_Err["n8n: error-handler"]
    N8N_Cron -. "On Failure" .-> N8N_Err
```

### Core Capabilities

- **Public Catalog (`/`)**: Displays LendLoop branding, tagline, `"Sign in to lend or borrow"` CTA wired to Clerk, and a read-only list of currently available tools emitting **only** `name` and `category`. The public Convex query (`convex/tools.ts:listPublic`) never queries `users`, excludes both active and overdue unreturned loans, and projects every row through `toPublicToolListing()` so owner data can never leak.
- **Authenticated Workspace**:
  - **All Tools**: Browse tools with live availability (`Available`, `Loaned`, `Overdue`), category filters, condition, short description, `"Trusted Lender"` badge, and an accessible date-range borrow request modal using your local calendar date and showing existing booked ranges.
  - **My Listings**: Create, edit, and delete your own tool listings (`power tools`, `garden`, `kitchen`, `camping`, `other`; condition `like_new`, `good`, `fair`) with live availability indicators and 2-step inline delete confirmation.
  - **My Requests**: Track outgoing borrow requests, cancel pending requests (triggering a cancellation notification), and inspect recent **Automation Activity** per loan (`automationEvents`).
  - **Incoming Requests**: Approve or decline pending requests on your tools (with atomic date-overlap prevention, including overdue unreturned loans) and mark approved loans as returned (`pending -> approved | declined | cancelled`, `approved -> returned`).
  - **Admin View**: Available only to `admin` users — view all platform loans with overdue indicators and automation history, toggle `"Trusted Lender"` badges on members, and remove any tool listing (automatically cancelling active/pending loans on that listing and preserving `toolNameSnapshot` so no orphan active loans remain).
- **Bidirectional n8n Automation**:
  - `n8n/workflows/request-notification.json`: Webhook triggered by Convex on borrow request creation and status changes (including cancellations); reads the raw webhook payload via `getBinaryDataBuffer`, dynamically resolves the signed path, verifies HMAC-SHA256 signature & ±5-minute replay window, immediately acknowledges Convex with **HTTP 202 Accepted** (preventing timeout retries and double notifications), dispatches a Slack/Discord-compatible minimal notification payload with `continueErrorOutput` (or honestly logs mock delivery when `LENDLOOP_NOTIFICATION_WEBHOOK_URL` is unset), and writes either `"delivered"` or `"failed"` status back to Convex idempotently.
  - `n8n/workflows/overdue-reminders.json`: Daily scheduled workflow that signs `GET /api/n8n/overdue-loans` (including `pathname + search`), skips loans already reminded on the current UTC date (`lastReminderSentAt` dedup), processes every remaining overdue loan independently (`runOnceForEachItem`) with `fullResponse: true` and `continueErrorOutput` so single-item failures never abort the batch, sends Slack/Discord-compatible reminders or logs mock delivery, and writes `"delivered"` / `"failed"` status back to `POST /api/n8n/reminder-status` with deterministic key `overdue:{loanId}:{yyyy-mm-dd}`.
  - `n8n/workflows/error-handler.json`: Error workflow designed to be linked from both primary workflows so failures are sanitized, logged visibly, and optionally forwarded to an alert webhook.

---

## Local Setup

### Prerequisites

- Node.js `>= 20` (tested on Node `22.x`)
- Docker + Docker Compose (for self-hosted n8n)
- A [Clerk](https://clerk.com) application (free tier works)
- A [Convex](https://convex.dev) project (free tier works)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Clerk + Convex JWT Template

1. In the **Clerk Dashboard**, create a new **JWT Template** named `convex` (starting from Clerk's built-in Convex preset).
2. Add the user's `role` and `name` claims to the JWT template so Convex can enforce RBAC directly from live verified JWT claims on every request and populate member display names:
   ```json
   {
     "role": "{{user.public_metadata.role}}",
     "name": "{{user.full_name}}"
   }
   ```
3. To grant a user the `admin` role, set `{"role": "admin"}` in their Clerk **Public metadata** (or add their Clerk user ID to `ADMIN_CLERK_IDS` in Convex env vars for local testing). Removing `"admin"` from Clerk metadata revokes admin access immediately on the next request — Convex never trusts a stale `users.role` database value over the live JWT.
4. Copy the Clerk JWT **Issuer** URL (`https://<your-instance>.clerk.accounts.dev`).

### 3. Configure environment variables

Copy `.env.example` to `.env.local` (for Next.js) and `.env` (for Docker Compose n8n), then fill in your local values:

```bash
cp .env.example .env.local
```

Generate strong secrets for `LENDLOOP_HMAC_SECRET` and `N8N_ENCRYPTION_KEY`:

```bash
openssl rand -hex 32
```

First, bootstrap and link your Convex deployment (this creates your deployment before setting backend env vars; `convex/auth.config.ts` safely starts with `providers: []` until `CLERK_JWT_ISSUER_DOMAIN` is configured):

```bash
# Terminal 1 (or run `npx convex dev --once` first to create the deployment)
npx convex dev
```

Then, in a **separate terminal** (or immediately after `--once`), set the Convex deployment environment variables.

> **Important (Tunnel Required for Convex Cloud → Local n8n)**: Convex Cloud runs remotely and **cannot reach `http://localhost:5678`**. Expose your local n8n port `5678` via a public tunnel (e.g., `cloudflared tunnel --url http://127.0.0.1:5678` or `ngrok http 5678`) and set `N8N_REQUEST_WEBHOOK_URL` to your public tunnel URL below:

```bash
# Terminal 2
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://your-instance.clerk.accounts.dev"
npx convex env set LENDLOOP_HMAC_SECRET "<your-64-hex-secret>"
npx convex env set N8N_REQUEST_WEBHOOK_URL "https://<your-tunnel>.trycloudflare.com/webhook/lendloop/request-event"
# Optional: comma-separated Clerk user IDs to bootstrap as admins locally
npx convex env set ADMIN_CLERK_IDS "user_..."
```

If you used `npx convex dev --once`, run `npx convex dev` now so Convex pushes the updated `auth.config.ts` with `CLERK_JWT_ISSUER_DOMAIN` active.

> **About `convex/_generated/`**: Minimal typed stubs are committed under `convex/_generated/` so offline `npm run typecheck`, `npm test`, and `npm run build` succeed before linking a live Convex project. Running `npx convex dev` or `npx convex codegen` automatically regenerates those files against your deployment.

### 4. Start self-hosted n8n with Docker

Create a local `.env` file containing `CONVEX_SITE_URL`, `LENDLOOP_HMAC_SECRET`, and `N8N_ENCRYPTION_KEY` (all required by `docker-compose.yml` — no weak default fallbacks are defined), then start n8n:

```bash
docker compose up -d
```

1. **Create the n8n v1+ Owner account**: Open `http://127.0.0.1:5678` on first boot and complete the built-in Owner account setup wizard. (n8n v1.0+ removed legacy `N8N_BASIC_AUTH_*` env vars, and `docker-compose.yml` binds strictly to `127.0.0.1:5678`.)
2. **Import workflows**: All exported workflows have `"active": false` for clean CLI/UI import:
   ```bash
   docker exec -it lendloop-n8n n8n import:workflow --separate --input=/workflows
   ```
3. **Link Error Workflow & Activate**:
   - In the n8n UI, open **LendLoop Request Notification** and **LendLoop Overdue Reminders**.
   - Under **Settings → Error Workflow**, select **LendLoop Error Handler** (confirming the imported workflow ID mapping) and save.
   - Toggle **Active** on **LendLoop Request Notification** and **LendLoop Overdue Reminders** (error workflows do not need to be active to run as error handlers).

### 5. Run the Next.js app

```bash
npm run dev
```

Visit `http://localhost:3000`.

### 6. Run verification checks

```bash
npm run typecheck
npx tsc -p convex/tsconfig.json --noEmit
npm run lint
npm test
npm run build
```

---

## Environment Variables Reference

| Variable | Used By | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js | Clerk publishable key for browser auth |
| `CLERK_SECRET_KEY` | Next.js | Clerk server secret for middleware/SSR |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js | Convex deployment URL (`*.convex.cloud`) |
| `CONVEX_SITE_URL` | n8n | Convex HTTP actions base URL (`*.convex.site`) |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Issuer domain of Clerk's `convex` JWT template |
| `LENDLOOP_HMAC_SECRET` | Convex & n8n | Shared HMAC-SHA256 secret signing all Convex ↔ n8n requests |
| `N8N_REQUEST_WEBHOOK_URL` | Convex | n8n webhook URL for loan lifecycle notifications |
| `ADMIN_CLERK_IDS` | Convex (optional) | Comma-separated Clerk user IDs bootstrapped as admins locally |
| `N8N_ENCRYPTION_KEY` | n8n | Required 32-byte key used by n8n to encrypt stored credentials |
| `LENDLOOP_NOTIFICATION_WEBHOOK_URL` | n8n (optional) | Outbound webhook target for notifications/reminders (mock-logged when unset) |
| `LENDLOOP_ALERT_WEBHOOK_URL` | n8n (optional) | Outbound alert target (Slack/PagerDuty/etc.) for `error-handler` |

---

## Security, RBAC & Data-Minimization Decisions

1. **Live JWT Server-Enforced RBAC (`convex/lib/auth.ts`, `convex/lib/rbac.ts`)**:
   - Every authenticated Convex query and mutation resolves the verified Clerk JWT via `ctx.auth.getUserIdentity()` and evaluates the live role claim (`role`, `publicMetadata.role`, `public_metadata.role`, `metadata.role`) via `resolveRoleFromIdentity()`.
   - Even if `users.role` in the database still says `"admin"`, a user whose live JWT lacks `"admin"` immediately loses admin permissions.
   - All authorization, validation, and state-transition errors are thrown as structured `ConvexError({ code, message })` objects.
2. **Strict Data Minimization**:
   - **No PII in Convex**: Clerk owns email addresses and contact PII. The Convex `users` table stores only `clerkId`, `displayName`, `role`, and `isTrustedLender`.
   - **Strict Public Projection**: `api.tools.listPublic` never reads `users`, excludes active and overdue unreturned tools, and maps every document through `toPublicToolListing()` emitting strictly `{ id, name, category }`.
   - **Minimal Automation Payloads**: Outbound n8n webhook payloads and `GET /api/n8n/overdue-loans` responses exclude emails, phones, and Clerk IDs.
3. **HMAC-SHA256 + Replay Protection (`convex/lib/hmac.ts`, `convex/http.ts`)**:
   - Both directions sign `${timestampMs}.${METHOD}.${pathname + search}.${rawBody}` using HMAC-SHA256, verify with constant-time comparison, validate timestamps as strict positive integers, and enforce a ±5-minute replay window (`X-LendLoop-Signature`, `X-LendLoop-Timestamp`).
   - HTTP actions never leak internal configuration errors (e.g. missing secrets return a generic `503 Service unavailable`, auth failures return a generic `401 Unauthorized`), normalize `loanId` safely (returning `400` on invalid IDs and `404` on missing loans), and validate `idempotencyKey`, `status`, and `summary` bounds.
4. **Idempotent Write-Backs with Failure Recovery (`convex/lib/idempotency.ts`)**:
   - Every n8n HTTP node enables `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 2000`.
   - Convex tracks write-back outcomes per `idempotencyKey`: a `"failed"` write-back is logged without permanently locking the key so a later `"delivered"` retry can succeed; once `"delivered"`, all further retries are idempotently deduplicated.
5. **Security Trade-Off for `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`**:
   - In local self-hosted Docker Compose, `docker-compose.yml` sets `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` and `NODE_FUNCTION_ALLOW_BUILTIN=crypto` so the workflow Code nodes can read `$env.LENDLOOP_HMAC_SECRET` and compute/verify HMAC-SHA256 signatures natively without custom n8n community packages.
   - **Trade-off**: Any user with workflow-editing access to that n8n instance can read container environment variables from a Code node.
   - **Production alternative**: Re-enable `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`, restrict container env vars, and move HMAC signing/verification either into encrypted **n8n Credentials** paired with a dedicated custom node or into a small **HMAC signing sidecar/proxy** sitting in front of n8n so workflow code never touches raw secrets.

---

## What I Would Change to Run This in Production

1. **Secret Isolation & Key Rotation**: Set `N8N_BLOCK_ENV_ACCESS_IN_NODE=true` behind an external HMAC signing proxy/sidecar, and replace the single static `LENDLOOP_HMAC_SECRET` with a KMS/Secrets Manager-backed dual-key ring (`current` + `previous` via `X-LendLoop-Key-Id`) for zero-downtime rotation.
2. **Clerk Webhook Sync**: Add a verified Svix webhook endpoint in Convex (`/api/clerk/webhook`) to sync user deletions and display-name updates proactively and remove the `ADMIN_CLERK_IDS` local dev fallback.
3. **Durable Outbox & Dead-Letter Queue (DLQ)**: Persist outbound webhook jobs in a Convex outbox table drained by a scheduled worker with exponential backoff, max-attempt thresholds, and an admin-visible DLQ replay view.
4. **Rate Limiting & Abuse Controls**: Add per-user mutation rate limits (e.g., borrow request spam protection) and IP/key rate limits on `/api/n8n/*` HTTP actions.
5. **PII Separation for Real Delivery Channels**: Keep Convex free of PII while resolving borrower/lender contact channels (email/SMS) inside a dedicated notification service or Clerk Backend API lookup with short-lived scoped tokens, opt-in preferences, and unsubscribe handling.
6. **Observability & Audit Trail**: Ship structured logs and traces to Sentry/OpenTelemetry, add an immutable `auditLogs` table recording admin actions (listing removals, Trusted Lender toggles), and wire `error-handler.json` to PagerDuty/Slack.
7. **High-Availability n8n & Database Backups**: Run n8n in queue mode backed by managed PostgreSQL + Redis (instead of SQLite volume) behind TLS termination, with automated encrypted backups and restore drills.
8. **Cursor-Based Pagination & Indexing Strategy**: Replace full-table `.collect()` calls in catalog, loan history, and admin queries with Convex cursor-based `.paginate(paginationOpts)` backed by targeted composite indexes (e.g., `loans.by_status_endDate` for bounded overdue scans, `tools.by_category_createdAt` for sorted catalog pages, and `loans.by_owner_status` / `loans.by_borrower_status`) so read costs stay O(page size) as inventory and loan history grow.
