import {
  createPublicClient,
  fallback,
  formatEther,
  getAddress,
  http,
  isAddress,
  type PublicClient,
} from 'viem';
import { mainnet, sepolia } from 'viem/chains';

import {
  CHAINS,
  type ChainKey,
  getRpcUrls,
  RPC_TIMEOUT_MS,
} from '../../config/rpc';

export type BalanceResult = {
  raw: bigint;
  formatted: string;
  display: string;
  symbol: string;
  decimals: number;
};

export type NetworkInfo = {
  chainKey: ChainKey;
  chainId: number;
  expectedChainId: number;
  chainName: string;
  blockNumber: bigint;
  verified: boolean;
};

// Client cache keyed by chainKey and RPC URLs joined
const clientCache = new Map<string, PublicClient>();

/**
 * Returns a cached or newly instantiated PublicClient for the given chain.
 */
export function getEthereumClient(
  chainKey: ChainKey = 'mainnet',
  customUrls?: string[]
): PublicClient {
  const rpcUrls = customUrls && customUrls.length > 0 ? customUrls : getRpcUrls(chainKey);
  const cacheKey = `${chainKey}:${rpcUrls.join(',')}`;

  const cached = clientCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const viemChain = chainKey === 'sepolia' ? sepolia : mainnet;

  // Build fallback transport using configured RPC URLs
  const transports = rpcUrls.map((url) =>
    http(url, {
      timeout: RPC_TIMEOUT_MS,
      retryCount: 2,
      retryDelay: 1000,
    })
  );

  const client = createPublicClient({
    chain: viemChain,
    transport: fallback(transports, { rank: false }),
  });

  clientCache.set(cacheKey, client);
  return client;
}

/**
 * Format a raw bigint balance into a clean display string (up to 4-6 decimals).
 */
export function formatEthDisplay(formatted: string, symbol: string): string {
  const num = parseFloat(formatted);
  if (isNaN(num) || num === 0) {
    return `0.0000 ${symbol}`;
  }
  if (num < 0.0001) {
    return `< 0.0001 ${symbol}`;
  }
  // Show up to 4 decimals for clean UI
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })} ${symbol}`;
}

/**
 * Normalizes RPC errors, timeouts, and network disconnections into friendly messages.
 */
export function normalizeRpcError(err: unknown): string {
  if (!err) return 'Unknown RPC error occurred.';
  const message = err instanceof Error ? err.message : String(err);

  if (
    message.includes('timeout') ||
    message.includes('timed out') ||
    message.includes('Timeout')
  ) {
    return 'Ethereum RPC connection timed out. Please check your network connection.';
  }
  if (
    message.includes('Failed to fetch') ||
    message.includes('Network request failed') ||
    message.includes('ENOTFOUND') ||
    message.includes('ECONNREFUSED')
  ) {
    return 'Unable to reach Ethereum RPC endpoint. Network connection offline or blocked.';
  }
  if (message.includes('429') || message.includes('rate limit')) {
    return 'RPC rate limit reached. Retrying with fallback endpoint...';
  }
  if (message.includes('Chain ID mismatch')) {
    return message;
  }

  // Return clean message without massive stack or HTML dumps
  const firstLine = message.split('\n')[0];
  return firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
}

/**
 * Fetches native ETH balance for an Ethereum address.
 */
export async function fetchEthBalance(
  address: string,
  chainKey: ChainKey = 'mainnet',
  clientOverride?: PublicClient
): Promise<BalanceResult> {
  const trimmed = address ? address.trim() : '';
  if (!trimmed || !isAddress(trimmed)) {
    throw new Error(`Invalid Ethereum address: "${address}"`);
  }

  const checksummedAddress = getAddress(trimmed);
  const client = clientOverride || getEthereumClient(chainKey);
  const chainConfig = CHAINS[chainKey];

  try {
    const rawBalance = await client.getBalance({ address: checksummedAddress });
    const formatted = formatEther(rawBalance);
    const display = formatEthDisplay(formatted, chainConfig.symbol);

    return {
      raw: rawBalance,
      formatted,
      display,
      symbol: chainConfig.symbol,
      decimals: chainConfig.decimals,
    };
  } catch (err) {
    const friendlyError = normalizeRpcError(err);
    throw new Error(friendlyError);
  }
}

/**
 * Fetches network information and verifies chain ID.
 */
export async function fetchNetworkInfo(
  chainKey: ChainKey = 'mainnet',
  clientOverride?: PublicClient
): Promise<NetworkInfo> {
  const client = clientOverride || getEthereumClient(chainKey);
  const chainConfig = CHAINS[chainKey];

  try {
    const [chainId, blockNumber] = await Promise.all([
      client.getChainId(),
      client.getBlockNumber(),
    ]);

    if (chainId !== chainConfig.id) {
      throw new Error(
        `Chain ID mismatch on ${chainConfig.name}: expected ${chainConfig.id}, got ${chainId}`
      );
    }

    return {
      chainKey,
      chainId,
      expectedChainId: chainConfig.id,
      chainName: chainConfig.name,
      blockNumber,
      verified: true,
    };
  } catch (err) {
    const friendlyError = normalizeRpcError(err);
    throw new Error(friendlyError);
  }
}

/**
 * Clears the client cache (useful for testing or when RPC endpoints change).
 */
export function clearEthereumClientCache(): void {
  clientCache.clear();
}
