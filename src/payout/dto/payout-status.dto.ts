// src/payout/dto/payout-status.dto.ts
export class PayoutStatusDto {
  referenceId: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED';
  amount: number;
  recipientPhone: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}
