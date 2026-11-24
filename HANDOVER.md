# BSTC Wallet Handover

## Project
BSTC Wallet is a React Native / Expo SDK 57 Android and iOS wallet UI. Android Trust Wallet Core 4.7.3 integration supports Ethereum wallet creation, encrypted mnemonic storage, native restoration, and secure native EIP-1559 transaction signing (native ETH and ERC-20 token contract transfers). Ethereum blockchain connectivity, token querying, and transaction broadcasting are powered by `viem` (`2.58.0`) for Ethereum Mainnet and Sepolia testnet. iOS wallet operations are not implemented.

## Current Android wallet implementation
- `WalletManager.kt` encapsulates native wallet lifecycle, restoration, concurrency synchronization via `walletLock`, and safe status checks.
- `BstcWalletModule.kt` delegates directly to `WalletManager` and invokes initialization on Expo module `OnCreate`. It supports constructor injection of `walletManagerProvider` for testing.
- Native EIP-1559 Ethereum Transaction Signing:
  - `WalletManager.signTransaction(params: Map<String, Any?>)` implements native signing via Trust Wallet Core 4.7.3 (`AnySigner.nativeSign(signingInput.toByteArray(), CoinType.ETHEREUM.value())`).
  - Supports both native ETH transfers (`amountWei > 0`, `data = null`) and ERC-20 contract calls (`amountWei = "0"`, `data = 0x...` calldata hex bytes).
  - Private key is derived natively on demand from the active `HDWallet.getKeyForCoin(CoinType.ETHEREUM)` and is never exposed to JavaScript or logged.
  - Validates recipient hex address (`isAddress`), chain ID (positive number), nonce (non-negative integer), gas limit, max fee per gas, and max priority fee per gas.
  - Enforces active sender validation: `expectedSender` must match the derived native address of the active wallet to prevent spoofing or signing from an inactive context.
  - Enforces wallet lock validation: rejects signing with `IllegalStateException("Wallet is locked. Unlock before signing transactions.")` if locked or uninitialized.
  - Protobuf encoding via `wallet.core.jni.proto.Ethereum.SigningInput`:
    - Encodes big integers (`chainId`, `nonce`, `gasLimit`, `maxFeePerGas`, `maxPriorityFeePerGas`, `amount`) as `ByteString` with leading zero-sign bytes stripped.
    - Encodes calldata `data` byte string for contract calls.
    - Specifies `Ethereum.TransactionMode.Enveloped` and `Ethereum.Transaction.Transfer`.
    - Derives signed enveloped RLP bytes (`output.encoded.toByteArray()`) starting with `0x02`.
  - Returns strictly safe signing metadata: `signedTransaction` (0x hex), `sender` (active address), and `chainId`.
- Secrets (`mnemonic`, private keys) remain entirely within native code and are never exposed across the TypeScript bridge except for an explicitly user-triggered `getRecoveryPhrase()` call.
- `WalletStorage.kt` uses Android `AtomicFile` and `AesGcmCrypto` (non-exportable Android Keystore AES-256 key, GCM mode, 12-byte IV, 128-bit authentication tag).

## Ethereum Blockchain Connectivity, Tokens & Transaction Broadcasting
- Powered by `viem` (`2.58.0`).
- Networks supported:
  - Ethereum Mainnet (Chain ID 1, symbol ETH)
  - Sepolia Testnet (Chain ID 11155111, symbol SepoliaETH)
- ERC-20 Token Registry (`src/config/tokens.ts`):
  - Verified Circle Sepolia USDC contract address: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (decimals: 6, verified against official Circle developer documentation).
  - Registry helpers: `getTokenByAddress`, `getTokensForChain`, `isSupportedTokenContract`, `addCustomToken`.
- ERC-20 Token Query Service (`src/services/ethereum/tokens.ts`):
  - `fetchTokenMetadata(tokenAddress, chainKey)`: Queries name, symbol, decimals via `viem` `erc20Abi`.
  - `fetchTokenBalance(tokenAddress, walletAddress, chainKey)`: Queries balance using `balanceOf` and formats with `formatUnits(raw, decimals)`.
  - `fetchMultipleTokenBalances(tokenAddresses, walletAddress, chainKey)`: Multi-token balance query.
- RPC & Transaction Architecture (`src/services/ethereum/transactions.ts`):
  - `validateErc20TransferParameters(params)`: Validates recipient address (`0x...`), non-zero, non-contract recipient, registered token contract, positive amount within token decimals (no floating point precision loss), and calldata encoding with `encodeFunctionData` (`0xa9059cbb`).
  - `prepareErc20Transfer(...)`: Queries pending nonce, estimates EIP-1559 fees with 1 gwei floor, estimates gas limit with 65k floor + 20% buffer, and enforces dual balance checks: sender token balance >= transfer amount AND sender native ETH balance >= estimated gas fee.
  - `signAndBroadcastErc20Transfer(...)`: Enforces in-flight deduplication locks, signs natively via `WalletManager.signTransaction` with `amountWei: "0"` and calldata, validates output sender/chainId, and broadcasts via `client.sendRawTransaction`.
  - Receipt polling via `waitForTransactionConfirmation`.
- Wallet State Integration (`src/state/wallet-state.tsx`):
  - State fields: `activeChain`, `balance`, `rawBalance`, `formattedBalance`, `tokenBalances`, `isFetchingBalance`, `balanceError`, `chainId`, `blockNumber`, `isOnline`.
  - Action methods: `sendEth(to, amountEth)`, `sendErc20(tokenAddress, recipient, amount)`, `refreshBalance()`.
- Screen Integration:
  - `src/app/send/index.tsx`: Wires `sendErc20` for USDC on Sepolia, displaying live token balances and executing transfers with native signing.
  - `src/app/token/[id].tsx`: Wires live Sepolia USDC balance, display symbol, and official Circle contract address copy.
  - `src/app/(tabs)/history.tsx`: Formats ERC-20 token transactions (`Sent USDC`, `-X.XX USDC`).
  - `src/hooks/usePortfolio.ts`: Connects real Sepolia USDC portfolio balance.

## Relevant files
- Ethereum Configuration: `bstc-wallet/src/config/rpc.ts`
- Ethereum Client Service: `bstc-wallet/src/services/ethereum/client.ts`, `bstc-wallet/src/services/ethereum/index.ts`
- Ethereum Transaction Service: `bstc-wallet/src/services/ethereum/transactions.ts`
- Ethereum Tests: `bstc-wallet/src/services/ethereum/__tests__/ethereum.test.ts`
- State Management: `bstc-wallet/src/state/wallet-state.tsx`, `bstc-wallet/src/hooks/usePortfolio.ts`
- Screen Integration: `bstc-wallet/src/app/(tabs)/index.tsx`, `bstc-wallet/src/app/settings/network-management.tsx`, `bstc-wallet/src/app/token/[id].tsx`, `bstc-wallet/src/app/send/index.tsx`, `bstc-wallet/src/app/(tabs)/history.tsx`, `bstc-wallet/src/app/token/select.tsx`
- Native module: `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/BstcWalletModule.kt`
- Wallet manager: `bstc-wallet/modules/bstc-wallet/android/src/main/java/expo/modules/bstcwallet/WalletManager.kt`
- Native test suites:
  - `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/BstcWalletCoreInstrumentedTest.kt`
  - `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/WalletManagerInstrumentedTest.kt`
  - `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/BstcWalletCryptoInstrumentedTest.kt`
  - `bstc-wallet/modules/bstc-wallet/android/src/androidTest/java/expo/modules/bstcwallet/WalletStorageInstrumentedTest.kt`

## Real Ethereum Mainnet & Sepolia UI Audit & Integration
- Purged all random, hardcoded, and placeholder mock wallet and transaction data across the app:
  - `src/state/wallet-state.tsx`: Synchronized network switching via `setActiveChain` and `setNetworkLabel` to immediately re-verify chain ID, block number, native balances, and token balances from the target network.
  - `src/hooks/usePortfolio.ts`: Purged hardcoded `$24,582.40`, fake Bitcoin, fake Solana, fake USDT, and static `+5.4%` change. Dynamically presents real SepoliaETH + Sepolia USDC rows on Sepolia, and native ETH on Mainnet. Returns `$0.00` and empty token lists when locked or uninitialized. Connects `recentActivity` to real tracked wallet transactions.
  - `src/components/wallet/RecentActivity.tsx`: Added empty state rendering ("No recent transactions") instead of an empty box.
  - `src/components/ui/QuickAction.tsx`: Added `disabled?: boolean` prop with dimmed styling (`opacity: 0.5`) and disabled accessibility state.
  - `src/app/(tabs)/index.tsx`: Wires `balanceError` warning banner, marks Buy and Swap quick actions disabled, and presents clean empty states when token list is empty.
  - `src/app/(tabs)/history.tsx`: Completely purged `MOCK_HISTORY` array ("Received Bitcoin", "Swapped Solana", "Minted CyberPunk #420"). Groups only real transactions under "Today" with proper empty states.
  - `src/app/history/[id].tsx`: Connected directly to `transactions` in `wallet-state`. Renders real transaction parameters (hash, block number, gas, nonce, status, timestamp, explorer link via `Linking.openURL`), and `EmptyState` if not found.
  - `src/app/settings/network-management.tsx`: Configured Ethereum Mainnet and Sepolia as supported active networks; designated Bitcoin, Solana, BNB Chain, and Polygon as unsupported with visual indicators and non-blocking warnings.
  - `src/app/send/recipient.tsx`: Removed hardcoded addresses and mock contacts; reads real recent transaction recipients or shows empty state; pastes via `Clipboard.getStringAsync()`; navigates to `/qr`.
  - `src/app/send/index.tsx`: Displays real token balances, formats native ETH or Sepolia USDC, and provides accurate error notifications if an unsupported token is attempted. Added locked/uninitialized state recovery button.
  - `src/app/receive/index.tsx`: Dynamically binds receive address, QR code, and token names to active network and token context, with empty states and unlock action when locked.
  - `src/app/token/[id].tsx`: Renders real balances and real filtered transaction history for SepoliaETH and Sepolia USDC. Marks unsupported tokens on active chain with an info card and disabled action buttons.
  - `src/app/token/manage.tsx`: Filtered `INITIAL_TOKENS` to Ethereum and Sepolia supported tokens.
  - `src/app/buy/index.tsx`, `buy/processing.tsx`, `buy/completed.tsx`: Replaced mock MoonPay flow and fake timers with clean `EmptyState` explaining fiat purchases are not supported.
  - `src/app/swap/index.tsx`, `swap/review.tsx`, `swap/processing.tsx`, `swap/completed.tsx`: Replaced mock Uniswap flow with clean `EmptyState` explaining decentralized swaps are not supported in this build.
  - `src/app/web3/approvals.tsx`: Removed `getMockTokenApprovals()` and displays empty state.
  - `src/app/(tabs)/web3.tsx`, `src/app/web3/connect.tsx`, `src/app/web3/sign.tsx`: Bound network badges and active addresses to real wallet state.
  - `src/app/_layout.tsx`: Gated initial navigation redirection on `isLoading`, preventing startup race conditions where an active wallet keystore was momentarily assumed non-existent.
  - `src/app/onboarding/import.tsx`: Replaced hardcoded sample words in `handlePaste` with genuine `Clipboard.getStringAsync()` retrieval.
  - `src/app/(tabs)/settings.tsx`: Replaced mock `useSettingsProfile` with `useWalletState()`, rendering active `walletName`, truncated address, and network label.
  - `src/app/settings/account.tsx`: Fully coupled profile header and details list with `useWalletState()` (`walletName`, full active address with clipboard copy, active network, and Android Keystore AES-256-GCM enclave tier).
  - `src/app/onboarding/cloud-backup.tsx`: Connected active wallet address to the backup card.
  - `src/services/mockWallet.ts`: Updated `getTokenDetail` to return verified Circle Sepolia USDC contract address and protocol for USDC, native network for ETH, and empty arrays for fake transaction histories.
  - `src/app/settings/security.tsx`: Added "Session & Lock" section with real "Lock Wallet Now" / "Unlock Wallet" toggling, and added recovery phrase access row.

## Verification state
- **TypeScript compilation**: `npx tsc --noEmit` passed with 0 errors across all screens, state stores, and services.
- **Ethereum Test Suite**: `npm run test:ethereum` passed 37/37 tests across 6 suites (0 failures, 100% pass rate).
- **Kotlin compilation**: `./gradlew :bstc-wallet:compileDebugKotlin :bstc-wallet:compileDebugAndroidTestKotlin` passed (`BUILD SUCCESSFUL in 48s`).
- **Knowledge graph**: Updated via `graphify update .` (2051 nodes, 5371 edges, 138 communities).

## Remaining limitations
1. ERC-20 token support is currently scoped to USDC on Ethereum Sepolia in the configured token registry. Additional ERC-20 tokens or custom user-imported tokens on Mainnet require registry configuration.
2. Token allowance approvals (`approve`), swaps, bridges, and dApp sessions are intentionally not implemented.
3. iOS native Trust Wallet Core integration remains unbuilt.
