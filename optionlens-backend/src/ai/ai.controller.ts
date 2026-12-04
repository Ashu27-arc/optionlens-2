import { Controller, Inject, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { ResultsService } from '../results/results.service.js';
import {
  EXPLAIN_SERVICE,
  type ExplainService,
} from './explain-service.interface.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    @Inject(EXPLAIN_SERVICE) private readonly explainService: ExplainService,
    private readonly resultsService: ResultsService,
  ) {}

  @Post('explain/:strategyId')
  async explainStrategy(
    @CurrentUser() user: AuthenticatedUser,
    @Param('strategyId') strategyId: string,
  ) {
    const analysis = await this.resultsService.analyzeStrategy(
      user.id,
      strategyId,
    );

    const explanation = await this.explainService.explain({
      strategyName: analysis.strategy.name,
      underlying: analysis.strategy.underlying,
      spotPrice: analysis.spotPrice,
      expiry: analysis.strategy.expiry,
      maxProfit: analysis.maxProfit,
      maxLoss: analysis.maxLoss,
      breakevens: analysis.breakevens,
      netGreeks: analysis.netGreeks,
      legs: (analysis.legResults as any[]).map((l) => ({
        action: l.action,
        optionType: l.optionType,
        strike: l.strike,
        lots: l.lots,
        premium: l.premium,
        iv: l.iv ?? null,
      })),
    });

    return {
      explanation,
      provider: this.explainService.providerName,
    };
  }
}
