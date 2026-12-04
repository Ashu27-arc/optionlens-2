import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  OptionChainRow,
  OptionChainSnapshot,
  OptionChainSnapshotDocument,
} from './schemas/option-chain-snapshot.schema.js';
import { UploadOptionChainDto } from './dto/upload-option-chain.dto.js';

const REQUIRED_COLUMNS = [
  'symbol',
  'expiry',
  'strike',
  'type',
  'ltp',
  'bid',
  'ask',
  'oi',
] as const;

@Injectable()
export class OptionChainService {
  constructor(
    @InjectModel(OptionChainSnapshot.name)
    private readonly snapshotModel: Model<OptionChainSnapshotDocument>,
  ) {}

  async uploadCsv(
    userId: string,
    fileBuffer: Buffer,
    dto: UploadOptionChainDto,
  ) {
    const rawText = fileBuffer.toString('utf-8').replace(/^\uFEFF/, '').trim();
    if (!rawText) {
      throw new BadRequestException({
        message: 'Uploaded CSV file is empty',
        errors: ['CSV file has no content'],
      });
    }

    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length < 2) {
      throw new BadRequestException({
        message: 'CSV must include a header row and at least one data row',
        errors: ['No data rows found in CSV'],
      });
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const missingColumns = REQUIRED_COLUMNS.filter(
      (col) => !headers.includes(col),
    );
    if (missingColumns.length > 0) {
      throw new BadRequestException({
        message: `Missing required CSV columns: ${missingColumns.join(', ')}`,
        errors: [
          `Row 1 (Header): Missing required columns: ${missingColumns.join(', ')}`,
        ],
      });
    }

    const colIndex = Object.fromEntries(
      REQUIRED_COLUMNS.map((col) => [col, headers.indexOf(col)]),
    ) as Record<(typeof REQUIRED_COLUMNS)[number], number>;

    const errors: string[] = [];
    const rows: OptionChainRow[] = [];
    const seenStrikeType = new Set<string>();

    for (let i = 1; i < lines.length; i++) {
      const rowNum = i + 1;
      const cells = lines[i].split(',').map((c) => c.trim());

      if (cells.length < headers.length) {
        errors.push(
          `Row ${rowNum}: Expected ${headers.length} columns, got ${cells.length}`,
        );
        continue;
      }

      const symbol = cells[colIndex.symbol];
      const expiry = cells[colIndex.expiry];
      const strikeRaw = cells[colIndex.strike];
      const typeRaw = cells[colIndex.type].toUpperCase();
      const ltpRaw = cells[colIndex.ltp];
      const bidRaw = cells[colIndex.bid];
      const askRaw = cells[colIndex.ask];
      const oiRaw = cells[colIndex.oi];

      if (!symbol) {
        errors.push(`Row ${rowNum}: symbol is required`);
      }
      if (!expiry) {
        errors.push(`Row ${rowNum}: expiry is required`);
      }
      if (typeRaw !== 'CE' && typeRaw !== 'PE') {
        errors.push(
          `Row ${rowNum}: type must be CE or PE (got "${cells[colIndex.type]}")`,
        );
      }

      const strike = Number(strikeRaw);
      const ltp = Number(ltpRaw);
      const bid = Number(bidRaw);
      const ask = Number(askRaw);
      const oi = Number(oiRaw);

      if (!Number.isFinite(strike) || strike <= 0) {
        errors.push(`Row ${rowNum}: strike must be a positive number`);
      }
      if (!Number.isFinite(ltp) || ltp < 0) {
        errors.push(`Row ${rowNum}: ltp must be a non-negative number`);
      }
      if (!Number.isFinite(bid) || bid < 0) {
        errors.push(`Row ${rowNum}: bid must be a non-negative number`);
      }
      if (!Number.isFinite(ask) || ask < 0) {
        errors.push(`Row ${rowNum}: ask must be a non-negative number`);
      }
      if (!Number.isFinite(oi) || oi < 0) {
        errors.push(`Row ${rowNum}: oi must be a non-negative number`);
      }

      if (Number.isFinite(bid) && Number.isFinite(ask) && bid > ask) {
        errors.push(
          `Row ${rowNum}: bid (${bid}) cannot be greater than ask (${ask})`,
        );
      }

      if (Number.isFinite(strike) && (typeRaw === 'CE' || typeRaw === 'PE')) {
        const key = `${strike}_${typeRaw}`;
        if (seenStrikeType.has(key)) {
          errors.push(
            `Row ${rowNum}: duplicate strike + type combination (${strike} ${typeRaw})`,
          );
        } else {
          seenStrikeType.add(key);
        }
      }

      if (errors.length === 0) {
        rows.push({
          symbol: symbol.toUpperCase(),
          expiry,
          strike,
          type: typeRaw as 'CE' | 'PE',
          ltp,
          bid,
          ask,
          oi,
        });
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException({
        message: 'CSV validation failed',
        errors,
      });
    }

    const created = await this.snapshotModel.create({
      userId,
      symbol: rows[0].symbol,
      expiry: rows[0].expiry,
      spotPrice: dto.spotPrice,
      lotSize: dto.lotSize,
      snapshotTime: new Date(dto.snapshotTime),
      rows,
    });

    return created;
  }

  async findAllForUser(userId: string) {
    return this.snapshotModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .select('-rows')
      .lean();
  }

  async findOneForUser(userId: string, id: string) {
    const snapshot = await this.snapshotModel
      .findOne({ _id: id, userId })
      .lean();
    if (!snapshot) {
      throw new NotFoundException('Option chain snapshot not found');
    }
    return snapshot;
  }
}
