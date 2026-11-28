# BSTC Wallet Handover Document

## 1. Project Goal
**BSTC Wallet** is an institutional-grade, cross-platform non-custodial cryptocurrency mobile wallet built with **React Native (0.86.3)**, **Expo SDK 57**, **TypeScript**, and the **Obsidian Terminal** fintech design system.

The core objective is providing sovereign cryptographic key management with hardware-backed security, zero private key exposure to the JavaScript engine, and direct node communication for balance querying, fee estimation, and EIP-1559 transaction signing and broadcasting on Ethereum Mainnet and Sepolia testnet.

---

## 2. What Has Been Completed

### A. Android Native Keystore & Cryptographic Layer
- **Trust Wallet Core 4.7.3 JNI Integration**: Native wallet lifecycle, address derivation, and transaction signing are executed entirely in native Kotlin/C++ code.
- **Hardware-Backed Keystore Encryption**:
  - `AesGcmCrypto.kt`: Uses Android Keystore (`AndroidKeyStore`) to generate a non-exportable 256-bit AES master key operating in GCM mode with a 12-byte IV and 128-bit authentication tag.
  - `WalletStorage.kt`: Encrypted mnemonic payload stored on private internal storage using `AtomicFile` to eliminate file corruption risks during write operations.
- **Wallet Lifecycle & Session Management**:
  - `WalletManager.kt`: Encapsulates wallet initialization, BIP-39 mnemonic creation, restoration, address derivation (`m/44'/60'/0'/0/0`), and session locking/unlocking.
  - Concurrency protected with a private mutual-exclusion lock (`synchronized(walletLock)`).
  - Keystore status synchronized via `getStatus()` (`initialized`, `created`, `locked`, `error`).
- **Native EIP-1559 Transaction Signing**:
  - Native signing via `AnySigner.nativeSign` with `CoinType.ETHEREUM`.
  - Supports both native ETH transfers (`amountWei > 0`, `data = null`) and ERC-20 contract calls (`amountWei = "0"`, `data = 0x...` calldata hex bytes).
  - Private key is derived on-demand from `HDWallet.getKeyForCoin(CoinType.ETHEREUM)` in native memory and wiped immediately after signing.
  - Validates recipient hex address (`isAddress`), chain ID, nonce, gas limit, max fee per gas, max priority fee per gas, and active sender matching.
  - Rejects signing attempts when the keystore session is locked (`IllegalStateException`).
  - Serializes protobuf `Ethereum.SigningInput` with `ByteString` big-endian encoding, outputting enveloped raw transaction hex (`0x02...`).

### B. Ethereum Blockchain Connectivity & ERC-20 Engine (viem 2.58.0)
- **Node RPC Client (`src/config/rpc.ts`, `src/services/ethereum/client.ts`)**:
  - Configured for Ethereum Mainnet (Chain ID 1, ETH) and Sepolia Testnet (Chain ID 11155111, SepoliaETH).
  - Supports runtime custom RPC URL overrides with automatic fallback endpoints.
  - Live chain ID verification, block number query, and balance normalization.
- **ERC-20 Token Support (`src/config/tokens.ts`, `src/services/ethereum/tokens.ts`)**:
  - Verified Circle Sepolia USDC contract address (`0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`, 6 decimals) grounded in official Circle developer documentation.
  - Metadata queries (`name`, `symbol`, `decimals`) via `viem` `erc20Abi`.
  - Balance retrieval using `balanceOf` and formatting using `formatUnits`.
- **Transaction Preparation & Dual-Balance Verification (`src/services/ethereum/transactions.ts`)**:
  - Input validation: checks valid address, non-zero transfer, non-contract recipient address, and token decimals precision limits (rejecting floating-point truncation).
  - Calldata encoding: encodes `transfer(address,uint256)` via `encodeFunctionData` (`0xa9059cbb`) using pure `bigint` arithmetic.
  - Fee estimation: EIP-1559 gas estimation with 1 gwei floor; gas limit estimation with 65k floor and 20% safety buffer.
  - Dual-balance enforcement: verifies both sender token balance >= transfer amount AND sender ETH balance >= estimated gas fee before signing.
  - Broadcasting & Confirmation: in-flight duplicate submission locks; broadcasts signed raw hex via `client.sendRawTransaction`; polls receipt confirmation via `waitForTransactionReceipt`.

### C. State Layer & UI State Coupling
- **Startup Synchronization (`src/app/_layout.tsx`)**:
  - Gated root navigation redirection on `isLoading`, preventing startup race conditions where an active wallet keystore was momentarily assumed non-existent before `refreshStatus()` resolved.
- **Wallet State Store (`src/state/wallet-state.tsx`)**:
  - Manages wallet status, address, active chain, native & token balances, pending transaction tracks, and error states.
  - Exposes actions: `createWallet`, `importWallet`, `lockWallet`, `unlockWallet`, `getRecoveryPhrase`, `sendEth`, `sendErc20`, `refreshBalance`, `setActiveChain`.
- **Portfolio & Home (`src/hooks/usePortfolio.ts`, `src/app/(tabs)/index.tsx`)**:
  - Purged all hardcoded mock portfolios (`$24,582.40`, fake Bitcoin/Solana/USDT).
  - Dynamically calculates portfolio value from real on-chain ETH and Sepolia USDC balances.
  - Network switching updates balance, symbol (`ETH` vs `SepoliaETH`), and token cards in real time.
  - Displays error banners on RPC failure; dims disabled actions (Buy/Swap).
- **History & Details (`src/app/(tabs)/history.tsx`, `src/app/history/[id].tsx`)**:
  - Purged static `MOCK_HISTORY`.
  - Connects directly to local tracked transactions with real hashes, timestamps, gas details, status badges, and external Etherscan links.
- **Send & Receive (`src/app/send/index.tsx`, `src/app/send/recipient.tsx`, `src/app/receive/index.tsx`)**:
  - Dynamic token selector, live balance display, and gas fee estimation.
  - Integrated `Clipboard.getStringAsync()` for pasting addresses and recovery phrases.
  - Dynamic QR code generation for the active address.
  - Added upfront `EmptyState` with `Unlock Wallet` action when the keystore session is locked.
- **Settings & Account Security (`src/app/(tabs)/settings.tsx`, `src/app/settings/account.tsx`, `src/app/settings/security.tsx`)**:
  - Removed dummy user profiles ("Alex Vance").
  - Displays active wallet name, truncated address, derivation standard (BIP-39/BIP-44), and Android Keystore AES-256-GCM enclave status.
  - Added "Session & Lock" section with live "Lock Wallet Now" / "Unlock Wallet" toggling.
  - Direct link to view seed phrase via `getRecoveryPhrase()`.

---

## 3. Current State of the Project

- **Readiness**: **~50% - 55%** (Functional Android Alpha / Developer Preview).
- **Git Repository**: Root repository at `/home/liebe/Projects/BSTC` tracked to `git@github.com:ayanmajumdar-m/BSTC.git` on branch `main`.
- **Platform Support**:
  - **Android**: Fully functional for wallet creation, keystore storage, ETH/USDC querying, signing, and broadcasting.
  - **iOS**: Scaffolding only (`BstcWalletModule.swift` is unimplemented).
- **Environment**:
  - Linux (Fedora), Node v26.13.0
  - React Native 0.86.3, React 19.2.3, Expo SDK 57.0.24, viem 2.58.0
  - Android compileSdk 36, targetSdk 36, minSdk 24, Kotlin 2.1.20, Gradle 8.13+
  - Trust Wallet Core 4.7.3

---

## 4. Files Created or Modified

| Path | Status | Purpose |
| :--- | :---: | :--- |
| `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/WalletManager.kt` | Created | Native wallet lifecycle, keystore operations, Trust Wallet Core 4.7.3 signing |
| `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/AesGcmCrypto.kt` | Created | Android Keystore 256-bit AES-GCM encryption/decryption helper |
| `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/WalletStorage.kt` | Created | Encrypted atomic file persistence for wallet mnemonic |
| `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/BstcWalletModule.kt` | Modified | Expo native module bridge exposing methods to React Native |
| `bstc-wallet/modules/bstc-wallet/android/build.gradle` | Modified | Added Trust Wallet Core 4.7.3 dependencies and protobuf runtime |
| `bstc-wallet/modules/bstc-wallet/src/BstcWalletModule.ts` | Modified | TypeScript bridge interface and type definitions |
| `bstc-wallet/src/config/rpc.ts` | Created | Ethereum Mainnet and Sepolia RPC configuration |
| `bstc-wallet/src/config/tokens.ts` | Created | Verified Circle Sepolia USDC token registry |
| `bstc-wallet/src/services/ethereum/client.ts` | Created | viem RPC client creation, balance, block number, and network queries |
| `bstc-wallet/src/services/ethereum/tokens.ts` | Created | ERC-20 metadata and `balanceOf` querying engine |
| `bstc-wallet/src/services/ethereum/transactions.ts` | Created | EIP-1559 preparation, gas estimation, calldata encoding, dual-balance verification, broadcast |
| `bstc-wallet/src/services/ethereum/__tests__/ethereum.test.ts` | Created | 17 unit tests for RPC client, fees, balance formatting, signing, and broadcasting |
| `bstc-wallet/src/services/ethereum/__tests__/tokens.test.ts` | Created | 20 unit tests for ERC-20 registry, metadata, balance query, calldata, and dual-balance checks |
| `bstc-wallet/scripts/register-loader.mjs` & `ts-resolver.mjs` | Created | Node test loaders for executing TypeScript tests with path alias resolution |
| `bstc-wallet/src/state/wallet-state.tsx` | Modified | React Context state store managing native wallet, viem balances, and active transactions |
| `bstc-wallet/src/hooks/usePortfolio.ts` | Modified | Portfolio balance calculation dynamically computed from on-chain balances |
| `bstc-wallet/src/services/mockWallet.ts` | Modified | Purged mock transaction histories; added USDC branch with Circle Sepolia contract |
| `bstc-wallet/src/app/_layout.tsx` | Modified | Gated root navigation redirection on `isLoading` |
| `bstc-wallet/src/app/(tabs)/index.tsx` | Modified | Live portfolio header, error state banner, disabled quick action indicators |
| `bstc-wallet/src/app/(tabs)/history.tsx` | Modified | Live transaction history feed and empty state |
| `bstc-wallet/src/app/(tabs)/settings.tsx` | Modified | Connected profile card to active wallet name, address, and network |
| `bstc-wallet/src/app/(tabs)/web3.tsx` | Modified | Bound network badges and truncated address |
| `bstc-wallet/src/app/history/[id].tsx` | Modified | Connected transaction details to real tracked transaction state |
| `bstc-wallet/src/app/onboarding/import.tsx` | Modified | Replaced dummy words in `handlePaste` with `Clipboard.getStringAsync()` |
| `bstc-wallet/src/app/onboarding/cloud-backup.tsx` | Modified | Connected active wallet address to backup display |
| `bstc-wallet/src/app/send/index.tsx` | Modified | Live balance, gas estimation, USDC transfer, and locked state recovery |
| `bstc-wallet/src/app/send/recipient.tsx` | Modified | Clipboard paste and real recent recipient list |
| `bstc-wallet/src/app/receive/index.tsx` | Modified | Active address QR code, copy button, and locked state recovery |
| `bstc-wallet/src/app/settings/account.tsx` | Modified | Active wallet address copy, network display, and enclave security tier |
| `bstc-wallet/src/app/settings/security.tsx` | Modified | Added session lock/unlock toggle and manual seed phrase view row |
| `bstc-wallet/src/app/settings/network-management.tsx` | Modified | Active networks configured for Mainnet & Sepolia; other chains marked unsupported |
| `bstc-wallet/src/app/buy/*` & `swap/*` | Modified | Replaced fake MoonPay/Uniswap simulators with clean `EmptyState` explaining unbuilt status |
| `bstc-wallet/src/app/web3/approvals.tsx` | Modified | Purged fake unlimited approvals; displays clean empty state |
| `bstc-wallet/modules/bstc-wallet/android/src/androidTest/...` | Created | Android instrumentation tests for keystore crypto, storage, and Trust Wallet Core signing |
| `HANDOVER.md` | Modified | Comprehensive technical handover document for future sessions |

---

## 5. Important Decisions and Assumptions

1. **Security-First Enclave Boundary**:
   - Private keys and mnemonics are stored exclusively in native Android memory and hardware-backed keystore files. They are never serialized across the React Native bridge, except when the user explicitly opens `SecretPhraseScreen` to verify their backup.
2. **Viem for RPC & Networking, Trust Wallet Core for Signing**:
   - Viem handles transaction preparation, gas fee estimation, calldata encoding, broadcasting, and receipt confirmation.
   - Native Trust Wallet Core 4.7.3 handles private key management, signature generation (`AnySigner`), and RLP envelope encoding.
3. **Pure BigInt Arithmetic**:
   - Floating-point calculations are strictly prohibited for financial/crypto amounts. All wei, gwei, and token base unit conversions use `parseUnits`, `formatUnits`, and native `bigint`.
4. **Enveloped EIP-1559 Standard**:
   - Transaction signing generates enveloped type-2 transactions starting with `0x02` bytes. Legacy transactions are not used for transfers.
5. **In-Flight Deduplication Lock**:
   - An active lock prevents double-submission if the user taps "Send" multiple times while an RPC call or native signing operation is in progress.
6. **Graceful Degraded States**:
   - Rather than displaying mock data or crashing when features are unbuilt (Buy, Swap, dApp approvals), the UI displays clear, honest `EmptyState` components explaining that the feature is disabled in this milestone.

---

## 6. Commands and Tests Already Run

### A. TypeScript Typecheck
```bash
cd /home/liebe/Projects/BSTC/bstc-wallet && npx tsc --noEmit
# Result: 0 errors (Exit code 0)
```

### B. Ethereum & ERC-20 Unit Test Suite
```bash
cd /home/liebe/Projects/BSTC/bstc-wallet && npm run test:ethereum
# Result: 37/37 passing across 6 suites (0 failures, 100% pass rate)
# Execution: Node native test runner with custom ESM TypeScript loader
```

### C. Kotlin Native Module & Android Test Compilation
```bash
cd /home/liebe/Projects/BSTC/bstc-wallet/android
./gradlew :bstc-wallet:compileDebugKotlin :bstc-wallet:compileDebugAndroidTestKotlin
# Result: BUILD SUCCESSFUL (87 actionable tasks: 1 executed, 86 up-to-date)
```

### D. Knowledge Graph Update
```bash
cd /home/liebe/Projects/BSTC && graphify update .
# Result: 2051 nodes, 5371 edges, 138 communities updated
```

### E. Git Synchronization
```bash
cd /home/liebe/Projects/BSTC
git remote set-url origin git@github.com:ayanmajumdar-m/BSTC.git
git push -u origin main
# Result: Synced to remote main (60d3812..aca35c7)
```

---

## 7. Errors, Failed Attempts, and Unresolved Issues

1. **Root Navigation Startup Race Condition (Resolved)**:
   - *Error*: Initial app launch redirected to `/welcome` for 50ms before bouncing back to `/(tabs)`.
   - *Root Cause*: `useWalletState` initializes `hasWallet: false` while `refreshStatus()` queries the native keystore asynchronously.
   - *Fix*: Added `isLoading` guard to `_layout.tsx` (`if (!navReady || isLoading) return;`).
2. **Clipboard Paste Decoupling in Onboarding (Resolved)**:
   - *Error*: Pasting a 12-word recovery phrase on the import screen inserted hardcoded dummy words.
   - *Fix*: Wired `Clipboard.getStringAsync()` from `expo-clipboard`.
3. **BadgeTone Type Mismatches (Resolved)**:
   - *Error*: TS2322 in `history/[id].tsx` (`critical` and `attention` were rejected by `BadgeTone`).
   - *Fix*: Corrected to `error` and `warning`.
4. **Git Repository Root Mismatch (Resolved)**:
   - *Error*: An isolated `.git` had been created inside `bstc-wallet/` instead of the root directory.
   - *Fix*: Backed up nested git directory, initialized root repo with remote history from `https://github.com/ayanmajumdar-m/BSTC.git`, and synchronized via SSH key.
5. **Public RPC Rate Limiting (Unresolved / Risk)**:
   - *Issue*: Current configuration relies on free public RPC URLs (`cloudflare-eth.com`, `sepolia.drpc.org`). They will fail under continuous production load.
   - *Required Action*: Replace with dedicated RPC provider keys (Infura, Alchemy, QuickNode) configured via secure backend proxy or runtime settings.
6. **Biometric Signing Challenge (Unresolved / Security Need)**:
   - *Issue*: Transactions can be signed without requiring Android `BiometricPrompt` or PIN authentication once the wallet is unlocked.
   - *Required Action*: Implement biometric/PIN prompt before triggering `nativeSignTransaction`.
7. **iOS Native Implementation (Unresolved)**:
   - *Issue*: `modules/bstc-wallet/ios/BstcWalletModule.swift` is scaffolding. iOS native signing and Keychain storage are unbuilt.
8. **Incoming Transaction Tracking (Unresolved)**:
   - *Issue*: Local transaction history only captures outgoing transactions broadcast from this device. Transfers received from other accounts do not appear.
   - *Required Action*: Integrate an on-chain transfer indexer (e.g. Alchemy Transfers API or Etherscan API).

---

## 8. Clear Next Steps for Future Sessions

### Milestone 1: Security & Authentication Hardening
1. **Biometric / PIN Authorization on Signing**:
   - Integrate `expo-local-authentication` or native Android `BiometricPrompt`.
   - Enforce authentication challenge before invoking `sendEth` or `sendErc20`.
2. **Dedicated RPC Infrastructure**:
   - Set up API key configuration for Alchemy or Infura in `src/config/rpc.ts`.
   - Implement automatic fallback retry logic when an RPC node returns 429 or network timeout.

### Milestone 2: Production Token Management & Indexing
1. **Mainnet Token Directory & Custom Token Import**:
   - Expand `src/config/tokens.ts` with verified Mainnet token contracts (USDC, USDT, DAI, LINK, UNI).
   - Build `"Add Custom Token"` screen allowing users to input contract addresses, query metadata dynamically, and track balances.
2. **On-Chain Transaction Indexer**:
   - Integrate Alchemy Transfers API or Etherscan API to fetch full incoming and outgoing transaction history for the active address.

### Milestone 3: iOS Native Core Parity
1. **iOS Native Module Implementation**:
   - Implement `BstcWalletModule.swift` using Trust Wallet Core SPM / CocoaPods.
   - Implement encrypted mnemonic storage in Apple Keychain with Secure Enclave protection.
   - Achieve parity with `WalletManager.kt` API for iOS.

### Milestone 4: Production Release Preparation
1. **Android App Bundle & Keystore**:
   - Configure production signing keystore (`.jks`) in `android/app/build.gradle`.
   - Configure ProGuard/R8 optimization rules for Trust Wallet Core C++ libraries.
2. **Crash Reporting**:
   - Add Sentry or EAS Observe for native crash logging and error diagnostics.
