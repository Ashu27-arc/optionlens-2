# Code Review: AI-Generated Trading Position & P&L Engine

## 1. Introduction

This document provides a comprehensive technical and quantitative finance review of the AI-generated TypeScript code for calculating trading positions, realised/unrealised P&L, and transaction charges. While the original code compiles and produces plausible-looking numbers, it contains **nine genuine logical and financial defects**—several of which can invert P&L signs or fabricate profits on losing days.

---

## 2. Business Logic Overview

A trading desk receives executed order fills from its broker throughout the trading day. To monitor risk and daily performance, the system must:
1. Aggregate fills into current open positions per symbol.
2. Track net position quantities (long or short) and weighted average entry prices.
3. Calculate **Realised P&L** (profit/loss locked in from closed trades).
4. Calculate **Unrealised P&L** (mark-to-market profit/loss on open positions using Last Traded Price, or LTP).
5. Deduct **Brokerage** and **Securities Transaction Tax (STT)** to arrive at the **Net Day P&L**.

---

## 3. Original Code Explanation (For Junior Developers)

1. **What is a `Fill`?**
   A `Fill` represents a single trade execution reported by the broker. When you place an order to buy or sell 10 lots, it might execute all at once or in multiple partial executions—each execution is a `Fill` containing the symbol, side (`BUY` or `SELL`), number of lots, execution price, and timestamp.
2. **What is a `Position`?**
   A `Position` is the net holding of a specific contract (e.g., `NIFTY24DEC24000CE`) after combining all fills for that symbol. It tracks how many units you currently hold (`qty`, positive for long, negative for short), your average entry price (`avgPrice`), and the profit/loss you have already locked in (`realised`).
3. **What does `buildPositions()` do?**
   It loops through all `Fill` records chronologically and maintains a `Map` of `Position` objects per symbol. When you open or add to a position, it updates `qty` and `avgPrice`. When you trade in the opposite direction, it closes part or all of the position and records `realised` P&L.
4. **What does `dayPnl()` do?**
   It calls `buildPositions()` to get the end-of-day positions, sums up `realised` P&L, computes `unrealised` P&L using the current market price (`ltp`), calculates total `charges` (brokerage + STT), and returns `{ realised, unrealised, charges, total }`.
5. **What is Realised P&L?**
   Profit or loss that has been permanently locked in by closing a position (e.g., buying at ₹100 and selling at ₹120 gives +₹20 per unit).
6. **What is Unrealised P&L?**
   Paper profit or loss on positions that are still open, calculated by comparing the current market price (`ltp`) against your `avgPrice`. It fluctuates until you close the position.
7. **What are Brokerage and STT charges?**
   - **Brokerage:** A flat fee charged by the broker per executed order (e.g., ₹20 per order).
   - **STT (Securities Transaction Tax):** A statutory government tax levied on exchange transactions (in Indian options trading, 0.1% on the **sell-side** premium turnover).

---

## 4. Identified Bugs

### Bug 1 – Halving Initial Entry Price & Unweighted Average Price

**Affected line:** Line 37 (`buildPositions`)

**Original code:**
```typescript
if (pos.qty === 0 || Math.sign(pos.qty) === Math.sign(signed)) {
  // opening or adding to a position
  pos.avgPrice = (pos.avgPrice + f.price) / 2;
  pos.qty += signed;
}
```

**What is wrong?**
Two compounding errors occur here:
1. When opening a new position (`pos.qty === 0`), `pos.avgPrice` starts at `0`. The formula `(0 + f.price) / 2` **cuts the entry price in half**.
2. When adding to an existing position, it computes a simple arithmetic mean `(pos.avgPrice + f.price) / 2` instead of a **quantity-weighted average**.

**Why is it wrong in trading terms?**
Cutting the entry price in half on the first fill fabricates massive fake profits (or hides losses). Ignoring quantities when averaging skews the breakeven price whenever lot sizes differ.

**Example:**
- Buy 1 lot (75 qty) at ₹100.
  - **Original:** `avgPrice = (0 + 100) / 2 = ₹50`.
  - **Correct:** `avgPrice = ₹100`.
- Then buy 3 lots (225 qty) at ₹120.
  - **Original:** `avgPrice = (50 + 120) / 2 = ₹85`.
  - **Correct:** `avgPrice = (100 * 75 + 120 * 225) / 300 = ₹115`.

**What will the trader see?**
If LTP is ₹105 (a losing trade compared to the true ₹115 average: `-₹3,000`), the dashboard shows `avgPrice = ₹85` and reports a **fake profit of +₹6,000**.

**Correct approach:**
If `pos.qty === 0`, set `pos.avgPrice = f.price`. Otherwise, compute the weighted average using `Math.abs(pos.qty)` and `qty`.

**Suggested fix:**
```typescript
const existingQty = Math.abs(pos.qty);
pos.avgPrice =
  existingQty === 0
    ? f.price
    : (pos.avgPrice * existingQty + f.price * qty) / (existingQty + qty);
pos.qty += signed;
```

---

### Bug 2 – Inverted Realised P&L Sign on Short Positions (BUY-to-Close)

**Affected line:** Line 46 (`buildPositions`)

**Original code:**
```typescript
pos.realised += (f.price - pos.avgPrice) * closing;
```

**What is wrong?**
The formula `(f.price - pos.avgPrice) * closing` assumes the position being closed is always **LONG** (sell-to-close). When closing a **SHORT** position (`pos.qty < 0`) with a `BUY` fill, the sign is completely inverted.

**Why is it wrong in trading terms?**
For a short position, you profit when the buy-back price (`f.price`) is *lower* than your short entry price (`pos.avgPrice`), and lose when it is *higher*. Using `(f.price - pos.avgPrice)` turns every short-selling loss into a reported profit and every short-selling profit into a reported loss.

**Example:**
- Short 1 lot (75 qty) at ₹100 (`avgPrice = ₹100`, `qty = -75`).
- Buy back 1 lot at ₹130 (a **loss** of ₹30/unit = **-₹2,250**).
- **Original:** `(130 - 100) * 75 = +₹2,250` (reports a profit!).

**What will the trader see?**
A losing short trade of **-₹2,250** appears as a **+₹2,250** gain—a **₹4,500** swing in the wrong direction.

**Correct approach:**
Multiply by `Math.sign(pos.qty)` (`+1` for long, `-1` for short) so that `(f.price - pos.avgPrice)` is negated when closing a short.

**Suggested fix:**
```typescript
const direction = Math.sign(pos.qty); // +1 if long, -1 if short
pos.realised += (f.price - pos.avgPrice) * closing * direction;
```

---

### Bug 3 – Broken Position Reversal Handling (Stale `avgPrice` on Flip)

**Affected lines:** Lines 41–48 (`buildPositions`)

**Original code:**
```typescript
const closing = Math.min(Math.abs(signed), Math.abs(pos.qty));
pos.realised += (f.price - pos.avgPrice) * closing;
pos.qty += signed;
```

**What is wrong?**
When a single fill is larger than the existing open position (e.g., Long 1 lot, Sell 2 lots), the position flips from Long to Short. The code updates `pos.qty` to `-75`, but **never updates `pos.avgPrice` to `f.price`** for the newly opened opposite leg. Similarly, when a position closes to `0`, `avgPrice` is not reset to `0`.

**Why is it wrong in trading terms?**
The new short position carries over the old long position's `avgPrice`, corrupting all future realised and unrealised P&L calculations for that symbol.

**Example:**
- Buy 1 lot (75 qty) at ₹100.
- Sell 2 lots (150 qty) at ₹120.
  - 1 lot closes the long (+₹1,500 realised).
  - 1 lot opens a new short at ₹120.
- **Original:** `pos.qty = -75`, `pos.avgPrice = ₹100` (stale!).
- **Correct:** `pos.qty = -75`, `pos.avgPrice = ₹120`.

**What will the trader see?**
If LTP is ₹120, the trader's new short is at breakeven (`₹0` unrealised), but the dashboard shows `(120 - 100) * (-75) = -₹1,500` unrealised loss.

**Correct approach:**
After updating `pos.qty`, if `pos.qty === 0`, reset `pos.avgPrice = 0`. If the sign of `pos.qty` flipped (i.e., `Math.abs(signed) > closing`), set `pos.avgPrice = f.price`.

**Suggested fix:**
```typescript
const prevQty = pos.qty;
pos.qty += signed;
if (pos.qty === 0) {
  pos.avgPrice = 0;
} else if (Math.sign(pos.qty) !== Math.sign(prevQty)) {
  pos.avgPrice = f.price;
}
```

---

### Bug 4 – Missing `LOT_SIZE` in STT Turnover Calculation

**Affected line:** Line 72 (`dayPnl`)

**Original code:**
```typescript
const turnover = f.price * f.lots;
```

**What is wrong?**
`f.lots` is the number of contracts/lots, not the actual traded quantity. It omits `LOT_SIZE` (75).

**Why is it wrong in trading terms?**
STT is charged on the total traded premium value (`price * lots * LOT_SIZE`). Omitting `LOT_SIZE` understates STT by a factor of **75×**.

**Example:**
- Sell 2 lots at ₹100 (`LOT_SIZE = 75`, `STT_RATE = 0.001`).
- **Original:** `turnover = 100 * 2 = ₹200` → `STT = ₹0.20`.
- **Correct:** `turnover = 100 * 2 * 75 = ₹15,000` → `STT = ₹15.00`.

**What will the trader see?**
Charges are severely understated, making net P&L appear artificially higher.

**Correct approach:**
Multiply by `LOT_SIZE`: `const turnover = f.price * f.lots * LOT_SIZE;`.

---

### Bug 5 – STT Charged on Both BUY and SELL Fills

**Affected lines:** Lines 71–75 (`dayPnl`)

**Original code:**
```typescript
for (const f of fills) {
  const turnover = f.price * f.lots;
  charges += BROKERAGE_PER_ORDER;
  charges += turnover * STT_RATE;
}
```

**What is wrong?**
STT is applied unconditionally to every fill, including `BUY` fills.

**Why is it wrong in trading terms?**
Under Indian F&O regulations (implied by `LOT_SIZE = 75` and `STT_RATE = 0.001`), STT on options is **only levied on `SELL` transactions**, not on `BUY` transactions. *(Assumption: Indian NSE/BSE options rules apply. If another market/instrument is used, this rule should be explicitly configured.)*

**Example:**
- Buy 1 lot at ₹100, Sell 1 lot at ₹100.
- **Original (with LOT_SIZE fixed):** Charges STT on both = `₹7.50 + ₹7.50 = ₹15.00`.
- **Correct:** Charges STT only on Sell = `₹7.50`.

**What will the trader see?**
STT is overstated by up to 2× on round-trip trades.

**Correct approach:**
Only add `turnover * STT_RATE` when `f.side === 'SELL'`.

---

### Bug 6 – Brokerage Charged Per Fill Instead of Per Order

**Affected line:** Line 73 (`dayPnl`)

**Original code:**
```typescript
for (const f of fills) {
  ...
  charges += BROKERAGE_PER_ORDER;
}
```

**What is wrong?**
`BROKERAGE_PER_ORDER` (₹20) is added for every `Fill` object. A single broker order can be split into multiple partial fills.

**Why is it wrong in trading terms?**
Discount brokers charge a flat ₹20 **per executed order**, regardless of how many partial fills it takes to complete that order. Charging per fill inflates brokerage costs.

**Data-Model Gap:**
The provided `Fill` type only has `id` (the fill ID) and **does not include an `orderId` field**. Without `orderId`, it is impossible to group partial fills into orders. We must add `orderId?: string` to `Fill` (falling back to `f.id` only if `orderId` is not provided).

**What will the trader see?**
An order of 10 lots filled in 5 partial fills will show ₹100 brokerage instead of ₹20.

---

### Bug 7 – Missing LTP Handling Causes `NaN` Propagation

**Affected line:** Line 68 (`dayPnl`)

**Original code:**
```typescript
unrealised += (ltp[p.symbol] - p.avgPrice) * p.qty;
```

**What is wrong?**
If `ltp[p.symbol]` is `undefined` (e.g., symbol missing from `ltp` map), `undefined - p.avgPrice` evaluates to `NaN`. Even if `p.qty === 0` (a closed position), `NaN * 0` is still `NaN`!

**Why is it wrong in trading terms?**
A single missing market price for a closed or illiquid symbol wipes out the entire `unrealised` and `total` P&L, displaying `NaN` on the trader's dashboard.

**Correct approach:**
Skip unrealised calculation when `p.qty === 0`, and throw an explicit error (or handle gracefully) if `ltp[p.symbol]` is missing for an open position.

---

### Bug 8 – Premature / Independent Rounding with `Math.round()`

**Affected lines:** Lines 80–83 (`dayPnl`)

**Original code:**
```typescript
return {
  realised: Math.round(realised),
  unrealised: Math.round(unrealised),
  charges: Math.round(charges),
  total: Math.round(total),
};
```

**What is wrong?**
Rounding each field independently to the nearest integer causes `realised + unrealised - charges !== total` (off-by-one reconciliation errors) and discards paise/cent precision.

**Correct approach:**
Round to 2 decimal places (`Math.round(val * 100) / 100`) and compute `total` consistently.

---

### Bug 9 – Unsorted Fills & Missing Input Validation

**Affected lines:** Lines 24–26 (`buildPositions`)

**Original code:**
Processes `fills` in raw array order without sorting by `f.time` or validating `f.lots > 0` and `f.price >= 0`.

**Why is it wrong in trading terms?**
If broker fills arrive out of chronological order, `buildPositions` will misidentify which trade opened vs. closed a position, corrupting `avgPrice` and `realised` P&L. Negative or zero lots/prices should be rejected.

---

## 5. Severity Ranking

| Rank | Bug | Severity | Trader Impact |
|---|---|---|---|
| 1 | **Bug 1:** Halving initial `avgPrice` & unweighted average | **Critical** | Fabricates massive fake profits (50% discount on entry) on every new position. |
| 2 | **Bug 2:** Inverted realised P&L sign on short positions | **Critical** | Turns losing short trades into reported profits and winning shorts into losses. |
| 3 | **Bug 3:** Stale `avgPrice` on position reversal | **High** | Corrupts P&L for the new opposite leg after a flip. |
| 4 | **Bug 7:** Missing LTP causes `NaN` propagation | **High** | Crashes dashboard P&L to `NaN` even for closed positions. |
| 5 | **Bug 4:** Missing `LOT_SIZE` in STT turnover | **High** | Understates STT charges by 75×. |
| 6 | **Bug 5:** STT charged on BUY fills | **Medium** | Overstates STT by up to 2× on round-trip trades. |
| 7 | **Bug 6:** Brokerage charged per fill vs. per order | **Medium** | Overstates brokerage on partial fills. |
| 8 | **Bug 9:** Unsorted fills & missing input validation | **Medium** | Corrupts position history if fills arrive out of order. |
| 9 | **Bug 8:** Premature `Math.round()` | **Low** | Causes ₹1 reconciliation mismatches and loses paise precision. |

### Why Bug 1 is the Most Dangerous
**Bug 1** (`pos.avgPrice = (pos.avgPrice + f.price) / 2`) affects **every single trade** from the very first fill—both long and short, even with just one fill. By halving the entry price on the opening fill, a trader who buys an option at ₹100 and watches it drop to ₹60 (a 40% loss) will see `avgPrice = ₹50` and a **fake +₹10/unit profit** on their dashboard.

---

## 6. Jest Unit Tests

```typescript
import { buildPositions, dayPnl, Fill } from './trading';

describe('Trading P&L Engine', () => {
  // Demonstrates the most dangerous mistake (Bug 1: halving initial avgPrice)
  test('Most Dangerous Bug: single BUY fill should not halve avgPrice or fabricate profit', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
    ];
    // Market drops to 60 -> true unrealised P&L is (60 - 100) * 75 = -3000
    // Original code sets avgPrice = 50 and reports +750 profit!
    const result = dayPnl(fills, { NIFTY24000CE: 60 });
    expect(result.unrealised).toBe(-3000);
    expect(result.total).toBe(-3020); // -3000 - 20 brokerage
  });

  test('1. Multiple BUY orders at different prices (weighted average)', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'BUY', lots: 3, price: 120, time: '2026-12-04T09:20:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000CE')!;
    expect(pos.qty).toBe(300);
    expect(pos.avgPrice).toBe(115); // (100*75 + 120*225) / 300
  });

  test('2. Long position closing with SELL', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 2, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'SELL', lots: 2, price: 130, time: '2026-12-04T10:00:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000CE')!;
    expect(pos.qty).toBe(0);
    expect(pos.realised).toBe(4500); // (130 - 100) * 150
  });

  test('3. Short position closing with BUY (loss)', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000PE', side: 'SELL', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000PE', side: 'BUY', lots: 1, price: 130, time: '2026-12-04T10:00:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000PE')!;
    expect(pos.qty).toBe(0);
    expect(pos.realised).toBe(-2250); // (100 - 130) * 75
  });

  test('4. Partial closing', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 2, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'SELL', lots: 1, price: 120, time: '2026-12-04T10:00:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000CE')!;
    expect(pos.qty).toBe(75);
    expect(pos.avgPrice).toBe(100);
    expect(pos.realised).toBe(1500);
  });

  test('5. Full closing resets avgPrice to 0', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'SELL', lots: 1, price: 110, time: '2026-12-04T10:00:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000CE')!;
    expect(pos.qty).toBe(0);
    expect(pos.avgPrice).toBe(0);
    expect(pos.realised).toBe(750);
  });

  test('6. Position reversal updates avgPrice to reversal fill price', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'SELL', lots: 2, price: 120, time: '2026-12-04T10:00:00Z' },
    ];
    const pos = buildPositions(fills).get('NIFTY24000CE')!;
    expect(pos.qty).toBe(-75);
    expect(pos.avgPrice).toBe(120);
    expect(pos.realised).toBe(1500);
  });

  test('7. Long unrealised P&L', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 2, price: 100, time: '2026-12-04T09:15:00Z' },
    ];
    const result = dayPnl(fills, { NIFTY24000CE: 110 });
    expect(result.unrealised).toBe(1500); // (110 - 100) * 150
  });

  test('8. Short unrealised P&L', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000PE', side: 'SELL', lots: 2, price: 100, time: '2026-12-04T09:15:00Z' },
    ];
    const result = dayPnl(fills, { NIFTY24000PE: 80 });
    expect(result.unrealised).toBe(3000); // (80 - 100) * (-150)
  });

  test('9. Correct lot-size turnover & 10. Brokerage (per order) and STT (sell-side only)', () => {
    const fills: Fill[] = [
      { id: '1', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:00Z' },
      { id: '2', orderId: 'o1', symbol: 'NIFTY24000CE', side: 'BUY', lots: 1, price: 100, time: '2026-12-04T09:15:01Z' },
      { id: '3', orderId: 'o2', symbol: 'NIFTY24000CE', side: 'SELL', lots: 2, price: 100, time: '2026-12-04T10:00:00Z' },
    ];
    // 2 unique orders -> 2 * 20 = 40 brokerage
    // STT only on SELL: 100 * 2 * 75 * 0.001 = 15
    // Total charges = 55
    const result = dayPnl(fills, {});
    expect(result.charges).toBe(55);
    expect(result.total).toBe(-55);
  });
});
```

---

## 7. Corrected Implementation

> **Note on `orderId`:** The original `Fill` type lacked an `orderId` field. To calculate brokerage per order rather than per fill, `orderId?: string` is added to `Fill` (falling back to `f.id` if omitted).

```typescript
export type Fill = {
  id: string;
  orderId?: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  lots: number;
  price: number;
  time: string;
};

export type Position = {
  symbol: string;
  qty: number;
  avgPrice: number;
  realised: number;
};

const LOT_SIZE = 75;
const BROKERAGE_PER_ORDER = 20;
const STT_RATE = 0.001; // 0.1% on SELL-side options premium turnover

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function buildPositions(fills: Fill[]): Map<string, Position> {
  const positions = new Map<string, Position>();
  const sortedFills = [...fills].sort(
    (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()
  );

  for (const f of sortedFills) {
    if (f.lots <= 0 || !Number.isFinite(f.lots)) {
      throw new Error(`Invalid lots (${f.lots}) in fill ${f.id}`);
    }
    if (f.price < 0 || !Number.isFinite(f.price)) {
      throw new Error(`Invalid price (${f.price}) in fill ${f.id}`);
    }

    const qty = f.lots * LOT_SIZE;
    const signed = f.side === 'BUY' ? qty : -qty;

    const pos = positions.get(f.symbol) ?? {
      symbol: f.symbol,
      qty: 0,
      avgPrice: 0,
      realised: 0,
    };

    if (pos.qty === 0 || Math.sign(pos.qty) === Math.sign(signed)) {
      const existingQty = Math.abs(pos.qty);
      pos.avgPrice =
        existingQty === 0
          ? f.price
          : (pos.avgPrice * existingQty + f.price * qty) / (existingQty + qty);
      pos.qty += signed;
    } else {
      const closing = Math.min(Math.abs(signed), Math.abs(pos.qty));
      const direction = Math.sign(pos.qty);
      pos.realised += (f.price - pos.avgPrice) * closing * direction;

      const prevQty = pos.qty;
      pos.qty += signed;

      if (pos.qty === 0) {
        pos.avgPrice = 0;
      } else if (Math.sign(pos.qty) !== Math.sign(prevQty)) {
        pos.avgPrice = f.price;
      }
    }

    positions.set(f.symbol, pos);
  }

  return positions;
}

export function dayPnl(fills: Fill[], ltp: Record<string, number>) {
  const positions = buildPositions(fills);

  let realised = 0;
  let unrealised = 0;
  let charges = 0;
  const seenOrders = new Set<string>();

  for (const p of positions.values()) {
    realised += p.realised;
    if (p.qty !== 0) {
      const marketPrice = ltp[p.symbol];
      if (marketPrice === undefined || !Number.isFinite(marketPrice)) {
        throw new Error(`Missing or invalid LTP for open position: ${p.symbol}`);
      }
      unrealised += (marketPrice - p.avgPrice) * p.qty;
    }
  }

  for (const f of fills) {
    const orderKey = f.orderId ?? f.id;
    if (!seenOrders.has(orderKey)) {
      seenOrders.add(orderKey);
      charges += BROKERAGE_PER_ORDER;
    }

    if (f.side === 'SELL') {
      const turnover = f.price * f.lots * LOT_SIZE;
      charges += turnover * STT_RATE;
    }
  }

  const rRealised = round2(realised);
  const rUnrealised = round2(unrealised);
  const rCharges = round2(charges);
  const rTotal = round2(rRealised + rUnrealised - rCharges);

  return {
    realised: rRealised,
    unrealised: rUnrealised,
    charges: rCharges,
    total: rTotal,
  };
}
```

---

## 8. AI Usage Disclosure

- **Was AI used?** Yes, an AI coding assistant was used to accelerate the line-by-line audit, structure the numerical examples, and draft the Jest test suite.
- **Useful prompts:** Asking the AI to trace edge cases such as short-to-long reversals, partial fills, and missing LTP values on closed positions (`NaN * 0`).
- **One mistake AI initially missed:** In the first pass, the AI focused on the `avgPrice` and `LOT_SIZE` bugs but missed that `NaN * 0` still evaluates to `NaN` in JavaScript when `p.qty === 0` and `ltp[p.symbol]` is `undefined`.
- **How it was independently verified:** Verified by manually tracing `(undefined - 0) * 0` in Node.js/TypeScript, which confirmed `NaN` propagation across the entire `dayPnl` output.
- **How the final implementation was corrected:** Added an explicit `if (p.qty !== 0)` guard before looking up `ltp[p.symbol]`, and added input validation and 2-decimal rounding.

---

## 9. Final Conclusion

The original AI-generated code is unsafe for production trading use. Its combination of halved entry prices, inverted short P&L signs, stale reversal prices, and 75× understated STT can easily make a heavily losing trading day appear profitable. Adopting the corrected implementation and running the provided Jest test suite ensures accurate, auditable P&L reporting.
