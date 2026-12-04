import {
  analyzeExpiryPayoff,
  blackScholesPrice,
  calculateImpliedVolatility,
  calculateLegGreeks,
  calculateNetGreeks,
  calculateTimeToExpiry,
  type StrategyLegInput,
} from '../index.js';

describe('@optionlens/engine', () => {
  describe('Iron Condor payoff', () => {
    // Buy 23800 PE @ 95, Sell 24000 PE @ 180, Sell 24400 CE @ 105, Buy 24600 CE @ 45
    // Net credit = (180 - 95) + (105 - 45) = 85 + 60 = 145 per unit
    // Lot size = 75, 1 lot each -> Max Profit = 145 * 75 = 10875
    // Wing width = 200 -> Max Loss = (200 - 145) * 75 = 55 * 75 = 4125
    // Lower BE = 24000 - 145 = 23855
    // Upper BE = 24400 + 145 = 24545
    const ironCondorLegs: StrategyLegInput[] = [
      { action: 'BUY', optionType: 'PE', strike: 23800, lots: 1, premium: 95 },
      { action: 'SELL', optionType: 'PE', strike: 24000, lots: 1, premium: 180 },
      { action: 'SELL', optionType: 'CE', strike: 24400, lots: 1, premium: 105 },
      { action: 'BUY', optionType: 'CE', strike: 24600, lots: 1, premium: 45 },
    ];
    const lotSize = 75;

    it('calculates exact Iron Condor maximum profit', () => {
      const res = analyzeExpiryPayoff(ironCondorLegs, lotSize);
      expect(res.maxProfit).toBe(10875);
    });

    it('calculates exact Iron Condor maximum loss', () => {
      const res = analyzeExpiryPayoff(ironCondorLegs, lotSize);
      expect(res.maxLoss).toBe(-4125);
    });

    it('calculates both Iron Condor breakevens exactly', () => {
      const res = analyzeExpiryPayoff(ironCondorLegs, lotSize);
      expect(res.breakevens).toEqual([23855, 24545]);
    });
  });

  describe('Short Straddle payoff', () => {
    it('shows Unlimited loss for Short Straddle', () => {
      const shortStraddle: StrategyLegInput[] = [
        { action: 'SELL', optionType: 'CE', strike: 24200, lots: 1, premium: 195 },
        { action: 'SELL', optionType: 'PE', strike: 24200, lots: 1, premium: 255 },
      ];
      const res = analyzeExpiryPayoff(shortStraddle, 75);
      expect(res.maxLoss).toBe('Unlimited');
      expect(res.maxProfit).toBe(450 * 75);
      expect(res.breakevens).toEqual([23750, 24650]);
    });
  });

  describe('Black-Scholes & IV Solver', () => {
    it('recovers a known volatility via IV solver', () => {
      const spot = 24200;
      const strike = 24200;
      const timeToExpiry = 28 / 365;
      const riskFreeRate = 0.065;
      const trueVol = 0.185;

      const price = blackScholesPrice({
        spot,
        strike,
        timeToExpiry,
        riskFreeRate,
        volatility: trueVol,
        optionType: 'CE',
      });

      const ivRes = calculateImpliedVolatility({
        marketPrice: price,
        spot,
        strike,
        timeToExpiry,
        riskFreeRate,
        optionType: 'CE',
      });

      expect(ivRes.converged).toBe(true);
      expect(ivRes.iv).not.toBeNull();
      expect(ivRes.iv!).toBeCloseTo(trueVol, 5);
    });

    it('satisfies put-call parity: C - P = S - K * exp(-r * T)', () => {
      const spot = 24200;
      const strike = 24000;
      const timeToExpiry = 30 / 365;
      const riskFreeRate = 0.065;
      const volatility = 0.2;

      const call = blackScholesPrice({
        spot,
        strike,
        timeToExpiry,
        riskFreeRate,
        volatility,
        optionType: 'CE',
      });
      const put = blackScholesPrice({
        spot,
        strike,
        timeToExpiry,
        riskFreeRate,
        volatility,
        optionType: 'PE',
      });

      const lhs = call - put;
      const rhs = spot - strike * Math.exp(-riskFreeRate * timeToExpiry);
      expect(lhs).toBeCloseTo(rhs, 6);
    });
  });

  describe('Edge cases', () => {
    it('rejects expired options in calculateTimeToExpiry', () => {
      expect(() =>
        calculateTimeToExpiry('2026-12-31T10:00:00Z', '2026-12-31'),
      ).toThrow();
      expect(() =>
        calculateTimeToExpiry('2027-01-01T00:00:00Z', '2026-12-31'),
      ).toThrow();
    });

    it('handles invalid option prices and prices below intrinsic in IV solver', () => {
      const negRes = calculateImpliedVolatility({
        marketPrice: -10,
        spot: 24200,
        strike: 24000,
        timeToExpiry: 10 / 365,
        optionType: 'CE',
      });
      expect(negRes.converged).toBe(false);
      expect(negRes.iv).toBeNull();

      const belowIntrinsic = calculateImpliedVolatility({
        marketPrice: 50,
        spot: 24200,
        strike: 24000,
        timeToExpiry: 10 / 365,
        optionType: 'CE',
      });
      expect(belowIntrinsic.converged).toBe(false);
      expect(belowIntrinsic.iv).toBeNull();
    });

    it('applies BUY/SELL direction and multiple lots to Greeks', () => {
      const buyGreeks = calculateLegGreeks({
        spot: 24200,
        strike: 24200,
        timeToExpiry: 20 / 365,
        volatility: 0.2,
        optionType: 'CE',
        action: 'BUY',
        lots: 2,
        lotSize: 75,
      });
      const sellGreeks = calculateLegGreeks({
        spot: 24200,
        strike: 24200,
        timeToExpiry: 20 / 365,
        volatility: 0.2,
        optionType: 'CE',
        action: 'SELL',
        lots: 2,
        lotSize: 75,
      });

      const net = calculateNetGreeks([buyGreeks, sellGreeks]);
      expect(net.delta).toBeCloseTo(0, 8);
      expect(net.gamma).toBeCloseTo(0, 8);
      expect(net.theta).toBeCloseTo(0, 8);
      expect(net.vega).toBeCloseTo(0, 8);
    });

    it('handles strategy with no breakeven', () => {
      // Buy 24000 CE for 50000 (never profitable? No, CE has unlimited upside).
      // Sell 24000 PE for 100 and Buy 24000 PE for 120 -> always <= -20 * lotSize
      const alwaysLoss: StrategyLegInput[] = [
        { action: 'BUY', optionType: 'PE', strike: 24000, lots: 1, premium: 120 },
        { action: 'SELL', optionType: 'PE', strike: 24000, lots: 1, premium: 100 },
      ];
      const res = analyzeExpiryPayoff(alwaysLoss, 75);
      expect(res.maxProfit).toBe(-1500);
      expect(res.maxLoss).toBe(-1500);
      expect(res.breakevens).toEqual([]);
    });
  });
});
