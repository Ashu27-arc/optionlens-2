# OptionLens – Written Answers (Part C)

## Question 1: System Design

**Word Count:** ~205 words

I would compute option Greeks **once per strike** on the backend, not per user. For NIFTY and BANKNIFTY (~400 strikes total), Black-Scholes Greeks depend only on market inputs (spot, strike, IV, time to expiry, risk-free rate), which are identical for all 2,000 users. Computing them once per second is ~400 calculations/sec, whereas computing per user would wastefully repeat the same math thousands of times.

**Architecture Flow:**
1. **Market Data Ingestor:** Subscribes to the broker/exchange feed every second, normalizes the option chain, and writes it to **Redis**.
2. **Greeks Worker:** Computes Delta, Gamma, Theta, Vega, and IV once per strike when a tick arrives, caching the enriched chain in Redis.
3. **Strategy Engine / Push Gateway:** Uses **WebSockets** (over SSE or polling) because 2,000 concurrent users need low-latency, bidirectional updates—users can subscribe only to the specific strikes/expiries in their open strategy, reducing bandwidth.
4. **Client/Server Aggregation:** The server (or lightweight client) multiplies each user's leg quantities (`lots * lotSize * sign`) by the cached per-strike Greeks.

**Resilience:**
- **Stale Data:** Attach a `timestamp` to every tick; if data is older than 3–5 seconds, display a "Delayed/Stale" badge in the UI.
- **Reconnects:** Use exponential backoff with jitter on WebSocket disconnects and send a full snapshot upon reconnection.
- **Server Load:** Deduplicate identical strike updates and throttle UI renders (e.g., `requestAnimationFrame`).

---

## Question 2: Problem Solving – Delta Mismatch

**Word Count:** ~210 words

A 20% net delta mismatch on an iron condor usually stems from input or convention differences rather than a broken Black-Scholes formula. Key suspects include:
- **Position Sign & Lot Size:** Inverting `BUY` (+1) vs. `SELL` (-1) signs, or forgetting to multiply by `lotSize` (e.g., 75 for NIFTY).
- **Spot vs. Futures Price:** OptionLens might use the index spot price while the broker uses the synthetic/futures price.
- **Implied Volatility (IV):** Different IVs per strike (e.g., stale LTP vs. mid-price IV, or using a flat IV).
- **Time to Expiry ($T$) & Risk-Free Rate ($r$):** Calendar days vs. trading days, intraday time decay, or differing $r$ (e.g., 0% vs. 6.5%).
- **Contract / Option Type:** Mismatched expiry dates or swapping `CE` and `PE`.

**Step-by-Step Investigation:**
1. **Compare Individual Legs:** Don't debug the net delta first. Inspect each of the 4 legs (short put, long put, short call, long call) side-by-side against the broker's platform to isolate which leg(s) diverge.
2. **Verify Units & Signs:** Confirm whether the broker displays *per-unit* delta (e.g., `0.25`) or *position* delta (`0.25 * lots * lotSize`), and check `BUY`/`SELL` signs.
3. **Sync Timestamps & Inputs:** Capture a simultaneous snapshot of Spot, IV, and $T$ from both platforms. Plug the broker's exact inputs into OptionLens's formula to confirm whether the discrepancy is an input mismatch or a formula bug.

---

## Question 3: Prompt Engineering – Explain This Strategy

**Word Count:** ~225 words

**Exact System/User Prompt:**
> You are an options trading educator for beginners. Explain the following options strategy using **only** the JSON data provided below.
>
> **Strict Rules:**
> - Use only the numbers in the input. Never invent premiums, Greeks, payoff values, or risk figures. If a metric is missing or `null`, state "Not provided."
> - Correctly interpret `BUY` (long) and `SELL` (short) legs.
> - Cover: (1) Strategy summary, (2) Max profit & max loss, (3) Breakeven(s), (4) Time decay (Theta) & volatility (Vega) impact.
> - Do not give investment advice, trade recommendations, or guaranteed-profit claims.
> - Keep the tone clear, objective, and structured with bullet points.
>
> **Strategy Data:** `{{STRATEGY_JSON}}`

**Hypothetical Bad AI Output:**
> *"This Bull Call Spread has a max profit of ₹12,500 and a 75% chance of winning. Since NIFTY is bullish, you should enter this trade today before expiry."*

**What is wrong:**
It invents a `₹12,500` max profit and `75%` win probability not present in the input, and gives direct financial advice ("you should enter this trade").

**Prompt / Validation Fix:**
Add an explicit negative constraint in the prompt: *"Never estimate probability of profit or suggest entering/exiting a trade."* Additionally, run a post-generation regex/number check in OptionLens to verify that every currency/percentage figure in the AI's response exists in `STRATEGY_JSON`.

---

## Question 4: Research – Volatility Smile / Skew

**Word Count:** ~215 words

**Researched Facts:**
In Black-Scholes theory, implied volatility (IV) is assumed constant across all strike prices for the same expiry. In reality, plotting IV against strike prices forms a **volatility smile** (higher IV for both OTM puts and calls) or, in equity index options like NIFTY and S&P 500, a **volatility skew** (a downward-sloping curve where OTM puts have significantly higher IV than ATM and OTM calls). This occurs because institutional investors heavily buy OTM puts to hedge against sudden market crashes ("tail risk"), driving up put prices and their implied volatilities.

Using a single flat IV across all strikes misprices OTM options—underpricing downside puts and distorting Greeks like Delta and Vega.

**Sources:**
- Cboe Global Markets – SKEW Index & Tail Risk: https://www.cboe.com/tradable_products/vix/skew/
- Options Industry Council (OIC) – Volatility Skew: https://www.optionseducation.org/advancedconcepts/volatility-skew

**OptionLens Implementation Recommendation:**
1. **Per-Strike IV:** OptionLens should compute and store IV independently for each strike from live market prices (preferring mid-price `(bid + ask) / 2` over stale LTP).
2. **Interpolation:** For illiquid strikes between liquid ones, use **cubic spline** or **piecewise linear interpolation** across strikes (or moneyness) to build a smooth IV curve.
3. **Missing/Unreliable Data:** If bid-ask spreads are too wide or volume is zero, fall back to the interpolated curve from neighboring liquid strikes and flag the quote as "Estimated."

---

## Question 5: Explain Risk to a Non-Expert

**Word Count:** ~120 words

Winning 80% of the time doesn't make a strategy safe—it just means the wins are frequent and small, while the 20% of losses can be massive. Think of it like picking up pennies in front of a steamroller: you win most days, until one sudden market crash or gap-up wipes out months of profits in a single morning.

When you sell a naked straddle, you collect a fixed upfront fee, so your maximum profit is capped. However, if the market shoots up sharply, your loss on the call side has **no upper limit**—it keeps growing as long as the market rises.

Before trading, it's important to understand the worst-case scenario and use strict risk management, like defined-risk spreads or hard stop-losses, rather than relying on win rate alone.

---

## Assignment Checklist

- [x] Clear headings for all 5 questions
- [x] Word counts included for each answer
- [x] Questions 1–4 within 100–250 words (~205, ~210, ~225, ~215 words)
- [x] Question 5 under 150 words (~120 words)
- [x] At least two credible, relevant source links in Question 4
- [x] Assumptions and hypothetical examples clearly labeled
- [x] No fabricated test results, implementations, or AI outputs
