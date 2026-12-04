import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateStrategyDto } from './dto/create-strategy.dto.js';

@Injectable()
export class StrategiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateStrategyDto) {
    return this.prisma.strategy.create({
      data: {
        userId,
        name: dto.name.trim(),
        underlying: dto.underlying.trim().toUpperCase(),
        expiry: dto.expiry.trim(),
        spotPrice: dto.spotPrice,
        lotSize: dto.lotSize,
        snapshotId: dto.snapshotId,
        legs: {
          create: dto.legs.map((leg) => ({
            action: leg.action,
            optionType: leg.optionType,
            strike: leg.strike,
            lots: leg.lots,
            premium: leg.premium,
          })),
        },
      },
      include: { legs: true },
    });
  }

  async findAll(userId: string) {
    return this.prisma.strategy.findMany({
      where: { userId },
      include: { legs: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const strategy = await this.prisma.strategy.findFirst({
      where: { id, userId },
      include: { legs: true },
    });
    if (!strategy) {
      throw new NotFoundException('Strategy not found');
    }
    return strategy;
  }

  async remove(userId: string, id: string) {
    const existing = await this.findOne(userId, id);
    await this.prisma.strategy.delete({ where: { id: existing.id } });
    return { deleted: true, id: existing.id };
  }
}
