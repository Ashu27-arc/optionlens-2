import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ResultsModule } from '../results/results.module.js';
import { AiController } from './ai.controller.js';
import { EXPLAIN_SERVICE } from './explain-service.interface.js';
import { MockExplainService } from './mock-explain.service.js';
import { RealExplainService } from './real-explain.service.js';

@Module({
  imports: [ConfigModule, ResultsModule],
  controllers: [AiController],
  providers: [
    MockExplainService,
    RealExplainService,
    {
      provide: EXPLAIN_SERVICE,
      inject: [ConfigService, MockExplainService, RealExplainService],
      useFactory: (
        configService: ConfigService,
        mockService: MockExplainService,
        realService: RealExplainService,
      ) => {
        const provider = (
          configService.get<string>('AI_PROVIDER') ?? 'mock'
        ).toLowerCase();
        return provider === 'real' ? realService : mockService;
      },
    },
  ],
})
export class AiModule {}
