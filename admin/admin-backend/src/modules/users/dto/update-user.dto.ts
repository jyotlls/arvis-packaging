import { OmitType, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsOptional, ValidateIf } from "class-validator";
import { CreateUserDto } from "./create-user.dto";

export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ["email"] as const),
) {
  @IsOptional() @IsBoolean() isActive?: boolean;

  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  twoFactorEnabled?: boolean;
}
