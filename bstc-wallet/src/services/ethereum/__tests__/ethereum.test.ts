import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import {
  CHAINS,
  getRpcUrls,
  setCustomRpcUrl,
  getCustomRpcUrl,
  type ChainKey,
} from '../../../config/rpc';
import {
  formatEthDisplay,
  normalizeRpcError,
  fetchEthBalance,
  fetchNetworkInfo,
  clearEthereumClientCache,
} from '../client';
import {
  validateTransferParameters,
  prepareEthTransfer,
  signAndBroadcastEthTransfer,
  waitForTransactionConfirmation,
  clearTrackedTransactions,
  getTrackedTransactions,
  getTrackedTransaction,
  type PreparedTransaction,
} from '../transactions';
import type { PublicClient } from 'viem';

describe('Ethereum RPC Configuration', () => {
  beforeEach(() => {
    setCustomRpcUrl('mainnet', null);
    setCustomRpcUrl('sepolia', null);
    clearEthereumClientCache();
  });

  it('defines correct chain IDs and symbols for Mainnet and Sepolia', () => {
    assert.strictEqual(CHAINS.mainnet.id, 1);
    assert.strictEqual(CHAINS.mainnet.symbol, 'ETH');
    assert.strictEqual(CHAINS.mainnet.isTestnet, false);

    assert.strictEqual(CHAINS.sepolia.id, 11155111);
    assert.strictEqual(CHAINS.sepolia.symbol, 'SepoliaETH');
    assert.strictEqual(CHAINS.sepolia.isTestnet, true);
  });

  it('provides default fallback RPC URLs for Mainnet and Sepolia', () => {
    const mainnetUrls = getRpcUrls('mainnet');
    assert.ok(mainnetUrls.length >= 2);
    assert.ok(mainnetUrls.includes('https://ethereum-rpc.publicnode.com'));

    const sepoliaUrls = getRpcUrls('sepolia');
    assert.ok(sepoliaUrls.length >= 2);
    assert.ok(sepoliaUrls.includes('https://ethereum-sepolia-rpc.publicnode.com'));
  });

  it('prioritizes custom runtime RPC override if set', () => {
    const customUrl = 'https://my-custom-node.example.com';
    setCustomRpcUrl('mainnet', customUrl);

    assert.strictEqual(getCustomRpcUrl('mainnet'), customUrl);
    const urls = getRpcUrls('mainnet');
    assert.strictEqual(urls[0], customUrl);

    // Clear override
    setCustomRpcUrl('mainnet', null);
    assert.strictEqual(getCustomRpcUrl('mainnet'), undefined);
    assert.notStrictEqual(getRpcUrls('mainnet')[0], customUrl);
  });
});

describe('Ethereum RPC Client & Balance Fetching', () => {
  it('formats ETH balance display correctly', () => {
    assert.strictEqual(formatEthDisplay('0', 'ETH'), '0.0000 ETH');
    assert.strictEqual(formatEthDisplay('0.0', 'ETH'), '0.0000 ETH');
    assert.strictEqual(formatEthDisplay('0.00001', 'ETH'), '< 0.0001 ETH');
    assert.strictEqual(formatEthDisplay('1.5', 'ETH'), '1.5000 ETH');
    assert.strictEqual(formatEthDisplay('25.123456', 'ETH'), '25.1235 ETH');
    assert.strictEqual(formatEthDisplay('0.25', 'SepoliaETH'), '0.2500 SepoliaETH');
  });

  it('normalizes RPC errors and timeouts', () => {
    assert.ok(
      normalizeRpcError(new Error('Connection timed out')).includes('timed out')
    );
    assert.ok(
      normalizeRpcError(new Error('Network request failed')).includes('offline or blocked')
    );
    assert.ok(
      normalizeRpcError(new Error('HTTP status 429')).includes('rate limit')
    );
    assert.strictEqual(
      normalizeRpcError(new Error('Chain ID mismatch on Sepolia: expected 11155111, got 1')),
      'Chain ID mismatch on Sepolia: expected 11155111, got 1'
    );
  });

  it('rejects invalid or empty Ethereum addresses before making network requests', async () => {
    await assert.rejects(
      async () => {
        await fetchEthBalance('');
      },
      { message: 'Invalid Ethereum address: ""' }
    );

    await assert.rejects(
      async () => {
        await fetchEthBalance('not-an-address');
      },
      { message: 'Invalid Ethereum address: "not-an-address"' }
    );

    await assert.rejects(
      async () => {
        await fetchEthBalance('0x123'); // too short
      },
      { message: 'Invalid Ethereum address: "0x123"' }
    );
  });

  it('fetches balance with client override and formats accurately', async () => {
    const mockClient = {
      getBalance: async ({ address }: { address: string }) => {
        assert.strictEqual(
          address.toLowerCase(),
          '0xd8da6bf26964af9d7eed9e03e53415d37aa96045'
        );
        return 1500000000000000000n; // 1.5 ETH in wei
      },
    } as unknown as PublicClient;

    const result = await fetchEthBalance(
      '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      'mainnet',
      mockClient
    );

    assert.strictEqual(result.raw, 1500000000000000000n);
    assert.strictEqual(result.formatted, '1.5');
    assert.strictEqual(result.display, '1.5000 ETH');
    assert.strictEqual(result.symbol, 'ETH');
    assert.strictEqual(result.decimals, 18);
  });

  it('fetches network info and verifies chain ID correctly', async () => {
    const mockClient = {
      getChainId: async () => 1,
      getBlockNumber: async () => 20000000n,
    } as unknown as PublicClient;

    const info = await fetchNetworkInfo('mainnet', mockClient);
    assert.strictEqual(info.chainId, 1);
    assert.strictEqual(info.expectedChainId, 1);
    assert.strictEqual(info.verified, true);
    assert.strictEqual(info.blockNumber, 20000000n);
  });

  it('detects chain ID mismatch and rejects', async () => {
    const mockClient = {
      getChainId: async () => 5, // Got Goerli instead of Sepolia
      getBlockNumber: async () => 1000000n,
    } as unknown as PublicClient;

    await assert.rejects(
      async () => {
        await fetchNetworkInfo('sepolia', mockClient);
      },
      {
        message: 'Chain ID mismatch on Sepolia Testnet: expected 11155111, got 5',
      }
    );
  });

  it('connects to live Ethereum Mainnet RPC and verifies chain ID 1', async () => {
    const info = await fetchNetworkInfo('mainnet');
    assert.strictEqual(info.chainId, 1);
    assert.strictEqual(info.verified, true);
    assert.ok(info.blockNumber > 0n);
  });

  it('connects to live Sepolia Testnet RPC and verifies chain ID 11155111', async () => {
    const info = await fetchNetworkInfo('sepolia');
    assert.strictEqual(info.chainId, 11155111);
    assert.strictEqual(info.verified, true);
    assert.ok(info.blockNumber > 0n);
  });

  it('fetches real balance for a known address on Mainnet', async () => {
    // Vitalik's address
    const balance = await fetchEthBalance(
      '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      'mainnet'
    );
    assert.ok(balance.raw > 0n);
    assert.ok(parseFloat(balance.formatted) > 0);
    assert.strictEqual(balance.symbol, 'ETH');
    assert.ok(balance.display.includes('ETH'));
  });
});

describe('Ethereum Transaction Preparation, Signing & Broadcasting', () => {
  const sender = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' as const;
  const recipient = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e' as const;

  beforeEach(() => {
    clearTrackedTransactions();
    clearEthereumClientCache();
  });

  it('validates transfer parameters and rejects invalid addresses or amounts', () => {
    // Valid parameters
    const valid = validateTransferParameters(sender, recipient, '0.5', 'mainnet');
    assert.strictEqual(valid.fromAddress.toLowerCase(), sender.toLowerCase());
    assert.strictEqual(valid.toAddress.toLowerCase(), recipient.toLowerCase());
    assert.strictEqual(valid.valueWei, 500000000000000000n);
    assert.strictEqual(valid.chainId, 1);

    // Invalid from address
    assert.throws(
      () => validateTransferParameters('0xinvalid', recipient, '1.0', 'mainnet'),
      /Invalid sender Ethereum address/
    );

    // Invalid to address
    assert.throws(
      () => validateTransferParameters(sender, 'not-an-address', '1.0', 'mainnet'),
      /Invalid recipient Ethereum address/
    );

    // Negative or zero amount
    assert.throws(
      () => validateTransferParameters(sender, recipient, '0', 'mainnet'),
      /Transfer amount must be greater than 0/
    );
    assert.throws(
      () => validateTransferParameters(sender, recipient, '-0.5', 'mainnet'),
      /Transfer amount must be greater than 0/
    );
    assert.throws(
      () => validateTransferParameters(sender, recipient, 'abc', 'mainnet'),
      /Transfer amount must be greater than 0/
    );
  });

  it('prepares an EIP-1559 transaction with nonce, fees, and balance verification', async () => {
    const mockClient = {
      getTransactionCount: async () => 7,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 25000000000n, // 25 gwei
        maxPriorityFeePerGas: 1500000000n, // 1.5 gwei
      }),
      estimateGas: async () => 21000n,
      getBalance: async () => 2000000000000000000n, // 2 ETH
    } as unknown as PublicClient;

    const prepared = await prepareEthTransfer(sender, recipient, '0.1', 'sepolia', mockClient);

    assert.strictEqual(prepared.from.toLowerCase(), sender.toLowerCase());
    assert.strictEqual(prepared.to.toLowerCase(), recipient.toLowerCase());
    assert.strictEqual(prepared.amountEth, '0.1');
    assert.strictEqual(prepared.amountWei, '100000000000000000');
    assert.strictEqual(prepared.chainId, 11155111);
    assert.strictEqual(prepared.nonce, 7);
    assert.strictEqual(prepared.gasLimit, '21000');
    assert.strictEqual(prepared.maxFeePerGas, '25000000000');
    assert.strictEqual(prepared.maxPriorityFeePerGas, '1500000000');
  });

  it('rejects transaction preparation if balance is insufficient for amount + gas', async () => {
    const mockClient = {
      getTransactionCount: async () => 0,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 20000000000n,
        maxPriorityFeePerGas: 1000000000n,
      }),
      estimateGas: async () => 21000n,
      getBalance: async () => 50000000000000000n, // 0.05 ETH available
    } as unknown as PublicClient;

    await assert.rejects(
      async () => {
        // Trying to send 1.0 ETH with only 0.05 ETH
        await prepareEthTransfer(sender, recipient, '1.0', 'mainnet', mockClient);
      },
      /Insufficient ETH balance/
    );
  });

  it('signs natively and broadcasts transaction through viem', async () => {
    const prepared: PreparedTransaction = {
      from: sender,
      to: recipient,
      amountEth: '0.05',
      amountWei: '50000000000000000',
      chainId: 11155111,
      chainKey: 'sepolia',
      nonce: 3,
      gasLimit: '21000',
      maxFeePerGas: '20000000000',
      maxPriorityFeePerGas: '1000000000',
      estimatedCostEth: '0.05042',
      estimatedCostWei: '50420000000000000',
    };

    const mockSigner = async (params: any) => {
      assert.strictEqual(params.to, recipient);
      assert.strictEqual(params.nonce, 3);
      assert.strictEqual(params.expectedSender, sender);
      return {
        signedTransaction: '0x02f87083aa36a703843b9aca00847735940082520894742d35cc6634c0532925a3b844bc454e4438f44e87016345785d8a0080c0' as const,
        sender,
        chainId: 11155111,
      };
    };

    const mockClient = {
      sendRawTransaction: async ({ serializedTransaction }: { serializedTransaction: string }) => {
        assert.ok(serializedTransaction.startsWith('0x02'));
        return '0x9999888877776666555544443333222211110000aaaabbbbccccddddeeeeffff' as const;
      },
    } as unknown as PublicClient;

    const result = await signAndBroadcastEthTransfer(prepared, mockSigner, mockClient);

    assert.strictEqual(
      result.txHash,
      '0x9999888877776666555544443333222211110000aaaabbbbccccddddeeeeffff'
    );
    assert.strictEqual(result.from, sender);
    assert.strictEqual(result.to, recipient);
    assert.strictEqual(result.nonce, 3);

    const tracked = getTrackedTransactions(sender);
    assert.strictEqual(tracked.length, 1);
    assert.strictEqual(tracked[0].status, 'pending');
    assert.strictEqual(tracked[0].txHash, result.txHash);
  });

  it('verifies signing output matches active address and rejects spoofed signature', async () => {
    const prepared: PreparedTransaction = {
      from: sender,
      to: recipient,
      amountEth: '0.05',
      amountWei: '50000000000000000',
      chainId: 1,
      chainKey: 'mainnet',
      nonce: 0,
      gasLimit: '21000',
      maxFeePerGas: '20000000000',
      maxPriorityFeePerGas: '1000000000',
      estimatedCostEth: '0.05042',
      estimatedCostWei: '50420000000000000',
    };

    // Malicious signer returns a signature from a different address
    const spoofedSigner = async () => ({
      signedTransaction: '0x02abc' as const,
      sender: '0x1111111111111111111111111111111111111111',
      chainId: 1,
    });

    const mockClient = {
      sendRawTransaction: async () => '0x123',
    } as unknown as PublicClient;

    await assert.rejects(
      async () => {
        await signAndBroadcastEthTransfer(prepared, spoofedSigner, mockClient);
      },
      /does not match active wallet/
    );
  });

  it('rejects cross-network signing when signed chain ID mismatches target chain ID', async () => {
    const prepared: PreparedTransaction = {
      from: sender,
      to: recipient,
      amountEth: '0.05',
      amountWei: '50000000000000000',
      chainId: 1,
      chainKey: 'mainnet',
      nonce: 0,
      gasLimit: '21000',
      maxFeePerGas: '20000000000',
      maxPriorityFeePerGas: '1000000000',
      estimatedCostEth: '0.05042',
      estimatedCostWei: '50420000000000000',
    };

    // Signer returns signature for Sepolia (11155111) instead of Mainnet (1)
    const mismatchedChainSigner = async () => ({
      signedTransaction: '0x02abc' as const,
      sender,
      chainId: 11155111,
    });

    const mockClient = {
      sendRawTransaction: async () => '0x123',
    } as unknown as PublicClient;

    await assert.rejects(
      async () => {
        await signAndBroadcastEthTransfer(prepared, mismatchedChainSigner, mockClient);
      },
      /Cross-network signing error/
    );
  });

  it('tracks confirmation status and updates receipt metadata', async () => {
    const txHash = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef' as const;

    const mockClient = {
      waitForTransactionReceipt: async ({ hash }: { hash: string }) => {
        assert.strictEqual(hash, txHash);
        return {
          status: 'success' as const,
          blockNumber: 12345678n,
          gasUsed: 21000n,
          effectiveGasPrice: 20000000000n,
        };
      },
    } as unknown as PublicClient;

    const receipt = await waitForTransactionConfirmation(txHash, 'sepolia', mockClient);

    assert.strictEqual(receipt.status, 'success');
    assert.strictEqual(receipt.blockNumber, 12345678n);
    assert.strictEqual(receipt.gasUsed, 21000n);
  });
});
