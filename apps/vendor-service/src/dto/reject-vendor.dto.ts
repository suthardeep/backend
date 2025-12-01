import {
  IsUUID,
  IsNumber,
  IsString,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

export class RejectVendorDto {
  @IsUUID()
  vendorId: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  rejectionStep: number;

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  failedField?: string;
}
