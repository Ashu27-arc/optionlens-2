import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  analyzeExpiryPayoff,
  calculateImpliedVolatility,
  calculateLegGreeks,
  calculateNetGreeks,
  calculateTimeToExpiry,
  DEFAULT_RISK_FREE_RATE,
  generatePayoffCurve,
} from '@optionlens/engine';
import { StrategiesService } from '../strategies/strategies.service.js';
import {
  OptionChainSnapshot,
  OptionChainSnapshotDocument,
} from '../option-chain/schemas/option-chain-snapshot.schema.js';
import {
  ComputedResultSnapshot,
  ComputedResultSnapshotDocument,
} from './schemas/computed-result-snapshot.schema.js';

@Injectable()
export class ResultsService {
  constructor(
    private readonly strategiesService: StrategiesService,
    @InjectModel(OptionChainSnapshot.name)
    private readonly optionChainModel: Model<OptionChainSnapshotDocument>,
    @InjectModel(ComputedResultSnapshot.name)
    private readonly resultModel: Model<ComputedResultSnapshotDocument>,
  ) {}

  async analyzeStrategy(
    userId: string,
    strategyId: string,
    snapshotTimeOverride?: string,
  ) {
    const strategy = await this.strategiesService.findOne(userId, strategyId);

    let snapshotTime: Date = new Date();
    if (snapshotTimeOverride) {
      snapshotTime = new Date(snapshotTimeOverride);
    } else if (strategy.snapshotId) {
      const snap = await this.optionChainModel
        .findOne({ _id: strategy.snapshotId, userId })
        .lean();
      if (snap?.snapshotTime) {
        snapshotTime = new Date(snap.snapshotTime);
      }
    }

    let timeToExpiry: number;
    try {
      timeToExpiry = calculateTimeToExpiry(snapshotTime, strategy.expiry);
    } catch (err) {
      throw new BadRequestException(
        err instanceof Error ? err.message : 'Invalid time to expiry',
      );
    }

    const riskFreeRate = DEFAULT_RISK_FREE_RATE;
    const legVolatilities: (number | null)[] = [];
    const legGreeksList = [];
    const legResults: Record<string, unknown>[] = [];

    for (const leg of strategy.legs) {
      const ivResult = calculateImpliedVolatility({
        marketPrice: leg.premium,
        spot: strategy.spotPrice,
        strike: leg.strike,
        timeToExpiry,
        riskFreeRate,
        optionType: leg.optionType,
      });

      const effectiveVol = ivResult.iv ?? 0.2;
      legVolatilities.push(ivResult.iv);

      const greeks = calculateLegGreeks({
        spot: strategy.spotPrice,
        strike: leg.strike,
        timeToExpiry,
        riskFreeRate,
        volatility: effectiveVol,
        optionType: leg.optionType,
        action: leg.action,
        lots: leg.lots,
        lotSize: strategy.lotSize,
      });

      legGreeksList.push(greeks);
      legResults.push({
        id: leg.id,
        action: leg.action,
        optionType: leg.optionType,
        strike: leg.strike,
        lots: leg.lots,
        premium: leg.premium,
        iv: ivResult.iv,
        ivConverged: ivResult.converged,
        ivReason: ivResult.reason ?? null,
        greeks,
      });
    }

    const netGreeks = calculateNetGreeks(legGreeksList);
    const payoffAnalysis = analyzeExpiryPayoff(
      strategy.legs,
      strategy.lotSize,
    );
    const payoffCurve = generatePayoffCurve({
      legs: strategy.legs,
      lotSize: strategy.lotSize,
      spotPrice: strategy.spotPrice,
      timeToExpiry,
      riskFreeRate,
      legVolatilities,
    });

    const saved = await this.resultModel.create({
      userId,
      strategyId: strategy.id,
      spotPrice: strategy.spotPrice,
      riskFreeRate,
      maxProfit: payoffAnalysis.maxProfit,
      maxLoss: payoffAnalysis.maxLoss,
      breakevens: payoffAnalysis.breakevens,
      netGreeks,
      legResults,
      payoffCurve,
    });

    return {
      ...saved.toObject(),
      strategy,
      timeToExpiry,
    };
  }

  async getLatestResult(userId: string, strategyId: string) {
    const strategy = await this.strategiesService.findOne(userId, strategyId);
    const latest = await this.resultModel
      .findOne({ userId, strategyId: strategy.id })
      .sort({ createdAt: -1 })
      .lean();

    if (!latest) {
      throw new NotFoundException(
        'No computed results found for this strategy. Run analysis first.',
      );
    }

    return {
      ...latest,
      strategy,
    };
  }
}
