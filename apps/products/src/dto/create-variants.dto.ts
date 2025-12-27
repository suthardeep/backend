import { IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Variant attributes are completely dynamic and can contain any fields
 * Examples: size, color, storage, ram, processor, material, pattern, quantity, etc.
 */
export class VariantAttributesDto {
  // Allow any dynamic attributes - no restrictions
  [key: string]: any;
}

export class CreateVariantsDto {
  @ApiProperty({
    description:
      'Array of variant attribute combinations. Attributes use simple name-value pairs. Rich data like size measurements and color codes are managed separately via size charts and color references.',
    type: 'array',
    items: {
      type: 'object',
      additionalProperties: true,
    },
    example: [
      {
        size: 'M',
        color: 'Black',
        material: 'Cotton',
        pattern: 'Striped',
        fit: 'Regular Fit',
      },
      {
        size: 'L',
        color: 'White',
        material: 'Cotton',
        pattern: 'Solid',
        fit: 'Slim Fit',
      },
      {
        storage: '256 GB',
        color: 'Natural Titanium',
        ram: '8 GB',
        connectivity: '5G',
        processor: 'A17 Pro',
      },
    ],
  })
  @IsArray()
  variants: Record<string, any>[];
}
