# LUVIS – zkLogin dating MVP

LUVIS combines Google-based zkLogin, Sui profile NFTs, Walrus storage, and encrypted chat into a Tinder-style demo that runs entirely on your laptop. This repository contains:

- `backend/` — Express API with Supabase/in-memory adapters, sponsored Sui helpers, Walrus uploads, and Socket.IO chat broadcasting.
- `contracts/` — Move package that mints and updates soulbound profile NFTs on Sui testnet.
- `web/` — Vite React preview that walks through zkLogin, profile minting, swipe interactions, and chat.

## Quickstart

```bash
pnpm install
cp backend/env.example backend/.env
cp web/.env.example web/.env
pnpm --filter backend dev
# in another terminal
pnpm --filter web dev
```

The backend boots on <http://localhost:3000>. The web preview runs on <http://localhost:5173> and will prompt you to authenticate with Google (offline base64 tokens also work for local testing).

## Backend

- Copy `backend/env.example` and populate:
  - `JWT_SECRET`
  - `SUPABASE_URL`/`SUPABASE_ANON_KEY` (optional – falls back to in-memory storage)
  - `SUI_RPC`, `SUI_PROFILE_PACKAGE_ID`, `SPONSOR_PRIVATE_KEY` for real sponsored transactions
  - `WALRUS_ENDPOINT` if you have a live Walrus node (otherwise files are stored under `.walrus-storage/`).
- Use `pnpm --filter backend dev` to run with hot reload.
- `pnpm --filter backend vitest` runs the unit suite.
- `pnpm e2e` runs the end-to-end API flow (google verify → zkLogin → profile → like/match → chat).
- `backend/scripts/run.sh` ensures migrations run and warns when falling back to mocks.

### Health endpoint

```
curl http://localhost:3000/health
{
  "ok": true,
  "db": false,
  "supabase": false,
  "sui": true,
  "timestamp": "..."
}
```

## Contracts

The Move package lives in `contracts/`.

```bash
pnpm build:contracts
sui move build            # equivalent raw CLI
sui client publish --gas-budget 100000000
```

After publishing, copy the `packageId` into `SUI_PROFILE_PACKAGE_ID` for the backend (and optionally the web client).

## Web preview

- Copy `web/.env.example` to `web/.env` and provide your Google OAuth client ID (`VITE_GOOGLE_CLIENT_ID`).
- Start the client with `pnpm --filter web dev`.
- The preview performs the full flow: Google login, profile creation (Walrus upload + Sui mint), swipe deck backed by the API, and encrypted chat via Socket.IO.

## Database schema

Prisma models for Supabase/Postgres live in `backend/prisma/schema.prisma`. Apply or inspect migrations with `pnpm db:migrate`.

## Tests

```
pnpm --filter backend vitest                # unit tests
pnpm e2e                                    # end-to-end API flow
```

The E2E suite uses offline Google tokens and Walrus fallbacks so it passes without external credentials. Populate the real environment variables to exercise Supabase, Walrus, and sponsored Sui transactions.

## Further reading

- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) – full-stack execution roadmap.
- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) – snapshot of what’s working and what’s next.
