// src/payout/payout.service.ts
import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MomoService } from '../momo/momo.service';
import { InitiatePayoutDto, PayoutResponseDto, PayoutStatusDto } from './dto';
import { Transaction } from 'src/generated/prisma/client';

@Injectable()
export class PayoutService {
  private readonly logger = new Logger(PayoutService.name);

  constructor(
    private readonly momoService: MomoService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Initiate a payout (USDC to RWF conversion + disbursement)
   * For now: accepts RWF directly, skips USDC validation
   */
  async initiatePayout(dto: InitiatePayoutDto): Promise<PayoutResponseDto> {
    this.logger.log(
      `Initiating payout: ${dto.amount} RWF to ${dto.recipientPhone}`,
    );

    // TODO: Add USDC validation logic here later
    // 1. Verify USDC transaction on blockchain
    // 2. Check USDC amount matches expected
    // 3. Fetch current exchange rate
    // 4. Calculate RWF amount from USDC
    // 5. Deduct platform fees

    // For now: Mock exchange rate calculation
    const mockExchangeRate = 1300; // 1 USDC = 1300 RWF
    const mockUsdcAmount = dto.amount / mockExchangeRate;

    this.logger.debug(
      `Mock conversion: ${mockUsdcAmount.toFixed(2)} USDC → ${dto.amount} RWF`,
    );

    // Validate recipient account before attempting transfer
    const isValidAccount = await this.momoService.validateAccountHolder(
      dto.recipientPhone,
    );
    if (!isValidAccount) {
      throw new HttpException(
        `Phone number ${dto.recipientPhone} is not an active MoMo account`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Create disbursement via MoMo API
    const disbursementResult = await this.momoService.createDisbursement({
      amount: dto.amount,
      recipientPhone: dto.recipientPhone,
      payeeNote: dto.note || 'USDC to RWF conversion',
    });

    return {
      referenceId: disbursementResult.referenceId,
      status: disbursementResult.status,
      message:
        'Payout initiated successfully. Processing may take 2-5 minutes.',
      amount: dto.amount,
      recipientPhone: dto.recipientPhone,
      estimatedCompletionTime: '2-5 minutes',
    };
  }

  /**
   * Get payout status by reference ID
   */
  async getPayoutStatus(referenceId: string): Promise<PayoutStatusDto> {
    // First check database
    const transaction = await this.prisma.transaction.findUnique({
      where: { referenceId },
    });

    if (!transaction) {
      throw new HttpException('Transaction not found', HttpStatus.NOT_FOUND);
    }

    // If still pending, check MTN API for updates
    if (transaction.status === 'PENDING') {
      try {
        await this.momoService.getTransferStatus(referenceId);

        // Database is updated by momoService, fetch fresh data
        const updatedTransaction =
          await this.prisma.transaction.findUniqueOrThrow({
            where: { referenceId },
          });

        return this.mapToPayoutStatusDto(updatedTransaction);
      } catch {
        this.logger.warn(
          `Failed to fetch MTN status for ${referenceId}, returning DB status`,
        );
        // Return database status if API fails
      }
    }

    return this.mapToPayoutStatusDto(transaction);
  }

  /**
   * Get MoMo business wallet balance
   */
  async getBalance(): Promise<{ availableBalance: string; currency: string }> {
    return this.momoService.getAccountBalance();
  }

  /**
   * Get recent payouts (last 50)
   */
  async getRecentPayouts(): Promise<PayoutStatusDto[]> {
    const transactions = await this.prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return transactions.map((tx) => this.mapToPayoutStatusDto(tx));
  }

  /**
   * Helper: Map database transaction to DTO
   */
  private mapToPayoutStatusDto(transaction: Transaction): PayoutStatusDto {
    return {
      referenceId: transaction.referenceId,
      status: transaction.status,
      amount: transaction.amount.toNumber(),
      recipientPhone: transaction.recipientPhone,
      errorMessage: transaction.errorMessage || undefined,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
      completedAt:
        transaction.status !== 'PENDING' ? transaction.updatedAt : undefined,
    };
  }
}
