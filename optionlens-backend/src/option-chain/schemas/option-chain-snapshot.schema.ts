import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OptionChainSnapshotDocument =
  HydratedDocument<OptionChainSnapshot>;

@Schema({ _id: false })
export class OptionChainRow {
  @Prop({ required: true })
  symbol!: string;

  @Prop({ required: true })
  expiry!: string;

  @Prop({ required: true })
  strike!: number;

  @Prop({ required: true, enum: ['CE', 'PE'] })
  type!: 'CE' | 'PE';

  @Prop({ required: true, min: 0 })
  ltp!: number;

  @Prop({ required: true, min: 0 })
  bid!: number;

  @Prop({ required: true, min: 0 })
  ask!: number;

  @Prop({ required: true, min: 0 })
  oi!: number;
}

export const OptionChainRowSchema =
  SchemaFactory.createForClass(OptionChainRow);

@Schema({ timestamps: true, collection: 'option_chain_snapshots' })
export class OptionChainSnapshot {
  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ required: true })
  symbol!: string;

  @Prop({ required: true })
  expiry!: string;

  @Prop({ required: true, min: 0 })
  spotPrice!: number;

  @Prop({ required: true, min: 1 })
  lotSize!: number;

  @Prop({ required: true })
  snapshotTime!: Date;

  @Prop({ type: [OptionChainRowSchema], default: [] })
  rows!: OptionChainRow[];
}

export const OptionChainSnapshotSchema =
  SchemaFactory.createForClass(OptionChainSnapshot);
OptionChainSnapshotSchema.index({ userId: 1, createdAt: -1 });
