import type { BlackScholesInput } from './types.js';

export const DEFAULT_RISK_FREE_RATE = 0.065;

/**
 * Standard normal probability density function (PDF).
 */
export function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/**
 * Standard normal cumulative distribution function (CDF)
 * using Abramowitz & Stegun approximation (error < 7.5e-8).
 */
export function normCdf(x: number): number {
  if (x === 0) return 0.5;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);

  const p = 0.2316419;
  const b1 = 0.31938153;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;

  const t = 1 / (1 + p * absX);
  const poly =
    ((((b5 * t + b4) * t + b3) * t + b2) * t + b1) * t;
  const cdf = 1 - normPdf(absX) * poly;

  return sign === 1 ? cdf : 1 - cdf;
}

export function validateBlackScholesInput(input: BlackScholesInput): void {
  const { spot, strike, timeToExpiry, volatility, optionType } = input;
  if (!Number.isFinite(spot) || spot <= 0) {
    throw new Error(`Invalid spot price: ${spot}`);
  }
  if (!Number.isFinite(strike) || strike <= 0) {
    throw new Error(`Invalid strike price: ${strike}`);
  }
  if (!Number.isFinite(timeToExpiry) || timeToExpiry <= 0) {
    throw new Error(`Invalid timeToExpiry: ${timeToExpiry}`);
  }
  if (!Number.isFinite(volatility) || volatility <= 0) {
    throw new Error(`Invalid volatility: ${volatility}`);
  }
  if (optionType !== 'CE' && optionType !== 'PE') {
    throw new Error(`Invalid optionType: ${String(optionType)}`);
  }
}

export function computeD1D2(
  spot: number,
  strike: number,
  timeToExpiry: number,
  riskFreeRate: number,
  volatility: number,
): { d1: number; d2: number } {
  const sqrtT = Math.sqrt(timeToExpiry);
  const d1 =
    (Math.log(spot / strike) +
      (riskFreeRate + 0.5 * volatility * volatility) * timeToExpiry) /
    (volatility * sqrtT);
  const d2 = d1 - volatility * sqrtT;
  return { d1, d2 };
}

/**
 * Calculates European option price using the Black-Scholes model (no dividends).
 */
export function blackScholesPrice(input: BlackScholesInput): number {
  validateBlackScholesInput(input);
  const r = input.riskFreeRate ?? DEFAULT_RISK_FREE_RATE;
  const { spot, strike, timeToExpiry, volatility, optionType } = input;

  const { d1, d2 } = computeD1D2(spot, strike, timeToExpiry, r, volatility);
  const discount = Math.exp(-r * timeToExpiry);

  if (optionType === 'CE') {
    return spot * normCdf(d1) - strike * discount * normCdf(d2);
  }
  return strike * discount * normCdf(-d2) - spot * normCdf(-d1);
}
