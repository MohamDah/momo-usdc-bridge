export class DisbursementResponseDto {
  referenceId: string;
  status: 'PENDING' | 'PROCESSING';
  message: string;
}
