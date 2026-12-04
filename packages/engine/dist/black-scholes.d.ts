import type { BlackScholesInput } from './types.js';
export declare const DEFAULT_RISK_FREE_RATE = 0.065;
/**
 * Standard normal probability density function (PDF).
 */
export declare function normPdf(x: number): number;
/**
 * Standard normal cumulative distribution function (CDF)
 * using Abramowitz & Stegun approximation (error < 7.5e-8).
 */
export declare function normCdf(x: number): number;
export declare function validateBlackScholesInput(input: BlackScholesInput): void;
export declare function computeD1D2(spot: number, strike: number, timeToExpiry: number, riskFreeRate: number, volatility: number): {
    d1: number;
    d2: number;
};
/**
 * Calculates European option price using the Black-Scholes model (no dividends).
 */
export declare function blackScholesPrice(input: BlackScholesInput): number;
