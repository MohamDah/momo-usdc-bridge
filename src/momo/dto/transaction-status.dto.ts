export class TransactionStatusDto {
  referenceId: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED';
  amount?: number;
  recipientPhone?: string;
  errorMessage?: string;
  completedAt?: Date;
}
