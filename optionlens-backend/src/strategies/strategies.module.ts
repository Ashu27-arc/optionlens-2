import { Module } from '@nestjs/common';
import { StrategiesService } from './strategies.service.js';
import { StrategiesController } from './strategies.controller.js';

@Module({
  controllers: [StrategiesController],
  providers: [StrategiesService],
  exports: [StrategiesService],
})
export class StrategiesModule {}
