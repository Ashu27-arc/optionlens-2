export interface StrategyExplainContext {
  strategyName: string;
  underlying: string;
  spotPrice: number;
  expiry: string;
  maxProfit: number | 'Unlimited';
  maxLoss: number | 'Unlimited';
  breakevens: number[];
  netGreeks: {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
  };
  legs: {
    action: 'BUY' | 'SELL';
    optionType: 'CE' | 'PE';
    strike: number;
    lots: number;
    premium: number;
    iv: number | null;
  }[];
}

export interface ExplainService {
  readonly providerName: string;
  explain(context: StrategyExplainContext): Promise<string>;
}

export const EXPLAIN_SERVICE = Symbol('EXPLAIN_SERVICE');
