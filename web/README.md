# LUVIS Web Preview

A Vite + React showcase of the LUVIS experience. It features the zero-knowledge sign-in entrypoint, a Tinder-style swipe deck, and simulated reveals of Sui + Seal data once a mutual match occurs.

## Quick start

```bash
npm run setup:web   # install dependencies
npm run dev:web     # start Vite on http://localhost:5173
```

The client assumes the backend API is running at `http://localhost:3000`. Override it by creating a `.env` file based on `.env.example` and setting `VITE_API_BASE_URL`.

## What you can demo

- **Hero + zkLogin CTA** – Landing page with the immediate "lure" section and a zkLogin button so teammates can understand the onboarding flow.
- **Realtime health indicator** – The UI pings `/health` on load and on demand to confirm the API is available.
- **Swipe deck simulation** – A curated set of sample profiles highlight how interests and encrypted secrets appear when you swipe left/right.
- **Match reveal modal** – When both sides like each other, an overlay reveals the wallet, NFT profile token, and Seal channel that would unlock in production.

## Useful scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Launch the Vite development server. |
| `npm run build` | Generate a production build. |
| `npm run preview` | Preview the production build locally. |

## Folder structure

```
web/
├─ public/ (optional static assets)
├─ src/
│  ├─ App.tsx           # Landing + swipe flow
│  ├─ api/index.ts      # Backend helpers (health check)
│  ├─ main.tsx          # React bootstrap
│  └─ styles.css        # Neon glassmorphism styling
└─ vite.config.ts
```

Feel free to replace the mock profile data with live responses once the backend matchmaking API is available.
