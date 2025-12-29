import { Injectable } from '@nestjs/common';

// SERVICE TO GENERATE UNIQUE AAVAK SKU FOR PRODUCT VARIANTS
@Injectable()
export class SkuGeneratorService {
  private readonly colorMap: Record<string, string> = {
    '#FFFFFF': 'WHT',
    '#000000': 'BLK',
    '#EF4444': 'RED',
    '#3B82F6': 'BLU',
    '#10B981': 'GRN',
    '#F59E0B': 'YEL',
    '#8B5CF6': 'PUR',
    '#EC4899': 'PNK',
    '#6B7280': 'GRY',
  };

  // Format: AAVK-{PRODUCT_PREFIX}-{SIZE}-{COLOR}-{RANDOM}

  generateAavakSku(
    productId: string,
    attributes: Record<string, unknown>,
  ): string {
    // Extract key attributes for SKU
    const size = (attributes.size as { name?: string } | undefined)?.name || '';
    const color = attributes.color as
      | string
      | { name: string; hex: string }
      | undefined;

    // Create short codes
    const sizeCode = size.substring(0, 2).toUpperCase();
    const colorCode = this.getColorCode(color);

    // Generate: AAVK-{PRODUCT_PREFIX}-{SIZE}-{COLOR}-{RANDOM}
    const productPrefix = productId.substring(0, 8).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();

    return `AAVK-${productPrefix}-${sizeCode}-${colorCode}-${random}`;
  }

  /**
   * Convert color hex to short code
   * Returns 3-letter color code (e.g., WHT, BLK, RED)
   */
  getColorCode(
    color: string | { name: string; hex: string } | undefined,
  ): string {
    if (!color) return 'DEF';

    // If color is an object, use the hex value
    const hexValue = typeof color === 'string' ? color : color.hex;

    if (this.colorMap[hexValue]) {
      return this.colorMap[hexValue];
    }

    // If not in map, use first 3 chars of hex (without #)
    return hexValue.replace('#', '').substring(0, 3).toUpperCase();
  }
}
