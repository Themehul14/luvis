# LUVIS Project Status

## What is working today

### Frontend preview (web workspace)
- Vite-driven React preview showcases the zkLogin lure, swipe deck, and match reveal modal so stakeholders can visualize the intended experience while pinging the backend health endpoint for connectivity checks.【F:web/src/App.tsx†L94-L323】
- The welcome screen invites users to "Continue with zkLogin" and surfaces live backend status, but it only advances to the swipe deck locally without performing real authentication yet.【F:web/src/App.tsx†L152-L199】

### Backend API
- Express server boots with security middleware, rate limiting, REST routes (auth, profile, match, chat, admin), and Socket.IO messaging scaffolding on port 3000, exposing a `/health` probe for diagnostics.【F:backend/src/index.ts†L12-L145】【F:backend/src/index.ts†L198-L206】
- Supabase, Redis, and Sui helper layers exist with lazy client creation so we can manage users, profiles, matches, and blockchain side effects once credentials and infrastructure are configured.【F:backend/src/services/SupabaseService.ts†L1-L240】【F:backend/src/config/redis.ts†L1-L43】
- Authentication controller covers Google zkLogin verification (mocked), email sign-up/login flows, profile creation that mints a placeholder Sui NFT, and session utilities, providing the API surface we need to integrate real services later.【F:backend/src/controllers/AuthController.ts†L19-L266】

### Tooling and docs
- Repository README explains the local backend and web preview workflows so contributors can run both surfaces against `localhost` today.【F:README.md†L44-L94】
- Architecture documentation records where Walrus, Seal, Sui NFTs, zkLogin, and other components belong in the end-to-end system, guiding future integrations.【F:docs/ARCHITECTURE.md†L5-L193】

## What is missing or non-functional
- The zkLogin button in the web preview simply flips UI state—no actual Google OAuth, zkLogin proof generation, or wallet creation happens yet.【F:web/src/App.tsx†L126-L199】
- Backend Google verification returns mock payloads and tokens; Supabase, Walrus, Seal, and Sui calls require real credentials and infrastructure before they can succeed.【F:backend/src/controllers/AuthController.ts†L23-L75】【F:docs/ARCHITECTURE.md†L75-L102】
- Profile creation currently writes empty Walrus content IDs and image URLs, and Sui service methods are placeholders, so no NFT minting or storage uploads occur.【F:backend/src/controllers/AuthController.ts†L186-L227】
- Matching, chat encryption, randomness-driven curation, and mobile clients are scaffolded but not wired to production-ready logic or UI flows yet.【F:backend/src/index.ts†L56-L119】【F:docs/ARCHITECTURE.md†L84-L102】

## Plan to make the full Tinder-like experience real

1. **Implement zkLogin + Google OAuth**
   - Integrate Google OAuth on the client, exchange the ID token with the backend, and produce zkLogin proofs that derive Sui addresses per the documented flow.【F:docs/ARCHITECTURE.md†L75-L83】
   - Replace mocked verification in `AuthController.verifyGoogleToken` with real JWT validation and session issuance tied to Supabase Auth and Sui wallet derivation.【F:backend/src/controllers/AuthController.ts†L23-L76】

2. **Persist profiles with NFTs and Walrus storage**
   - Build a profile creation UI collecting the first photo plus core traits, upload the image to Walrus, and capture the returned content ID for on-chain metadata.【F:docs/ARCHITECTURE.md†L59-L66】【F:backend/src/controllers/AuthController.ts†L186-L214】
   - Flesh out `SuiService.createProfileNFT` to mint the NFT with Walrus-hosted metadata so profiles remain verifiable and user-owned.【F:backend/src/controllers/AuthController.ts†L186-L205】

3. **Matchmaking, randomness, and Seal-protected messaging**
   - Implement swipe APIs that log likes in Supabase, detect mutual matches, and mint a match NFT while seeding a Seal channel for encrypted chat as described in the architecture doc.【F:docs/ARCHITECTURE.md†L90-L101】
   - Use Sui randomness primitives to shuffle candidate decks and unlock deeper profile layers only after mutual consent, exposing the data through the mobile/web clients.【F:docs/ARCHITECTURE.md†L52-L102】

4. **Real-time chat and mobile parity**
   - Connect the React Native app to the authenticated backend, subscribe to Socket.IO rooms, and pipe messages through Seal so only matched users decrypt them.【F:backend/src/index.ts†L56-L119】【F:docs/ARCHITECTURE.md†L96-L101】
   - Mirror the Tinder-like deck and match reveal in the mobile UI, sharing components/services where practical to keep parity with the web preview.【F:docs/ARCHITECTURE.md†L32-L41】

5. **Production readiness**
   - Provision Supabase, Redis, Walrus, and Seal environments, load secrets via `.env`, and extend deployment scripts to configure monitoring and analytics as outlined in the architecture plan.【F:docs/ARCHITECTURE.md†L120-L190】【F:README.md†L32-L68】
   - Expand automated testing across contracts, API, and clients to guard the full zk-powered dating flow end-to-end.【F:docs/ARCHITECTURE.md†L137-L151】

By following this roadmap we bridge the current interactive demo into a production-ready LUVIS app that greets users with zkLogin, mints NFT-backed profiles, secures content in Walrus and Seal, and delivers the Tinder-like experience you described across web and mobile. For the detailed execution sequence, see the [Full-Stack Execution Plan](./IMPLEMENTATION_PLAN.md).
