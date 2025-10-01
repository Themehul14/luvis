# LUVIS Full-Stack Execution Plan

This document translates the current project status into a concrete action plan for delivering the Tinder-style zkLogin experience described by stakeholders. It summarizes what already exists, highlights the missing functionality, and enumerates the implementation steps for each subsystem so "everything works" end to end.

## 1. Experience walkthrough (target state)

1. User lands on the welcome screen and taps **Continue with zkLogin**.
2. Browser launches Google OAuth, returns an ID token, and derives a zkLogin proof tied to a unique Sui address.
3. Backend verifies the proof, provisions the user in Supabase, and issues a session plus an Sui wallet keypair.
4. User uploads a hero photo and base profile facts. Image is pinned to Walrus, metadata stored in Supabase.
5. Backend mints a profile NFT on Sui containing Walrus metadata and ties the on-chain object to the Supabase profile.
6. Swipe deck pulls randomized candidates using Sui randomness, logging likes/passes in Supabase.
7. Mutual likes mint a match NFT, unlock deeper profile details, and open a Seal-powered chat channel.
8. Matched users exchange encrypted messages via Socket.IO + Seal while additional optional reveals (documents, interests) stay governed by NFT permissions.

## 2. Current coverage vs gaps

| Layer | What exists today | Gaps to address |
| --- | --- | --- |
| Frontend (web preview) | Vite/React experience with zkLogin CTA, fake swipe deck, match modal, backend health ping. | No real auth, image capture, or API wiring. Needs Google OAuth UI, Walrus uploads, swipe/match state from backend. |
| Mobile (React Native) | Project scaffolding only. | Mirror web flows, integrate auth/matching/chat APIs, reuse shared services. |
| Backend API | Express server, routers, mocked auth, Supabase/Redis/Sui clients, Socket.IO skeleton. | Replace mocks, implement zkLogin verification, Walrus storage handlers, NFT minting, matchmaking logic, Seal encryption, randomness usage. |
| Blockchain + protocols | Architecture docs, placeholder service methods. | Deploy Sui Move packages, configure Walrus/Seal infra, write production logic. |
| Tooling & DX | Setup scripts, README docs, project status. | Need end-to-end dev scripts, integration tests, contract deployment automation. |

## 3. Integration roadmap

### 3.1 Authentication & wallet creation

1. **Frontend**
   - Install Google OAuth SDK, prompt login when zkLogin CTA pressed.
   - Generate zkLogin inputs (JWT, randomness, user salt) client-side; hand proof + Google credential to backend.
2. **Backend**
   - Validate Google ID token (clock skew, audience) via Google certs.
   - Call Sui zkLogin verifier to derive address + proof package.
   - Store wallet salt and user metadata in Supabase, returning a session token + wallet address.
3. **Testing & rollout**
   - Add integration tests mocking Google + Sui endpoints.
   - Include feature flag to fall back to mock flow for demos.

### 3.2 Profile onboarding with Walrus + NFTs

1. **Image handling**
   - Build upload UI allowing single hero photo (with preview + cropping).
   - Send image to backend; backend pushes to Walrus (`/upload`) and receives content ID (CID).
2. **Metadata storage**
   - Persist profile basics (display name, age, prompts) in Supabase alongside Walrus CID.
   - Construct NFT metadata JSON (Walrus CID for image, profile attributes).
3. **NFT minting**
   - Implement `SuiService.createProfileNFT` using deployed Move package; store NFT object ID on profile.
   - Expose REST endpoint that returns minted NFT data to frontend.
4. **Verification**
   - Unit test Walrus client + Sui mint pipeline using devnet credentials.
   - Add health check covering Walrus connectivity and Move package version.

### 3.3 Swipe, matches, and Sui randomness

1. **Candidate feed**
   - Implement `/profiles/feed` endpoint pulling pool from Supabase, seeded by Sui randomness oracle.
   - Cache randomized queues in Redis per user to avoid duplicates.
2. **Interactions**
   - Create `/swipe` POST API logging likes/passes.
   - On mutual like, mint Match NFT (Sui) and mark match in Supabase.
3. **Frontend**
   - Connect swipe deck to feed + swipe APIs, handle optimistic updates, reveal deeper info on matches.
4. **Analytics**
   - Track randomness seeds and match events for debugging.

### 3.4 Seal-powered messaging

1. **Channel provisioning**
   - Integrate Seal SDK on backend to create encrypted channels when match NFT minted.
   - Store Seal channel ID and key material in Supabase.
2. **Socket.IO bridge**
   - Authenticate Socket.IO connections using session token + Seal credentials.
   - Relay messages through Seal for encryption/decryption before emitting.
3. **Frontend/Mobile chat**
   - Build chat UI components (message bubbles, typing indicators) that call Seal helpers.
   - Add offline storage for recent chats.

### 3.5 Operations & deployment

1. Provision managed Supabase, Redis, Walrus, Seal, and Sui nodes (testnet/mainnet).
2. Expand `scripts/setup-env.sh` to fetch secrets, configure `.env` for all services.
3. Write CI workflows: linting, unit tests, integration tests, Move package publishing.
4. Document staging/prod deployment via `docs/DEPLOYMENT.md` (include infra diagrams).

## 4. Milestone timeline (suggested)

| Milestone | Duration | Deliverables |
| --- | --- | --- |
| M1: Auth foundation | 1.5 weeks | Google OAuth UI, backend verification, Supabase user store, wallet derivation. |
| M2: Profile NFTs | 2 weeks | Walrus upload path, NFT minting, profile UI, Supabase schema updates. |
| M3: Matching core | 1.5 weeks | Randomized feed, swipe APIs, match NFTs, frontend integration tests. |
| M4: Secure chat | 2 weeks | Seal integration, Socket.IO messaging, mobile chat parity. |
| M5: Polish & launch | 2 weeks | QA, analytics, deployment pipelines, documentation updates. |

## 5. Reference documents

- [PROJECT_STATUS](./PROJECT_STATUS.md) — snapshot of current capabilities and gaps.
- [ARCHITECTURE](./ARCHITECTURE.md) — system design and component responsibilities.
- [SUPABASE_INTEGRATION](./SUPABASE_INTEGRATION.md) — database schema and service layer details.
- [DEPLOYMENT](./DEPLOYMENT.md) — infrastructure and rollout considerations.

Keeping this plan up to date ensures every team member understands how Walrus, Seal, NFTs, and Sui randomness fit together and what remains to deliver the full LUVIS experience.
