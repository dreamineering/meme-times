#!/usr/bin/env npx tsx
/**
 * Meme Auto-Trader (Prototype, DRY RUN)
 *
 * High-level orchestration loop that:
 *   1. Accepts a list of candidate token addresses (from alpha-hunting/degen-savant/etc.)
 *   2. Uses meme-trader's fetch-meme-data.ts output as input (expected via JSON file for now)
 *   3. Applies simple rules from degen-trading.md to build TradePlans
 *   4. Invokes the local execute-trade.ts in DRY RUN mode
 *
 * This keeps orchestration logic close to execution, while all narrative,
 * contract, and flow intelligence stays in their respective agents/skills.
 *
 * Usage (prototype – offline wiring):
 *   npx tsx .claude/skills/meme-executor/scripts/auto-trader.ts \
 *     --meme-data ./meme-data.json
 *
 * Where meme-data.json is an array of MemeToken (as emitted by fetch-meme-data.ts --format json).
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import type { TradePlan } from './execute-trade';

// Minimal mirror of MemeToken used by meme-trader/fetch-meme-data.ts
interface MemeTokenMetrics {
  price: number;
  priceChange24h: number;
  marketCap: number;
  liquidity: number;
  volume24h: number;
  holders: number;
  buys24h: number;
  sells24h: number;
}

interface MemeTokenSecurity {
  mintRenounced: boolean;
  freezeDisabled: boolean;
  lpLocked: boolean;
  lpLockDuration?: string;
  topHolderPercent: number;
  top10Percent: number;
  honeypotRisk: 'none' | 'low' | 'medium' | 'high';
}

interface MemeTokenSocial {
  twitter?: string;
  telegram?: string;
  website?: string;
  twitterFollowers?: number;
  telegramMembers?: number;
}

interface MemeToken {
  address: string;
  name: string;
  symbol: string;
  metrics: MemeTokenMetrics;
  security: MemeTokenSecurity;
  social: MemeTokenSocial;
  verdict: 'APE' | 'WATCH' | 'AVOID';
  riskScore: number;
}

function parseArgs(argv: string[]): { memeDataFile: string } {
  const args = argv.slice(2);
  let memeDataFile = '';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--meme-data' && args[i + 1]) {
      memeDataFile = args[i + 1];
      i++;
    }
  }

  if (!memeDataFile) {
    console.error(
      'Usage: auto-trader.ts --meme-data ./meme-data.json',
    );
    process.exit(1);
  }

  return { memeDataFile };
}

function loadMemeTokens(filePath: string): MemeToken[] {
  const fullPath = path.resolve(filePath);
  const raw = fs.readFileSync(fullPath, 'utf8');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to parse JSON from ${fullPath}:`, err);
    process.exit(1);
  }

  if (!Array.isArray(parsed)) {
    console.error(
      'Expected meme-data.json to be an array of MemeToken objects.',
    );
    process.exit(1);
  }

  return parsed as MemeToken[];
}

function shouldConsiderToken(token: MemeToken): boolean {
  if (token.verdict === 'AVOID') return false;
  if (token.riskScore >= 9) return false;
  if (token.security.honeypotRisk === 'high') return false;
  if (token.metrics.liquidity < 20000) return false; // from degen-trading.md

  return true;
}

function buildTradePlan(token: MemeToken): TradePlan {
  // Very simple mapping from meme-trader signals → TradePlan.
  const riskMode: TradePlan['riskMode'] =
    token.riskScore <= 4 ? 'moderate' : 'degen';

  const sizingPercent =
    riskMode === 'degen'
      ? 3
      : 1.5;

  const maxSlippageBps = 1000; // 10% default for memecoins

  const notes = [
    `Auto-generated from meme-trader (verdict=${token.verdict}, riskScore=${token.riskScore}).`,
    `MCAP=${token.metrics.marketCap}, Liquidity=${token.metrics.liquidity}, Volume24h=${token.metrics.volume24h}.`,
  ].join(' ');

  const price = token.metrics.price;

  return {
    tokenAddress: token.address,
    symbol: token.symbol,
    chain: 'solana',
    side: 'buy',
    sizing: {
      mode: 'percent',
      value: sizingPercent,
    },
    riskMode,
    entryLimitPrice: price * 1.05, // do not chase more than +5% from snapshot
    maxSlippageBps,
    stopLossPrice: price * 0.7, // ~30% hard stop
    takeProfit1: price * 2, // 2x
    takeProfit2: price * 5, // 5x
    notes,
    dryRun: true,
  };
}

function executeDryRun(plan: TradePlan): void {
  const tmpDir = fs.mkdtempSync(
    path.join(process.cwd(), 'meme-executor-plan-'),
  );
  const planPath = path.join(tmpDir, 'plan.json');
  fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf8');

  const scriptPath = path.resolve(
    '.claude/skills/meme-executor/scripts/execute-trade.ts',
  );

  const result = spawnSync(
    'npx',
    ['tsx', scriptPath, '--plan-file', planPath],
    {
      stdio: 'inherit',
    },
  );

  if (result.error) {
    console.error('Error invoking execute-trade.ts:', result.error);
  }
}

function main() {
  const { memeDataFile } = parseArgs(process.argv);
  const tokens = loadMemeTokens(memeDataFile);

  const candidates = tokens.filter(shouldConsiderToken);

  if (candidates.length === 0) {
    console.log('No candidates met basic filters. Nothing to simulate.');
    return;
  }

  console.log(
    `Found ${candidates.length} candidate tokens meeting basic filters. Simulating trades (DRY RUN)...`,
  );

  for (const token of candidates) {
    console.log('\n--------------------------------------------------');
    console.log(
      `Token: ${token.symbol} (${token.address}) | Verdict=${token.verdict} | RiskScore=${token.riskScore}`,
    );
    const plan = buildTradePlan(token);
    executeDryRun(plan);
  }

  console.log('\nAuto-trader DRY RUN complete.');
}

main();


