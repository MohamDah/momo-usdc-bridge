import { IsNotEmpty, IsNumber, IsString, Matches, Min } from 'class-validator';

export class CreateDisbursementDto {
  @IsNumber()
  @Min(100) // Minimum 100 RWF
  amount: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/^250[0-9]{9}$/, {
    message: 'Phone must be valid Rwanda number (250XXXXXXXXX)',
  })
  recipientPhone: string;

  @IsString()
  @IsNotEmpty()
  payeeNote?: string; // Message to recipient
}
