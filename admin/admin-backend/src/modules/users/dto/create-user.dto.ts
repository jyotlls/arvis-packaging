import { ApiProperty } from "@nestjs/swagger";
import { Role } from "../../../generated/prisma/client";
import {
  IsEmail,
  IsEnum,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateUserDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(2) name: string;
  // 6+ characters; the cap bounds argon2 hashing cost.
  @ApiProperty() @IsString() @MinLength(6) @MaxLength(128) password: string;
  @ApiProperty({ enum: Role }) @IsEnum(Role) role: Role;
}
