import { VendorBrand } from '../entities/vendor-brand.entity';
import { VendorBrandCategory } from '../entities/vendor-brand-category.entity';
import { BrandDetailDto } from '../dto/vendor-profile-response.dto';
import { BrandDetailObject } from '../dto/create-brand-details.dto';

/**
 * Brand Mapper Utility
 * Converts between normalized brand entities and DTO formats
 * Ensures backward compatibility with existing API contracts
 */

export interface BrandWithCategories extends VendorBrand {
  categories?: VendorBrandCategory[];
}

/**
 * Map brand entities (from database) to DTO format (for API response)
 * This ensures the API response format remains unchanged
 */
export function mapBrandsToDto(
  brands: BrandWithCategories[],
): BrandDetailDto[] {
  return brands.map((brand) => ({
    brandName: brand.brandName,
    natureOfBusiness: brand.natureOfBusiness,
    selectedCategoryIds: brand.categories?.map((bc) => bc.categoryId) || [],
    website: brand.website,
    socialMedia: brand.socialMedia,
    // Map new column names to old DTO property names for backward compatibility
    brandDocumentIds: [], // Legacy field - will be populated from vendor_documents table later
    brandDocumentUrls: [], // Legacy field - will be populated from vendor_documents table later
  }));
}

/**
 * Map DTO input to brand entity (for database insert/update)
 * Converts from API input format to database entity format
 */
export function mapDtoToBrandEntity(
  vendorId: string,
  brandDto: BrandDetailObject,
): Partial<VendorBrand> {
  return {
    vendorId,
    brandName: brandDto.brandName,
    natureOfBusiness: brandDto.natureOfBusiness,
    website: brandDto.website,
    socialMedia: brandDto.socialMedia,
    // Map old DTO property names to new column names
    brandLogoUrl: brandDto.brandLogo,
    brandLogoMediaId: brandDto.brandLogoId,
    isActive: true,
  };
}

/**
 * Map brand entity to simplified response for /my-brands endpoint
 */
export function mapBrandToMyBrandsResponse(brand: BrandWithCategories): {
  id: string;
  brandName: string;
  brandLogo: string | null;
  selectedCategoryIds: string[];
} {
  return {
    id: brand.id, // Now returns real UUID instead of generated "vendorId-brand-0"
    brandName: brand.brandName,
    brandLogo: brand.brandLogoUrl || null,
    selectedCategoryIds: brand.categories?.map((bc) => bc.categoryId) || [],
  };
}

/**
 * Validate data consistency between JSON and normalized tables
 * Used during migration to ensure data integrity
 */
export function validateBrandConsistency(
  jsonBrands: Array<{
    brandName: string;
    natureOfBusiness: string;
    selectedCategoryIds: string[];
    website?: string;
    socialMedia?: string;
    brandLogo?: string;
    brandLogoId?: string;
  }>,
  tableBrands: BrandWithCategories[],
): {
  isConsistent: boolean;
  discrepancies: string[];
} {
  const discrepancies: string[] = [];

  // Check count
  if (jsonBrands.length !== tableBrands.length) {
    discrepancies.push(
      `Brand count mismatch: JSON has ${jsonBrands.length}, table has ${tableBrands.length}`,
    );
  }

  // Check each brand
  jsonBrands.forEach((jsonBrand, index) => {
    const tableBrand = tableBrands.find(
      (tb) => tb.brandName === jsonBrand.brandName,
    );

    if (!tableBrand) {
      discrepancies.push(`Brand "${jsonBrand.brandName}" not found in table`);
      return;
    }

    // Validate fields
    if (tableBrand.natureOfBusiness !== jsonBrand.natureOfBusiness) {
      discrepancies.push(
        `Brand "${jsonBrand.brandName}": natureOfBusiness mismatch`,
      );
    }

    if (tableBrand.website !== jsonBrand.website) {
      discrepancies.push(`Brand "${jsonBrand.brandName}": website mismatch`);
    }

    if (tableBrand.socialMedia !== jsonBrand.socialMedia) {
      discrepancies.push(
        `Brand "${jsonBrand.brandName}": socialMedia mismatch`,
      );
    }

    if (tableBrand.brandLogoUrl !== jsonBrand.brandLogo) {
      discrepancies.push(`Brand "${jsonBrand.brandName}": brandLogo mismatch`);
    }

    // Validate categories
    const jsonCategoryIds = jsonBrand.selectedCategoryIds.sort();
    const tableCategoryIds = (
      tableBrand.categories?.map((bc) => bc.categoryId) || []
    ).sort();

    if (JSON.stringify(jsonCategoryIds) !== JSON.stringify(tableCategoryIds)) {
      discrepancies.push(
        `Brand "${jsonBrand.brandName}": category IDs mismatch`,
      );
    }
  });

  return {
    isConsistent: discrepancies.length === 0,
    discrepancies,
  };
}
