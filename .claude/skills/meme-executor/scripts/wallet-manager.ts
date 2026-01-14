#!/usr/bin/env npx tsx
/**
 * Wallet Manager - Solana Wallet Integration
 *
 * Phase 1: Read-only balance checks (SAFE)
 * Phase 2+: Transaction signing (requires private key)
 *
 * Usage:
 *   # Check wallet balance (read-only, just needs public address)
 *   npx tsx wallet-manager.ts --balance --address <WALLET_ADDRESS>
 *
 *   # Check with RPC URL
 *   npx tsx wallet-manager.ts --balance --address <WALLET_ADDRESS> --rpc <RPC_URL>
 */

import { program } from 'commander';

// ===== CONSTANTS =====

// Public RPC endpoints (rate limited, use Helius/Quicknode for production)
const DEFAULT_RPC = 'https://api.mainnet-beta.solana.com';
const DEVNET_RPC = 'https://api.devnet.solana.com';

// Common token mints for balance checking
const KNOWN_TOKENS: Record<string, { symbol: string; decimals: number }> = {
  'So11111111111111111111111111111111111111112': { symbol: 'SOL', decimals: 9 },
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': { symbol: 'USDC', decimals: 6 },
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB': { symbol: 'USDT', decimals: 6 },
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263': { symbol: 'BONK', decimals: 5 },
  'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm': { symbol: 'WIF', decimals: 6 },
};

// ===== TYPES =====

export interface WalletBalance {
  address: string;
  solBalance: number;
  tokens: TokenBalance[];
  totalValueEstimate?: number;
}

export interface TokenBalance {
  mint: string;
  symbol: string;
  balance: number;
  decimals: number;
  uiBalance: string;
}

interface RpcResponse<T> {
  jsonrpc: string;
  id: number;
  result: T;
  error?: { code: number; message: string };
}

interface TokenAccountInfo {
  pubkey: string;
  account: {
    data: {
      parsed: {
        info: {
          mint: string;
          tokenAmount: {
            amount: string;
            decimals: number;
            uiAmount: number;
          };
        };
      };
    };
  };
}

// ===== WALLET MANAGER =====

export class WalletManager {
  private rpcUrl: string;
  private publicKey: string | null = null;

  constructor(rpcUrl: string = DEFAULT_RPC) {
    this.rpcUrl = rpcUrl;
  }

  /**
   * Set the wallet address to manage (read-only operations)
   */
  setAddress(address: string): void {
    // Basic validation - Solana addresses are base58 encoded, 32-44 chars
    if (address.length < 32 || address.length > 44) {
      throw new Error('Invalid Solana address format');
    }
    this.publicKey = address;
  }

  /**
   * Get the current wallet address
   */
  getAddress(): string {
    if (!this.publicKey) {
      throw new Error('No wallet address set. Call setAddress() first.');
    }
    return this.publicKey;
  }

  /**
   * Make an RPC call to Solana
   */
  private async rpcCall<T>(method: string, params: unknown[]): Promise<T> {
    const response = await fetch(this.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
      }),
    });

    if (!response.ok) {
      throw new Error(`RPC request failed: ${response.status}`);
    }

    const data = (await response.json()) as RpcResponse<T>;

    if (data.error) {
      throw new Error(`RPC error: ${data.error.message}`);
    }

    return data.result;
  }

  /**
   * Get SOL balance for an address
   * SAFE: Read-only operation
   */
  async getSolBalance(address?: string): Promise<number> {
    const addr = address || this.getAddress();
    const result = await this.rpcCall<{ value: number }>('getBalance', [addr]);
    return result.value / 1_000_000_000; // Convert lamports to SOL
  }

  /**
   * Get all token balances for an address
   * SAFE: Read-only operation
   */
  async getTokenBalances(address?: string): Promise<TokenBalance[]> {
    const addr = address || this.getAddress();

    const result = await this.rpcCall<{ value: TokenAccountInfo[] }>(
      'getTokenAccountsByOwner',
      [
        addr,
        { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
        { encoding: 'jsonParsed' },
      ]
    );

    return result.value.map((account) => {
      const info = account.account.data.parsed.info;
      const known = KNOWN_TOKENS[info.mint];

      return {
        mint: info.mint,
        symbol: known?.symbol || info.mint.slice(0, 8) + '...',
        balance: info.tokenAmount.uiAmount,
        decimals: info.tokenAmount.decimals,
        uiBalance: info.tokenAmount.uiAmount.toLocaleString(),
      };
    }).filter(t => t.balance > 0); // Only show non-zero balances
  }

  /**
   * Get complete wallet balance summary
   * SAFE: Read-only operation
   */
  async getBalance(address?: string): Promise<WalletBalance> {
    const addr = address || this.getAddress();

    const [solBalance, tokens] = await Promise.all([
      this.getSolBalance(addr),
      this.getTokenBalances(addr),
    ]);

    return {
      address: addr,
      solBalance,
      tokens,
    };
  }

  /**
   * Check if wallet has minimum SOL for transactions
   * Recommended: Keep at least 0.01 SOL for fees
   */
  async hasMinimumSol(minSol: number = 0.01, address?: string): Promise<boolean> {
    const balance = await this.getSolBalance(address);
    return balance >= minSol;
  }

  /**
   * PHASE 2: Load keypair from environment variable
   * NOT YET IMPLEMENTED - requires careful security review
   */
  loadKeypairFromEnv(_envVar: string = 'SOLANA_PRIVATE_KEY'): never {
    throw new Error(
      'loadKeypairFromEnv() not implemented. ' +
        'This requires Phase 2 security review. ' +
        'Currently in READ-ONLY mode for safety.'
    );
  }

  /**
   * PHASE 2: Sign a transaction
   * NOT YET IMPLEMENTED
   */
  signTransaction(_transaction: unknown): never {
    throw new Error(
      'signTransaction() not implemented. ' +
        'This requires Phase 2 security review. ' +
        'Currently in READ-ONLY mode for safety.'
    );
  }
}

// ===== CLI =====

async function main() {
  program
    .name('wallet-manager')
    .description('Solana wallet manager (Phase 1: Read-only)')
    .option('--balance', 'Check wallet balance')
    .option('-a, --address <address>', 'Wallet address to check')
    .option('-r, --rpc <url>', 'RPC URL', DEFAULT_RPC)
    .option('--devnet', 'Use devnet RPC')
    .option('--json', 'Output as JSON')
    .parse(process.argv);

  const opts = program.opts();

  if (!opts.balance) {
    console.log('Wallet Manager - Phase 1 (Read-Only)');
    console.log('');
    console.log('Usage:');
    console.log('  npx tsx wallet-manager.ts --balance --address <WALLET_ADDRESS>');
    console.log('');
    console.log('Options:');
    console.log('  --devnet    Use Solana devnet');
    console.log('  --rpc <url> Use custom RPC URL');
    console.log('  --json      Output as JSON');
    return;
  }

  if (!opts.address) {
    console.error('Error: --address is required');
    process.exit(1);
  }

  const rpcUrl = opts.devnet ? DEVNET_RPC : opts.rpc;
  const wallet = new WalletManager(rpcUrl);

  try {
    console.log(`Fetching balance from ${opts.devnet ? 'devnet' : 'mainnet'}...\n`);

    const balance = await wallet.getBalance(opts.address);

    if (opts.json) {
      console.log(JSON.stringify(balance, null, 2));
    } else {
      console.log('=== Wallet Balance ===');
      console.log(`Address: ${balance.address}`);
      console.log(`SOL:     ${balance.solBalance.toFixed(6)} SOL`);

      if (balance.tokens.length > 0) {
        console.log('\nTokens:');
        for (const token of balance.tokens) {
          console.log(`  ${token.symbol}: ${token.uiBalance}`);
        }
      } else {
        console.log('\nTokens: None');
      }

      // Fee check
      const hasMinFees = balance.solBalance >= 0.01;
      console.log(`\nFee Reserve: ${hasMinFees ? '✓ OK' : '⚠ Low'} (${balance.solBalance.toFixed(4)} SOL)`);

      if (!hasMinFees) {
        console.log('  Recommended: Keep at least 0.01 SOL for transaction fees');
      }

      console.log('\nNOTE: This is READ-ONLY mode. No transactions can be signed.');
    }
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { DEFAULT_RPC, DEVNET_RPC, KNOWN_TOKENS };
