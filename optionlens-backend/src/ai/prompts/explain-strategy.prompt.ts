import type { StrategyExplainContext } from '../explain-service.interface.js';

export const EXPLAIN_STRATEGY_SYSTEM_PROMPT = `You are a quantitative options analyst explaining an Indian index options strategy.
Rules:
1. Use ONLY the supplied strategy numbers. Never invent or extrapolate profit/loss figures.
2. Correctly distinguish BUY (long) and SELL (short) leg directions.
3. Explain: (a) Market expectation, (b) Worst-case scenario, (c) Time decay (Theta) impact, (d) Volatility (Vega) impact.
4. Handle missing values (such as N/A IV) safely.
5. Never provide investment advice or buy/sell recommendations.`;

export function buildExplainUserPrompt(ctx: StrategyExplainContext): string {
  const legsText = ctx.legs
    .map(
      (l, i) =>
        `Leg ${i + 1}: ${l.action} ${l.lots} lot(s) ${l.strike} ${l.optionType} @ ₹${l.premium} (IV: ${
          l.iv !== null ? `${(l.iv * 100).toFixed(2)}%` : 'N/A'
        })`,
    )
    .join('\n');

  return `Strategy: ${ctx.strategyName} (${ctx.underlying})
Spot Price: ${ctx.spotPrice}
Expiry: ${ctx.expiry}
Max Profit: ${ctx.maxProfit === 'Unlimited' ? 'Unlimited' : `₹${ctx.maxProfit}`}
Max Loss: ${ctx.maxLoss === 'Unlimited' ? 'Unlimited' : `₹${ctx.maxLoss}`}
Breakeven(s): ${ctx.breakevens.length > 0 ? ctx.breakevens.join(', ') : 'None'}
Net Greeks: Delta=${ctx.netGreeks.delta.toFixed(2)}, Gamma=${ctx.netGreeks.gamma.toFixed(4)}, Theta=${ctx.netGreeks.theta.toFixed(2)}/day, Vega=${ctx.netGreeks.vega.toFixed(2)}/1% IV
Legs:
${legsText}`;
}
