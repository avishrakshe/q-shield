<p align="center">
  <img src="docs/screens/icon.png" width="96" alt="Q-Shield icon" />
</p>

<h1 align="center">Q-Shield</h1>

<p align="center">
  <b>Is this token quantum-safe? Point your phone at it and find out.</b><br/>
  A native Android app for the Solana Seeker that shows who controls a token, how exposed your wallet is,<br/>
  and lets you rehearse Solana's post-quantum key migration. It uses CoinGecko data and Mobile Wallet Adapter.
</p>

<p align="center">
  <a href="https://github.com/avishrakshe/q-shield/releases/latest/download/q-shield.apk"><b>⬇ Download the APK</b></a> ·
  <a href="https://q-grade.vercel.app/app">App page</a> ·
  <a href="https://q-grade.vercel.app">Q-Grade backend</a> ·
  <a href="#demo-video">Demo video</a>
</p>

<p align="center">
  <img alt="Native Android" src="https://img.shields.io/badge/native-Android%20(Expo%20%2F%20React%20Native)-3DDC84" />
  <img alt="Solana Mobile" src="https://img.shields.io/badge/Solana%20Mobile-MWA%20%2B%20SIWS%20%2B%20SGT%20%2B%20SKR-9945FF" />
  <img alt="CoinGecko" src="https://img.shields.io/badge/data-CoinGecko%20API-8DC63F" />
  <img alt="No API key in APK" src="https://img.shields.io/badge/API%20key%20in%20APK-none-2ea44f" />
  <img alt="Track" src="https://img.shields.io/badge/Long%20Tail-Seeker%20Mobile%20Apps-ff7a2f" />
</p>

---

## Contents

- [The problem](#the-problem)
- [What Q-Shield does](#what-q-shield-does)
- [Screenshots](#screenshots)
- [Judge's quick test (5 minutes)](#judges-quick-test-5-minutes)
- [How the CoinGecko API is used](#how-the-coingecko-api-is-used)
- [How Solana Mobile is used](#how-solana-mobile-is-used)
- [Why it only makes sense on a phone](#why-it-only-makes-sense-on-a-phone)
- [Where each judging criterion is met in the code](#where-each-judging-criterion-is-met-in-the-code)
- [Architecture](#architecture)
- [Setup and build](#setup-and-build)
- [Security and privacy](#security-and-privacy)
- [What was built during the hackathon](#what-was-built-during-the-hackathon)
- [Limits](#limits)

---

## The problem

Every Solana wallet, token authority and program upgrade key is an **Ed25519** key. A large enough quantum computer
can recover an Ed25519 private key from its public key. Solana is preparing a post-quantum key registry (its
**mainnet target is 31 March 2027**, a target rather than a promise). The registry protects only the keys whose
owners register a backup.

Today a holder cannot see:

- which of their tokens can still be **minted, frozen or upgraded by one key**,
- how much of their own wallet's value **depends on such keys**, or
- how to **put a post-quantum backup** in place.

Q-Grade's index rates **403 Solana tokens and programs**. It finds **$16.22B in value behind keys with no
post-quantum backup**, and **142 assets that a single key controls**. (The figures come live from
[`/api/v1/index`](https://q-grade.vercel.app/api/v1/index).)

**Who it's for:** Solana holders on their phones, especially Seeker owners. They want a yes or no before they buy a
token, and a checklist before Q-Day.

## What Q-Shield does

| #   | Feature                                           | What the user gets                                                                                                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Scan a token** (camera QR, paste, or clipboard) | A **Q-Grade** from AAA to D (or NR). A plain-language headline such as _"Nobody can mint, freeze or change this token any more"_. A **key map** showing who holds the mint, freeze, upgrade and permanent-delegate authorities, and how many keys an attacker must break. Also value at risk, holder concentration, liquidity, the migration path and CoinGecko security flags. |
| 2   | **Home dashboard**                                | The Solana PQ index: tokens rated, $ value behind single keys, the grade mix and a countdown to the PQ registry. Also the **most exposed** large tokens, the **safest blue chips**, tokens under **shared control**, and your watchlist.                                                                                                                                        |
| 3   | **Wallet exposure**                               | Connect with **Mobile Wallet Adapter**, or check any address read-only. Every holding is priced and graded. You see the value at risk, the number of tokens that depend on a single key, and a **4-step readiness checklist**.                                                                                                                                                  |
| 4   | **Post-quantum backup**                           | The app generates an **ML-DSA-44 (FIPS 204)** key pair on the phone and runs a sign/verify self-test. The seed is stored in hardware-backed secure storage. The app then **commits the key's SHA-256 hash onchain** to a devnet registry, in a transaction your wallet signs through MWA.                                                                                       |
| 5   | **Watchlist and alerts**                          | Watched tokens are re-checked in the background (Android WorkManager). A **push notification** fires when a grade drops or an authority holder changes. The free tier watches 3 tokens. **Seeker Genesis Token holders get an unlimited watchlist**, verified onchain.                                                                                                          |
| 6   | **Wallet tab**                                    | **Sign In With Solana**, sign message, sign transaction and sign-and-send, plus your **.skr domain**.                                                                                                                                                                                                                                                                           |

> Grades are transparent heuristics of exposure and readiness. They are **not security audits**. Q-Shield never says
> a key is broken. The backup registry is **Q-Grade's devnet prototype, not the official Solana PQ Key Registry**.

## Screenshots

|                                                      Home                                                       |                                                     Token report                                                     |                                                     Wallet exposure                                                      |                                                          PQ backup                                                          |
| :-------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screens/home.png" width="200" alt="Home: Solana PQ index, quick actions, most exposed tokens" /> | <img src="docs/screens/report.png" width="200" alt="Token report: Q-Grade dial, plain-language headline, key map" /> | <img src="docs/screens/exposure.png" width="200" alt="Wallet exposure: $427M priced, $397M at risk, per-token grades" /> | <img src="docs/screens/backup.png" width="200" alt="Post-quantum backup: devnet rehearsal, connect wallet, how it works" /> |
|          The live PQ index: 403 tokens rated, $16.22B behind single keys, and the most exposed tokens           |                               Q-Grade dial, a plain-language headline and the key map                                |                 A read-only check of a public wallet: 93% of its value depends on keys with no PQ backup                 |                     An ML-DSA-44 key generated on the phone, then committed on devnet with your wallet                      |

<p align="center"><sub>Real screenshots from a OnePlus Android phone running the release APK. The status bar is blanked.</sub></p>

### Demo video

▶ **Demo video (under 3 minutes):** _the link is added at submission._ It shows a token scan, the home index,
connecting with the wallet, the wallet exposure screen, the post-quantum backup committed on devnet, and watchlist
alerts.

## Judge's quick test (5 minutes)

You need an Android phone or emulator. A Seeker is optional.

1. **Install the APK.** It is in the GitHub release:
   [`q-shield.apk`](https://github.com/avishrakshe/q-shield/releases/latest/download/q-shield.apk). Allow installs
   from your browser if Android asks.
2. **Install a wallet.** On a Seeker, use its built-in Seed Vault wallet. Anywhere else, use Phantom, Solflare or
   the **Fake Wallet**: run `npx solana-mobile@latest device install fakewallet`, or get it from the
   [MWA releases page](https://github.com/solana-mobile/mobile-wallet-adapter/releases).
3. **Scan a token.** On _Scan_, tap a token in **Most exposed**, or paste
   `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` (JUP, rated AAA). A token's first report pulls live CoinGecko data
   and can take about 20 s. Later lookups are instant.
4. **Connect and sign.** Open _Exposure_ → **Connect wallet**. MWA opens your wallet. Approve it and your holdings
   are priced and graded.
5. **Sign an onchain transaction.** Open _Backup_ → **Generate backup key** → **Commit on devnet**. Your wallet signs
   a devnet transaction to the registry program. Set the cluster to devnet in _Settings_; it is the default. You need
   a little devnet SOL, which [faucet.solana.com](https://faucet.solana.com) provides.
6. **Try the rest.** Tap **Watch** on a report to add it to your watchlist. Notifications arrive when something
   changes. The _Wallet_ tab has Sign In With Solana and sign-message.

## How the CoinGecko API is used

CoinGecko data drives every grade, price and risk figure in the app. The app **never calls CoinGecko directly** and
**no API key ships in the APK**. Every request goes to the Q-Grade backend, which keeps the key server-side
([`qgrade-api.ts`](src/features/qgrade/data-access/qgrade-api.ts)).

| App screen      | Backend route (Q-Grade)                                                                                                             | CoinGecko endpoints behind it                                                                                                                                                                                                                                 | What the data drives                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Token report    | [`GET /api/v1/report/:mint`](https://github.com/avishrakshe/Q-Grade/blob/main/apps/web/app/api/v1/report/%5Bmint%5D/route.ts)       | `/onchain/networks/solana/tokens/{address}/info` (security: mint/freeze authority, flags) · `/onchain/networks/solana/tokens/{address}/top_holders` · `/onchain/networks/solana/tokens/{address}/pools` · `/onchain/networks/solana/tokens/multi/{addresses}` | Grade, key map, holder concentration, liquidity, value at risk, security flags              |
| Wallet exposure | [`GET /api/v1/wallet/:address`](https://github.com/avishrakshe/Q-Grade/blob/main/apps/web/app/api/v1/wallet/%5Baddress%5D/route.ts) | `/onchain/simple/networks/solana/token_price/{addresses}` · `/onchain/networks/solana/tokens/multi/{addresses}`                                                                                                                                               | USD value of each holding, value at risk, names and logos                                   |
| Home index      | [`GET /api/v1/index`](https://github.com/avishrakshe/Q-Grade/blob/main/apps/web/app/api/v1/index/route.ts)                          | Snapshot built by the Q-Grade scanner from `/coins/markets` · `/coins/list` (Solana mints) · `/onchain/pools/megafilter` · `/onchain/networks/solana/tokens/multi/{addresses}` · `/onchain/networks/solana/tokens/{address}/info`                             | 403-asset universe, $ behind single keys, most exposed / safest / shared lists, market caps |
| Token logos     | [`GET /api/v1/img`](https://github.com/avishrakshe/Q-Grade/blob/main/apps/web/app/api/v1/img/route.ts)                              | CoinGecko image CDN (allowlisted proxy)                                                                                                                                                                                                                       | Logos on networks that block the CDN                                                        |

All endpoint calls are in [`packages/core/src/cg/endpoints.ts`](https://github.com/avishrakshe/Q-Grade/blob/main/packages/core/src/cg/endpoints.ts)
in the backend repo.

**Attribution.** The attribution line that the backend returns is shown under every report, wallet summary and the
home index:
[report card](src/features/qgrade/ui/qgrade-ui-report-card.tsx), [exposure](src/features/qgrade/qgrade-feature-exposure.tsx),
[home](src/features/qgrade/qgrade-feature-scan.tsx). There is also a _"via CoinGecko"_ label on security flags and a
_Data by CoinGecko_ link in Settings. The app follows the
[CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide).

## How Solana Mobile is used

| Capability                         | How Q-Shield uses it                                                                                                                                                                                                     | Code                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **Official template**              | Scaffolded with `npx solana-mobile@latest create --template expo-kit-wallet`                                                                                                                                             | [`package.json`](package.json)                                                                                                  |
| **Mobile Wallet Adapter: connect** | The Exposure screen connects the wallet and reads its holdings                                                                                                                                                           | [`qgrade-feature-exposure.tsx`](src/features/qgrade/qgrade-feature-exposure.tsx) (`useMobileWallet().connect`)                  |
| **MWA: sign and send**             | The PQ backup `register` / `update` instruction is built with `@solana/kit`. It writes a 32-byte commitment and a scheme mask to the PDA `["backup", owner]` and is sent with `signAndSendTransactionMessageWithSigners` | [`pq-backup.ts`](src/features/qgrade/data-access/pq-backup.ts)                                                                  |
| **Onchain program**                | Anchor program `FBvWi26i3TLjrXRkKGHknSNFGCwhAbZ82GR41hSMZYud` on **devnet**. The app reads the record back to show _confirmed_                                                                                           | [program source](https://github.com/avishrakshe/Q-Grade/blob/main/programs/backup_registry/programs/backup_registry/src/lib.rs) |
| **Sign In With Solana**            | SIWS, sign message and sign transaction in the Wallet tab                                                                                                                                                                | [`execute-wallet-sign-in.tsx`](src/features/wallet/util/execute-wallet-sign-in.tsx)                                             |
| **Seeker Genesis Token**           | SGT holders get an unlimited watchlist (Pro), checked onchain with `@solana-mobile/skr-genesis-token`                                                                                                                    | [`use-has-seeker-genesis-token.ts`](src/features/wallet/data-access/use-has-seeker-genesis-token.ts)                            |
| **SKR domains**                    | Shows the wallet's primary `.skr` name                                                                                                                                                                                   | [`use-get-primary-skr-domain.ts`](src/features/wallet/data-access/use-get-primary-skr-domain.ts)                                |
| **Solana RPC**                     | Mainnet RPC on the device for the SGT and `.skr` lookups, and devnet RPC to read the backup record back. The backend reads balances and authorities                                                                      | [`mainnet-rpc.ts`](src/features/wallet/data-access/mainnet-rpc.ts)                                                              |

## Why it only makes sense on a phone

- **Camera:** scan a token's QR code from a poster, a tweet on another screen, or a friend's phone
  ([`CameraView`](src/features/qgrade/qgrade-feature-scan.tsx)).
- **Push notifications and background work:** the watchlist re-checks in the background and alerts you when a
  token's control changes ([`notifications.ts`](src/features/qgrade/data-access/notifications.ts)).
- **Hardware-backed key storage:** the ML-DSA backup seed lives in Android Keystore through `expo-secure-store`,
  set to _when unlocked, this device only_ ([`pq-backup.ts`](src/features/qgrade/data-access/pq-backup.ts)).
- **The wallet is on the device:** MWA and the Seeker's Seed Vault sign the registry commitment, and no key leaves
  the phone.

## Where each judging criterion is met in the code

| Criterion                  | Evidence                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Usefulness**             | It answers a real question before you buy a token, and one before Q-Day. The home index shows the scale ($16.22B behind single keys). Watchlist alerts bring users back every week.                                                                                                                                          |
| **CoinGecko data at work** | CoinGecko security, holder, pool and price data are the inputs to every grade. See the [table above](#how-the-coingecko-api-is-used) and the [backend endpoints](https://github.com/avishrakshe/Q-Grade/blob/main/packages/core/src/cg/endpoints.ts).                                                                        |
| **Execution**              | Release APK in [GitHub Releases](https://github.com/avishrakshe/q-shield/releases/latest). Tested on a physical Android phone. Timeouts, retries, skeletons, error states and logo fallbacks are in [`qgrade-feature-scan.tsx`](src/features/qgrade/qgrade-feature-scan.tsx) and [`ui-kit.tsx`](src/features/ui/ui-kit.tsx). |
| **Solana integration**     | MWA connect and sign, a real onchain program write and read-back, SIWS, plus SGT and SKR. See [How Solana Mobile is used](#how-solana-mobile-is-used).                                                                                                                                                                       |
| **Design and demo**        | A custom design system ([`ui-tokens.ts`](src/features/ui/ui-tokens.ts)) with motion presets ([`ui-motion.ts`](src/features/ui/ui-motion.ts)) and a plain-language copy for every grade ([`qgrade-ui-report-card.tsx`](src/features/qgrade/ui/qgrade-ui-report-card.tsx)).                                                    |
| **Seeker bonus**           | SGT-gated Pro tier, `.skr` names, and an arm64 release build ready for the dApp Store.                                                                                                                                                                                                                                       |

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Android phone / Seeker"]
    UI["Q-Shield (Expo, React Native)"]
    W["Wallet (MWA / Seed Vault)"]
    KS["Android Keystore (ML-DSA seed)"]
    BG["WorkManager (watchlist checks)"]
  end
  subgraph Backend["Q-Grade backend (Vercel)"]
    API["/api/v1/report · wallet · index · img"]
  end
  CG["CoinGecko API (key server-side)"]
  RPC["Solana mainnet RPC"]
  REG["Backup registry program (devnet)"]

  UI -- HTTPS, no key --> API
  BG --> API
  API --> CG
  API --> RPC
  UI <-- sign / connect --> W
  W -- signed tx --> REG
  UI -- read record --> REG
  UI --> KS
```

| Layer        | Stack                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| App          | Expo SDK 58, React Native 0.88, expo-router, Reanimated 4, TanStack Query, Uniwind                                     |
| Solana       | `@wallet-ui/react-native-kit` (MWA), `@solana/kit`, `@solana-mobile/skr-genesis-token`, `@solana-mobile/skr-domain`    |
| Post-quantum | `@noble/post-quantum` (ML-DSA-44), `expo-secure-store`                                                                 |
| Device       | `expo-camera`, `expo-notifications`, `expo-background-task`                                                            |
| Backend      | Next.js on Vercel ([avishrakshe/Q-Grade](https://github.com/avishrakshe/Q-Grade)), with CoinGecko Pro API + Solana RPC |

## Setup and build

**Requirements:** Node ≥ 20, JDK 17, Android SDK (API 35+), and an emulator or Android device. MWA needs a
development or release build; it does not work in Expo Go.

```bash
git clone https://github.com/avishrakshe/q-shield && cd q-shield
npm install
cp .env.example .env              # optional: only to point at another Q-Grade backend
npx solana-mobile@latest doctor   # checks the Android toolchain
npx solana-mobile@latest device install fakewallet
npm run android                   # development build on a device or emulator
```

To build the release APK:

```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# → android/app/build/outputs/apk/release/app-release.apk
```

**Environment.** [`.env.example`](.env.example) contains one public variable, `EXPO_PUBLIC_QGRADE_API`, which
defaults to `https://q-grade.vercel.app`. The app needs **no secrets**.

## Security and privacy

- **No API keys in the APK or the repo.** CoinGecko is called only by the backend.
- **The post-quantum seed never leaves the device.** Only its SHA-256 commitment goes onchain. Export sits behind a
  warning.
- **The app never asks for a seed phrase or private key.** Every signature happens in your wallet through MWA.
- **Read-only address checks** let you inspect any wallet without connecting.

## What was built during the hackathon

Q-Shield is a **new project, built from scratch during the Long Tail build window** (first commit
13 Dec 2026; see [commit history](https://github.com/avishrakshe/q-shield/commits/main)). It started from the
official Solana Mobile template, and the following were built on top of it:

- the Scan, Home, Exposure, Backup and Watchlist features (`src/features/qgrade/`),
- the ML-DSA-44 backup key and the devnet registry flow,
- the background watchlist with notifications, and the SGT-gated Pro tier,
- a custom ember design system, motion, skeleton and error states,
- the backend routes `/api/v1/index` and `/api/v1/img`, added to Q-Grade for this app.

The Q-Grade web index ([q-grade.vercel.app](https://q-grade.vercel.app)) is a **separate entry in a different
track**. Q-Shield uses its public API as its backend, in the same way it would use any other API.

## Limits

- A token outside Q-Grade's snapshot is graded live, and shows NR if the RPC is slow.
- Custodial and MPC keys look like single keys onchain.
- The devnet registry protects nothing on mainnet. It is a rehearsal of the flow.
- Background checks run when Android allows them, at least 15 minutes apart. They are not real-time.

---

<p align="center"><sub>Market and onchain data provided by <a href="https://www.coingecko.com">CoinGecko</a>. Built on Solana for the Superteam × CoinGecko Long Tail hackathon.</sub></p>
