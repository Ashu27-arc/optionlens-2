import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StrategiesModule } from '../strategies/strategies.module.js';
import {
  OptionChainSnapshot,
  OptionChainSnapshotSchema,
} from '../option-chain/schemas/option-chain-snapshot.schema.js';
import {
  ComputedResultSnapshot,
  ComputedResultSnapshotSchema,
} from './schemas/computed-result-snapshot.schema.js';
import { ResultsService } from './results.service.js';
import { ResultsController } from './results.controller.js';

@Module({
  imports: [
    StrategiesModule,
    MongooseModule.forFeature([
      { name: OptionChainSnapshot.name, schema: OptionChainSnapshotSchema },
      {
        name: ComputedResultSnapshot.name,
        schema: ComputedResultSnapshotSchema,
      },
    ]),
  ],
  controllers: [ResultsController],
  providers: [ResultsService],
  exports: [ResultsService],
})
export class ResultsModule {}
