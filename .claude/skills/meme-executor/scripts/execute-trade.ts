#!/usr/bin/env npx tsx
/**
 * Meme Executor - Solana Trade Execution (DRY RUN)
 *
 * This script accepts a TradePlan JSON file and simulates execution.
 * It DOES NOT send real transactions. Wire Jupiter + wallet signing
 * only after this simulation layer is battle-tested.
 *
 * Usage:
 *   npx tsx .claude/skills/meme-executor/scripts/execute-trade.ts \
 *     --plan-file ./trade-plan.json
 *
 *   # Optional: JSON output
 *   npx tsx .claude/skills/meme-executor/scripts/execute-trade.ts \
 *     --plan-file ./trade-plan.json --json
 */

// Only use Node built-ins here to avoid extra dependency setup.
import fs from 'node:fs';
import path from 'node:path';

// ===== TYPES =====

export interface TradePlan {
  tokenAddress: string;
  symbol?: string;
  chain: 'solana';
  side: 'buy' | 'sell';
  sizing: {
    mode: 'percent' | 'absolute';
    value: number; // e.g. 2 = 2% or 0.5 SOL
  };
  riskMode: 'degen' | 'moderate' | 'conservative';
  entryLimitPrice?: number;
  maxSlippageBps: number;
  stopLossPrice?: number;
  takeProfit1?: number;
  takeProfit2?: number;
  notes?: string;
  dryRun?: boolean;
}

export interface SimulatedExecutionResult {
  plan: TradePlan;
  timestamp: string;
  mode: 'dry-run';
  notionalEstimate: string;
  riskSummary: string;
  warnings: string[];
}

// ===== CLI PARSING =====

function parseArgs(argv: string[]): { planFile: string; json: boolean } {
  const args = argv.slice(2);
  let planFile = '';
  let json = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--plan-file' && args[i + 1]) {
      planFile = args[i + 1];
      i++;
    } else if (arg === '--json') {
      json = true;
    }
  }

  if (!planFile) {
    console.error(
      'Usage: execute-trade.ts --plan-file ./trade-plan.json [--json]',
    );
    process.exit(1);
  }

  return { planFile, json };
}

// ===== CORE LOGIC =====

function loadTradePlan(planFile: string): TradePlan {
  const fullPath = path.resolve(planFile);
  const raw = fs.readFileSync(fullPath, 'utf8');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to parse JSON from ${fullPath}:`, err);
    process.exit(1);
  }

  const plan = parsed as TradePlan;

  if (plan.chain !== 'solana') {
    console.error('Only Solana trade plans are supported by meme-executor.');
    process.exit(1);
  }

  if (!plan.tokenAddress || !plan.side || !plan.sizing) {
    console.error(
      'Invalid TradePlan: tokenAddress, side, and sizing are required fields.',
    );
    process.exit(1);
  }

  return {
    dryRun: true,
    ...plan,
  };
}

function summarizeRisk(plan: TradePlan): { summary: string; warnings: string[] } {
  const warnings: string[] = [];

  const { mode, value } = plan.sizing;
  if (mode === 'percent' && value > 5) {
    warnings.push(
      `High position size: ${value}% of portfolio (consider <= 5% in degen mode, lower otherwise).`,
    );
  }
  if (mode === 'absolute' && value <= 0) {
    warnings.push('Absolute position size must be > 0 SOL.');
  }

  if (!plan.stopLossPrice) {
    warnings.push('No stopLossPrice set – consider adding a hard stop.');
  }

  if (!plan.takeProfit1 && !plan.takeProfit2) {
    warnings.push('No take profit levels set – risk of round-tripping gains.');
  }

  if (plan.maxSlippageBps > 1500) {
    warnings.push(
      `maxSlippageBps=${plan.maxSlippageBps} (>15%) – high slippage tolerance, double-check this.`,
    );
  }

  const summaryParts = [
    `Risk mode: ${plan.riskMode}`,
    `Sizing: ${mode === 'percent' ? `${value}% of portfolio` : `${value} SOL`}`,
    `Max slippage: ${(plan.maxSlippageBps / 100).toFixed(2)}%`,
  ];

  return {
    summary: summaryParts.join(' | '),
    warnings,
  };
}

function estimateNotional(plan: TradePlan): string {
  if (plan.sizing.mode === 'percent') {
    return `~${plan.sizing.value}% of portfolio (exact notional depends on live portfolio size).`;
  }
  return `${plan.sizing.value} SOL`;
}

function simulateExecution(plan: TradePlan): SimulatedExecutionResult {
  const { summary, warnings } = summarizeRisk(plan);

  return {
    plan,
    timestamp: new Date().toISOString(),
    mode: 'dry-run',
    notionalEstimate: estimateNotional(plan),
    riskSummary: summary,
    warnings,
  };
}

function printHumanReadable(result: SimulatedExecutionResult): void {
  const { plan } = result;

  console.log('=== Meme Executor - DRY RUN ===');
  console.log(`Time:        ${result.timestamp}`);
  console.log(`Chain:       ${plan.chain}`);
  console.log(`Side:        ${plan.side.toUpperCase()}`);
  console.log(
    `Token:       ${plan.symbol ? `${plan.symbol} (${plan.tokenAddress})` : plan.tokenAddress}`,
  );
  console.log(`Sizing:      ${result.notionalEstimate}`);
  console.log(`Risk Mode:   ${plan.riskMode}`);
  console.log(`Slippage:    ${(plan.maxSlippageBps / 100).toFixed(2)}%`);

  if (plan.entryLimitPrice) {
    console.log(`Entry <=     ${plan.entryLimitPrice}`);
  }
  if (plan.stopLossPrice) {
    console.log(`Stop Loss:   ${plan.stopLossPrice}`);
  }
  if (plan.takeProfit1) {
    console.log(`TP1:         ${plan.takeProfit1}`);
  }
  if (plan.takeProfit2) {
    console.log(`TP2:         ${plan.takeProfit2}`);
  }
  if (plan.notes) {
    console.log(`Notes:       ${plan.notes}`);
  }

  console.log('\nRisk Summary:');
  console.log(`  ${result.riskSummary}`);

  if (result.warnings.length > 0) {
    console.log('\nWarnings:');
    for (const w of result.warnings) {
      console.log(`  - ${w}`);
    }
  } else {
    console.log('\nWarnings:   None (basic checks only).');
  }

  console.log('\nNEXT STEPS:');
  console.log(
    '- This was a DRY RUN (no transactions sent). Integrate Jupiter + wallet signing before enabling live mode.',
  );
}

// ===== ENTRYPOINT =====

function main() {
  const { planFile, json } = parseArgs(process.argv);
  const plan = loadTradePlan(planFile);
  const result = simulateExecution(plan);

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printHumanReadable(result);
  }
}

main();


