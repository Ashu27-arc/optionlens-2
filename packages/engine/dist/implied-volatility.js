import { blackScholesPrice, computeD1D2, DEFAULT_RISK_FREE_RATE, normPdf, } from './black-scholes.js';
const MIN_VOL = 1e-5;
const MAX_VOL = 5.0;
/**
 * Solves for Implied Volatility using Newton-Raphson with Bisection fallback.
 * Never throws; returns converged=false and iv=null when IV cannot be computed.
 */
export function calculateImpliedVolatility(input) {
    const { marketPrice, spot, strike, timeToExpiry, riskFreeRate = DEFAULT_RISK_FREE_RATE, optionType, tolerance = 1e-6, maxIterations = 100, } = input;
    if (!Number.isFinite(marketPrice) ||
        marketPrice <= 0 ||
        !Number.isFinite(spot) ||
        spot <= 0 ||
        !Number.isFinite(strike) ||
        strike <= 0 ||
        !Number.isFinite(timeToExpiry) ||
        timeToExpiry <= 0) {
        return {
            iv: null,
            converged: false,
            iterations: 0,
            reason: 'Invalid inputs for IV calculation',
        };
    }
    const discount = Math.exp(-riskFreeRate * timeToExpiry);
    const intrinsic = optionType === 'CE'
        ? Math.max(0, spot - strike * discount)
        : Math.max(0, strike * discount - spot);
    if (marketPrice < intrinsic - 1e-8) {
        return {
            iv: null,
            converged: false,
            iterations: 0,
            reason: 'Market price is below discounted intrinsic value',
        };
    }
    let low = MIN_VOL;
    let high = MAX_VOL;
    let sigma = 0.2;
    for (let iter = 1; iter <= maxIterations; iter++) {
        const price = blackScholesPrice({
            spot,
            strike,
            timeToExpiry,
            riskFreeRate,
            volatility: sigma,
            optionType,
        });
        const diff = price - marketPrice;
        if (Math.abs(diff) < tolerance) {
            return { iv: sigma, converged: true, iterations: iter };
        }
        if (diff < 0) {
            low = Math.max(low, sigma);
        }
        else {
            high = Math.min(high, sigma);
        }
        const { d1 } = computeD1D2(spot, strike, timeToExpiry, riskFreeRate, sigma);
        const vega = spot * normPdf(d1) * Math.sqrt(timeToExpiry);
        let nextSigma = vega > 1e-8 ? sigma - diff / vega : (low + high) / 2;
        if (nextSigma <= low || nextSigma >= high || !Number.isFinite(nextSigma)) {
            nextSigma = (low + high) / 2;
        }
        sigma = nextSigma;
    }
    return {
        iv: null,
        converged: false,
        iterations: maxIterations,
        reason: 'IV solver did not converge within maximum iterations',
    };
}
