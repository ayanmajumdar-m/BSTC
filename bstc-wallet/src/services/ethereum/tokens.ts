import {
  erc20Abi,
  formatUnits,
  getAddress,
  isAddress,
  type PublicClient,
} from 'viem';
import { type ChainKey } from '../../config/rpc';
import { getTokensForChain, getTokenByAddress } from '../../config/tokens';
import { getEthereumClient, normalizeRpcError } from './client';

export type TokenMetadata = {
  name: string;
  symbol: string;
  decimals: number;
};

export type TokenBalanceResult = {
  raw: bigint;
  formatted: string;
  symbol: string;
  decimals: number;
  tokenAddress: `0x${string}`;
};

/**
 * Fetches ERC-20 token metadata (name, symbol, decimals) via viem.
 */
export async function fetchTokenMetadata(
  tokenAddress: `0x${string}`,
  chainKey: ChainKey = 'sepolia',
  clientOverride?: PublicClient
): Promise<TokenMetadata> {
  if (!tokenAddress || !isAddress(tokenAddress)) {
    throw new Error(`Invalid token contract address: "${tokenAddress}"`);
  }

  const client = clientOverride || getEthereumClient(chainKey);
  const checksumAddress = getAddress(tokenAddress);

  try {
    const [name, symbol, decimals] = await Promise.all([
      client.readContract({
        address: checksumAddress,
        abi: erc20Abi,
        functionName: 'name',
      }),
      client.readContract({
        address: checksumAddress,
        abi: erc20Abi,
        functionName: 'symbol',
      }),
      client.readContract({
        address: checksumAddress,
        abi: erc20Abi,
        functionName: 'decimals',
      }),
    ]);

    return {
      name,
      symbol,
      decimals,
    };
  } catch (err) {
    throw new Error(normalizeRpcError(err));
  }
}

/**
 * Fetches the ERC-20 balance for a given wallet address and token contract.
 */
export async function fetchTokenBalance(
  walletAddress: string,
  tokenAddress: `0x${string}`,
  chainKey: ChainKey = 'sepolia',
  clientOverride?: PublicClient
): Promise<TokenBalanceResult> {
  const trimmedWallet = walletAddress ? walletAddress.trim() : '';
  if (!trimmedWallet || !isAddress(trimmedWallet)) {
    throw new Error(`Invalid wallet address: "${walletAddress}"`);
  }
  if (!tokenAddress || !isAddress(tokenAddress)) {
    throw new Error(`Invalid token contract address: "${tokenAddress}"`);
  }

  const client = clientOverride || getEthereumClient(chainKey);
  const checksumWallet = getAddress(trimmedWallet);
  const checksumToken = getAddress(tokenAddress);

  try {
    // Check if token config exists in registry to avoid unnecessary metadata RPC call
    const chainId = await client.getChainId();
    const config = getTokenByAddress(chainId, checksumToken);

    const [rawBalance, decimals, symbol] = await Promise.all([
      client.readContract({
        address: checksumToken,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [checksumWallet],
      }),
      config ? Promise.resolve(config.decimals) : client.readContract({
        address: checksumToken,
        abi: erc20Abi,
        functionName: 'decimals',
      }),
      config ? Promise.resolve(config.symbol) : client.readContract({
        address: checksumToken,
        abi: erc20Abi,
        functionName: 'symbol',
      }),
    ]);

    const formatted = formatUnits(rawBalance, decimals);

    return {
      raw: rawBalance,
      formatted,
      symbol,
      decimals,
      tokenAddress: checksumToken,
    };
  } catch (err) {
    throw new Error(normalizeRpcError(err));
  }
}

/**
 * Fetches balances for all configured tokens on a chain for a given wallet address.
 */
export async function fetchMultipleTokenBalances(
  walletAddress: string,
  chainKey: ChainKey = 'sepolia',
  clientOverride?: PublicClient
): Promise<Record<string, TokenBalanceResult>> {
  const tokens = getTokensForChain(chainKey);
  const results: Record<string, TokenBalanceResult> = {};

  if (!walletAddress || tokens.length === 0) {
    return results;
  }

  const balances = await Promise.allSettled(
    tokens.map((t) =>
      fetchTokenBalance(walletAddress, t.contractAddress, chainKey, clientOverride)
    )
  );

  tokens.forEach((t, index) => {
    const res = balances[index];
    if (res.status === 'fulfilled') {
      results[t.id] = res.value;
    } else {
      results[t.id] = {
        raw: 0n,
        formatted: '0.0',
        symbol: t.symbol,
        decimals: t.decimals,
        tokenAddress: t.contractAddress,
      };
    }
  });

  return results;
}
