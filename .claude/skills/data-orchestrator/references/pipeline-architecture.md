# Real-Time Data Pipeline Architecture

Complete reference for building and operating the meme-times data infrastructure for AI-driven crypto trading.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATA INGESTION LAYER                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  WebSocket   │  │  REST API    │  │  RPC Node    │  │  Social      │   │
│  │  Feeds       │  │  Polling     │  │  Subscriptions│ │  Scrapers    │   │
│  ├──────────────┤  ├──────────────┤  ├──────────────┤  ├──────────────┤   │
│  │ Dexscreener  │  │ Birdeye      │  │ Helius       │  │ Twitter API  │   │
│  │ (prices)     │  │ DefiLlama    │  │ (txns)       │  │ LunarCrush   │   │
│  │              │  │ CoinGecko    │  │              │  │              │   │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘   │
│         │                 │                 │                 │            │
└─────────┴─────────────────┴─────────────────┴─────────────────┴────────────┘
          │                 │                 │                 │
          ▼                 ▼                 ▼                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         MESSAGE QUEUE / EVENT BUS                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                              Redis Streams                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │ prices:*    │  │ txns:*      │  │ social:*    │  │ defi:*      │       │
│  │ stream      │  │ stream      │  │ stream      │  │ stream      │       │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘       │
└─────────┴────────────────┴────────────────┴────────────────┴───────────────┘
          │                │                │                │
          ▼                ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      VALIDATION & ENRICHMENT LAYER                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                        Validation Pipeline                          │    │
│  │  Raw → Schema Check → Anomaly Detection → Cross-Source → Quality   │    │
│  │                            ↓                                        │    │
│  │                    Reject / Accept / Flag                           │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                        Enrichment Pipeline                          │    │
│  │  Validated → Normalize → Calculate Indicators → Tag Quality → Emit │    │
│  │                    ↓                                                │    │
│  │            Technical Indicators (RSI, MACD, etc.)                   │    │
│  │            Sentiment Scores                                         │    │
│  │            Anomaly Flags                                            │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            STORAGE LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐            │
│  │   HOT STORE     │  │   WARM STORE    │  │   COLD STORE    │            │
│  │   (Redis)       │  │   (SQLite)      │  │   (Parquet)     │            │
│  ├─────────────────┤  ├─────────────────┤  ├─────────────────┤            │
│  │ Latest prices   │  │ 7-day history   │  │ Full history    │            │
│  │ Active alerts   │  │ Indexed queries │  │ ML training     │            │
│  │ Session state   │  │ Aggregations    │  │ Backtesting     │            │
│  │ TTL: 5 min      │  │ Retention: 30d  │  │ Retention: 1yr+ │            │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          CONSUMPTION LAYER                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐          │
│  │ meme-trader │ │ llama-      │ │ meme-       │ │ risk-       │          │
│  │ (signals)   │ │ analyst     │ │ executor    │ │ portfolio-  │          │
│  │             │ │ (fundament.)│ │ (execution) │ │ manager     │          │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘          │
│                                                                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐          │
│  │ ML Models   │ │ Backtesting │ │ Alerting    │ │ Dashboards  │          │
│  │ (inference) │ │ Engine      │ │ System      │ │ (reporting) │          │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Component Specifications

### 1. Ingestion Workers

```typescript
// Base ingestion worker interface
interface IngestionWorker {
  source: string;
  type: 'websocket' | 'rest' | 'rpc' | 'scraper';
  config: IngestionConfig;
  start(): Promise<void>;
  stop(): Promise<void>;
  getStatus(): WorkerStatus;
}

interface IngestionConfig {
  endpoint: string;
  auth?: AuthConfig;
  reconnect: {
    enabled: boolean;
    max_attempts: number;
    backoff_ms: number;
  };
  rate_limit: {
    requests_per_second: number;
    burst: number;
  };
  transform: (raw: unknown) => NormalizedData;
}

// Example: Dexscreener WebSocket worker
const dexscreenerWorker: IngestionConfig = {
  endpoint: 'wss://io.dexscreener.com/socket.io/?EIO=4&transport=websocket',
  reconnect: {
    enabled: true,
    max_attempts: 10,
    backoff_ms: 1000,
  },
  rate_limit: {
    requests_per_second: 10,
    burst: 50,
  },
  transform: (raw) => ({
    source: 'dexscreener',
    type: 'price',
    timestamp: new Date(),
    data: normalizeDexscreenerPrice(raw),
  }),
};
```

### 2. Message Queue (Redis Streams)

```typescript
// Stream configuration
interface StreamConfig {
  name: string;
  max_length: number;
  consumer_group: string;
  retention_ms: number;
}

const streamConfigs: Record<string, StreamConfig> = {
  prices: {
    name: 'prices:solana',
    max_length: 100000,
    consumer_group: 'price-processors',
    retention_ms: 300000, // 5 minutes
  },
  transactions: {
    name: 'txns:solana',
    max_length: 50000,
    consumer_group: 'txn-processors',
    retention_ms: 600000, // 10 minutes
  },
  social: {
    name: 'social:all',
    max_length: 10000,
    consumer_group: 'social-processors',
    retention_ms: 3600000, // 1 hour
  },
  defi: {
    name: 'defi:metrics',
    max_length: 10000,
    consumer_group: 'defi-processors',
    retention_ms: 3600000, // 1 hour
  },
};

// Publishing to stream
async function publishToStream(
  stream: string,
  data: NormalizedData
): Promise<string> {
  return redis.xadd(
    stream,
    'MAXLEN', '~', streamConfigs[stream].max_length,
    '*',
    'data', JSON.stringify(data)
  );
}

// Consuming from stream
async function consumeFromStream(
  stream: string,
  handler: (data: NormalizedData) => Promise<void>
): Promise<void> {
  const config = streamConfigs[stream];

  while (true) {
    const messages = await redis.xreadgroup(
      'GROUP', config.consumer_group, 'consumer-1',
      'COUNT', 100,
      'BLOCK', 5000,
      'STREAMS', config.name, '>'
    );

    for (const [id, fields] of messages) {
      const data = JSON.parse(fields.data);
      await handler(data);
      await redis.xack(config.name, config.consumer_group, id);
    }
  }
}
```

### 3. Validation Pipeline

```typescript
interface ValidationRule {
  name: string;
  check: (data: NormalizedData) => ValidationResult;
  severity: 'error' | 'warning' | 'info';
  action: 'reject' | 'flag' | 'pass';
}

interface ValidationResult {
  passed: boolean;
  score: number;
  message?: string;
}

const validationRules: ValidationRule[] = [
  {
    name: 'schema_check',
    check: (data) => {
      const valid = validateSchema(data, schemas[data.type]);
      return { passed: valid, score: valid ? 100 : 0 };
    },
    severity: 'error',
    action: 'reject',
  },
  {
    name: 'range_check',
    check: (data) => {
      if (data.type !== 'price') return { passed: true, score: 100 };
      const valid = data.data.price > 0 && data.data.price < 1e12;
      return { passed: valid, score: valid ? 100 : 0 };
    },
    severity: 'error',
    action: 'reject',
  },
  {
    name: 'freshness_check',
    check: (data) => {
      const age_ms = Date.now() - data.timestamp.getTime();
      const max_age = maxAgeByType[data.type];
      const score = Math.max(0, 100 - (age_ms / max_age) * 100);
      return { passed: age_ms < max_age, score };
    },
    severity: 'warning',
    action: 'flag',
  },
  {
    name: 'anomaly_detection',
    check: (data) => {
      if (data.type !== 'price') return { passed: true, score: 100 };
      const zscore = calculateZScore(data.data.price, recentPrices[data.data.token]);
      const anomalous = Math.abs(zscore) > 5;
      return { passed: !anomalous, score: anomalous ? 50 : 100, message: `z-score: ${zscore}` };
    },
    severity: 'warning',
    action: 'flag',
  },
  {
    name: 'cross_source_verify',
    check: async (data) => {
      if (data.type !== 'price') return { passed: true, score: 100 };
      const otherSources = await getRecentPricesFromOtherSources(data.data.token);
      const deviation = calculateMaxDeviation(data.data.price, otherSources);
      return {
        passed: deviation < 0.05,
        score: Math.max(0, 100 - deviation * 1000),
        message: `max deviation: ${(deviation * 100).toFixed(2)}%`
      };
    },
    severity: 'error',
    action: deviation > 0.10 ? 'reject' : 'flag',
  },
];

async function runValidationPipeline(data: NormalizedData): Promise<ValidatedData> {
  const results: ValidationResult[] = [];
  let totalScore = 0;
  let rejected = false;
  const warnings: string[] = [];

  for (const rule of validationRules) {
    const result = await rule.check(data);
    results.push(result);
    totalScore += result.score;

    if (!result.passed) {
      if (rule.action === 'reject') {
        rejected = true;
        break;
      }
      if (rule.severity === 'warning') {
        warnings.push(`${rule.name}: ${result.message || 'failed'}`);
      }
    }
  }

  return {
    ...data,
    validation: {
      passed: !rejected,
      quality_score: totalScore / results.length,
      warnings,
      rules_checked: results.length,
    },
  };
}
```

### 4. Enrichment Pipeline

```typescript
interface EnrichmentStep {
  name: string;
  applicable: (data: ValidatedData) => boolean;
  enrich: (data: ValidatedData) => Promise<EnrichedData>;
}

const enrichmentSteps: EnrichmentStep[] = [
  {
    name: 'normalize_price',
    applicable: (data) => data.type === 'price',
    enrich: async (data) => ({
      ...data,
      normalized: {
        price_usd: data.data.price,
        price_sol: data.data.price / await getSolPrice(),
        price_btc: data.data.price / await getBtcPrice(),
      },
    }),
  },
  {
    name: 'calculate_indicators',
    applicable: (data) => data.type === 'price',
    enrich: async (data) => {
      const history = await getRecentPrices(data.data.token, 100);
      return {
        ...data,
        indicators: {
          rsi_14: calculateRSI(history, 14),
          macd: calculateMACD(history),
          bollinger: calculateBollinger(history, 20),
          volume_sma_20: calculateSMA(history.map(p => p.volume), 20),
        },
      };
    },
  },
  {
    name: 'add_sentiment',
    applicable: (data) => data.type === 'price',
    enrich: async (data) => {
      const sentiment = await getSentimentScore(data.data.token);
      return {
        ...data,
        sentiment: {
          score: sentiment.score,
          volume: sentiment.mention_count,
          trend: sentiment.trend,
        },
      };
    },
  },
  {
    name: 'tag_quality',
    applicable: () => true,
    enrich: async (data) => ({
      ...data,
      quality_tier: data.validation.quality_score >= 90 ? 'high' :
                    data.validation.quality_score >= 70 ? 'medium' : 'low',
    }),
  },
];

async function runEnrichmentPipeline(data: ValidatedData): Promise<EnrichedData> {
  let enriched = data as EnrichedData;

  for (const step of enrichmentSteps) {
    if (step.applicable(data)) {
      enriched = await step.enrich(enriched);
    }
  }

  return enriched;
}
```

### 5. Storage Layer

```typescript
// Hot store (Redis) - real-time access
interface HotStore {
  setPrice(token: string, price: EnrichedData): Promise<void>;
  getPrice(token: string): Promise<EnrichedData | null>;
  setAlert(alert: Alert): Promise<void>;
  getActiveAlerts(): Promise<Alert[]>;
}

const hotStore: HotStore = {
  async setPrice(token, price) {
    await redis.setex(
      `price:${token}`,
      300, // 5 minute TTL
      JSON.stringify(price)
    );
  },

  async getPrice(token) {
    const data = await redis.get(`price:${token}`);
    return data ? JSON.parse(data) : null;
  },

  async setAlert(alert) {
    await redis.zadd('alerts:active', alert.priority, JSON.stringify(alert));
  },

  async getActiveAlerts() {
    const alerts = await redis.zrange('alerts:active', 0, -1);
    return alerts.map(a => JSON.parse(a));
  },
};

// Warm store (SQLite) - queryable history
interface WarmStore {
  insertPrice(price: EnrichedData): Promise<void>;
  queryPrices(token: string, from: Date, to: Date): Promise<EnrichedData[]>;
  aggregateOHLCV(token: string, timeframe: string): Promise<OHLCV[]>;
}

const warmStoreSchema = `
CREATE TABLE IF NOT EXISTS prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL,
  timestamp DATETIME NOT NULL,
  price_usd REAL NOT NULL,
  volume_24h REAL,
  liquidity REAL,
  quality_score REAL,
  indicators JSON,
  sentiment JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prices_token_time ON prices(token, timestamp);
CREATE INDEX IF NOT EXISTS idx_prices_quality ON prices(quality_score);
`;

// Cold store (Parquet) - ML training & backtesting
interface ColdStore {
  archiveDay(date: Date): Promise<void>;
  loadDataset(token: string, from: Date, to: Date): Promise<DataFrame>;
  exportForML(config: MLExportConfig): Promise<string>; // Returns file path
}
```

### 6. Consumer APIs

```typescript
// Real-time price subscription
interface PriceSubscription {
  subscribe(tokens: string[], callback: (price: EnrichedData) => void): Unsubscribe;
  getLatest(token: string): Promise<EnrichedData>;
  getLatestBatch(tokens: string[]): Promise<Map<string, EnrichedData>>;
}

// Historical data access
interface HistoricalData {
  getOHLCV(token: string, timeframe: string, from: Date, to: Date): Promise<OHLCV[]>;
  getIndicators(token: string, indicators: string[], from: Date, to: Date): Promise<IndicatorData[]>;
  getMLDataset(config: MLDatasetConfig): Promise<MLDataset>;
}

// Quality monitoring
interface QualityMonitor {
  getSourceStatus(): Promise<SourceStatus[]>;
  getQualityMetrics(timeframe: string): Promise<QualityMetrics>;
  getAnomalies(from: Date, to: Date): Promise<Anomaly[]>;
}
```

## Deployment Configuration

### Docker Compose Setup

```yaml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes

  ingestion-prices:
    build: ./ingestion
    environment:
      - REDIS_URL=redis://redis:6379
      - WORKER_TYPE=prices
      - SOURCES=dexscreener,birdeye,jupiter
    depends_on:
      - redis

  ingestion-defi:
    build: ./ingestion
    environment:
      - REDIS_URL=redis://redis:6379
      - WORKER_TYPE=defi
      - SOURCES=defillama,dune
    depends_on:
      - redis

  validation-worker:
    build: ./validation
    environment:
      - REDIS_URL=redis://redis:6379
      - SQLITE_PATH=/data/warm.db
    volumes:
      - sqlite_data:/data
    depends_on:
      - redis

  api:
    build: ./api
    ports:
      - "3000:3000"
    environment:
      - REDIS_URL=redis://redis:6379
      - SQLITE_PATH=/data/warm.db
    volumes:
      - sqlite_data:/data
    depends_on:
      - redis
      - validation-worker

volumes:
  redis_data:
  sqlite_data:
```

### Environment Variables

```bash
# Data Sources
DEXSCREENER_API_KEY=
BIRDEYE_API_KEY=
HELIUS_API_KEY=
DEFILLAMA_API_KEY=
TWITTER_BEARER_TOKEN=
LUNARCRUSH_API_KEY=

# Infrastructure
REDIS_URL=redis://localhost:6379
SQLITE_PATH=./data/warm.db
PARQUET_PATH=./data/cold/

# Quality Thresholds
MIN_QUALITY_SCORE=80
MAX_PRICE_DEVIATION=0.05
MAX_DATA_AGE_MS=30000

# Rate Limits
DEXSCREENER_RPM=300
BIRDEYE_RPM=100
DEFILLAMA_RPM=50
```

## Monitoring & Alerting

### Health Checks

```typescript
interface HealthCheck {
  name: string;
  check: () => Promise<HealthStatus>;
  interval_ms: number;
  alert_threshold: number;
}

const healthChecks: HealthCheck[] = [
  {
    name: 'redis_connection',
    check: async () => {
      const pong = await redis.ping();
      return { healthy: pong === 'PONG', latency_ms: 0 };
    },
    interval_ms: 10000,
    alert_threshold: 3,
  },
  {
    name: 'price_freshness',
    check: async () => {
      const latestPrice = await getLatestPriceTimestamp();
      const age_ms = Date.now() - latestPrice;
      return { healthy: age_ms < 60000, latency_ms: age_ms };
    },
    interval_ms: 30000,
    alert_threshold: 2,
  },
  {
    name: 'source_dexscreener',
    check: async () => {
      const lastMessage = await getLastSourceMessage('dexscreener');
      const age_ms = Date.now() - lastMessage;
      return { healthy: age_ms < 30000, latency_ms: age_ms };
    },
    interval_ms: 15000,
    alert_threshold: 3,
  },
];
```

### Metrics Dashboard

```
PIPELINE HEALTH DASHBOARD
═════════════════════════════════════════════════

INGESTION:
├─ Dexscreener: ✓ HEALTHY (12ms latency)
├─ Birdeye: ✓ HEALTHY (45ms latency)
├─ Jupiter: ✓ HEALTHY (8ms latency)
├─ DefiLlama: ✓ HEALTHY (320ms latency)
└─ Messages/sec: 847

VALIDATION:
├─ Queue Depth: 23 messages
├─ Processing Rate: 1,240/sec
├─ Pass Rate: 98.7%
├─ Avg Quality Score: 91.3
└─ Anomalies (1h): 12

STORAGE:
├─ Redis Memory: 124MB / 512MB
├─ SQLite Size: 2.3GB
├─ Write Rate: 320/sec
└─ Query Latency (p99): 12ms

CONSUMERS:
├─ meme-trader: Active (5 queries/sec)
├─ llama-analyst: Active (2 queries/sec)
├─ meme-executor: Active (8 queries/sec)
└─ risk-portfolio: Active (3 queries/sec)
```

## Disaster Recovery

### Failover Strategy

```typescript
const failoverConfig = {
  primary_source_timeout_ms: 5000,
  failover_sources: {
    dexscreener: ['birdeye', 'jupiter'],
    birdeye: ['dexscreener', 'jupiter'],
    jupiter: ['dexscreener', 'birdeye'],
    helius: ['triton', 'quicknode'],
  },
  auto_recovery: true,
  recovery_check_interval_ms: 30000,
};

async function withFailover<T>(
  primary: () => Promise<T>,
  fallbacks: (() => Promise<T>)[],
  timeout_ms: number
): Promise<T> {
  try {
    return await Promise.race([
      primary(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), timeout_ms)
      ),
    ]);
  } catch (error) {
    for (const fallback of fallbacks) {
      try {
        return await fallback();
      } catch {
        continue;
      }
    }
    throw new Error('All sources failed');
  }
}
```

### Data Recovery

```bash
# Restore from cold storage
npx tsx scripts/restore-warm-store.ts \
  --from 2024-01-01 \
  --to 2024-01-07 \
  --source ./data/cold/

# Rebuild Redis cache
npx tsx scripts/rebuild-hot-store.ts \
  --tokens-file ./tokens.json \
  --lookback 1h

# Validate data integrity
npx tsx scripts/validate-integrity.ts \
  --check-gaps \
  --check-anomalies \
  --report-file ./integrity-report.json
```
