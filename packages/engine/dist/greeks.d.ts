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
export declare function calculateLegGreeks(input: GreeksInput): GreeksResult;
/**
 * Sums signed leg Greeks to produce net strategy Greeks.
 */
export declare function calculateNetGreeks(legGreeks: GreeksResult[]): GreeksResult;
