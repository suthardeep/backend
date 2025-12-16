// apps/media/src/dto/account-list.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class AccountDto {
  @ApiProperty({
    type: 'string',
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174000',
    description:
      'Account/Entity ID (vendor ID, customer ID, warehouse ID, etc.)',
  })
  id: string;

  @ApiProperty({
    type: 'string',
    example: 'John Vendor Store',
    description:
      'Full name from vendor/customer/warehouse schema (temporary; future: from token)',
  })
  name: string;

  @ApiProperty({
    type: 'string',
    example: 'vendor',
    description: 'Uploader type (vendor, admin, warehouse, customer)',
  })
  uploaderType: string;

  @ApiProperty({
    type: 'string',
    example: 'vendor',
    description: 'Platform type of the account',
  })
  platformType: string;
}

export class AccountListResponseDto {
  @ApiProperty({
    type: 'array',
    items: { $ref: '#/components/schemas/AccountDto' },
    description:
      'List of accounts/entities with their IDs, names, and types for filtering media files. Use id as accountId filter.',
  })
  accounts: AccountDto[];

  @ApiProperty({
    type: 'number',
    example: 25,
    description: 'Total number of accounts',
  })
  total: number;
}
