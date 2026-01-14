# Data Sources Reference

Comprehensive catalog of data sources for AI-driven crypto trading, with quality ratings, access patterns, and integration guidelines.

## Tier 1: Primary Data Sources (High Reliability)

### Price & Market Data

#### Dexscreener API
```yaml
endpoint: https://api.dexscreener.com/latest
type: REST + WebSocket
latency: Real-time (< 1s)
quality_score: 95/100
rate_limit: 300 requests/minute
cost: Free
coverage: Multi-chain DEX data

endpoints:
  - GET /dex/tokens/{address} # Token info
  - GET /dex/pairs/{chain}/{address} # Pair data
  - GET /dex/search?q={query} # Search
  - WS /socket.io # Real-time updates

data_fields:
  - price_usd, price_native
  - volume_24h, txns_24h
  - liquidity_usd
  - price_change (5m, 1h, 6h, 24h)
  - fdv, market_cap

validation_rules:
  - price > 0
  - volume >= 0
  - liquidity >= 0
  - timestamp within 60 seconds
```

#### Birdeye API
```yaml
endpoint: https://public-api.birdeye.so
type: REST
latency: Near real-time (1-5s)
quality_score: 93/100
rate_limit: 100 requests/minute (free), higher for paid
cost: Free tier + Paid plans
coverage: Solana ecosystem (extensive)

endpoints:
  - GET /public/tokenlist # All Solana tokens
  - GET /public/price?address={address} # Price
  - GET /public/price_multiple # Batch prices
  - GET /public/token_security?address={address} # Rug checks
  - GET /public/token_trending # Trending tokens
  - GET /defi/price_history # OHLCV data

data_fields:
  - price, price_change_24h
  - volume_24h, liquidity
  - holder_count, top_holders
  - trade_count (buys/sells)
  - security_score

headers_required:
  - X-API-KEY: {api_key}

validation_rules:
  - price within 5% of dexscreener
  - holder_count > 0 for active tokens
  - volume consistent with txn count
```

#### Jupiter Price API
```yaml
endpoint: https://price.jup.ag/v4
type: REST
latency: Real-time (< 1s)
quality_score: 97/100 (for Solana)
rate_limit: No published limit (be respectful)
cost: Free
coverage: Solana DEX aggregated

endpoints:
  - GET /price?ids={token_addresses}
  - GET /price?vsToken={base}&ids={quote}

data_fields:
  - price (in USDC or SOL)
  - confidence score
  - timestamp

validation_rules:
  - confidence >= 0.95 for trading decisions
  - cross-check with dexscreener
```

### On-Chain Data

#### Helius RPC
```yaml
endpoint: https://mainnet.helius-rpc.com
type: RPC + WebSocket
latency: Real-time
quality_score: 98/100
rate_limit: Plan-dependent
cost: Free tier (100K credits/month) + Paid
coverage: Solana blockchain

methods:
  - getTransaction
  - getSignaturesForAddress
  - getProgramAccounts
  - Enhanced Transaction APIs
  - Webhooks for real-time events

data_fields:
  - transaction details
  - token transfers
  - account states
  - program interactions

integration:
  ```typescript
  import { Connection } from '@solana/web3.js';
  const connection = new Connection(
    'https://mainnet.helius-rpc.com/?api-key={KEY}'
  );
  ```
```

#### Solscan API
```yaml
endpoint: https://api.solscan.io
type: REST
latency: 5-30 seconds
quality_score: 90/100
rate_limit: 10 requests/second
cost: Free
coverage: Solana blockchain

endpoints:
  - GET /token/meta?token={address}
  - GET /token/holders?token={address}
  - GET /account/tokens?address={wallet}
  - GET /transaction/last?address={wallet}

data_fields:
  - token metadata (name, symbol, decimals)
  - holder distribution
  - recent transactions
  - account balances

validation_rules:
  - holder data max 5 min old
  - metadata matches on-chain
```

### DeFi Protocol Data

#### DefiLlama API
```yaml
endpoint: https://api.llama.fi
type: REST
latency: 15-60 minutes (aggregated)
quality_score: 92/100
rate_limit: No strict limit
cost: Free
coverage: Multi-chain DeFi protocols

endpoints:
  - GET /protocols # All protocols
  - GET /protocol/{name} # Protocol details
  - GET /tvl/{protocol} # TVL history
  - GET /chains # Chain TVL
  - GET /yields/pools # Yield pools
  - GET /stablecoins # Stablecoin data

data_fields:
  - tvl, tvl_change
  - revenue, fees
  - chain breakdown
  - yield pools (apy, pool info)

validation_rules:
  - TVL >= 0
  - timestamp within 1 hour
  - chain breakdown sums to total
```

## Tier 2: Secondary Data Sources (Supplementary)

### Sentiment & Social

#### LunarCrush API
```yaml
endpoint: https://api.lunarcrush.com/v2
type: REST
latency: Minutes
quality_score: 85/100
rate_limit: Plan-dependent
cost: Paid (free tier limited)
coverage: Social sentiment for crypto

endpoints:
  - GET /assets?symbol={symbol}
  - GET /feeds?symbol={symbol}
  - GET /influencers?symbol={symbol}

data_fields:
  - galaxy_score (overall score)
  - alt_rank (altcoin ranking)
  - social_volume
  - social_score
  - sentiment (bullish/bearish)
  - influencer activity

validation_rules:
  - sentiment scores 0-100
  - cross-reference with Twitter activity
```

#### Twitter/X API v2
```yaml
endpoint: https://api.twitter.com/2
type: REST + Streaming
latency: Real-time
quality_score: 80/100 (quality varies)
rate_limit: Plan-dependent (strict)
cost: Paid (Basic: $100/mo)
coverage: Social sentiment

endpoints:
  - GET /tweets/search/recent
  - GET /users/{id}/tweets
  - Filtered stream for real-time

data_fields:
  - tweet text, author
  - engagement (likes, retweets, replies)
  - timestamp

processing_required:
  - NLP sentiment analysis
  - Bot filtering
  - Spam detection
```

### Alternative Data

#### CoinAPI
```yaml
endpoint: https://rest.coinapi.io
type: REST + WebSocket
latency: Configurable (tick to daily)
quality_score: 95/100
rate_limit: Plan-dependent
cost: Paid (Free tier very limited)
coverage: Multi-exchange, historical

endpoints:
  - GET /v1/ohlcv/{symbol}/history
  - GET /v1/trades/{symbol}/history
  - GET /v1/orderbooks/{symbol}/current
  - WebSocket for real-time

data_fields:
  - OHLCV (any timeframe)
  - Trade-level data
  - Order book snapshots
  - Exchange metadata

best_for:
  - ML model training
  - Backtesting (premium historical data)
  - Cross-exchange arbitrage
```

## Data Quality Standards

### Quality Score Calculation

```typescript
interface QualityScore {
  accuracy: number;      // Matches ground truth (0-30 points)
  completeness: number;  // No missing values (0-25 points)
  timeliness: number;    // Fresh data (0-25 points)
  consistency: number;   // Cross-source agreement (0-20 points)
}

function calculateQualityScore(data: DataPoint, sources: DataSource[]): number {
  const accuracy = validateAccuracy(data);      // Check against multiple sources
  const completeness = checkCompleteness(data); // Count non-null fields
  const timeliness = checkFreshness(data.timestamp); // Age penalty
  const consistency = crossSourceVerify(data, sources); // Source agreement

  return accuracy + completeness + timeliness + consistency;
}
```

### Quality Thresholds by Use Case

| Use Case | Min Score | Critical Dimension |
|----------|-----------|-------------------|
| Live Trading Signals | 90 | Timeliness |
| Position Sizing | 85 | Accuracy |
| Backtesting | 95 | Completeness + Accuracy |
| Sentiment Analysis | 70 | Consistency |
| ML Training | 95 | All dimensions |
| Dashboard Display | 80 | Timeliness |

### Validation Rules

```typescript
const validationRules = {
  price: {
    type: 'number',
    min: 0,
    max: 1e12,
    required: true,
    cross_check: ['dexscreener', 'jupiter', 'birdeye'],
    max_deviation: 0.05, // 5% max cross-source deviation
  },
  volume_24h: {
    type: 'number',
    min: 0,
    required: true,
    anomaly_threshold: 10, // 10x average triggers alert
  },
  liquidity: {
    type: 'number',
    min: 0,
    required: true,
    warning_threshold: 10000, // Flag low liquidity
  },
  timestamp: {
    type: 'datetime',
    max_age_seconds: 60, // For live trading
    required: true,
  },
  holder_count: {
    type: 'integer',
    min: 0,
    max_age_minutes: 5,
  },
};
```

## Integration Patterns

### Failover Chain
```
Primary (Dexscreener) → Fallback 1 (Birdeye) → Fallback 2 (Jupiter)
```

### Aggregation Pattern
```typescript
async function getAggregatedPrice(token: string): Promise<AggregatedPrice> {
  const sources = await Promise.allSettled([
    fetchDexscreener(token),
    fetchBirdeye(token),
    fetchJupiter(token),
  ]);

  const validPrices = sources
    .filter(s => s.status === 'fulfilled')
    .map(s => s.value);

  if (validPrices.length < 2) {
    throw new InsufficientSourcesError();
  }

  return {
    price: calculateWeightedMedian(validPrices),
    confidence: validPrices.length / 3,
    sources: validPrices.map(p => p.source),
    timestamp: new Date(),
  };
}
```

### Caching Strategy
```typescript
const cacheConfig = {
  price_data: { ttl: 10 },      // 10 seconds
  volume_data: { ttl: 60 },     // 1 minute
  holder_data: { ttl: 300 },    // 5 minutes
  tvl_data: { ttl: 900 },       // 15 minutes
  historical_data: { ttl: 86400 }, // 24 hours (immutable)
};
```

## Rate Limit Management

```typescript
const rateLimits = {
  dexscreener: { requests: 300, window: 60 },
  birdeye: { requests: 100, window: 60 },
  solscan: { requests: 600, window: 60 },
  defillama: { requests: 50, window: 60 }, // Be conservative
};

class RateLimiter {
  private counts: Map<string, number[]> = new Map();

  async acquire(source: string): Promise<boolean> {
    const limit = rateLimits[source];
    const now = Date.now();
    const windowStart = now - (limit.window * 1000);

    const recentRequests = (this.counts.get(source) || [])
      .filter(t => t > windowStart);

    if (recentRequests.length >= limit.requests) {
      return false; // Rate limited
    }

    recentRequests.push(now);
    this.counts.set(source, recentRequests);
    return true;
  }
}
```

## Error Handling

| Error Type | Detection | Recovery |
|------------|-----------|----------|
| Timeout | No response in 5s | Retry with backoff, failover |
| Rate Limit | 429 response | Exponential backoff, queue |
| Invalid Data | Schema mismatch | Log, use defaults, alert |
| Source Down | Multiple failures | Failover, alert operations |
| Stale Data | Timestamp old | Use cached, warn consumer |

## Security Best Practices

1. **API Key Management**
   - Store in environment variables
   - Rotate keys quarterly
   - Use separate keys per environment

2. **Request Signing**
   - Use HTTPS exclusively
   - Validate SSL certificates
   - Sign requests where supported

3. **Data Validation**
   - Never trust external data blindly
   - Validate all fields before use
   - Sanitize for SQL/code injection

4. **Audit Logging**
   - Log all API requests
   - Track data lineage
   - Alert on anomalies
