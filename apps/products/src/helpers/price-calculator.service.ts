import { Injectable } from '@nestjs/common';
import { CalculatePricingDto } from '../dto/calculate-pricing.dto';

/**
 * Price Calculator Service
 *
 * Responsibility: Calculate price breakdowns, settlement prices, and shipping costs
 * Extracted from: product.service.ts (lines 618-703)
 */

export interface PriceBreakdownInput {
  mrp: number;
  sellingPrice: number;
  aavakCoinsPrice?: number;
  localCost: number;
  regionalCost: number;
  nationalCost: number;
  dimensions?: any;
}

export interface PriceBreakdownOutput {
  mrp: string;
  sellingPrice: string;
  aavakCoinsPrice: number;
  localCost: number;
  regionalCost: number;
  nationalCost: number;
  dimensions?: any;
  calculatedPrices: {
    onLocal: number;
    onRegional: number;
    onNational: number;
    userGets: number;
  };
  detailedTable: {
    sellingPrice: { local: number; regional: number; national: number };
    customerShipping: { local: number; regional: number; national: number };
    feesAndTaxes: { local: number; regional: number; national: number };
    tdsTcs: { local: number; regional: number; national: number };
    shippingCharges: { local: number; regional: number; national: number };
    praisedAavakCoins: { local: number; regional: number; national: number };
    settlementPrice: { local: number; regional: number; national: number };
  };
}

@Injectable()
export class PriceCalculatorService {
  /**
   * Calculate detailed price breakdown for UI display
   * Extracted from: product.service.ts:618-688
   */
  calculatePriceBreakdown(data: PriceBreakdownInput): PriceBreakdownOutput {
    const mrp = data.mrp || 0;
    const sellingPrice = data.sellingPrice || 0;
    const coins = data.aavakCoinsPrice || 0;

    // Based on user feedback: onLocal = mrp - cost
    const calculatedPrices = {
      onLocal: mrp - data.localCost,
      onRegional: mrp - data.regionalCost,
      onNational: mrp - data.nationalCost,
      userGets: coins,
    };

    // Return flattened structure matching input + calculations
    return {
      mrp: mrp.toFixed(2),
      sellingPrice: sellingPrice.toFixed(2),
      aavakCoinsPrice: coins,
      localCost: data.localCost,
      regionalCost: data.regionalCost,
      nationalCost: data.nationalCost,
      dimensions: data.dimensions,
      calculatedPrices,
      // Breakdown Table Data (Matching UI columns)
      detailedTable: {
        sellingPrice: {
          local: sellingPrice,
          regional: sellingPrice,
          national: sellingPrice,
        },
        customerShipping: {
          local: 0,
          regional: 0,
          national: 0,
        },
        feesAndTaxes: {
          local: Math.round(sellingPrice * 0.1),
          regional: Math.round(sellingPrice * 0.1),
          national: Math.round(sellingPrice * 0.1),
        },
        tdsTcs: {
          local: Math.round(sellingPrice * 0.01),
          regional: Math.round(sellingPrice * 0.01),
          national: Math.round(sellingPrice * 0.01),
        },
        shippingCharges: {
          local: data.localCost,
          regional: data.regionalCost,
          national: data.nationalCost,
        },
        praisedAavakCoins: {
          local: coins,
          regional: coins,
          national: coins,
        },
        settlementPrice: {
          local: mrp - data.localCost,
          regional: mrp - data.regionalCost,
          national: mrp - data.nationalCost,
        },
      },
    };
  }

  /**
   * Independent Mock API for pricing calculation (Refresh Settlement Price)
   * Extracted from: product.service.ts:693-703
   */
  calculateMockPricing(dto: CalculatePricingDto): PriceBreakdownOutput {
    return this.calculatePriceBreakdown({
      mrp: dto.mrp,
      sellingPrice: dto.sellingPrice,
      aavakCoinsPrice: dto.aavakCoinsPrice,
      localCost: dto.localCost,
      regionalCost: dto.regionalCost,
      nationalCost: dto.nationalCost,
      dimensions: dto.dimensions,
    });
  }
}
