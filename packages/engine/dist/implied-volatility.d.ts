import type { ImpliedVolatilityInput, ImpliedVolatilityResult } from './types.js';
/**
 * Solves for Implied Volatility using Newton-Raphson with Bisection fallback.
 * Never throws; returns converged=false and iv=null when IV cannot be computed.
 */
export declare function calculateImpliedVolatility(input: ImpliedVolatilityInput): ImpliedVolatilityResult;
