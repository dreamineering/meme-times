#!/usr/bin/env npx tsx
/**
 * Position Tracker - Track Open Positions and P&L
 *
 * Maintains state of open positions, calculates P&L, monitors SL/TP triggers.
 * Stores data in a local JSON file (no database required).
 *
 * Usage:
 *   # View all positions
 *   npx tsx position-tracker.ts --list
 *
 *   # Add a new position (after manual/simulated entry)
 *   npx tsx position-tracker.ts --add --token <MINT> --symbol <SYM> --entry-price 0.001 --amount 1000 --sl 0.0007 --tp 0.002
 *
 *   # Update current prices and check triggers
 *   npx tsx position-tracker.ts --check --prices '{"MINT1": 0.0015}'
 *
 *   # Close a position
 *   npx tsx position-tracker.ts --close --token <MINT> --exit-price 0.002
 */

import fs from 'node:fs';
import path from 'node:path';
import { program } from 'commander';

// ===== CONSTANTS =====

const DEFAULT_POSITIONS_FILE = path.join(
  process.cwd(),
  '.claude/skills/meme-executor/data/positions.json'
);

// ===== TYPES =====

export interface Position {
  id: string;
  tokenMint: string;
  symbol: string;
  side: 'long'; // Only long for now (no shorting memecoins)
  entryPrice: number;
  amount: number; // Token amount
  costBasis: number; // SOL spent
  stopLoss: number | null;
  takeProfit1: number | null;
  takeProfit2: number | null;
  entryTime: string;
  status: 'open' | 'closed' | 'stopped' | 'tp1' | 'tp2';
  exitPrice?: number;
  exitTime?: string;
  pnl?: number;
  pnlPercent?: number;
  notes?: string;
}

export interface PositionSummary {
  totalPositions: number;
  openPositions: number;
  totalCostBasis: number;
  totalCurrentValue: number;
  totalPnl: number;
  totalPnlPercent: number;
}

export interface TriggerResult {
  position: Position;
  trigger: 'stop_loss' | 'take_profit_1' | 'take_profit_2' | 'none';
  currentPrice: number;
  action: string;
}

// ===== POSITION TRACKER =====

export class PositionTracker {
  private filePath: string;
  private positions: Map<string, Position>;

  constructor(filePath: string = DEFAULT_POSITIONS_FILE) {
    this.filePath = filePath;
    this.positions = new Map();
    this.load();
  }

  /**
   * Generate unique position ID
   */
  private generateId(): string {
    return `pos_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  /**
   * Load positions from file
   */
  private load(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(data) as Position[];
        this.positions = new Map(parsed.map(p => [p.id, p]));
      }
    } catch (error) {
      console.warn('Could not load positions file, starting fresh');
      this.positions = new Map();
    }
  }

  /**
   * Save positions to file
   */
  private save(): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const data = Array.from(this.positions.values());
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  /**
   * Add a new position
   */
  addPosition(params: {
    tokenMint: string;
    symbol: string;
    entryPrice: number;
    amount: number;
    stopLoss?: number;
    takeProfit1?: number;
    takeProfit2?: number;
    notes?: string;
  }): Position {
    const id = this.generateId();
    const costBasis = params.entryPrice * params.amount;

    const position: Position = {
      id,
      tokenMint: params.tokenMint,
      symbol: params.symbol,
      side: 'long',
      entryPrice: params.entryPrice,
      amount: params.amount,
      costBasis,
      stopLoss: params.stopLoss ?? null,
      takeProfit1: params.takeProfit1 ?? null,
      takeProfit2: params.takeProfit2 ?? null,
      entryTime: new Date().toISOString(),
      status: 'open',
      notes: params.notes,
    };

    this.positions.set(id, position);
    this.save();

    return position;
  }

  /**
   * Close a position
   */
  closePosition(
    idOrMint: string,
    exitPrice: number,
    status: 'closed' | 'stopped' | 'tp1' | 'tp2' = 'closed'
  ): Position | null {
    // Find by ID or mint
    let position: Position | undefined;

    if (this.positions.has(idOrMint)) {
      position = this.positions.get(idOrMint);
    } else {
      // Find open position by mint
      position = Array.from(this.positions.values()).find(
        p => p.tokenMint === idOrMint && p.status === 'open'
      );
    }

    if (!position) {
      return null;
    }

    const currentValue = exitPrice * position.amount;
    const pnl = currentValue - position.costBasis;
    const pnlPercent = (pnl / position.costBasis) * 100;

    position.status = status;
    position.exitPrice = exitPrice;
    position.exitTime = new Date().toISOString();
    position.pnl = pnl;
    position.pnlPercent = pnlPercent;

    this.save();

    return position;
  }

  /**
   * Get all positions
   */
  getAllPositions(): Position[] {
    return Array.from(this.positions.values());
  }

  /**
   * Get open positions only
   */
  getOpenPositions(): Position[] {
    return this.getAllPositions().filter(p => p.status === 'open');
  }

  /**
   * Get position by ID or mint
   */
  getPosition(idOrMint: string): Position | null {
    if (this.positions.has(idOrMint)) {
      return this.positions.get(idOrMint) || null;
    }

    return Array.from(this.positions.values()).find(
      p => p.tokenMint === idOrMint
    ) || null;
  }

  /**
   * Check triggers for all open positions
   */
  checkTriggers(currentPrices: Map<string, number>): TriggerResult[] {
    const results: TriggerResult[] = [];

    for (const position of this.getOpenPositions()) {
      const currentPrice = currentPrices.get(position.tokenMint);

      if (!currentPrice) {
        continue;
      }

      let trigger: TriggerResult['trigger'] = 'none';
      let action = 'HOLD';

      // Check stop loss
      if (position.stopLoss && currentPrice <= position.stopLoss) {
        trigger = 'stop_loss';
        action = `SELL ALL - Stop loss triggered at ${currentPrice}`;
      }
      // Check take profit 2 first (higher priority)
      else if (position.takeProfit2 && currentPrice >= position.takeProfit2) {
        trigger = 'take_profit_2';
        action = `SELL ALL - Take profit 2 triggered at ${currentPrice}`;
      }
      // Check take profit 1
      else if (position.takeProfit1 && currentPrice >= position.takeProfit1) {
        trigger = 'take_profit_1';
        action = `SELL 50% - Take profit 1 triggered at ${currentPrice}`;
      }

      results.push({
        position,
        trigger,
        currentPrice,
        action,
      });
    }

    return results;
  }

  /**
   * Calculate portfolio summary
   */
  getSummary(currentPrices?: Map<string, number>): PositionSummary {
    const openPositions = this.getOpenPositions();

    let totalCostBasis = 0;
    let totalCurrentValue = 0;

    for (const position of openPositions) {
      totalCostBasis += position.costBasis;

      const currentPrice = currentPrices?.get(position.tokenMint) || position.entryPrice;
      totalCurrentValue += currentPrice * position.amount;
    }

    const totalPnl = totalCurrentValue - totalCostBasis;
    const totalPnlPercent = totalCostBasis > 0 ? (totalPnl / totalCostBasis) * 100 : 0;

    return {
      totalPositions: this.positions.size,
      openPositions: openPositions.length,
      totalCostBasis,
      totalCurrentValue,
      totalPnl,
      totalPnlPercent,
    };
  }

  /**
   * Clear all positions (use with caution)
   */
  clearAll(): void {
    this.positions.clear();
    this.save();
  }
}

// ===== CLI =====

async function main() {
  program
    .name('position-tracker')
    .description('Track open positions and P&L')
    .option('--list', 'List all positions')
    .option('--open', 'List only open positions')
    .option('--add', 'Add a new position')
    .option('--close', 'Close a position')
    .option('--check', 'Check triggers against current prices')
    .option('--summary', 'Show portfolio summary')
    .option('-t, --token <mint>', 'Token mint address')
    .option('-s, --symbol <symbol>', 'Token symbol')
    .option('-e, --entry-price <price>', 'Entry price')
    .option('-x, --exit-price <price>', 'Exit price (for closing)')
    .option('-a, --amount <amount>', 'Token amount')
    .option('--sl <price>', 'Stop loss price')
    .option('--tp <price>', 'Take profit 1 price')
    .option('--tp2 <price>', 'Take profit 2 price')
    .option('--prices <json>', 'Current prices as JSON object')
    .option('--json', 'Output as JSON')
    .option('--clear', 'Clear all positions (DANGER)')
    .parse(process.argv);

  const opts = program.opts();
  const tracker = new PositionTracker();

  // List positions
  if (opts.list || opts.open) {
    const positions = opts.open ? tracker.getOpenPositions() : tracker.getAllPositions();

    if (opts.json) {
      console.log(JSON.stringify(positions, null, 2));
    } else {
      if (positions.length === 0) {
        console.log('No positions found.');
        return;
      }

      console.log('=== Positions ===\n');
      for (const p of positions) {
        const pnlStr = p.pnl !== undefined
          ? `P&L: ${p.pnl >= 0 ? '+' : ''}${p.pnl.toFixed(6)} SOL (${p.pnlPercent?.toFixed(1)}%)`
          : 'P&L: N/A (open)';

        console.log(`[${p.status.toUpperCase()}] ${p.symbol} (${p.tokenMint.slice(0, 8)}...)`);
        console.log(`  Entry: ${p.entryPrice} | Amount: ${p.amount} | Cost: ${p.costBasis.toFixed(6)} SOL`);
        console.log(`  SL: ${p.stopLoss || 'None'} | TP1: ${p.takeProfit1 || 'None'} | TP2: ${p.takeProfit2 || 'None'}`);
        console.log(`  ${pnlStr}`);
        console.log('');
      }
    }
    return;
  }

  // Add position
  if (opts.add) {
    if (!opts.token || !opts.symbol || !opts.entryPrice || !opts.amount) {
      console.error('Error: --token, --symbol, --entry-price, and --amount are required');
      process.exit(1);
    }

    const position = tracker.addPosition({
      tokenMint: opts.token,
      symbol: opts.symbol,
      entryPrice: parseFloat(opts.entryPrice),
      amount: parseFloat(opts.amount),
      stopLoss: opts.sl ? parseFloat(opts.sl) : undefined,
      takeProfit1: opts.tp ? parseFloat(opts.tp) : undefined,
      takeProfit2: opts.tp2 ? parseFloat(opts.tp2) : undefined,
    });

    console.log('Position added:');
    console.log(JSON.stringify(position, null, 2));
    return;
  }

  // Close position
  if (opts.close) {
    if (!opts.token || !opts.exitPrice) {
      console.error('Error: --token and --exit-price are required');
      process.exit(1);
    }

    const position = tracker.closePosition(opts.token, parseFloat(opts.exitPrice));

    if (!position) {
      console.error('Error: Position not found');
      process.exit(1);
    }

    console.log('Position closed:');
    console.log(JSON.stringify(position, null, 2));
    return;
  }

  // Check triggers
  if (opts.check) {
    if (!opts.prices) {
      console.error('Error: --prices JSON object required');
      console.error('Example: --prices \'{"MINT1": 0.0015, "MINT2": 0.002}\'');
      process.exit(1);
    }

    const pricesObj = JSON.parse(opts.prices) as Record<string, number>;
    const pricesMap = new Map(Object.entries(pricesObj));

    const results = tracker.checkTriggers(pricesMap);

    if (opts.json) {
      console.log(JSON.stringify(results, null, 2));
    } else {
      console.log('=== Trigger Check ===\n');
      for (const r of results) {
        const emoji = r.trigger === 'none' ? '⏸️' :
          r.trigger === 'stop_loss' ? '🛑' : '💰';
        console.log(`${emoji} ${r.position.symbol}: ${r.action}`);
        console.log(`   Current: ${r.currentPrice} | Entry: ${r.position.entryPrice}`);
        console.log('');
      }
    }
    return;
  }

  // Summary
  if (opts.summary) {
    let pricesMap: Map<string, number> | undefined;
    if (opts.prices) {
      const pricesObj = JSON.parse(opts.prices) as Record<string, number>;
      pricesMap = new Map(Object.entries(pricesObj));
    }

    const summary = tracker.getSummary(pricesMap);

    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log('=== Portfolio Summary ===');
      console.log(`Total Positions:  ${summary.totalPositions}`);
      console.log(`Open Positions:   ${summary.openPositions}`);
      console.log(`Total Cost Basis: ${summary.totalCostBasis.toFixed(6)} SOL`);
      console.log(`Current Value:    ${summary.totalCurrentValue.toFixed(6)} SOL`);
      console.log(`Total P&L:        ${summary.totalPnl >= 0 ? '+' : ''}${summary.totalPnl.toFixed(6)} SOL (${summary.totalPnlPercent.toFixed(1)}%)`);
    }
    return;
  }

  // Clear all
  if (opts.clear) {
    console.log('WARNING: This will delete all position data.');
    tracker.clearAll();
    console.log('All positions cleared.');
    return;
  }

  // Default: show help
  console.log('Position Tracker - Track open positions and P&L');
  console.log('');
  console.log('Usage:');
  console.log('  --list              List all positions');
  console.log('  --open              List only open positions');
  console.log('  --add               Add a new position');
  console.log('  --close             Close a position');
  console.log('  --check             Check SL/TP triggers');
  console.log('  --summary           Show portfolio summary');
  console.log('');
  console.log('Example:');
  console.log('  npx tsx position-tracker.ts --add --token MINT123 --symbol MEME --entry-price 0.001 --amount 1000 --sl 0.0007 --tp 0.002');
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}
