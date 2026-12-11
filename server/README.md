# raneen-server

Real backend for Raneen: accounts, rooms, messages, presence, a server-owned coin ledger, and authorised admin actions.
Zero npm dependencies — Node 22 built-ins only (`node:http`, `node:crypto`, `node:sqlite`), so it deploys anywhere Node 22 runs.

## Run

```bash
cd server
npm start                 # http://localhost:8787
node --experimental-sqlite test.mjs   # 29 integration checks against a running server
```

Environment: `PORT` (default 8787), `DB_FILE` (default `./raneen.db`).

## What is enforced on the server (not the client)

- Passwords hashed with scrypt + per-user salt; sessions are random 32-byte tokens stored as SHA-256 hashes, 30-day expiry.
- Every write needs a bearer token. Room creation, messages and gifts check membership.
- Gift prices are server constants; a client cannot send its own price. A gift is one transaction: balance check, sender debit, host credit (60%), platform row (40%). `users.coins` has a `CHECK (coins >= 0)`.
- Muted users cannot post or gift in that room; kicked users cannot rejoin; an ended room rejects writes.
- Admin endpoints require `role = 'admin'`. The first account created becomes admin; everyone after is `user`.
- Rate limits: 12 messages / 10s, 20 gifts / 10s, 5 rooms / minute, 10 sign-in attempts / minute per handle.
- Realtime is SSE (`GET /api/events?room=<id>&token=<token>`), so no WebSocket dependency and it works behind free hosts that only proxy HTTP.

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| POST | /api/signup | `{handle,name,password}` → token |
| POST | /api/signin | `{handle,password}` → token |
| POST | /api/signout | deletes the session |
| GET | /api/me | user + last 30 ledger rows |
| GET | /api/rooms | live rooms with live people count |
| POST | /api/rooms | create (auth) |
| POST | /api/rooms/:id/join · /leave · /heartbeat | presence |
| GET | /api/rooms/:id/messages?after= | history |
| POST | /api/rooms/:id/messages | auth, member, not muted, room live |
| POST | /api/rooms/:id/gifts | `{giftId}` — price from the server |
| POST | /api/rooms/:id/report | creates a report |
| GET | /api/admin/overview | admin only: stats, rooms, open reports, 30-day activity |
| POST | /api/admin/rooms/:id/end · /mute · /kick | admin only |
| POST | /api/admin/reports/:id/dismiss | admin only |
| GET | /api/events | SSE stream |

## Deploy notes (free tiers, checked 10 Dec 2026)

- **Render free web service**: spins down after 15 minutes idle and has an ephemeral filesystem, so a SQLite file is lost on every restart. Free Render Postgres expires 30 days after creation.
- **Neon free**: permanent, no card, 1 GB storage and 100 CU-hours per project per month, scales to zero. Good home for the database.
- So for a free deployment: run this service on a free web host (stateless) and point it at a Neon Postgres database. That needs a small adapter — the SQL here is standard apart from `node:sqlite` calls; swapping to `pg` is a contained change (about 30 queries).
- Simplest of all, and the recommendation in `docs/BACKEND-PLAN.md`: Supabase (Postgres + Auth + Realtime) and no server process to host at all.
