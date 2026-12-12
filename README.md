# Q-Shield

**Your Solana wallet's post-quantum readiness, on your phone.** A native Android app for the Seeker, built from the official
Solana Mobile template (`npx solana-mobile@latest create --template expo-kit-wallet`), with Mobile Wallet Adapter.

Q-Shield answers three questions for a Solana user:

1. **Who controls this token?** Scan a QR code or paste a mint, and get a plain-language report: can a single key mint, freeze or
   rewrite it, and could that key move to post-quantum protection?
2. **How exposed is my wallet?** Connect with MWA and see every holding valued and graded, plus a readiness checklist
   (starting with: _was this wallet created from a seed phrase?_, because Solana's planned recovery path covers seed-derived keys).
3. **Can I rehearse the migration?** Generate an ML-DSA-44 (FIPS 204) backup key on the phone and commit to it on a devnet
   registry, signing with your wallet.

> Grades are transparent heuristics of exposure and readiness, **not security audits**. Q-Shield does not detect attacks and
> never says a key is broken. The backup registry is **Q-Grade's devnet prototype, not the official Solana PQ Key Registry**
> (mainnet target 31 March 2027 — a target, not a promise).

## Screens

| Tab          | What it does                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Scan**     | Paste, clipboard or camera QR → Q-Grade exposure report: grade (AAA…D/NR), who holds each authority, keys to compromise, value at risk, holder keys, concentration, migration path, PQ backup, CoinGecko security flags. Add to watchlist. |
| **Exposure** | MWA connect → holdings priced and graded, value depending on keys without a PQ backup, readiness checklist, Seeker Genesis Token check.                                                                                                    |
| **Backup**   | ML-DSA-44 keygen + sign/verify self-test on device; seed kept in Android Keystore-backed `expo-secure-store`; export behind a warning; SHA-256 commitment written to the devnet registry via MWA (register or rotate).                     |
| **Tools**    | The template's MWA actions (sign in, sign message, sign / send transaction) — kept for testing the wallet connection.                                                                                                                      |
| **Settings** | Cluster (devnet default) and theme.                                                                                                                                                                                                        |

**Watchlist and notifications.** Watched tokens are re-checked in the background (`expo-background-task`, Android WorkManager,
~15 min minimum). A local notification fires when a grade drops or an authority holder changes, and when your backup commitment
is confirmed. Free: 3 tokens. **Pro (Seeker Genesis Token holders): unlimited**, verified onchain with
`@solana-mobile/skr-genesis-token`.

## How Solana Mobile is used

- **Mobile Wallet Adapter** via `@wallet-ui/react-native-kit`: connect, and sign-and-send of the registry transaction
  (`register` / `update` on program `FBvWi26i3TLjrXRkKGHknSNFGCwhAbZ82GR41hSMZYud`, devnet). Tested with Fake Wallet
  (`npx solana-mobile@latest device install fakewallet`).
- **Seeker Genesis Token** check for the Pro watchlist.
- `@solana/kit` builds the registry instruction (Anchor discriminator + 32-byte commitment + scheme mask) and derives the PDA
  `["backup", owner]`.

## How the CoinGecko API is used

Through the **Q-Grade backend only** — no API key ships in this APK. The app calls:

- `GET https://q-grade.vercel.app/api/v1/report/<mint>` — built from CoinGecko `/onchain/networks/solana/tokens/{addr}/info`,
  `/top_holders`, `/pools` and `/tokens/multi`, plus Solana RPC.
- `GET https://q-grade.vercel.app/api/v1/wallet/<address>` — CoinGecko `/onchain/simple/networks/solana/token_price` and
  `/tokens/multi` for prices and names, Solana RPC for balances and grades.

"Data provided by CoinGecko" is shown under every report and wallet summary. Backend source: https://github.com/avishrakshe/Q-Grade

## Run it

Requirements: Node ≥ 20, JDK 17, Android SDK (API 35+), an emulator or a Seeker. MWA needs a development build (not Expo Go).

```bash
npm install
npx solana-mobile@latest doctor
npx solana-mobile@latest emu start <name> --tune
npx solana-mobile@latest device install fakewallet
npm run android
```

Copy `.env.example` to `.env` only to point at a different Q-Grade backend.

## Limits

- Grades for tokens outside Q-Grade's snapshot are computed live and may show NR if the RPC is slow.
- Custodial and MPC keys look like single keys onchain.
- The devnet registry protects nothing on mainnet; it rehearses the flow.
- Background checks run when Android allows; they are not real-time.
