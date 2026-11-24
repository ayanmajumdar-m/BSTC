# Real Ethereum & Sepolia Data Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Audit BSTC Wallet and purge all hardcoded, random, and placeholder wallet data, connecting all existing UI components strictly to real wallet and network state on Ethereum Mainnet and Sepolia.

**Architecture:** 
- Unified network registry supporting Ethereum Mainnet (Chain ID 1) and Sepolia (Chain ID 11155111), disabling non-Ethereum chains.
- Dynamic portfolio hook deriving real balances from `wallet-state` (ETH + Sepolia USDC ERC-20), displaying $0.00 when empty/testnet instead of fake $124k.
- Pure real transaction history feeding from `wallet-state.transactions` into `history.tsx`, `history/[id].tsx`, and home screen activity with clean `EmptyState` fallbacks.
- Disabled/gracefully handled unsupported features (Buy, Swap, Web3 Approvals) without mock execution.

**Tech Stack:** React Native, Expo SDK 57, TypeScript, viem 2.58.0, Trust Wallet Core 4.7.3.

---

## Global Constraints
- Preserve existing UI design system, colors, typography, components, and layout.
- Android only; do not modify native encryption architecture or keystore security.
- Smallest complete changes; no unnecessary dependencies or speculative features.
- Never fake transaction execution, approvals, or balances.

---

### Task 1: Network Registry & Management
**Files:**
- Modify: `bstc-wallet/src/app/settings/network-management.tsx`
- Modify: `bstc-wallet/src/state/wallet-state.tsx`

- [ ] Update `INITIAL_NETWORKS` in `network-management.tsx` to explicitly configure Ethereum Mainnet and Sepolia as supported networks.
- [ ] Mark Bitcoin, Solana, BNB, and Polygon as unsupported in this build; disable selecting them and show an "Unsupported" pill.
- [ ] Ensure selecting a supported network immediately invokes `setActiveChain`, updates `networkLabel`, triggers balance queries, and fetches latest chain ID and block number.
- [ ] Verify TypeScript compiles.

### Task 2: Real Portfolio & Balances Integration
**Files:**
- Modify: `bstc-wallet/src/hooks/usePortfolio.ts`
- Modify: `bstc-wallet/src/app/(tabs)/index.tsx`
- Modify: `bstc-wallet/src/components/wallet/RecentActivity.tsx`

- [ ] Update `usePortfolio` to build token rows dynamically based on `activeChain`:
  - `mainnet`: ETH row with real `formattedBalance` and live USD valuation (`ethAmount * 3450.2`).
  - `sepolia`: SepoliaETH row (`formattedBalance`, $0.00 USD) and USDC row (`tokenBalances['usdc-sepolia']?.formatted ?? '0.00'`, $1.00 USD rate).
  - Remove fake BTC, SOL, and USDT rows.
  - Compute total balance as the exact sum of real token USD valuations; show `$0.00` if empty or locked.
  - Set `changeLabel` to empty string on testnet or when uncalculated.
  - Wire `recentActivity` to real transactions formatted as `TransactionRowData[]`.
- [ ] In `(tabs)/index.tsx`:
  - Display RPC error banner when `balanceError` is non-null.
  - Disable Buy and Swap QuickAction buttons or handle them cleanly.
- [ ] In `RecentActivity.tsx`:
  - Render an empty state ("No recent transactions") when `items` is empty.
- [ ] Verify TypeScript compiles.

### Task 3: Transaction History & Detail Screens
**Files:**
- Modify: `bstc-wallet/src/app/(tabs)/history.tsx`
- Modify: `bstc-wallet/src/app/history/[id].tsx`

- [ ] In `(tabs)/history.tsx`:
  - Completely remove `MOCK_HISTORY` array.
  - Group only real `realTxItems` into date groups (e.g., "Today" or transaction date).
  - When `realTxItems.length === 0`, render `EmptyState` ("No Transactions Yet").
- [ ] In `history/[id].tsx`:
  - Look up transaction from `wallet-state`'s `transactions`.
  - Display real transaction parameters (hash, block number, gas, nonce, status, explorer link).
  - If transaction id is not found, render `EmptyState` ("Transaction Not Found").
- [ ] Verify TypeScript compiles.

### Task 4: Receive, Send, & Token Screens Audit
**Files:**
- Modify: `bstc-wallet/src/app/send/recipient.tsx`
- Modify: `bstc-wallet/src/app/send/index.tsx`
- Modify: `bstc-wallet/src/app/receive/index.tsx`
- Modify: `bstc-wallet/src/app/token/[id].tsx`
- Modify: `bstc-wallet/src/app/token/manage.tsx`

- [ ] In `send/recipient.tsx`:
  - Replace hardcoded paste address with `Clipboard.getStringAsync()`.
  - Remove mock contacts ("Alice", "Bob", "Carol"). If no recent transactions exist, show empty state for recipients.
- [ ] In `send/index.tsx`:
  - Remove fake success fallback when not connected to ETH/Sepolia USDC. Show clear error message if asset is unsupported on current network.
- [ ] In `receive/index.tsx`:
  - If no wallet address exists, render `EmptyState` ("No Active Wallet").
  - Synchronize network badge with active network.
- [ ] In `token/[id].tsx`:
  - Replace mock `recentTransactions` with real filtered transactions from `wallet-state`.
  - Disable "Send" button with explanation if token is unsupported on the active network.
- [ ] In `token/manage.tsx`:
  - Update list to feature supported Ethereum & Sepolia tokens; mark unsupported tokens.
- [ ] Verify TypeScript compiles.

### Task 5: Unsupported Features & Web3 Tab Audit
**Files:**
- Modify: `bstc-wallet/src/app/buy/index.tsx`
- Modify: `bstc-wallet/src/app/swap/index.tsx`
- Modify: `bstc-wallet/src/app/web3/approvals.tsx`
- Modify: `bstc-wallet/src/app/(tabs)/web3.tsx`

- [ ] In `buy/index.tsx`: Replace mock MoonPay flow with `EmptyState` explaining fiat purchases are unavailable on the active network.
- [ ] In `swap/index.tsx`: Replace mock Uniswap quote flow with `EmptyState` explaining DEX swaps are unavailable in this build.
- [ ] In `web3/approvals.tsx`: Remove `getMockTokenApprovals()` and render `EmptyState` ("No Active Approvals").
- [ ] In `(tabs)/web3.tsx`: Update network indicator to dynamic `networkLabel`.
- [ ] Verify TypeScript compiles.

### Task 6: Full Verification & Handover
- [ ] Run `npx tsc --noEmit`.
- [ ] Run `npm run test:ethereum`.
- [ ] Run Kotlin compile: `./gradlew :bstc-wallet:compileDebugKotlin :bstc-wallet:compileDebugAndroidTestKotlin`.
- [ ] Run Connected Android Instrumentation Tests on device `eb34782a0621`.
- [ ] Update `HANDOVER.md` and knowledge graph via `graphify update .`.
