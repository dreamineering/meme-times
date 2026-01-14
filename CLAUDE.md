# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Meme-times is a memecoin and crypto operations project with specialized AI agents for:

- **Memecoin analysis**: Token research, rug detection, liquidity analysis, launch strategy
- **Crypto expertise**: Move/Sui blockchain development, tokenomics, DeFi protocol design
- **Viral marketing**: Meme creation, distribution engineering, community activation
- **AI-driven trading**: Data pipelines, ML signals, risk management, portfolio optimization

## Data Strategy Foundation

> Data strategy comes BEFORE AI. Clean governance, validated sources, and secure infrastructure enable useful trading insights.

This project implements a comprehensive data strategy for AI-driven crypto trading:

1. **Diverse Data Sources**: Price, volume, on-chain, sentiment, DeFi metrics
2. **Data Quality & Governance**: Automated validation, cross-source verification, quality scores
3. **Advanced AI/ML**: Anomaly detection, sentiment analysis, predictive analytics
4. **Real-Time Infrastructure**: Sub-second pipelines, failover chains, continuous monitoring
5. **Risk & Portfolio Management**: Position sizing, VaR calculations, kill switches
6. **Continuous Learning**: Model retraining, performance tracking, adaptive strategies

## Specialized Skills

This project uses Claude Code agents (in `.claude/agents/`) and skills (in `.claude/skills/`):

### Data & Infrastructure Layer

#### `data-orchestrator` skill
Central data strategy coordinator. Use for building data pipelines, validating data quality, coordinating multi-source aggregation, backtesting infrastructure. Provides validated data to all other skills.

#### `risk-portfolio-manager` skill
AI-powered portfolio risk management. Use for position sizing, calculating risk metrics (VaR, Sharpe), portfolio rebalancing, implementing kill switches and defensive strategies.

### Trading Layer

#### `meme-trader` skill
Solana memecoin trading analysis with ML-enhanced signals. Includes data quality validation, anomaly detection, sentiment scoring, and adaptive learning. Requires minimum 90/100 data quality for signals.

#### `meme-executor` skill
Trade execution and simulation. DRY-RUN ONLY in Phase 1. Includes pre-execution data validation, liquidity checks, and risk clearance before any trade.

#### `llama-analyst` skill
DeFi fundamentals with predictive analytics. TVL momentum prediction, revenue-to-price divergence detection, sector rotation prediction, protocol health scoring.

### Marketing & Community Layer

#### `meme-pumper` skill
Viral content creation and distribution engineering. Meme creation science, platform-specific optimization, raid coordination, content calendars.

#### `meme-launcher` skill
End-to-end memecoin launch planning. Token concept development, tokenomics design, platform selection, anti-rug implementation.

#### `community-architect` skill
Community building and holder psychology. Platform architecture, engagement systems, retention engineering, crisis management.

### Specialized Analysis

#### `sme-depin-expert` skill
DePIN infrastructure analysis. Project research, ROI calculations, node deployment guides, tokenomics models.

#### `crypto-expert` agent
Move/Sui smart contracts, tokenomics modeling, DeFi protocol analysis, security audits, game-theoretic mechanism design.

## Data Quality Standards

All skills must adhere to data quality requirements:

| Use Case | Min Quality Score | Max Data Age |
|----------|------------------|--------------|
| Live Trading Signals | 90/100 | 30 seconds |
| Position Sizing | 85/100 | 5 minutes |
| Backtesting | 95/100 | N/A (historical) |
| Sentiment Analysis | 70/100 | 15 minutes |
| ML Training | 95/100 | N/A (historical) |

## Key Data Sources

- **Price/Market**: Dexscreener, Birdeye, Jupiter, CoinGecko
- **On-Chain**: Helius RPC, Solscan, Dune Analytics
- **DeFi**: DefiLlama API, Token Terminal
- **Sentiment**: LunarCrush, Twitter API

## Skill Integration Flow

```
Data Orchestrator (validates, enriches)
       │
       ├─→ meme-trader (signals, ML scores)
       │        │
       │        └─→ risk-portfolio-manager (sizing, limits)
       │                 │
       │                 └─→ meme-executor (execute/simulate)
       │
       ├─→ llama-analyst (fundamentals, predictions)
       │
       └─→ flow-tracker (whale movements, flows)
```

## Agent Invocation

When tasks involve memecoin research, token launches, crypto analysis, or data strategy, Claude Code will automatically invoke the appropriate specialized agent/skill based on trigger keywords in the user's request.
