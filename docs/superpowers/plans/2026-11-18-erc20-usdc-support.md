# ERC-20 USDC Token Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement secure ERC-20 token support for BSTC Wallet on Android, focusing on USDC on Ethereum Sepolia, covering token balance queries, metadata fetching, native EIP-1559 transfer signing via Trust Wallet Core, viem broadcasting, wallet state integration, and UI support.

**Architecture:** 
- `src/config/tokens.ts`: Configurable token registry with verified contract addresses (Circle official Sepolia USDC).
- `src/services/ethereum/tokens.ts`: ERC-20 balance & metadata querying using viem's `erc20Abi`.
- `src/services/ethereum/transactions.ts`: ERC-20 transfer preparation, ABI calldata encoding (`transfer(address,uint256)`), gas fee estimation, dual balance verification (token balance for transfer amount + native ETH for gas fees), duplicate guard, and confirmation tracking.
- `WalletManager.kt` & Trust Wallet Core 4.7.3: Native transaction signing with contract calldata, zero private key or mnemonic exposure.
- `src/state/wallet-state.tsx` & `usePortfolio.ts`: Live token balance synchronization and real USDC transaction execution in the send UI.

**Tech Stack:** TypeScript, React Native, Expo SDK 57, viem 2.58.0, Kotlin, Trust Wallet Core 4.7.3 (JNI/Android).

**Spec:** User request: Implement ERC-20 token support for BSTC Wallet (Android) with initial scope USDC on Ethereum Sepolia.

## Global Constraints

- Never guess contract addresses: Sepolia USDC contract address (`0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`) is verified from official Circle documentation.
- Never use floating-point arithmetic for token amounts: strictly parse strings into bigint using `parseUnits(amount, decimals)` and format with `formatUnits(amount, decimals)`.
- Never expose mnemonics or private keys to JavaScript or log them.
- Restrict initial transfers to the verified token registry for the active chain.
- Never implement unlimited approvals.
- Preserve existing UI design and layouts; Android only.

## Review Focus

1. **Zero / Sub-Atomic Amounts**: User attempts to send `"0"`, `"-1"`, or fractional amounts with more decimal places than token supports (e.g. 7+ decimals on USDC) — must throw precise validation errors without crashing.
2. **Dual-Balance Boundary**: User has enough USDC to transfer but not enough native SepoliaETH to pay for the gas fee — must reject early before signing with a distinct "Insufficient SepoliaETH for gas" message.
3. **Invalid or Token-Self Recipient**: Recipient address is zero address (`0x000...000`) or the token contract address itself — must reject before gas estimation or signing.
4. **Cross-Network / Unregistered Token Guard**: An attempt to send an ERC-20 token on the wrong network (e.g. Sepolia USDC while active on Mainnet) or an unregistered token contract — must reject before signing.
5. **Native Calldata Integrity**: Trust Wallet Core must encode the exact `0xa9059cbb` ERC-20 transfer calldata without truncating or mutating data bytes in the signed RLP envelope.

---

### Task 1: Configurable Token Registry & Official Circle Documentation Verification

**Files:**
- Create: `bstc-wallet/src/config/tokens.ts`
- Modify: `bstc-wallet/src/config/index.ts` (if exists) or re-export in `rpc.ts`
- Test: `bstc-wallet/src/services/ethereum/__tests__/tokens.test.ts`

**Interfaces:**
- Produces:
  - `TokenConfig`: `{ id: string; symbol: string; name: string; decimals: number; chainId: number; chainKey: ChainKey; contractAddress: 0x${string}; iconColor: string; iconGlyph: string; }`
  - `SUPPORTED_TOKENS: TokenConfig[]`
  - `getTokenByAddress(chainId: number, address: string): TokenConfig | undefined`
  - `getTokensForChain(chainKey: ChainKey): TokenConfig[]`
  - `isSupportedTokenContract(chainId: number, address: string): boolean`

- [ ] **Step 1: Write failing test for token registry**
Write test asserting that Sepolia USDC is present in registry with address `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`, chain ID 11155111, decimals 6, and symbol 'USDC', and that lookup functions operate case-insensitively on addresses.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: FAIL (module `../config/tokens` does not exist).

- [ ] **Step 3: Implement `src/config/tokens.ts`**
Define `TokenConfig`, citation comments from Circle developer docs (`https://developers.circle.com/stablecoins/docs/usdc-contract-addresses`), `SUPPORTED_TOKENS` with Sepolia USDC, and helper functions with checksum/case-insensitive comparisons.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: PASS.

---

### Task 2: ERC-20 Balance & Metadata Query Service

**Files:**
- Create: `bstc-wallet/src/services/ethereum/tokens.ts`
- Modify: `bstc-wallet/src/services/ethereum/index.ts`
- Test: `bstc-wallet/src/services/ethereum/__tests__/tokens.test.ts`

**Interfaces:**
- Consumes: `getEthereumClient` from `./client`, `TokenConfig` from `../config/tokens`, `erc20Abi` from `viem`
- Produces:
  - `fetchTokenMetadata(tokenAddress: 0x${string}, chainKey: ChainKey, client?: PublicClient): Promise<TokenMetadata>`
  - `fetchTokenBalance(walletAddress: string, tokenAddress: 0x${string}, chainKey: ChainKey, client?: PublicClient): Promise<TokenBalanceResult>`
  - `fetchMultipleTokenBalances(walletAddress: string, chainKey: ChainKey, client?: PublicClient): Promise<Record<string, TokenBalanceResult>>`

- [ ] **Step 1: Write failing unit tests for token balance & metadata service**
Write tests for metadata fetching, balance querying, formatting using exact decimals, and invalid address rejection. Include live Sepolia test querying official Circle USDC contract.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: FAIL (`tokens.ts` functions not implemented).

- [ ] **Step 3: Implement `fetchTokenMetadata`, `fetchTokenBalance`, and `fetchMultipleTokenBalances`**
Use `client.readContract` with `erc20Abi`. Format balances using `formatUnits` and preserve `raw: bigint`. Normalize RPC errors safely.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: PASS.

---

### Task 3: ERC-20 Transfer Preparation, Calldata Encoding & Dual-Balance Verification

**Files:**
- Modify: `bstc-wallet/src/services/ethereum/transactions.ts`
- Modify: `bstc-wallet/src/services/ethereum/index.ts`
- Test: `bstc-wallet/src/services/ethereum/__tests__/tokens.test.ts`

**Interfaces:**
- Consumes: `encodeFunctionData`, `parseUnits`, `erc20Abi` from `viem`, `TokenConfig` from `../config/tokens`
- Produces:
  - `PreparedErc20Transaction`: `{ from, to: tokenContract, amountWei: "0", data: calldata, tokenAddress, tokenRecipient, tokenAmountRaw, tokenSymbol, tokenDecimals, ... }`
  - `validateErc20TransferParameters(from, to, tokenAddress, amountStr, chainKey)`
  - `prepareErc20Transfer(from, to, tokenAddress, amountStr, chainKey, clientOverride?): Promise<PreparedErc20Transaction>`
  - `signAndBroadcastErc20Transfer(prepared, nativeSigner, clientOverride?): Promise<BroadcastResult>`

- [ ] **Step 1: Write failing unit tests for ERC-20 transfer preparation and validation**
Write tests covering:
  - Valid calldata encoding with `0xa9059cbb` selector.
  - Rejecting floating point / invalid decimal amounts.
  - Rejecting recipient equal to token contract or zero address.
  - Rejecting transfer when token balance is insufficient.
  - Rejecting transfer when native ETH balance is insufficient for gas.
  - Rejecting unregistered token contract or cross-network token.
  - Signing and broadcasting ERC-20 transfer through viem.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: FAIL (`prepareErc20Transfer` not implemented).

- [ ] **Step 3: Implement ERC-20 transfer functions in `transactions.ts`**
Implement `validateErc20TransferParameters`, `prepareErc20Transfer`, and `signAndBroadcastErc20Transfer`. Reuse in-flight lock, fee calculation, and receipt polling.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd bstc-wallet && npm run test:ethereum`
Expected: PASS.

---

### Task 4: Native Android Signing Verification for Transactions with Calldata

**Files:**
- Modify: `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/BstcWalletCoreInstrumentedTest.kt`
- Modify: `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/WalletManagerInstrumentedTest.kt`

**Interfaces:**
- Consumes: `WalletManager.signTransaction`, `AnySigner.nativeSign`, `Ethereum.Transaction.Transfer` with `data`

- [ ] **Step 1: Write instrumentation tests for ERC-20 contract signing**
Add `signsEip1559Erc20TransferTransaction` in `BstcWalletCoreInstrumentedTest` testing calldata signing.
Add `signsErc20TransactionWithCalldataSuccessfully` in `WalletManagerInstrumentedTest` verifying `signTransaction` with `data` and `amountWei = "0"`.

- [ ] **Step 2: Run compilation and test execution on Android**
Run:
`cd bstc-wallet/android && ./gradlew :bstc-wallet:compileDebugKotlin :bstc-wallet:compileDebugAndroidTestKotlin`
`./gradlew :bstc-wallet:connectedDebugAndroidTest`
Expected: PASS on connected device.

---

### Task 5: Wallet State & UI Integration for ERC-20 Tokens

**Files:**
- Modify: `bstc-wallet/src/state/wallet-state.tsx`
- Modify: `bstc-wallet/src/hooks/usePortfolio.ts`
- Modify: `bstc-wallet/src/app/send/index.tsx`
- Modify: `bstc-wallet/src/app/token/[id].tsx`
- Modify: `bstc-wallet/src/app/(tabs)/history.tsx`

**Interfaces:**
- Consumes: `fetchMultipleTokenBalances`, `prepareErc20Transfer`, `signAndBroadcastErc20Transfer`
- Produces:
  - `tokenBalances`: Record of token balances
  - `sendToken(tokenAddress, to, amountStr)`: executes transfer and triggers confirmation tracking
  - Updated Send UI: handles USDC transfer, checks token and ETH balances, shows real errors.

- [ ] **Step 1: Update `wallet-state.tsx` with token balances and `sendToken`**
Add token state, token fetching in `refreshBalance`, and `sendToken` action.

- [ ] **Step 2: Update `usePortfolio.ts` to surface live Sepolia USDC balance**
When active chain is Sepolia and wallet is connected, replace mock USDC balance with live fetched USDC balance.

- [ ] **Step 3: Update `src/app/send/index.tsx` for token transfers**
Detect token transfer (e.g. USDC), enforce bigint decimal formatting, invoke `sendToken`, and handle gas/balance errors.

- [ ] **Step 4: Update `src/app/(tabs)/history.tsx` to display token transactions**
Display token transactions with token symbol and amount.

- [ ] **Step 5: Verify TypeScript and test suites**
Run:
`cd bstc-wallet && npx tsc --noEmit`
`npm run test:ethereum`
`cd android && ./gradlew :bstc-wallet:compileDebugKotlin :bstc-wallet:connectedDebugAndroidTest`
Expected: All pass.
