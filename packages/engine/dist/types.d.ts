export type OptionType = 'CE' | 'PE';
export type TradeAction = 'BUY' | 'SELL';
export interface BlackScholesInput {
    spot: number;
    strike: number;
    timeToExpiry: number;
    riskFreeRate?: number;
    volatility: number;
    optionType: OptionType;
}
export interface GreeksResult {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
}
export interface ImpliedVolatilityInput {
    marketPrice: number;
    spot: number;
    strike: number;
    timeToExpiry: number;
    riskFreeRate?: number;
    optionType: OptionType;
    tolerance?: number;
    maxIterations?: number;
}
export interface ImpliedVolatilityResult {
    iv: number | null;
    converged: boolean;
    iterations: number;
    reason?: string;
}
export interface GreeksInput extends BlackScholesInput {
    action: TradeAction;
    lots?: number;
    lotSize?: number;
}
export interface StrategyLegInput {
    action: TradeAction;
    optionType: OptionType;
    strike: number;
    lots: number;
    premium: number;
}
export interface ExpiryPayoffAnalysis {
    maxProfit: number | 'Unlimited';
    maxLoss: number | 'Unlimited';
    breakevens: number[];
}
export interface PayoffCurvePoint {
    spot: number;
    expiryPnl: number;
    todayPnl: number;
}
