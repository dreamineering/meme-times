#!/usr/bin/env npx tsx
/**
 * Jupiter Client - Solana DEX Aggregator Integration
 *
 * Phase 1: Quote-only (SAFE - no transactions)
 * Phase 2+: Swap execution (requires wallet integration)
 *
 * Usage:
 *   # Get a quote
 *   npx tsx jupiter-client.ts --quote --input SOL --output <TOKEN_ADDRESS> --amount 0.1
 *
 *   # Get quote in JSON format
 *   npx tsx jupiter-client.ts --quote --input SOL --output <TOKEN_ADDRESS> --amount 0.1 --json
 */

import { program } from 'commander';

// ===== CONSTANTS =====

const JUPITER_API = 'https://quote-api.jup.ag/v6';

// Common token mints
const TOKEN_MINTS: Record<string, string> = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
};

// ===== TYPES =====

export interface QuoteParams {
  inputMint: string;
  outputMint: string;
  amount: number; // In SOL or input token units
  slippageBps?: number; // Default 100 = 1%
}

export interface QuoteResponse {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: RoutePlan[];
  contextSlot: number;
  timeTaken: number;
}

interface RoutePlan {
  swapInfo: {
    ammKey: string;
    label: string;
    inputMint: string;
    outputMint: string;
    inAmount: string;
    outAmount: string;
    feeAmount: string;
    feeMint: string;
  };
  percent: number;
}

export interface QuoteSummary {
  inputToken: string;
  outputToken: string;
  inputAmount: number;
  outputAmount: number;
  priceImpact: string;
  slippage: string;
  route: string;
  estimatedPrice: number;
}

// ===== JUPITER CLIENT =====

export class JupiterClient {
  private apiUrl: string;

  constructor(apiUrl: string = JUPITER_API) {
    this.apiUrl = apiUrl;
  }

  /**
   * Resolve token symbol to mint address
   */
  resolveMint(tokenOrMint: string): string {
    // If it's a known symbol, return the mint
    const upper = tokenOrMint.toUpperCase();
    if (TOKEN_MINTS[upper]) {
      return TOKEN_MINTS[upper];
    }
    // Otherwise assume it's already a mint address
    return tokenOrMint;
  }

  /**
   * Convert SOL amount to lamports
   */
  toLamports(solAmount: number): number {
    return Math.floor(solAmount * 1_000_000_000);
  }

  /**
   * Convert lamports to SOL
   */
  fromLamports(lamports: string | number): number {
    return Number(lamports) / 1_000_000_000;
  }

  /**
   * Get a swap quote from Jupiter
   * SAFE: This only reads data, no transactions
   */
  async getQuote(params: QuoteParams): Promise<QuoteResponse> {
    const inputMint = this.resolveMint(params.inputMint);
    const outputMint = this.resolveMint(params.outputMint);
    const amountLamports = this.toLamports(params.amount);
    const slippageBps = params.slippageBps ?? 100; // 1% default

    const url = new URL(`${this.apiUrl}/quote`);
    url.searchParams.set('inputMint', inputMint);
    url.searchParams.set('outputMint', outputMint);
    url.searchParams.set('amount', amountLamports.toString());
    url.searchParams.set('slippageBps', slippageBps.toString());

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Jupiter API error: ${response.status} - ${error}`);
    }

    return response.json() as Promise<QuoteResponse>;
  }

  /**
   * Summarize a quote for human readability
   */
  summarizeQuote(quote: QuoteResponse, inputSymbol: string, outputSymbol: string): QuoteSummary {
    const inputAmount = this.fromLamports(quote.inAmount);
    const outAmount = Number(quote.outAmount);

    // For tokens, we don't know decimals, so show raw
    // In production, fetch token decimals
    const outputAmount = outAmount;

    const route = quote.routePlan
      .map(r => r.swapInfo.label)
      .join(' → ');

    const estimatedPrice = outputAmount / inputAmount;

    return {
      inputToken: inputSymbol,
      outputToken: outputSymbol,
      inputAmount,
      outputAmount,
      priceImpact: quote.priceImpactPct,
      slippage: `${quote.slippageBps / 100}%`,
      route,
      estimatedPrice,
    };
  }

  /**
   * PHASE 2: Execute swap (NOT YET IMPLEMENTED)
   * Requires wallet integration
   */
  async executeSwap(_quote: QuoteResponse, _userPublicKey: string): Promise<never> {
    throw new Error(
      'executeSwap() not implemented. ' +
      'This requires wallet integration (Phase 2). ' +
      'Currently in QUOTE-ONLY mode for safety.'
    );
  }
}

// ===== CLI =====

async function main() {
  program
    .name('jupiter-client')
    .description('Jupiter DEX aggregator client (Phase 1: Quote-only)')
    .option('--quote', 'Get a swap quote')
    .option('-i, --input <token>', 'Input token (SOL, USDC, or mint address)', 'SOL')
    .option('-o, --output <token>', 'Output token (symbol or mint address)')
    .option('-a, --amount <number>', 'Amount of input token', '0.1')
    .option('-s, --slippage <bps>', 'Slippage in basis points (100 = 1%)', '100')
    .option('--json', 'Output as JSON')
    .parse(process.argv);

  const opts = program.opts();

  if (!opts.quote) {
    console.log('Jupiter Client - Phase 1 (Quote-Only)');
    console.log('');
    console.log('Usage:');
    console.log('  npx tsx jupiter-client.ts --quote --input SOL --output <TOKEN> --amount 0.1');
    console.log('');
    console.log('Known tokens: SOL, USDC, USDT, BONK, WIF');
    console.log('Or use any Solana token mint address');
    return;
  }

  if (!opts.output) {
    console.error('Error: --output token is required');
    process.exit(1);
  }

  const client = new JupiterClient();

  try {
    console.log('Fetching quote from Jupiter...\n');

    const quote = await client.getQuote({
      inputMint: opts.input,
      outputMint: opts.output,
      amount: parseFloat(opts.amount),
      slippageBps: parseInt(opts.slippage, 10),
    });

    if (opts.json) {
      console.log(JSON.stringify(quote, null, 2));
    } else {
      const summary = client.summarizeQuote(quote, opts.input, opts.output);

      console.log('=== Jupiter Quote ===');
      console.log(`Input:        ${summary.inputAmount} ${summary.inputToken}`);
      console.log(`Output:       ${summary.outputAmount} ${summary.outputToken}`);
      console.log(`Price Impact: ${summary.priceImpact}%`);
      console.log(`Slippage:     ${summary.slippage}`);
      console.log(`Route:        ${summary.route}`);
      console.log('');
      console.log('NOTE: This is QUOTE-ONLY mode. No transactions sent.');
      console.log('To execute swaps, wallet integration is required (Phase 2).');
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

export { TOKEN_MINTS };
