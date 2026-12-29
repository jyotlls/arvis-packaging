import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class LoginDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(6) password: string;
}

export class VerifyLoginDto {
  @ApiProperty() @IsString() @Matches(/^[a-f0-9]{64}$/) challengeId: string;
  @ApiProperty() @IsString() @Matches(/^\d{6}$/) code: string;
}

export class ForgotPasswordDto {
  @IsEmail() @MaxLength(254) email: string;
}

export class ResetPasswordDto {
  @IsString() @Matches(/^[a-f0-9-]{36}\.\d{13}\.[a-f0-9]{64}$/) token: string;
  @IsString() @MinLength(6) @MaxLength(128) password: string;
}

export class ChangePasswordDto {
  @IsString() @MinLength(1) @MaxLength(128) currentPassword: string;
  @IsString() @MinLength(6) @MaxLength(128) password: string;
}
