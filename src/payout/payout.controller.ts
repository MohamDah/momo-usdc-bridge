import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { PayoutService } from './payout.service';
import { InitiatePayoutDto, PayoutResponseDto, PayoutStatusDto } from './dto';

@Controller('payout')
export class PayoutController {
  constructor(private readonly payoutService: PayoutService) {}

  @Post('initiate')
  @HttpCode(HttpStatus.ACCEPTED)
  async initiatePayout(
    @Body() dto: InitiatePayoutDto,
  ): Promise<PayoutResponseDto> {
    return this.payoutService.initiatePayout(dto);
  }

  @Get('status/:referenceId')
  async getPayoutStatus(
    @Param('referenceId') referenceId: string,
  ): Promise<PayoutStatusDto> {
    return this.payoutService.getPayoutStatus(referenceId);
  }

  @Get('balance')
  async getBalance(): Promise<{ availableBalance: string; currency: string }> {
    return this.payoutService.getBalance();
  }

  @Get('recent')
  async getRecentPayouts(): Promise<PayoutStatusDto[]> {
    return this.payoutService.getRecentPayouts();
  }
}
