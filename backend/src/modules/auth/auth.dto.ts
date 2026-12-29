import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class StaffLoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  password!: string;

  @IsOptional()
  @IsString()
  mfaCode?: string;
}

export class ConsumerLoginDto {
  @IsString()
  identifier!: string; // Mobile number, Consumer ID, or email

  @IsString()
  @MinLength(4)
  password!: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken!: string;
}

export class ToggleMfaDto {
  @IsBoolean()
  enabled!: boolean;
}
