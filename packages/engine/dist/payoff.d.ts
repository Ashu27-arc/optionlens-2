import type { ExpiryPayoffAnalysis, PayoffCurvePoint, StrategyLegInput } from './types.js';
/**
 * Calculates exact expiry P&L for a single leg at a given underlying spot price.
 */
export declare function legExpiryPnl(leg: StrategyLegInput, spot: number, lotSize: number): number;
/**
 * Calculates exact strategy P&L at expiry for a given spot price.
 */
export declare function strategyExpiryPnl(legs: StrategyLegInput[], spot: number, lotSize: number): number;
/**
 * Analyzes expiry payoff using exact piecewise-linear breakpoints (0 and all strikes).
 * Never approximates maxProfit, maxLoss, or breakevens from a sampled grid.
 */
export declare function analyzeExpiryPayoff(legs: StrategyLegInput[], lotSize: number): ExpiryPayoffAnalysis;
/**
 * Generates both Expiry Payoff and Today's Theoretical P&L curves across a spot range.
 */
export declare function generatePayoffCurve(params: {
    legs: StrategyLegInput[];
    lotSize: number;
    spotPrice: number;
    timeToExpiry: number;
    riskFreeRate?: number;
    legVolatilities: (number | null)[];
    minSpot?: number;
    maxSpot?: number;
    steps?: number;
}): PayoffCurvePoint[];
