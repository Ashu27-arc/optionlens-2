import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ComputedResultSnapshotDocument =
  HydratedDocument<ComputedResultSnapshot>;

@Schema({ timestamps: true, collection: 'computed_result_snapshots' })
export class ComputedResultSnapshot {
  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ required: true, index: true })
  strategyId!: string;

  @Prop({ required: true })
  spotPrice!: number;

  @Prop({ required: true })
  riskFreeRate!: number;

  @Prop({ type: Object, required: true })
  maxProfit!: number | 'Unlimited';

  @Prop({ type: Object, required: true })
  maxLoss!: number | 'Unlimited';

  @Prop({ type: [Number], default: [] })
  breakevens!: number[];

  @Prop({ type: Object, required: true })
  netGreeks!: {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
  };

  @Prop({ type: [Object], default: [] })
  legResults!: Record<string, unknown>[];

  @Prop({ type: [Object], default: [] })
  payoffCurve!: { spot: number; expiryPnl: number; todayPnl: number }[];
}

export const ComputedResultSnapshotSchema = SchemaFactory.createForClass(
  ComputedResultSnapshot,
);
ComputedResultSnapshotSchema.index({ userId: 1, strategyId: 1, createdAt: -1 });
