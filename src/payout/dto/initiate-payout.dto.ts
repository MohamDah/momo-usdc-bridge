import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsOptional,
  Matches,
  Min,
} from 'class-validator';

export class InitiatePayoutDto {
  @IsNumber()
  @Min(1000, { message: 'Minimum payout amount is 1000 RWF' })
  amount: number; // RWF amount (later: change to usdcAmount)

  @IsString()
  @IsNotEmpty()
  @Matches(/^250[0-9]{9}$/, {
    message: 'Phone must be valid Rwanda number (250XXXXXXXXX)',
  })
  recipientPhone: string;

  @IsString()
  @IsOptional()
  note?: string; // Optional message to recipient
}
