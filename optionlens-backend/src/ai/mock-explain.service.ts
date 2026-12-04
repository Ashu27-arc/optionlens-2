import { Injectable } from '@nestjs/common';
import type {
  ExplainService,
  StrategyExplainContext,
} from './explain-service.interface.js';

@Injectable()
export class MockExplainService implements ExplainService {
  readonly providerName = 'mock';

  async explain(ctx: StrategyExplainContext): Promise<string> {
    const maxProfitStr =
      ctx.maxProfit === 'Unlimited'
        ? 'Unlimited'
        : `₹${ctx.maxProfit.toLocaleString('en-IN')}`;
    const maxLossStr =
      ctx.maxLoss === 'Unlimited'
        ? 'Unlimited'
        : `₹${ctx.maxLoss.toLocaleString('en-IN')}`;
    const beStr =
      ctx.breakevens.length > 0 ? ctx.breakevens.join(', ') : 'None';

    const buyCount = ctx.legs.filter((l) => l.action === 'BUY').length;
    const sellCount = ctx.legs.filter((l) => l.action === 'SELL').length;

    const deltaView =
      ctx.netGreeks.delta > 5
        ? 'net bullish (positive Delta)'
        : ctx.netGreeks.delta < -5
          ? 'net bearish (negative Delta)'
          : 'relatively delta-neutral';

    const thetaView =
      ctx.netGreeks.theta >= 0
        ? `benefits from time decay (+₹${ctx.netGreeks.theta.toFixed(2)} per calendar day)`
        : `loses value from time decay (₹${ctx.netGreeks.theta.toFixed(2)} per calendar day)`;

    const vegaView =
      ctx.netGreeks.vega >= 0
        ? `benefits from rising implied volatility (+₹${ctx.netGreeks.vega.toFixed(2)} per 1% IV increase)`
        : `benefits from falling implied volatility (₹${ctx.netGreeks.vega.toFixed(2)} per 1% IV increase)`;

    return [
      `Strategy Overview: "${ctx.strategyName}" on ${ctx.underlying} (Spot: ${ctx.spotPrice}, Expiry: ${ctx.expiry}) with ${buyCount} BUY leg(s) and ${sellCount} SELL leg(s).`,
      `Market Expectation: The position is ${deltaView} (Net Delta: ${ctx.netGreeks.delta.toFixed(2)}). Breakeven point(s): ${beStr}.`,
      `Risk & Reward: Maximum profit is ${maxProfitStr}, while worst-case maximum loss is ${maxLossStr}.`,
      `Time Decay (Theta): The strategy ${thetaView}.`,
      `Volatility Impact (Vega): The strategy ${vegaView}.`,
      `Disclaimer: This is a quantitative summary of your supplied strategy parameters, not investment advice.`,
    ].join('\n\n');
  }
}
