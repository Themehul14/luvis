#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "../pnpm-lock.yaml" && ! -f "../package-lock.json" ]]; then
  echo "Run from repository root with pnpm install first" >&2
fi

if [[ -z "${JWT_SECRET:-}" ]]; then
  echo "[warn] JWT_SECRET not set. Using development fallback." >&2
  export JWT_SECRET="dev-secret"
fi

if [[ -z "${SUPABASE_URL:-}" || -z "${SUPABASE_ANON_KEY:-}" ]]; then
  echo "[warn] Supabase credentials missing. Using in-memory persistence." >&2
fi

if [[ -z "${SUI_RPC:-}" ]]; then
  export SUI_RPC="https://fullnode.testnet.sui.io:443"
  echo "[info] Defaulting SUI_RPC to ${SUI_RPC}" >&2
fi

pnpm --filter lovis-backend exec prisma migrate dev --name init --skip-seed || true
pnpm --filter lovis-backend dev
