// src/momo/momo.service.ts
import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '../prisma/prisma.service';
import { firstValueFrom } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import {
  CreateDisbursementDto,
  DisbursementResponseDto,
  TransactionStatusDto,
  MomoTransferRequest,
  MomoTokenResponse,
  MomoTransferStatusResponse,
} from './dto';
import { AxiosError } from 'axios';

@Injectable()
export class MomoService {
  private readonly logger = new Logger(MomoService.name);
  private accessToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  private readonly baseUrl: string;
  private readonly subscriptionKey: string;
  private readonly apiUser: string;
  private readonly apiKey: string;
  private readonly targetEnvironment: string;
  private readonly currency: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.baseUrl = this.configService.getOrThrow<string>('MOMO_API_BASE_URL');
    this.subscriptionKey = this.configService.getOrThrow<string>(
      'MOMO_DISBURSEMENT_SUBSCRIPTION_KEY',
    );
    this.apiUser = this.configService.getOrThrow<string>('MOMO_API_USER');
    this.apiKey = this.configService.getOrThrow<string>('MOMO_API_KEY');
    this.targetEnvironment = this.configService.getOrThrow<string>(
      'MOMO_TARGET_ENVIRONMENT',
      'sandbox',
    );
    this.currency = this.targetEnvironment === 'sandbox' ? 'EUR' : 'RWF';
  }

  /**
   * Get or refresh access token
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid
    if (
      this.accessToken &&
      this.tokenExpiresAt &&
      new Date() < this.tokenExpiresAt
    ) {
      return this.accessToken;
    }

    try {
      // Generate Basic Auth header
      const credentials = Buffer.from(
        `${this.apiUser}:${this.apiKey}`,
      ).toString('base64');

      const response = await firstValueFrom(
        this.httpService.post<MomoTokenResponse>(
          `${this.baseUrl}/disbursement/token/`,
          {},
          {
            headers: {
              Authorization: `Basic ${credentials}`,
              'Ocp-Apim-Subscription-Key': this.subscriptionKey,
            },
          },
        ),
      );

      this.accessToken = response.data.access_token;
      // Set expiration 5 minutes before actual expiry for safety
      this.tokenExpiresAt = new Date(
        Date.now() + (response.data.expires_in - 300) * 1000,
      );

      this.logger.log('Successfully obtained new access token');
      return this.accessToken;
    } catch (error) {
      this.logger.error('Failed to get access token', error);
      throw new HttpException(
        'Failed to authenticate with MoMo API',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Validate if a phone number is an active MoMo account
   */
  async validateAccountHolder(phone: string): Promise<boolean> {
    const token = await this.getAccessToken();

    try {
      const response = await firstValueFrom(
        this.httpService.get<{ result: boolean }>(
          `${this.baseUrl}/disbursement/v1_0/accountholder/msisdn/${phone}/active`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Ocp-Apim-Subscription-Key': this.subscriptionKey,
              'X-Target-Environment': this.targetEnvironment,
            },
          },
        ),
      );

      return response.data.result === true;
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.warn(
          `Account validation failed for ${phone}`,
          error.response?.data,
        );
      } else if (error instanceof Error) {
        this.logger.warn(
          `Account validation failed for ${phone}`,
          error.message,
        );
      }
      return false;
    }
  }

  /**
   * Create a disbursement (send money to a phone number)
   */
  async createDisbursement(
    dto: CreateDisbursementDto,
  ): Promise<DisbursementResponseDto> {
    // Validate account first
    const isActive = await this.validateAccountHolder(dto.recipientPhone);
    if (!isActive) {
      throw new HttpException(
        'Recipient phone number is not an active MoMo account',
        HttpStatus.BAD_REQUEST,
      );
    }

    const token = await this.getAccessToken();
    const referenceId = uuidv4();

    // Save to database as PENDING
    await this.prisma.transaction.create({
      data: {
        id: uuidv4(),
        referenceId,
        amount: dto.amount,
        recipientPhone: dto.recipientPhone,
        status: 'PENDING',
      },
    });

    // Prepare MTN API request
    const transferRequest: MomoTransferRequest = {
      amount: dto.amount.toString(),
      currency: this.currency,
      externalId: referenceId, // Use same as referenceId for simplicity
      payee: {
        partyIdType: 'MSISDN',
        partyId: dto.recipientPhone,
      },
      payerMessage: 'USDC to RWF Conversion',
      payeeNote: dto.payeeNote || 'Payment from USDC Bridge',
    };

    try {
      await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/disbursement/v1_0/transfer`,
          transferRequest,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'X-Reference-Id': referenceId,
              'X-Target-Environment': this.targetEnvironment,
              'Ocp-Apim-Subscription-Key': this.subscriptionKey,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log(`Disbursement initiated: ${referenceId}`);

      // MTN returns 202 Accepted
      return {
        referenceId,
        status: 'PENDING',
        message: 'Disbursement request submitted successfully',
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        // Update database with failure
        await this.prisma.transaction.update({
          where: { referenceId },
          data: {
            status: 'FAILED',
            errorMessage:
              (error.response?.data as { message: string }).message ||
              error.message ||
              'Unknown error',
            // error.response?.data?.message || error.message || 'Unknown error',
          },
        });

        this.logger.error(
          `Disbursement failed: ${referenceId}`,
          error.response?.data,
        );
        throw new HttpException(
          (error.response?.data as { message: string }).message ||
            'Failed to create disbursement',
          error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      } else {
        throw new HttpException(
          'Failed to create disbursement',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    }
  }

  /**
   * Get the status of a transaction
   */
  async getTransferStatus(referenceId: string): Promise<TransactionStatusDto> {
    const token = await this.getAccessToken();

    try {
      const response = await firstValueFrom(
        this.httpService.get<MomoTransferStatusResponse>(
          `${this.baseUrl}/disbursement/v1_0/transfer/${referenceId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Ocp-Apim-Subscription-Key': this.subscriptionKey,
              'X-Target-Environment': this.targetEnvironment,
            },
          },
        ),
      );

      const momoStatus = response.data.status;
      const dbStatus = momoStatus === 'PENDING' ? 'PENDING' : momoStatus;

      // Update database
      await this.prisma.transaction.update({
        where: { referenceId },
        data: {
          status: dbStatus,
          errorMessage: response.data.reason?.message,
        },
      });

      return {
        referenceId,
        status: dbStatus,
        amount: parseFloat(response.data.amount),
        recipientPhone: response.data.payee.partyId,
        errorMessage: response.data.reason?.message,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error(
          `Failed to get status for ${referenceId}`,
          error.response?.data,
        );

        // Return database status if API call fails
        const dbTransaction = await this.prisma.transaction.findUnique({
          where: { referenceId },
        });

        if (dbTransaction) {
          return {
            referenceId,
            status: dbTransaction.status,
            amount: dbTransaction.amount.toNumber(),
            recipientPhone: dbTransaction.recipientPhone,
            errorMessage: dbTransaction.errorMessage || undefined,
          };
        }
      }

      throw new HttpException('Transaction not found', HttpStatus.NOT_FOUND);
    }
  }

  /**
   * Get account balance (business wallet)
   */
  async getAccountBalance(): Promise<{
    availableBalance: string;
    currency: string;
  }> {
    const token = await this.getAccessToken();

    try {
      const response = await firstValueFrom(
        this.httpService.get<{
          availableBalance: string;
          currency: string;
        }>(`${this.baseUrl}/disbursement/v1_0/account/balance`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Ocp-Apim-Subscription-Key': this.subscriptionKey,
            'X-Target-Environment': this.targetEnvironment,
          },
        }),
      );

      return {
        availableBalance: response.data.availableBalance,
        currency: response.data.currency,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error(
          'Failed to get account balance',
          error.response?.data,
        );
      }
      throw new HttpException(
        'Failed to retrieve account balance',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
