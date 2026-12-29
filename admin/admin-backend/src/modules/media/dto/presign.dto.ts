import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_BYTES = 100 * 1024 * 1024;

export const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
  "application/pdf",
];

export class PresignDto {
  @IsOptional() @IsIn(["products"]) folder?: "products";
  @ApiProperty() @IsString() filename: string;
  @ApiProperty({ enum: ALLOWED_MIME }) @IsIn(ALLOWED_MIME) mimeType: string;
  @ApiProperty({ description: "bytes; images max 10MB, PDFs max 100MB" })
  @IsInt()
  @Min(1)
  @Max(MAX_PDF_BYTES)
  size: number;
}
