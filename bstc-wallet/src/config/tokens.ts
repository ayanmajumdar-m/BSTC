import { getAddress, isAddress } from 'viem';
import { type ChainKey, CHAINS } from './rpc';

/**
 * ERC-20 Token Configuration & Registry
 *
 * Official Circle USDC Documentation Reference:
 * Source: https://developers.circle.com/stablecoins/docs/usdc-contract-addresses
 * Network: Ethereum Sepolia (Chain ID: 11155111)
 * Contract Address: 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
 * Decimals: 6
 */

export const SEPOLIA_USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const;

export type TokenConfig = {
  id: string;
  symbol: string;
  name: string;
  decimals: number;
  chainId: number;
  chainKey: ChainKey;
  contractAddress: `0x${string}`;
  iconColor: string;
  iconGlyph: string;
};

// Initial verified registry
export const DEFAULT_TOKENS: TokenConfig[] = [
  {
    id: 'usdc-sepolia',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    chainId: CHAINS.sepolia.id,
    chainKey: 'sepolia',
    contractAddress: SEPOLIA_USDC_ADDRESS,
    iconColor: '#2775CA',
    iconGlyph: '$',
  },
];

// Active registry allowing runtime extension/overrides
export const SUPPORTED_TOKENS: TokenConfig[] = [...DEFAULT_TOKENS];

/**
 * Finds a registered token by chain ID and contract address (case-insensitive).
 */
export function getTokenByAddress(
  chainId: number,
  address: string
): TokenConfig | undefined {
  if (!address || typeof address !== 'string') return undefined;
  const clean = address.trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(clean)) return undefined;
  return SUPPORTED_TOKENS.find(
    (t) => t.chainId === chainId && t.contractAddress.toLowerCase() === clean
  );
}

/**
 * Returns all tokens configured for a specific chain key.
 */
export function getTokensForChain(chainKey: ChainKey): TokenConfig[] {
  return SUPPORTED_TOKENS.filter((t) => t.chainKey === chainKey);
}

/**
 * Verifies whether a contract address belongs to the verified token registry for the given chain.
 */
export function isSupportedTokenContract(
  chainId: number,
  address: string
): boolean {
  return Boolean(getTokenByAddress(chainId, address));
}

/**
 * Adds a custom token to the runtime registry (e.g., for testing or user-added tokens).
 */
export function addCustomToken(token: TokenConfig): void {
  const existing = getTokenByAddress(token.chainId, token.contractAddress);
  if (!existing) {
    SUPPORTED_TOKENS.push(token);
  }
}
