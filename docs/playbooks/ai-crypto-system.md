# AI-Driven Crypto System Playbook

**Capital Required:** 1–5 SOL to start (can scale later)  
**Time Commitment:** 1–2 hours/day + background agents  
**Risk Level:** EXTREME once any real trading is enabled  
**Purpose:** Combine fundamentals, narratives, on-chain flows, and automation into a single AI-driven system for crypto investing and Solana meme trading.

---

## 1. System Overview

You are building an AI “trading brain” composed of:

- **Narrative & Sentiment:** `degen-savant` + `meme-poster`
- **On-Chain Flows & Liquidity:** `flow-tracker`
- **Security & Rug Detection:** `contract-surgeon`
- **Meme Trading Logic:** `meme-trader` + `meme-pumper`
- **Fundamentals & Cross-Chain Analytics:** `fundamentals-analyst` + `llama-analyst`
- **Execution & State on Solana:** `meme-executor` (quotes, balances, TradePlans, DRY-RUN execution, position tracking)

**Goal:** Generate small, repeatable, asymmetric bets where:

- Fundamentals and/or flows are improving.
- Narratives and sentiment are early or mid-stage (not euphoric).
- Contract and liquidity risk are tolerable.
- Position sizes are small enough to survive losing streaks.

---

## 2. Core Components (Mental Map)

### Fundamentals Layer (LlamaAI-Style)

- **Agents/Skills:**
  - `fundamentals-analyst` agent
  - `llama-analyst` skill
- **What it does:**
  - Screens protocols by TVL, revenue, and efficiency (revenue/TVL).
  - Detects protocols with:
    - TVL ↑ and revenue ↑
    - Token price flat or down vs fundamentals.
  - Maps sector and chain rotations (who is gaining/losing TVL and fees).
- **Use for:**
  - Building a *core* long-term portfolio.
  - Deciding whether to be risk-on or risk-off at a high level.

### Narrative & Meme Layer

- **Agents:**
  - `degen-savant` (narratives, CT sentiment, timing)
  - `meme-poster` (memes, cultural side of attention)
- **Playbooks:**
  - `alpha-hunting.md`
  - `degen-trading.md`
  - `weekend-1000x.md`
- **What it does:**
  - Finds early narratives and meme patterns.
  - Labels opportunities as Early / Mid / Late.
  - Tracks “vibe” vs price action.

### On-Chain Flow & Liquidity Layer

- **Agent:** `flow-tracker`
- **What it does:**
  - Tracks smart money wallets (accumulating or distributing).
  - Analyzes liquidity depth, LP changes, and exit liquidity.
  - Suggests position sizing based on volatility and risk.

### Security & Rug-Check Layer

- **Agent:** `contract-surgeon`
- **What it does:**
  - Checks:
    - Mint and freeze authority.
    - LP lock status and concentration.
    - Blacklist functions, honeypot patterns, upgradeability.
  - Outputs:
    - Rug/taxonomy classification.
    - Red/yellow/green flag lists.

### Solana Meme Trading Layer

- **Skill:** `meme-trader`
  - `fetch-meme-data.ts`:
    - Pulls metrics (price, MCAP, liquidity, volume, holders, buys/sells).
    - Computes `riskScore` and `verdict` (APE / WATCH / AVOID).
    - Suggests SL/TP and position sizing based on risk mode.
- **Skill:** `meme-executor`
  - `execute-trade.ts` – DRY-RUN execution of `TradePlan`s.
  - `auto-trader.ts` – DRY-RUN loop that:
    - Ingests `fetch-meme-data.ts` JSON.
    - Applies filters and builds TradePlans.
    - Invokes `execute-trade.ts` (no real swaps).
  - `jupiter-client.ts` – quote-only Jupiter integration (no swaps).
  - `wallet-manager.ts` – read-only SOL + token balances (mainnet/devnet).
  - `position-tracker.ts` – local positions, SL/TP triggers, P&L.

---

## 3. Idea → Trade Pipeline

### Step 1: Universe & Discovery

1. **Fundamentals (optional but powerful):**
   - Ask `fundamentals-analyst` / `llama-analyst` for:
     - “Protocols with TVL & revenue up 90 days while token is flat/down.”
     - “Top DEXs by revenue/TVL efficiency.”
   - Build a shortlist of **core plays**.

2. **Narratives & Memes:**
   - Use playbooks (`alpha-hunting`, `degen-trading`) + `degen-savant` to:
     - Scan CT, pump.fun, dexscreener.
     - Mark narratives as Emerging / Growing / Peak / Dying.
     - Collect candidate tokens in “Early/Mid” phase.

### Step 2: On-Chain & Safety Filters

For each candidate:

1. **meme-trader / fetch-meme-data.ts:**
   - Get:
     - Liquidity (hard floor ≥ \$20k recommended).
     - Volume/MCAP ratio.
     - Buys vs sells.
     - `riskScore` and `verdict`.
2. **flow-tracker:**
   - Check:
     - Smart money net flow (accumulation vs distribution).
     - Holder growth and wallet clustering.
3. **contract-surgeon:**
   - Run quick rug check:
     - Mint/freeze authority.
     - LP lock and concentration.
     - Honeypot / high-tax patterns.

**Hard rejection conditions (example defaults):**

- `verdict` = AVOID.
- `riskScore` ≥ 9.
- Liquidity \< \$20k.
- Honeypot risk = high.
- Active mint + unlocked LP + anonymous team (unless position is tiny and you accept full rug risk).

### Step 3: TradePlan Construction

For passing candidates, convert into a `TradePlan`:

- Side: `buy` (long-only memes).
- Chain: `solana`.
- Sizing:
  - **Degen mode:** 1–3% of degen allocation per trade.
  - **Moderate:** 0.5–1.5%.
- SL/TP:
  - SL ≈ –30% from entry (hard stop).
  - TP1 = 2× entry (sell 25–50%).
  - TP2 = 5× entry (sell another 25–50%).
- Slippage:
  - `maxSlippageBps`: 500–1000 (5–10%) for fresh memes.
- Notes:
  - Narrative, flows, and security summary embedded as free text.

`auto-trader.ts` already implements a **simple default mapping** from meme-trader metrics → TradePlan; you can override parameters manually when needed.

### Step 4: Execution (Phase 1 – DRY RUN)

1. Export meme-trader data:

```bash
npx tsx .claude/skills/meme-trader/scripts/fetch-meme-data.ts \
  --action trending --format json > meme-data.json
```

2. Run auto-trader in DRY-RUN:

```bash
npx tsx .claude/skills/meme-executor/scripts/auto-trader.ts \
  --meme-data ./meme-data.json
```

3. Inspect:
   - `execute-trade.ts` output per TradePlan (side, size, SL/TP, slippage, warnings).
   - Use `position-tracker.ts` to manually mirror entries (for tracking).

No real swaps or private keys are involved in Phase 1.

---

## 4. Risk & Portfolio Framework

### Position Sizing

- **Degen bucket:**
  - Per trade: 1–3% of degen allocation (up to 5% max in true degen mode).
  - Total open risk: ≤ 25% of degen allocation.
- **Core/fundamentals bucket:**
  - 20–40% of total crypto stack in higher-conviction, fundamentals-backed positions found by `fundamentals-analyst` / `llama-analyst`.

### Loss Limits

- Per trade:
  - Default SL: –30% from entry.
  - Optional “no-stop but size for 100% loss” for ultra-degen plays (rare).
- Daily:
  - Stop opening new trades if:
    - 3–4 consecutive losers **or**
    - –20% of degen allocation in a day.
- Weekly:
  - If weekly degen P&L \< –40%, pause and review system.

### Review Loop

- Daily:
  - Update positions with `position-tracker.ts`.
  - Log winners/losers with narrative + flows + security reasons.
- Weekly:
  - Use:
    - `fundamentals-analyst` for macro/fundamental check.
    - `degen-savant` for narrative map.
    - `flow-tracker` for capital rotation.
  - Adjust:
    - Filters (riskScore thresholds, liquidity floors).
    - Allocation between fundamentals vs degen buckets.

---

## 5. Execution Phases Roadmap

### Phase 1 – Safe Mode (Current)

- Components:
  - `execute-trade.ts` – DRY-RUN.
  - `auto-trader.ts` – DRY-RUN.
  - `jupiter-client.ts` – quote-only.
  - `wallet-manager.ts` – read-only balances.
  - `position-tracker.ts` – local state and P&L.
- Goal:
  - Validate filters, hit-rate, and process with **zero on-chain risk**.

### Phase 2 – Devnet Execution

- Add:
  - Devnet keypair and RPC.
  - Devnet Jupiter route execution inside `meme-executor`.
- Goal:
  - Test real transaction flow and kill-switch behavior with fake SOL.

### Phase 3 – Mainnet Paper Trading

- Use:
  - Live mainnet data and quotes.
  - Only log hypothetical entries/exits; no signing.
- Goal:
  - Prove the system has at least non-negative edge before risking real capital.

### Phase 4 – Mainnet Live (Tiny Size)

- Enable:
  - `--live` flag in `execute-trade.ts` (with:
    - ENV guardrails.
    - Daily/weekly loss checks.
    - Manual or agentic confirmation).
- Start:
  - 0.1–0.25 SOL per trade.
- Scale:
  - Only after a statistically meaningful profitable period.

---

## 6. How to Operate Day-to-Day

**Morning (30–45 min):**

- Run fundamentals scan (optional) with `fundamentals-analyst` / `llama-analyst`.
- Run narrative/alpha scan with `degen-savant` and playbooks.
- Pull meme-trader metrics and filter via `flow-tracker` and `contract-surgeon`.

**Session (30–60 min):**

- Build or refine TradePlans.
- Run `auto-trader.ts` in DRY-RUN.
- Log which trades you *would* take and why.

**Evening (30 min):**

- Update `position-tracker.ts` with entries/exits and current prices.
- Review P&L, narrative accuracy, and flow/safety calls.
- Adjust thresholds and rules based on real feedback.

This playbook should evolve as you collect real data. Treat it as a **living spec** wired directly into your agents and skills, not a static document.


