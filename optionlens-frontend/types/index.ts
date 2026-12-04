export type TradeAction = 'BUY' | 'SELL';
export type OptionType = 'CE' | 'PE';

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt?: string;
}

export interface OptionChainRow {
  symbol: string;
  expiry: string;
  strike: number;
  type: OptionType;
  ltp: number;
  bid: number;
  ask: number;
  oi: number;
}

export interface OptionChainSnapshot {
  _id: string;
  userId: string;
  symbol: string;
  expiry: string;
  spotPrice: number;
  lotSize: number;
  snapshotTime: string;
  rows?: OptionChainRow[];
  createdAt?: string;
}

export interface StrategyLeg {
  id?: string;
  action: TradeAction;
  optionType: OptionType;
  strike: number;
  lots: number;
  premium: number;
}

export interface Strategy {
  id: string;
  userId: string;
  name: string;
  underlying: string;
  expiry: string;
  spotPrice: number;
  lotSize: number;
  snapshotId?: string | null;
  legs: StrategyLeg[];
  createdAt: string;
}

export interface Greeks {
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
}

export interface LegResult extends StrategyLeg {
  iv: number | null;
  ivConverged: boolean;
  ivReason?: string | null;
  greeks: Greeks;
}

export interface PayoffCurvePoint {
  spot: number;
  expiryPnl: number;
  todayPnl: number;
}

export interface AnalysisResult {
  _id?: string;
  strategyId: string;
  spotPrice: number;
  riskFreeRate: number;
  maxProfit: number | 'Unlimited';
  maxLoss: number | 'Unlimited';
  breakevens: number[];
  netGreeks: Greeks;
  legResults: LegResult[];
  payoffCurve: PayoffCurvePoint[];
  strategy: Strategy;
  timeToExpiry?: number;
}
