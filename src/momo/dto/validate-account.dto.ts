import { IsString, Matches } from 'class-validator';

export class ValidateAccountDto {
  @IsString()
  @Matches(/^250[0-9]{9}$/, { message: 'Phone must be valid Rwanda number' })
  phone: string;
}

export class AccountValidationResponseDto {
  phone: string;
  isActive: boolean;
  name?: string; // Optional if using Basic User Info
}
