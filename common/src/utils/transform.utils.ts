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
 * Prevents character-by-character splitting when processing form data
 */
export const metadataTransform = ({ value }: { value: unknown }) => {
  // If value is already an object, return as-is
  if (typeof value === 'object' && value !== null) {
    return value;
  }

  // If value is a string, try to parse as JSON
  if (typeof value === 'string') {
    // Don't process if it's an empty string
    if (value.trim() === '') {
      return undefined;
    }

    try {
      return JSON.parse(value);
    } catch {
      // If parsing fails, return as string (let validation handle it)
      return value;
    }
  }

  // For other types, return as-is
  return value;
};