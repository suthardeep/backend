import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateLegalInfoDto {
  @ApiProperty({ example: '12ABCDE1234F1Z5' })
  @IsString()
  gstNumber: string;

  @ApiProperty({ example: 'ABCDE1234F' })
  @IsString()
  panNumber: string;
}
