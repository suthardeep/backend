import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CustomFieldGroupDto {
  @ApiProperty({
    description: 'Group name (matches category requirement)',
    example: 'Fabric Details',
  })
  @IsString()
  groupName: string;

  @ApiProperty({
    description: 'Field name-value pairs',
    example: {
      'Fabric Material': 'Cotton',
      GSM: '180',
      'Thread Count': '200',
    },
  })
  fields: Record<string, string>;
}
