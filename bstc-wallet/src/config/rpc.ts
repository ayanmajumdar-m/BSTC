/**
 * Ethereum RPC Configuration
 *
 * Configurable endpoints for Ethereum Mainnet and Sepolia testnet.
 * Public fallback endpoints are used by default.
 * Custom RPC URLs can be configured via environment variables
 * (EXPO_PUBLIC_MAINNET_RPC_URL, EXPO_PUBLIC_SEPOLIA_RPC_URL)
 * or updated at runtime via setCustomRpcUrl().
 *
 * No private API keys are stored in source code.
 */

export type ChainKey = 'mainnet' | 'sepolia';

export type ChainConfig = {
  key: ChainKey;
  id: number;
  name: string;
  networkLabel: string;
  symbol: string;
  decimals: number;
  isTestnet: boolean;
  defaultRpcUrls: string[];
  blockExplorerUrl: string;
};

export const CHAINS: Record<ChainKey, ChainConfig> = {
  mainnet: {
    key: 'mainnet',
    id: 1,
    name: 'Ethereum Mainnet',
    networkLabel: 'Ethereum',
    symbol: 'ETH',
    decimals: 18,
    isTestnet: false,
    defaultRpcUrls: [
      'https://ethereum-rpc.publicnode.com',
      'https://eth.llamarpc.com',
      'https://cloudflare-eth.com',
      'https://rpc.ankr.com/eth',
    ],
    blockExplorerUrl: 'https://etherscan.io',
  },
  sepolia: {
    key: 'sepolia',
    id: 11155111,
    name: 'Sepolia Testnet',
    networkLabel: 'Sepolia',
    symbol: 'SepoliaETH',
    decimals: 18,
    isTestnet: true,
    defaultRpcUrls: [
      'https://ethereum-sepolia-rpc.publicnode.com',
      'https://sepolia.gateway.tenderly.co',
      'https://rpc.sepolia.org',
    ],
    blockExplorerUrl: 'https://sepolia.etherscan.io',
  },
};

// Runtime overrides for custom RPC endpoints (e.g. from user settings or private node)
const customRpcOverrides: Partial<Record<ChainKey, string>> = {};

/**
 * Returns configurable RPC URLs for a given chain.
 * Priority:
 * 1. Runtime custom override (via setCustomRpcUrl)
 * 2. Environment variable (EXPO_PUBLIC_*_RPC_URL)
 * 3. Default public RPC endpoints
 */
export function getRpcUrls(chainKey: ChainKey): string[] {
  const config = CHAINS[chainKey];
  const urls: string[] = [];

  // 1. Runtime override
  const custom = customRpcOverrides[chainKey];
  if (custom && custom.trim().length > 0) {
    urls.push(custom.trim());
  }

  // 2. Environment variable override
  const envUrl =
    chainKey === 'mainnet'
      ? process.env.EXPO_PUBLIC_MAINNET_RPC_URL
      : process.env.EXPO_PUBLIC_SEPOLIA_RPC_URL;
  if (envUrl && envUrl.trim().length > 0 && !urls.includes(envUrl.trim())) {
    urls.push(envUrl.trim());
  }

  // 3. Fallback defaults
  for (const url of config.defaultRpcUrls) {
    if (!urls.includes(url)) {
      urls.push(url);
    }
  }

  return urls;
}

/**
 * Configure or clear a custom RPC URL for a chain at runtime.
 */
export function setCustomRpcUrl(chainKey: ChainKey, url: string | null): void {
  if (url && url.trim().length > 0) {
    customRpcOverrides[chainKey] = url.trim();
  } else {
    delete customRpcOverrides[chainKey];
  }
}

/**
 * Get active custom RPC URL if set.
 */
export function getCustomRpcUrl(chainKey: ChainKey): string | undefined {
  return customRpcOverrides[chainKey];
}

/**
 * Standard request timeout in milliseconds for RPC operations.
 */
export const RPC_TIMEOUT_MS = 10_000;
