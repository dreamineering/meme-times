# DePIN Project Templates

## Quick Analysis Templates

### Wireless Network Template
```markdown
PROJECT: [Name]
TYPE: Wireless Infrastructure
COVERAGE: [Geographic regions]
FREQUENCY: [Spectrum used - licensed/unlicensed]

HARDWARE:
- Device: [Model/Manufacturer]
- Cost: $[Amount]
- Setup: [Indoor/Outdoor, Power requirements]
- Range: [Coverage radius]

TOKENOMICS:
- Reward Model: [Coverage/Data transfer/Uptime]
- Token Utility: [Data credits, Governance]
- Burn Mechanism: [Yes/No - Details]

ROI ANALYSIS:
- Initial Investment: $[Hardware + Setup]
- Monthly Earnings: [Token amount] (~$[USD])
- Breakeven: [Months]
- Risk Factors: [Network saturation, Token volatility]
```

### Storage Network Template
```markdown
PROJECT: [Name]
TYPE: Decentralized Storage
CAPACITY: [Network total TB/PB]
REDUNDANCY: [Replication factor]

HARDWARE:
- Storage: [TB required minimum]
- Bandwidth: [Mbps upload/download]
- Uptime: [Required %]
- Cost: $[Per TB setup]

ECONOMICS:
- Storage Pricing: $[Per TB/month]
- Retrieval Fees: $[Per GB]
- Collateral: [Required stake]
- Penalties: [Slashing conditions]

COMPETITIVE ANALYSIS:
- vs AWS S3: [Price comparison]
- vs IPFS: [Performance comparison]
- Unique Value: [Key differentiators]
```

### Compute Network Template
```markdown
PROJECT: [Name]
TYPE: Distributed Compute
COMPUTE TYPE: [GPU/CPU/ASIC]
USE CASES: [AI, Rendering, Scientific]

HARDWARE REQUIREMENTS:
- GPU: [Model requirements]
- VRAM: [Minimum GB]
- CPU: [Cores/Speed]
- Network: [Bandwidth requirements]

JOB MARKETPLACE:
- Job Types: [Rendering, ML training, etc.]
- Pricing: [Per hour/job]
- Queue Time: [Average wait]
- Success Rate: [Completion %]

PROFITABILITY:
- GPU Utilization: [% average]
- Daily Revenue: $[Amount]
- Power Cost: $[Per kWh]
- Net Profit: $[Daily/Monthly]
```

## Evaluation Frameworks

### Technical Evaluation
```typescript
interface TechnicalAssessment {
  // Architecture
  decentralization: {
    nodeCount: number;
    geographic_distribution: number; // Countries
    permissionless: boolean;
    consensus: string;
  };

  // Performance
  performance: {
    tps: number; // Transactions per second
    latency: number; // Milliseconds
    uptime: number; // Percentage
    scalability: "Linear" | "Sublinear" | "Exponential";
  };

  // Security
  security: {
    audits: string[]; // Audit firms
    bug_bounty: number; // USD amount
    incidents: number; // Historical breaches
    insurance: boolean;
  };

  // Maturity
  maturity: {
    mainnet_launch: Date;
    github_commits: number;
    active_developers: number;
    documentation_quality: 1-10;
  };
}
```

### Economic Evaluation
```typescript
interface EconomicAssessment {
  // Market metrics
  market: {
    fdv: number; // Fully diluted valuation
    mcap: number; // Market cap
    volume_24h: number;
    liquidity_depth: number;
  };

  // Network economics
  economics: {
    revenue_30d: number; // Network revenue
    fees_30d: number; // Total fees collected
    treasury_value: number;
    burn_rate: number; // Tokens burned monthly
  };

  // Growth metrics
  growth: {
    node_growth_mom: number; // Month over month %
    revenue_growth_mom: number;
    user_growth_mom: number;
    geographic_expansion: number; // New countries/month
  };

  // Sustainability
  sustainability: {
    runway_months: number; // Treasury runway
    profitability: boolean;
    token_velocity: number;
    stake_ratio: number; // % of supply staked
  };
}
```

## Comparison Matrices

### DePIN Category Comparison
| Category | Hardware Cost | Technical Complexity | ROI Timeline | Regulatory Risk |
|----------|--------------|---------------------|--------------|-----------------|
| Wireless | $200-1000 | Low | 6-12 months | Medium |
| Storage | $5000-50000 | High | 12-24 months | Low |
| Compute | $2000-10000 | Medium | 3-9 months | Low |
| Sensor | $100-500 | Low | 9-18 months | Medium |
| Energy | $10000-100000 | High | 24-48 months | High |
| Mapping | $500-2000 | Low | 6-15 months | Medium |

### Network Selection Criteria
```typescript
interface SelectionCriteria {
  // Investment profile
  investment: {
    risk_tolerance: "Low" | "Medium" | "High";
    capital_available: number;
    time_horizon: number; // months
    technical_skill: 1-10;
  };

  // Recommendations
  getRecommendations(): DePINProject[] {
    if (risk_tolerance === "Low") {
      return ["Helium", "Filecoin"]; // Established networks
    }
    if (capital_available < 1000) {
      return ["WeatherXM", "DIMO"]; // Low entry cost
    }
    if (technical_skill > 7) {
      return ["Akash", "Flux"]; // Technical networks
    }
    // ... more logic
  };
}
```

## ROI Calculators

### Simple ROI Calculator
```typescript
function calculateROI(params: {
  hardware_cost: number;
  setup_cost: number;
  monthly_earnings_tokens: number;
  token_price: number;
  operating_costs_monthly: number;
  token_price_appreciation?: number; // Annual %
}): {
  breakeven_months: number;
  annual_roi: number;
  risk_adjusted_roi: number;
} {
  const initial = params.hardware_cost + params.setup_cost;
  const monthly_revenue = params.monthly_earnings_tokens * params.token_price;
  const monthly_profit = monthly_revenue - params.operating_costs_monthly;

  const breakeven_months = initial / monthly_profit;
  const annual_profit = monthly_profit * 12;
  const annual_roi = (annual_profit / initial) * 100;

  // Risk adjustment factors
  const risk_factors = {
    network_saturation: 0.9, // 10% reduction
    token_volatility: 0.8, // 20% reduction
    technical_issues: 0.95, // 5% reduction
  };

  const risk_adjusted_roi = annual_roi *
    risk_factors.network_saturation *
    risk_factors.token_volatility *
    risk_factors.technical_issues;

  return {
    breakeven_months,
    annual_roi,
    risk_adjusted_roi,
  };
}
```

### Location-Based Profitability
```typescript
interface LocationAnalysis {
  // Geographic factors
  location: {
    country: string;
    city: string;
    population_density: number;
    competition_level: "Low" | "Medium" | "High";
  };

  // Infrastructure factors
  infrastructure: {
    internet_speed: number; // Mbps
    electricity_cost: number; // $/kWh
    real_estate_cost: number; // $/sqft
    climate: "Favorable" | "Challenging";
  };

  // Regulatory factors
  regulatory: {
    crypto_friendly: boolean;
    permits_required: string[];
    tax_rate: number;
    restrictions: string[];
  };

  // Calculate location score
  getLocationScore(): number {
    let score = 100;

    if (competition_level === "High") score -= 20;
    if (electricity_cost > 0.15) score -= 15;
    if (!crypto_friendly) score -= 25;
    if (climate === "Challenging") score -= 10;

    return Math.max(0, score);
  };
}
```

## Quick Reference Sheets

### Command Cheatsheet
```bash
# Helium Commands
helium-wallet balance
helium-wallet hotspots list
helium-wallet stakes list

# Filecoin Commands
lotus wallet balance
lotus client list-deals
lotus miner info

# Akash Commands
akash provider status
akash deployment list
akash provider lease-status

# Generic DePIN Operations
curl -X GET "https://api.[network].io/v1/nodes/[node-id]/status"
curl -X GET "https://api.[network].io/v1/earnings/[wallet]"
curl -X POST "https://api.[network].io/v1/claim" -d '{"wallet":"[address]"}'
```

### Useful APIs
```typescript
const depinAPIs = {
  // Analytics
  depinScan: "https://depinscan.io/api/v1/",
  depinStats: "https://depinstats.com/api/",

  // Price feeds
  coingecko: "https://api.coingecko.com/api/v3/",
  chainlink: "https://data.chain.link/",

  // Network specific
  helium: "https://api.helium.io/v1/",
  filecoin: "https://api.filecoin.io/",
  render: "https://api.rendernetwork.com/",

  // Monitoring
  uptime: "https://uptimerobot.com/api/",
  grafana: "https://grafana.[network].io/",
};
```