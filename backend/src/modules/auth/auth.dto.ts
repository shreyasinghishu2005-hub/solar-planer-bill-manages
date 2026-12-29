import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterUserDto {
  @IsString()
  name!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;
}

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

export class ChangePasswordDto {
  @IsString()
  @MinLength(4)
  currentPassword!: string;

  @IsString()
  @MinLength(6)
  newPassword!: string;
}

export class ForgotPasswordDto {
  @IsString()
  identifier!: string;
}

export class VerifyOtpDto {
  @IsString()
  identifier!: string;

  @IsString()
  otp!: string;
}

export class ResetPasswordDto {
  @IsString()
  identifier!: string;

  @IsString()
  otp!: string;

  @IsString()
  @MinLength(6)
  newPassword!: string;
}
