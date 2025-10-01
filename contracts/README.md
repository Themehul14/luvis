# LUVIS Move Contracts

This package defines the `lovis_profile` module that mints and manages soulbound dating profiles on Sui. Each profile stores metadata, Walrus bundle references, and timestamps so the backend can prove that the NFT was created or updated after a successful zkLogin.

## Building locally

```bash
pnpm build:contracts
```

or, if you prefer raw Sui CLI commands:

```bash
sui move build
```

## Publishing to testnet

1. Ensure your Sui CLI is connected to testnet and that your active address has enough funds for gas.
2. Publish the package:
   ```bash
   sui client publish --gas-budget 100000000
   ```
3. Copy the published `packageId` from the CLI output and place it in:
   - `backend/.env` as `SUI_PROFILE_PACKAGE_ID`
   - `web/.env` (if you surface it client-side)

## Contract highlights

- `create` – mints a new profile NFT using the sender as the owner and records Walrus bundle IDs.
- `update` – refreshes metadata while emitting an event and bumping the on-chain timestamp.
- `set_active` – toggles whether a profile should appear in discovery flows.
- `burn` – lets the owner delete their profile object entirely.

All entry functions require the zkLogin sponsor to supply the shared testnet `Clock` object and the transaction context so every update carries a verifiable timestamp.
