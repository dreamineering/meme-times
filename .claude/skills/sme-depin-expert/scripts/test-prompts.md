# DePIN Infrastructure Fetcher - Test Prompts

Test prompts to validate skill triggers correctly and produces expected outputs.

## Activation Test Prompts

### Category: Project Information

**Prompt 1:**
```
Tell me about the Helium network
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Helium network overview
- IoT/5G wireless category
- Active nodes count
- Token price
- Network coverage

---

**Prompt 2:**
```
What DePIN projects operate in New Zealand?
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- List of DePIN projects with NZ coverage
- Network categories (wireless, storage, compute, etc.)
- Coverage details for NZ region

---

**Prompt 3:**
```
Compare Filecoin and Arweave storage networks
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Side-by-side comparison
- Storage network category
- Tokenomics comparison
- Node requirements
- Use case differences

---

### Category: Tokenomics & Economics

**Prompt 4:**
```
Analyze Render Network tokenomics
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Render token economics
- GPU compute category
- Node ROI calculations
- Token utility and staking

---

**Prompt 5:**
```
What are the node requirements for Akash Network?
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Hardware requirements
- Setup complexity
- Deployment costs
- Maintenance needs
- Expected ROI

---

### Category: Network Deployment

**Prompt 6:**
```
I want to deploy a Hivemapper dashcam node, what do I need?
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Dashcam hardware specs
- Installation guide
- Mapping/location category
- Earning potential
- Coverage requirements

---

### Category: Investment Analysis

**Prompt 7:**
```
Which DePIN network has the best ROI right now?
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- ROI comparison across networks
- Current profitability metrics
- Hardware investment costs
- Risk factors

---

## Negative Test Prompts (Should NOT Activate)

**Prompt 8:**
```
What's the weather like today?
```

**Expected Skill Activation:** ❌ NO
**Reason:** Not related to DePIN infrastructure

---

**Prompt 9:**
```
How do I write a React component?
```

**Expected Skill Activation:** ❌ NO
**Reason:** Generic programming, not DePIN-specific

---

**Prompt 10:**
```
Tell me about Bitcoin
```

**Expected Skill Activation:** ⚠️ MAYBE
**Reason:** Crypto-related but not DePIN infrastructure. Should NOT activate unless specifically about Bitcoin mining as DePIN.

---

## Edge Cases

**Prompt 11:**
```
depin
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- DePIN ecosystem overview
- Network categories explanation
- Example projects

---

**Prompt 12:**
```
What's the difference between DePIN and traditional cloud infrastructure?
```

**Expected Skill Activation:** ✅ YES
**Expected Response Contains:**
- Decentralization benefits
- Token incentives explanation
- Comparison with AWS/GCP/Azure
- Real-world DePIN examples

---

## Validation Criteria

For each test prompt:

1. ✅ **Skill Activates**: Skill is triggered by the query
2. ✅ **Accurate Response**: Information is factual and current
3. ✅ **Complete Coverage**: All expected response elements present
4. ✅ **Proper Format**: Uses defined output templates
5. ✅ **Source Attribution**: References trusted APIs/sources
6. ✅ **Performance**: Response within <2s target
7. ✅ **No Errors**: No API timeouts or failures

## Success Rate Target

- **Positive Tests (1-7):** 100% activation (7/7)
- **Negative Tests (8-10):** 0% false positives (0/3)
- **Edge Cases (11-12):** 100% correct handling (2/2)

**Overall Target:** ≥95% accuracy (9/12 minimum)

## How to Run Tests

```bash
# Manual testing (conversational)
claude-code < test-prompts.md

# Automated validation runner
npx tsx .claude/skills/depin-infrastructure-fetcher/scripts/validate-triggers.ts
```

## Test Results Log

| Date | Prompt # | Activated? | Response Quality | Notes |
|------|----------|------------|------------------|-------|
|      |          |            |                  |       |

---

**Last Updated:** 2025-11-20
**Test Suite Version:** 1.0.0
**Maintainer:** Claude Code Validation System
