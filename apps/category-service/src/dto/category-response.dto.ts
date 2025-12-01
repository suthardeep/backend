export class CategoryResponseDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentId?: string;
  fullPath: string;
  level: number;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;

  // For nested responses
  children?: CategoryResponseDto[];
}
