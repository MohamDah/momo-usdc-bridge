// src/payout/dto/payout-response.dto.ts
export class PayoutResponseDto {
  referenceId: string;
  status: 'PENDING' | 'PROCESSING' | 'SUCCESSFUL' | 'FAILED';
  message: string;
  amount?: number;
  recipientPhone?: string;
  estimatedCompletionTime?: string; // e.g., "2-5 minutes"
}
