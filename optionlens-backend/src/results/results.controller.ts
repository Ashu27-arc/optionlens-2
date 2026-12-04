import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { ResultsService } from './results.service.js';

@Controller('results')
@UseGuards(JwtAuthGuard)
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  @Post('analyze/:strategyId')
  analyze(
    @CurrentUser() user: AuthenticatedUser,
    @Param('strategyId') strategyId: string,
    @Body('snapshotTime') snapshotTime?: string,
  ) {
    return this.resultsService.analyzeStrategy(
      user.id,
      strategyId,
      snapshotTime,
    );
  }

  @Get(':strategyId')
  getLatest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('strategyId') strategyId: string,
  ) {
    return this.resultsService.getLatestResult(user.id, strategyId);
  }
}
