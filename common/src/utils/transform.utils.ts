// common/src/utils/transform.utils.ts

/**
 * Safely parses a JSON string, returning the original value if parsing fails
 * Used in class-transformer @Transform decorators for handling form data
 */
export function safeJsonParse(value: unknown): unknown {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      // Return original value to let validation handle the error
      return value;
    }
  }
  return value;
}

/**
 * Transform function specifically for metadata fields in DTOs
 * Handles both string JSON and object inputs safely
 */
export const metadataTransform = ({ value }: { value: unknown }) => safeJsonParse(value);