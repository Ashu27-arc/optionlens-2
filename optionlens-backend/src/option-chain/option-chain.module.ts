import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  OptionChainSnapshot,
  OptionChainSnapshotSchema,
} from './schemas/option-chain-snapshot.schema.js';
import { OptionChainService } from './option-chain.service.js';
import { OptionChainController } from './option-chain.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OptionChainSnapshot.name, schema: OptionChainSnapshotSchema },
    ]),
  ],
  controllers: [OptionChainController],
  providers: [OptionChainService],
  exports: [OptionChainService],
})
export class OptionChainModule {}
