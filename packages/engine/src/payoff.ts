import { blackScholesPrice, DEFAULT_RISK_FREE_RATE } from './black-scholes.js';
import type {
  ExpiryPayoffAnalysis,
  PayoffCurvePoint,
  StrategyLegInput,
} from './types.js';

const EPSILON = 1e-9;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculates exact expiry P&L for a single leg at a given underlying spot price.
 */
export function legExpiryPnl(
  leg: StrategyLegInput,
  spot: number,
  lotSize: number,
): number {
  const intrinsic =
    leg.optionType === 'CE'
      ? Math.max(0, spot - leg.strike)
      : Math.max(0, leg.strike - spot);

  const unitPnl =
    leg.action === 'BUY' ? intrinsic - leg.premium : leg.premium - intrinsic;

  return unitPnl * leg.lots * lotSize;
}

/**
 * Calculates exact strategy P&L at expiry for a given spot price.
 */
export function strategyExpiryPnl(
  legs: StrategyLegInput[],
  spot: number,
  lotSize: number,
): number {
  return legs.reduce((sum, leg) => sum + legExpiryPnl(leg, spot, lotSize), 0);
}

/**
 * Analyzes expiry payoff using exact piecewise-linear breakpoints (0 and all strikes).
 * Never approximates maxProfit, maxLoss, or breakevens from a sampled grid.
 */
export function analyzeExpiryPayoff(
  legs: StrategyLegInput[],
  lotSize: number,
): ExpiryPayoffAnalysis {
  if (legs.length === 0) {
    return { maxProfit: 0, maxLoss: 0, breakevens: [] };
  }

  const strikes = Array.from(new Set(legs.map((l) => l.strike))).sort(
    (a, b) => a - b,
  );
  const breakpoints = [0, ...strikes];
  const pnls = breakpoints.map((s) => strategyExpiryPnl(legs, s, lotSize));

  // Right-tail slope for S > maxStrike (all CE legs are in-the-money)
  const rightTailSlope = legs.reduce((slope, leg) => {
    if (leg.optionType !== 'CE') return slope;
    const sign = leg.action === 'BUY' ? 1 : -1;
    return slope + sign * leg.lots * lotSize;
  }, 0);

  let maxProfit: number | 'Unlimited' = Math.max(...pnls);
  let maxLoss: number | 'Unlimited' = Math.min(...pnls);

  if (rightTailSlope > EPSILON) {
    maxProfit = 'Unlimited';
  } else if (rightTailSlope < -EPSILON) {
    maxLoss = 'Unlimited';
  }

  const breakevens: number[] = [];

  for (let i = 0; i < breakpoints.length - 1; i++) {
    const x1 = breakpoints[i];
    const y1 = pnls[i];
    const x2 = breakpoints[i + 1];
    const y2 = pnls[i + 1];

    if (Math.abs(y1) < EPSILON) {
      breakevens.push(round2(x1));
    } else if ((y1 < 0 && y2 > 0) || (y1 > 0 && y2 < 0)) {
      const be = x1 - (y1 * (x2 - x1)) / (y2 - y1);
      breakevens.push(round2(be));
    }
  }

  const lastX = breakpoints[breakpoints.length - 1];
  const lastY = pnls[pnls.length - 1];

  if (Math.abs(lastY) < EPSILON) {
    breakevens.push(round2(lastX));
  } else if (
    Math.abs(rightTailSlope) > EPSILON &&
    ((lastY < 0 && rightTailSlope > 0) || (lastY > 0 && rightTailSlope < 0))
  ) {
    const be = lastX - lastY / rightTailSlope;
    breakevens.push(round2(be));
  }

  const uniqueBreakevens = Array.from(new Set(breakevens)).sort(
    (a, b) => a - b,
  );

  return {
    maxProfit: maxProfit === 'Unlimited' ? 'Unlimited' : round2(maxProfit),
    maxLoss: maxLoss === 'Unlimited' ? 'Unlimited' : round2(maxLoss),
    breakevens: uniqueBreakevens,
  };
}

/**
 * Generates both Expiry Payoff and Today's Theoretical P&L curves across a spot range.
 */
export function generatePayoffCurve(params: {
  legs: StrategyLegInput[];
  lotSize: number;
  spotPrice: number;
  timeToExpiry: number;
  riskFreeRate?: number;
  legVolatilities: (number | null)[];
  minSpot?: number;
  maxSpot?: number;
  steps?: number;
}): PayoffCurvePoint[] {
  const {
    legs,
    lotSize,
    spotPrice,
    timeToExpiry,
    riskFreeRate = DEFAULT_RISK_FREE_RATE,
    legVolatilities,
    minSpot = spotPrice * 0.85,
    maxSpot = spotPrice * 1.15,
    steps = 60,
  } = params;

  const curve: PayoffCurvePoint[] = [];
  const stepSize = (maxSpot - minSpot) / steps;

  for (let i = 0; i <= steps; i++) {
    const s = minSpot + i * stepSize;
    const expiryPnl = strategyExpiryPnl(legs, s, lotSize);

    let todayPnl = 0;
    for (let j = 0; j < legs.length; j++) {
      const leg = legs[j];
      const iv = legVolatilities[j] ?? 0.2;
      const theoPrice = blackScholesPrice({
        spot: s,
        strike: leg.strike,
        timeToExpiry,
        riskFreeRate,
        volatility: iv,
        optionType: leg.optionType,
      });
      const unitPnl =
        leg.action === 'BUY'
          ? theoPrice - leg.premium
          : leg.premium - theoPrice;
      todayPnl += unitPnl * leg.lots * lotSize;
    }

    curve.push({
      spot: round2(s),
      expiryPnl: round2(expiryPnl),
      todayPnl: round2(todayPnl),
    });
  }

  return curve;
}
