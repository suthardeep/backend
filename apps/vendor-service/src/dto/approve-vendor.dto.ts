import { IsUUID } from 'class-validator';

export class ApproveVendorDto {
  @IsUUID()
  vendorId: string;
}
