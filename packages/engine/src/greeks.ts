import {
  computeD1D2,
  DEFAULT_RISK_FREE_RATE,
  normCdf,
  normPdf,
  validateBlackScholesInput,
} from './black-scholes.js';
import type { GreeksInput, GreeksResult } from './types.js';

/**
 * Calculates Black-Scholes Greeks for a single option leg.
 *
 * Units & Conventions:
 * - Delta: Price change per 1-point move in spot, scaled by direction * lots * lotSize.
 * - Gamma: Delta change per 1-point move in spot, scaled by direction * lots * lotSize.
 * - Theta: Expressed per calendar day (annual Theta / 365), scaled by direction * lots * lotSize.
 * - Vega: Expressed per 1 IV percentage point (annual Vega / 100), scaled by direction * lots * lotSize.
 */
export function calculateLegGreeks(input: GreeksInput): GreeksResult {
  validateBlackScholesInput(input);

  const r = input.riskFreeRate ?? DEFAULT_RISK_FREE_RATE;
  const {
    spot,
    strike,
    timeToExpiry,
    volatility,
    optionType,
    action,
    lots = 1,
    lotSize = 1,
  } = input;

  const { d1, d2 } = computeD1D2(spot, strike, timeToExpiry, r, volatility);
  const sqrtT = Math.sqrt(timeToExpiry);
  const pdfD1 = normPdf(d1);
  const discount = Math.exp(-r * timeToExpiry);

  const rawDelta = optionType === 'CE' ? normCdf(d1) : normCdf(d1) - 1;
  const rawGamma = pdfD1 / (spot * volatility * sqrtT);

  const commonThetaTerm = -(spot * pdfD1 * volatility) / (2 * sqrtT);
  const annualTheta =
    optionType === 'CE'
      ? commonThetaTerm - r * strike * discount * normCdf(d2)
      : commonThetaTerm + r * strike * discount * normCdf(-d2);
  const rawThetaPerDay = annualTheta / 365;

  const rawVegaPerPct = (spot * pdfD1 * sqrtT) / 100;

  const sign = action === 'BUY' ? 1 : -1;
  const multiplier = sign * lots * lotSize;

  return {
    delta: rawDelta * multiplier,
    gamma: rawGamma * multiplier,
    theta: rawThetaPerDay * multiplier,
    vega: rawVegaPerPct * multiplier,
  };
}

/**
 * Sums signed leg Greeks to produce net strategy Greeks.
 */
export function calculateNetGreeks(legGreeks: GreeksResult[]): GreeksResult {
  return legGreeks.reduce<GreeksResult>(
    (acc, g) => ({
      delta: acc.delta + g.delta,
      gamma: acc.gamma + g.gamma,
      theta: acc.theta + g.theta,
      vega: acc.vega + g.vega,
    }),
    { delta: 0, gamma: 0, theta: 0, vega: 0 },
  );
}
