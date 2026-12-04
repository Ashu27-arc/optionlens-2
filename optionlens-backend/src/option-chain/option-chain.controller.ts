import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UploadOptionChainDto } from './dto/upload-option-chain.dto.js';
import { OptionChainService } from './option-chain.service.js';

@Controller('option-chain')
@UseGuards(JwtAuthGuard)
export class OptionChainController {
  constructor(private readonly optionChainService: OptionChainService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadCsv(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: { buffer: Buffer; originalname: string } | undefined,
    @Body() dto: UploadOptionChainDto,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException({
        message: 'CSV file is required',
        errors: ['No file uploaded under field "file"'],
      });
    }
    return this.optionChainService.uploadCsv(user.id, file.buffer, dto);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.optionChainService.findAllForUser(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.optionChainService.findOneForUser(user.id, id);
  }
}
