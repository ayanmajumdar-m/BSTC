import assert from 'node:assert';
import test, { describe } from 'node:test';
import {
  SUPPORTED_TOKENS,
  getTokenByAddress,
  getTokensForChain,
  isSupportedTokenContract,
  addCustomToken,
  SEPOLIA_USDC_ADDRESS,
  type TokenConfig,
} from '../../../config/tokens';
import {
  fetchTokenMetadata,
  fetchTokenBalance,
  fetchMultipleTokenBalances,
} from '../tokens';
import {
  validateErc20TransferParameters,
  prepareErc20Transfer,
  signAndBroadcastErc20Transfer,
} from '../transactions';
import { getEthereumClient } from '../client';
import { getAddress, parseUnits, formatUnits } from 'viem';

describe('ERC-20 Token Registry (Circle Sepolia USDC)', () => {
  test('contains verified Circle Sepolia USDC contract address', () => {
    // Source: https://developers.circle.com/stablecoins/docs/usdc-contract-addresses
    assert.strictEqual(
      SEPOLIA_USDC_ADDRESS.toLowerCase(),
      '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238'
    );

    const usdc = getTokenByAddress(11155111, SEPOLIA_USDC_ADDRESS);
    assert.ok(usdc, 'USDC should be registered for Sepolia');
    assert.strictEqual(usdc.symbol, 'USDC');
    assert.strictEqual(usdc.name, 'USD Coin');
    assert.strictEqual(usdc.decimals, 6);
    assert.strictEqual(usdc.chainId, 11155111);
    assert.strictEqual(usdc.chainKey, 'sepolia');
  });

  test('lookups operate case-insensitively', () => {
    const usdcLower = getTokenByAddress(11155111, '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238');
    const usdcUpper = getTokenByAddress(11155111, '0x1C7D4B196CB0C7B01D743FBC6116A902379C7238');
    assert.ok(usdcLower);
    assert.strictEqual(usdcLower, usdcUpper);
  });

  test('validates supported token contracts and rejects unknown contracts', () => {
    assert.strictEqual(isSupportedTokenContract(11155111, SEPOLIA_USDC_ADDRESS), true);
    assert.strictEqual(isSupportedTokenContract(1, SEPOLIA_USDC_ADDRESS), false); // Sepolia contract on mainnet
    assert.strictEqual(isSupportedTokenContract(11155111, '0x0000000000000000000000000000000000000001'), false);
  });

  test('retrieves tokens for specific chain', () => {
    const sepoliaTokens = getTokensForChain('sepolia');
    assert.ok(sepoliaTokens.some((t) => t.symbol === 'USDC'));
  });
});

describe('ERC-20 Metadata & Balance Fetching', () => {
  test('rejects invalid or empty token contract address', async () => {
    await assert.rejects(
      () => fetchTokenMetadata('0xinvalid' as any, 'sepolia'),
      /Invalid token contract address/
    );
  });

  test('rejects invalid wallet address when fetching balance', async () => {
    await assert.rejects(
      () => fetchTokenBalance('0xinvalid', SEPOLIA_USDC_ADDRESS, 'sepolia'),
      /Invalid wallet address/
    );
  });

  test('fetches live metadata from official Circle Sepolia USDC contract', async () => {
    const metadata = await fetchTokenMetadata(SEPOLIA_USDC_ADDRESS, 'sepolia');
    assert.strictEqual(metadata.symbol, 'USDC');
    assert.strictEqual(metadata.decimals, 6);
    assert.ok(metadata.name.length > 0);
  });

  test('fetches live balance for an address on Sepolia', async () => {
    const result = await fetchTokenBalance(
      '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // contract itself has 0 or some balance
      SEPOLIA_USDC_ADDRESS,
      'sepolia'
    );
    assert.strictEqual(typeof result.raw, 'bigint');
    assert.strictEqual(typeof result.formatted, 'string');
    assert.strictEqual(result.decimals, 6);
    assert.strictEqual(result.symbol, 'USDC');
  });

  test('fetches multiple token balances for a chain', async () => {
    const results = await fetchMultipleTokenBalances(
      '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      'sepolia'
    );
    assert.ok('usdc-sepolia' in results);
    assert.strictEqual(results['usdc-sepolia'].decimals, 6);
  });
});

describe('ERC-20 Transfer Preparation, Calldata & Dual-Balance Verification', () => {
  const sender = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
  const recipient = '0x22416f4cfb186b5c3ff32cf2b4d82f7c0062a4fa';

  test('encodes ERC-20 transfer calldata with 0xa9059cbb selector using bigint arithmetic', () => {
    const params = validateErc20TransferParameters(
      sender,
      recipient,
      SEPOLIA_USDC_ADDRESS,
      '1.5',
      'sepolia'
    );
    assert.strictEqual(params.tokenAddress, getAddress(SEPOLIA_USDC_ADDRESS));
    assert.strictEqual(params.tokenRecipient, getAddress(recipient));
    assert.strictEqual(params.tokenAmountRaw, 1500000n); // 1.5 * 10^6
    assert.ok(params.calldata.startsWith('0xa9059cbb'));
    assert.strictEqual(params.calldata.length, 10 + 64 + 64); // 0x + 8 char selector + 64 char address + 64 char amount
  });

  test('rejects floating-point precision exceeding token decimals', () => {
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          recipient,
          SEPOLIA_USDC_ADDRESS,
          '1.1234567', // 7 decimals exceeds 6 decimals of USDC
          'sepolia'
        ),
      /exceeds token decimal precision/
    );
  });

  test('rejects zero or negative transfer amounts', () => {
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          recipient,
          SEPOLIA_USDC_ADDRESS,
          '0',
          'sepolia'
        ),
      /greater than 0/
    );
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          recipient,
          SEPOLIA_USDC_ADDRESS,
          '-5',
          'sepolia'
        ),
      /greater than 0/
    );
  });

  test('rejects recipient equal to zero address or token contract address', () => {
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          '0x0000000000000000000000000000000000000000',
          SEPOLIA_USDC_ADDRESS,
          '10',
          'sepolia'
        ),
      /cannot be the zero address/
    );
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          SEPOLIA_USDC_ADDRESS,
          SEPOLIA_USDC_ADDRESS,
          '10',
          'sepolia'
        ),
      /cannot be the token contract address/
    );
  });

  test('rejects unregistered token contract', () => {
    assert.throws(
      () =>
        validateErc20TransferParameters(
          sender,
          recipient,
          '0x1111111111111111111111111111111111111111',
          '10',
          'sepolia'
        ),
      /is not in the verified token registry/
    );
  });

  test('rejects ERC-20 transfer when sender token balance is insufficient', async () => {
    const mockClient = {
      getTransactionCount: async () => 0,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 20000000000n,
        maxPriorityFeePerGas: 1000000000n,
      }),
      estimateGas: async () => 65000n,
      getBalance: async () => parseUnits('1.0', 18), // 1 ETH (enough for gas)
      readContract: async () => 500000n, // 0.5 USDC
      getChainId: async () => 11155111,
    } as any;

    await assert.rejects(
      () =>
        prepareErc20Transfer(
          sender,
          recipient,
          SEPOLIA_USDC_ADDRESS,
          '1.0', // requires 1.0 USDC, but balance is 0.5 USDC
          'sepolia',
          mockClient
        ),
      /Insufficient USDC balance/
    );
  });

  test('rejects ERC-20 transfer when sender ETH balance is insufficient for gas', async () => {
    const mockClient = {
      getTransactionCount: async () => 0,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 20000000000n,
        maxPriorityFeePerGas: 1000000000n,
      }),
      estimateGas: async () => 65000n,
      getBalance: async () => 1000n, // almost 0 ETH, cannot cover 65000 * 20 gwei
      readContract: async () => 10000000n, // 10 USDC (enough token)
      getChainId: async () => 11155111,
    } as any;

    await assert.rejects(
      () =>
        prepareErc20Transfer(
          sender,
          recipient,
          SEPOLIA_USDC_ADDRESS,
          '1.0',
          'sepolia',
          mockClient
        ),
      /Insufficient SepoliaETH balance for gas/
    );
  });

  test('prepares valid ERC-20 transaction with amountWei = 0 and calldata', async () => {
    const mockClient = {
      getTransactionCount: async () => 5,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 25000000000n,
        maxPriorityFeePerGas: 1500000000n,
      }),
      estimateGas: async () => 45000n,
      getBalance: async () => parseUnits('0.1', 18),
      readContract: async () => 5000000n, // 5 USDC
      getChainId: async () => 11155111,
    } as any;

    const prepared = await prepareErc20Transfer(
      sender,
      recipient,
      SEPOLIA_USDC_ADDRESS,
      '2.5',
      'sepolia',
      mockClient
    );

    assert.strictEqual(prepared.from, getAddress(sender));
    assert.strictEqual(prepared.to, getAddress(SEPOLIA_USDC_ADDRESS)); // destination is token contract!
    assert.strictEqual(prepared.amountWei, '0'); // value sent with contract call is 0 ETH
    assert.strictEqual(prepared.tokenRecipient, getAddress(recipient));
    assert.strictEqual(prepared.tokenAmount, '2.5');
    assert.strictEqual(prepared.tokenAmountRaw, 2500000n.toString());
    assert.strictEqual(prepared.tokenSymbol, 'USDC');
    assert.strictEqual(prepared.nonce, 5);
    assert.ok(prepared.data.startsWith('0xa9059cbb'));
  });

  test('signs natively and broadcasts ERC-20 transaction via viem', async () => {
    const mockClient = {
      getTransactionCount: async () => 0,
      estimateFeesPerGas: async () => ({
        maxFeePerGas: 20000000000n,
        maxPriorityFeePerGas: 1000000000n,
      }),
      estimateGas: async () => 65000n,
      getBalance: async () => parseUnits('0.5', 18),
      readContract: async () => 10000000n,
      sendRawTransaction: async ({ serializedTransaction }: any) => {
        assert.ok(serializedTransaction.startsWith('0x02'));
        return '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
      },
      getChainId: async () => 11155111,
    } as any;

    const prepared = await prepareErc20Transfer(
      sender,
      recipient,
      SEPOLIA_USDC_ADDRESS,
      '3.0',
      'sepolia',
      mockClient
    );

    const mockNativeSigner = async (params: any) => {
      assert.strictEqual(params.to, getAddress(SEPOLIA_USDC_ADDRESS));
      assert.strictEqual(params.amountWei, '0');
      assert.strictEqual(params.data, prepared.data);
      return {
        signedTransaction: '0x02signedtxhex' as const,
        sender: getAddress(sender),
        chainId: 11155111,
      };
    };

    const broadcast = await signAndBroadcastErc20Transfer(
      prepared,
      mockNativeSigner,
      mockClient
    );

    assert.strictEqual(
      broadcast.txHash,
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
    assert.strictEqual(broadcast.from, getAddress(sender));
    assert.strictEqual(broadcast.tokenSymbol, 'USDC');
  });
});
