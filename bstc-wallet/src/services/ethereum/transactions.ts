import {
  encodeFunctionData,
  erc20Abi,
  formatEther,
  formatUnits,
  getAddress,
  isAddress,
  parseEther,
  parseUnits,
  type Hash,
  type Hex,
  type PublicClient,
} from 'viem';

import { CHAINS, type ChainKey } from '../../config/rpc';
import { getTokenByAddress, type TokenConfig } from '../../config/tokens';
import { getEthereumClient, normalizeRpcError } from './client';
import type {
  SignTransactionParams,
  SignTransactionResult,
} from '../../../modules/bstc-wallet/src/BstcWalletModule';

export type PreparedTransaction = {
  from: `0x${string}`;
  to: `0x${string}`;
  amountEth: string;
  amountWei: string;
  chainId: number;
  chainKey: ChainKey;
  nonce: number;
  gasLimit: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  estimatedCostEth: string;
  estimatedCostWei: string;
};

export type PreparedErc20Transaction = PreparedTransaction & {
  tokenAddress: `0x${string}`;
  tokenRecipient: `0x${string}`;
  tokenAmount: string;
  tokenAmountRaw: string;
  tokenSymbol: string;
  tokenDecimals: number;
  data: `0x${string}`;
};

export type TransactionStatus =
  | 'preparing'
  | 'signing'
  | 'broadcasting'
  | 'pending'
  | 'confirmed'
  | 'failed';

export type TrackedTransaction = {
  id: string;
  txHash?: `0x${string}`;
  from: string;
  to: string;
  amountEth: string;
  amountWei: string;
  tokenAddress?: string;
  tokenSymbol?: string;
  tokenAmount?: string;
  data?: string;
  chainId: number;
  chainKey: ChainKey;
  nonce: number;
  status: TransactionStatus;
  timestamp: number;
  blockNumber?: bigint;
  gasUsed?: bigint;
  effectiveGasPrice?: bigint;
  errorMessage?: string;
};

export type BroadcastResult = {
  id: string;
  txHash: `0x${string}`;
  from: string;
  to: string;
  amountEth: string;
  tokenAddress?: string;
  tokenSymbol?: string;
  tokenAmount?: string;
  chainId: number;
  chainKey: ChainKey;
  nonce: number;
};

export type ConfirmationResult = {
  txHash: `0x${string}`;
  status: 'success' | 'reverted';
  blockNumber: bigint;
  gasUsed: bigint;
  effectiveGasPrice: bigint;
};

// In-flight transactions to prevent duplicate submissions
const inFlightTransactions = new Set<string>();

// Tracked transaction history
const trackedTransactions: TrackedTransaction[] = [];

export function getTrackedTransactions(
  address?: string,
  chainKey?: ChainKey
): TrackedTransaction[] {
  return trackedTransactions
    .filter((tx) => {
      if (address && tx.from.toLowerCase() !== address.toLowerCase()) {
        return false;
      }
      if (chainKey && tx.chainKey !== chainKey) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function getTrackedTransaction(idOrHash: string): TrackedTransaction | undefined {
  return trackedTransactions.find(
    (tx) => tx.id === idOrHash || (tx.txHash && tx.txHash.toLowerCase() === idOrHash.toLowerCase())
  );
}

export function clearTrackedTransactions(): void {
  trackedTransactions.length = 0;
  inFlightTransactions.clear();
}

/**
 * Validates basic parameters before interacting with RPC or native modules.
 */
export function validateTransferParameters(
  from: string,
  to: string,
  amountEth: string,
  chainKey: ChainKey
): {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  valueWei: bigint;
  chainId: number;
} {
  const trimmedFrom = from ? from.trim() : '';
  if (!trimmedFrom || !isAddress(trimmedFrom)) {
    throw new Error(`Invalid sender Ethereum address: "${from}"`);
  }

  const trimmedTo = to ? to.trim() : '';
  if (!trimmedTo || !isAddress(trimmedTo)) {
    throw new Error(`Invalid recipient Ethereum address: "${to}"`);
  }

  const numAmount = parseFloat(amountEth);
  if (isNaN(numAmount) || numAmount <= 0) {
    throw new Error(`Transfer amount must be greater than 0: "${amountEth}"`);
  }

  let valueWei: bigint;
  try {
    valueWei = parseEther(amountEth);
  } catch (err) {
    throw new Error(`Invalid transfer amount: "${amountEth}"`);
  }

  const chainConfig = CHAINS[chainKey];
  if (!chainConfig) {
    throw new Error(`Unsupported chain key: "${chainKey}"`);
  }

  return {
    fromAddress: getAddress(trimmedFrom),
    toAddress: getAddress(trimmedTo),
    valueWei,
    chainId: chainConfig.id,
  };
}

/**
 * Prepares an EIP-1559 ETH transfer transaction:
 * - Fetches pending nonce
 * - Estimates gas and gas fees
 * - Verifies account balance covers amount + max gas
 */
export async function prepareEthTransfer(
  from: string,
  to: string,
  amountEth: string,
  chainKey: ChainKey = 'mainnet',
  clientOverride?: PublicClient
): Promise<PreparedTransaction> {
  const { fromAddress, toAddress, valueWei, chainId } = validateTransferParameters(
    from,
    to,
    amountEth,
    chainKey
  );

  const client = clientOverride || getEthereumClient(chainKey);

  try {
    // 1. Fetch pending nonce
    const nonce = await client.getTransactionCount({
      address: fromAddress,
      blockTag: 'pending',
    });

    // 2. Estimate gas fees (EIP-1559)
    let maxFeePerGas: bigint;
    let maxPriorityFeePerGas: bigint;

    try {
      const fees = await client.estimateFeesPerGas();
      maxFeePerGas = fees.maxFeePerGas;
      maxPriorityFeePerGas = fees.maxPriorityFeePerGas;
    } catch {
      // Fallback if network doesn't return EIP-1559 estimate
      const gasPrice = await client.getGasPrice();
      maxPriorityFeePerGas = 1_500_000_000n; // 1.5 gwei
      maxFeePerGas = gasPrice * 2n + maxPriorityFeePerGas;
    }

    // Ensure priority fee is at least 1 gwei
    if (maxPriorityFeePerGas < 1_000_000_000n) {
      maxPriorityFeePerGas = 1_000_000_000n;
    }
    if (maxFeePerGas < maxPriorityFeePerGas) {
      maxFeePerGas = maxPriorityFeePerGas * 2n;
    }

    // 3. Estimate gas limit
    let gasLimit: bigint;
    try {
      gasLimit = await client.estimateGas({
        account: fromAddress,
        to: toAddress,
        value: valueWei,
      });
    } catch {
      // Standard ETH transfer gas limit
      gasLimit = 21_000n;
    }

    // 4. Verify account balance
    const balance = await client.getBalance({ address: fromAddress });
    const maxGasCost = gasLimit * maxFeePerGas;
    const totalRequired = valueWei + maxGasCost;

    if (balance < totalRequired) {
      const available = formatEther(balance);
      const required = formatEther(totalRequired);
      throw new Error(
        `Insufficient ETH balance: required ~${parseFloat(required).toFixed(6)} ETH (including gas), available ${parseFloat(available).toFixed(6)} ETH.`
      );
    }

    const estimatedCostEth = formatEther(totalRequired);

    return {
      from: fromAddress,
      to: toAddress,
      amountEth,
      amountWei: valueWei.toString(),
      chainId,
      chainKey,
      nonce,
      gasLimit: gasLimit.toString(),
      maxFeePerGas: maxFeePerGas.toString(),
      maxPriorityFeePerGas: maxPriorityFeePerGas.toString(),
      estimatedCostEth,
      estimatedCostWei: totalRequired.toString(),
    };
  } catch (err) {
    const friendly = normalizeRpcError(err);
    throw new Error(friendly);
  }
}

/**
 * Signs and broadcasts an ETH transfer:
 * 1. Prevents duplicate submissions
 * 2. Invokes native module to sign via Trust Wallet Core
 * 3. Verifies signed result and sender match
 * 4. Broadcasts signed transaction via viem
 * 5. Records and returns transaction metadata
 */
export async function signAndBroadcastEthTransfer(
  prepared: PreparedTransaction,
  signTransactionFn: (params: SignTransactionParams) => Promise<SignTransactionResult>,
  clientOverride?: PublicClient
): Promise<BroadcastResult> {
  const dedupeKey = `${prepared.from.toLowerCase()}:${prepared.chainId}:${prepared.nonce}`;

  if (inFlightTransactions.has(dedupeKey)) {
    throw new Error(
      'A transaction with this nonce is already being broadcast. Please wait for confirmation.'
    );
  }

  const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const record: TrackedTransaction = {
    id: txId,
    from: prepared.from,
    to: prepared.to,
    amountEth: prepared.amountEth,
    amountWei: prepared.amountWei,
    chainId: prepared.chainId,
    chainKey: prepared.chainKey,
    nonce: prepared.nonce,
    status: 'signing',
    timestamp: Date.now(),
  };

  trackedTransactions.unshift(record);
  inFlightTransactions.add(dedupeKey);

  const client = clientOverride || getEthereumClient(prepared.chainKey);

  try {
    // 1. Sign in native module
    const signResult = await signTransactionFn({
      to: prepared.to,
      amountWei: prepared.amountWei,
      chainId: prepared.chainId,
      nonce: prepared.nonce,
      gasLimit: prepared.gasLimit,
      maxFeePerGas: prepared.maxFeePerGas,
      maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
      expectedSender: prepared.from,
    });

    if (!signResult.signedTransaction || !signResult.signedTransaction.startsWith('0x')) {
      throw new Error('Native signing failed: invalid signature format returned.');
    }

    if (signResult.sender.toLowerCase() !== prepared.from.toLowerCase()) {
      throw new Error(
        `Native signing verification failed: signed address (${signResult.sender}) does not match active wallet (${prepared.from}).`
      );
    }

    if (signResult.chainId !== prepared.chainId) {
      throw new Error(
        `Cross-network signing error: expected chain ID ${prepared.chainId}, signed for ${signResult.chainId}.`
      );
    }

    // 2. Broadcast via viem
    record.status = 'broadcasting';
    const txHash = await client.sendRawTransaction({
      serializedTransaction: signResult.signedTransaction as Hex,
    });

    record.txHash = txHash as `0x${string}`;
    record.status = 'pending';

    return {
      id: txId,
      txHash: txHash as `0x${string}`,
      from: prepared.from,
      to: prepared.to,
      amountEth: prepared.amountEth,
      chainId: prepared.chainId,
      chainKey: prepared.chainKey,
      nonce: prepared.nonce,
    };
  } catch (err) {
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : String(err);
    throw err;
  } finally {
    inFlightTransactions.delete(dedupeKey);
  }
}

/**
 * Waits for transaction receipt and updates confirmation status.
 */
export async function waitForTransactionConfirmation(
  txHash: `0x${string}`,
  chainKey: ChainKey = 'mainnet',
  clientOverride?: PublicClient,
  timeoutMs: number = 60_000
): Promise<ConfirmationResult> {
  const client = clientOverride || getEthereumClient(chainKey);
  const record = trackedTransactions.find((tx) => tx.txHash?.toLowerCase() === txHash.toLowerCase());

  try {
    const receipt = await client.waitForTransactionReceipt({
      hash: txHash as Hash,
      timeout: timeoutMs,
      confirmations: 1,
    });

    const isSuccess = receipt.status === 'success';

    if (record) {
      record.status = isSuccess ? 'confirmed' : 'failed';
      record.blockNumber = receipt.blockNumber;
      record.gasUsed = receipt.gasUsed;
      record.effectiveGasPrice = receipt.effectiveGasPrice;
    }

    return {
      txHash,
      status: receipt.status,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed,
      effectiveGasPrice: receipt.effectiveGasPrice,
    };
  } catch (err) {
    if (record) {
      record.errorMessage = err instanceof Error ? err.message : String(err);
    }
    const friendly = normalizeRpcError(err);
    throw new Error(friendly);
  }
}

/**
 * Validates ERC-20 transfer parameters and encodes the transfer(address,uint256) calldata.
 * Strictly uses bigint arithmetic to prevent floating-point inaccuracies.
 */
export function validateErc20TransferParameters(
  from: string,
  to: string,
  tokenAddress: string,
  amountStr: string,
  chainKey: ChainKey
): {
  fromAddress: `0x${string}`;
  tokenRecipient: `0x${string}`;
  tokenAddress: `0x${string}`;
  tokenAmountRaw: bigint;
  calldata: `0x${string}`;
  chainId: number;
  tokenConfig: TokenConfig;
} {
  const trimmedFrom = from ? from.trim() : '';
  if (!trimmedFrom || !isAddress(trimmedFrom)) {
    throw new Error(`Invalid sender Ethereum address: "${from}"`);
  }

  const trimmedTo = to ? to.trim() : '';
  if (!trimmedTo || !isAddress(trimmedTo)) {
    throw new Error(`Invalid recipient Ethereum address: "${to}"`);
  }

  if (trimmedTo.toLowerCase() === '0x0000000000000000000000000000000000000000') {
    throw new Error('Recipient cannot be the zero address.');
  }

  const trimmedToken = tokenAddress ? tokenAddress.trim() : '';
  if (!trimmedToken || !isAddress(trimmedToken)) {
    throw new Error(`Invalid token contract address: "${tokenAddress}"`);
  }

  if (trimmedTo.toLowerCase() === trimmedToken.toLowerCase()) {
    throw new Error('Recipient cannot be the token contract address.');
  }

  const chainConfig = CHAINS[chainKey];
  if (!chainConfig) {
    throw new Error(`Unsupported chain key: "${chainKey}"`);
  }

  const tokenConfig = getTokenByAddress(chainConfig.id, trimmedToken);
  if (!tokenConfig) {
    throw new Error(
      `Token contract "${tokenAddress}" is not in the verified token registry for ${chainConfig.name}.`
    );
  }

  const cleanAmount = amountStr ? amountStr.trim().replace(',', '.') : '';
  if (!cleanAmount) {
    throw new Error('Transfer amount is required.');
  }

  const [whole, frac] = cleanAmount.split('.');
  if (frac && frac.length > tokenConfig.decimals) {
    throw new Error(
      `Amount exceeds token decimal precision of ${tokenConfig.decimals} (provided ${frac.length} decimal places).`
    );
  }

  let tokenAmountRaw: bigint;
  try {
    tokenAmountRaw = parseUnits(cleanAmount, tokenConfig.decimals);
  } catch (err) {
    throw new Error(`Invalid token transfer amount: "${amountStr}"`);
  }

  if (tokenAmountRaw <= 0n) {
    throw new Error(`Transfer amount must be greater than 0: "${amountStr}"`);
  }

  const fromAddress = getAddress(trimmedFrom);
  const tokenRecipient = getAddress(trimmedTo);
  const checksumToken = getAddress(trimmedToken);

  const calldata = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'transfer',
    args: [tokenRecipient, tokenAmountRaw],
  });

  return {
    fromAddress,
    tokenRecipient,
    tokenAddress: checksumToken,
    tokenAmountRaw,
    calldata,
    chainId: chainConfig.id,
    tokenConfig,
  };
}

/**
 * Prepares an ERC-20 token transfer transaction:
 * - Validates addresses, registry membership, and amount decimals
 * - Encodes transfer() calldata using viem
 * - Estimates gas and EIP-1559 gas fees
 * - Checks sender token balance >= transfer amount
 * - Checks sender native ETH balance >= estimated gas fee
 */
export async function prepareErc20Transfer(
  from: string,
  to: string,
  tokenAddress: string,
  amountStr: string,
  chainKey: ChainKey = 'sepolia',
  clientOverride?: PublicClient
): Promise<PreparedErc20Transaction> {
  const {
    fromAddress,
    tokenRecipient,
    tokenAddress: tokenContract,
    tokenAmountRaw,
    calldata,
    chainId,
    tokenConfig,
  } = validateErc20TransferParameters(from, to, tokenAddress, amountStr, chainKey);

  const client = clientOverride || getEthereumClient(chainKey);

  try {
    // 1. Fetch pending nonce
    const nonce = await client.getTransactionCount({
      address: fromAddress,
      blockTag: 'pending',
    });

    // 2. Estimate gas fees (EIP-1559)
    let maxFeePerGas: bigint;
    let maxPriorityFeePerGas: bigint;
    try {
      const fees = await client.estimateFeesPerGas();
      maxFeePerGas = fees.maxFeePerGas;
      maxPriorityFeePerGas = fees.maxPriorityFeePerGas;
    } catch {
      const gasPrice = await client.getGasPrice();
      maxPriorityFeePerGas = 1_500_000_000n;
      maxFeePerGas = gasPrice * 2n + maxPriorityFeePerGas;
    }

    if (maxPriorityFeePerGas < 1_000_000_000n) {
      maxPriorityFeePerGas = 1_000_000_000n;
    }
    if (maxFeePerGas < maxPriorityFeePerGas) {
      maxFeePerGas = maxPriorityFeePerGas * 2n;
    }

    // 3. Estimate gas limit
    let gasLimit: bigint;
    try {
      const estGas = await client.estimateGas({
        account: fromAddress,
        to: tokenContract,
        data: calldata,
        value: 0n,
      });
      gasLimit = (estGas * 120n) / 100n;
      if (gasLimit < 65_000n) {
        gasLimit = 65_000n;
      }
    } catch {
      gasLimit = 80_000n;
    }

    // 4. Verify token balance
    const tokenBalance = await client.readContract({
      address: tokenContract,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [fromAddress],
    });

    if (tokenBalance < tokenAmountRaw) {
      const available = formatUnits(tokenBalance, tokenConfig.decimals);
      throw new Error(
        `Insufficient ${tokenConfig.symbol} balance: required ${amountStr} ${tokenConfig.symbol}, available ${available} ${tokenConfig.symbol}.`
      );
    }

    // 5. Verify native ETH balance covers gas fees
    const ethBalance = await client.getBalance({ address: fromAddress });
    const maxGasCost = gasLimit * maxFeePerGas;

    if (ethBalance < maxGasCost) {
      const nativeSymbol = CHAINS[chainKey].symbol;
      throw new Error(
        `Insufficient ${nativeSymbol} balance for gas: required ~${formatEther(maxGasCost)} ${nativeSymbol}, available ${formatEther(ethBalance)} ${nativeSymbol}.`
      );
    }

    const estimatedCostEth = formatEther(maxGasCost);

    return {
      from: fromAddress,
      to: tokenContract,
      amountEth: '0',
      amountWei: '0',
      chainId,
      chainKey,
      nonce,
      gasLimit: gasLimit.toString(),
      maxFeePerGas: maxFeePerGas.toString(),
      maxPriorityFeePerGas: maxPriorityFeePerGas.toString(),
      estimatedCostEth,
      estimatedCostWei: maxGasCost.toString(),
      tokenAddress: tokenContract,
      tokenRecipient,
      tokenAmount: amountStr,
      tokenAmountRaw: tokenAmountRaw.toString(),
      tokenSymbol: tokenConfig.symbol,
      tokenDecimals: tokenConfig.decimals,
      data: calldata,
    };
  } catch (err) {
    const friendly = normalizeRpcError(err);
    throw new Error(friendly);
  }
}

/**
 * Signs and broadcasts an ERC-20 transfer transaction:
 * - Uses in-flight deduplication
 * - Signs via Android native Trust Wallet Core with contract calldata
 * - Never exposes mnemonic or private keys
 * - Broadcasts via viem sendRawTransaction
 */
export async function signAndBroadcastErc20Transfer(
  prepared: PreparedErc20Transaction,
  nativeSigner: (params: SignTransactionParams) => Promise<SignTransactionResult>,
  clientOverride?: PublicClient
): Promise<BroadcastResult> {
  const dedupeKey = `${prepared.chainId}-${prepared.from}-${prepared.nonce}`;
  if (inFlightTransactions.has(dedupeKey)) {
    throw new Error(
      `Transaction with nonce ${prepared.nonce} for ${prepared.from} on chain ${prepared.chainId} is already in-flight.`
    );
  }
  inFlightTransactions.add(dedupeKey);

  const txId = `tx-${prepared.chainId}-${prepared.nonce}-${Date.now()}`;
  const record: TrackedTransaction = {
    id: txId,
    from: prepared.from,
    to: prepared.tokenRecipient,
    amountEth: '0',
    amountWei: '0',
    tokenAddress: prepared.tokenAddress,
    tokenSymbol: prepared.tokenSymbol,
    tokenAmount: prepared.tokenAmount,
    data: prepared.data,
    chainId: prepared.chainId,
    chainKey: prepared.chainKey,
    nonce: prepared.nonce,
    status: 'signing',
    timestamp: Date.now(),
  };
  trackedTransactions.push(record);

  try {
    const signResult = await nativeSigner({
      to: prepared.tokenAddress,
      amountWei: '0',
      chainId: prepared.chainId,
      nonce: prepared.nonce,
      gasLimit: prepared.gasLimit,
      maxFeePerGas: prepared.maxFeePerGas,
      maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
      data: prepared.data,
      expectedSender: prepared.from,
    });

    if (signResult.sender.toLowerCase() !== prepared.from.toLowerCase()) {
      throw new Error(
        `Signing sender mismatch: signed by ${signResult.sender}, expected ${prepared.from}`
      );
    }
    if (signResult.chainId !== prepared.chainId) {
      throw new Error(
        `Signing chain ID mismatch: signed for ${signResult.chainId}, expected ${prepared.chainId}`
      );
    }

    record.status = 'broadcasting';
    const client = clientOverride || getEthereumClient(prepared.chainKey);

    const txHash = await client.sendRawTransaction({
      serializedTransaction: signResult.signedTransaction as Hex,
    });

    record.status = 'pending';
    record.txHash = txHash;

    return {
      id: txId,
      txHash,
      from: prepared.from,
      to: prepared.tokenRecipient,
      amountEth: '0',
      tokenAddress: prepared.tokenAddress,
      tokenSymbol: prepared.tokenSymbol,
      tokenAmount: prepared.tokenAmount,
      chainId: prepared.chainId,
      chainKey: prepared.chainKey,
      nonce: prepared.nonce,
    };
  } catch (err) {
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : String(err);
    throw err;
  } finally {
    inFlightTransactions.delete(dedupeKey);
  }
}
