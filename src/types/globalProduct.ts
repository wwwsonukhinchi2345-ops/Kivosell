export type GlobalProductCategory =
  | 'Plastic Products'
  | 'Buckets'
  | 'Mugs'
  | 'Bottles'
  | 'Kitchen Products'
  | 'Storage Products'
  | 'Household Products'
  | 'Crockery';

export type GlobalProductImageKey =
  | 'buckets'
  | 'mugs'
  | 'bottles'
  | 'kitchen'
  | 'storage'
  | 'crockery';

export interface GlobalProductSpecification {
  key: string;
  value: string;
}

export interface GlobalProductAttribute {
  name: string;
  value: string;
}

export interface GlobalProductItem {
  id: string;
  name: string;
  category: GlobalProductCategory;
  shortDescription: string;
  description: string;
  suggestedSellingPrice: number;
  suggestedMrp: number | null;
  skuCode: string;
  unit: string;
  minimumOrderQuantity: number;
  defaultStockQuantity: number;
  imageKey: GlobalProductImageKey;
  galleryLabels: string[];
  specifications: GlobalProductSpecification[];
  attributes: GlobalProductAttribute[];
  recentlyAdded: boolean;
  addedDateLabel: string;
  isDemoTemplate: true;
}

export interface GlobalImportFieldSelection {
  includeDescription: boolean;
  includeSpecifications: boolean;
  includeAttributes: boolean;
  includeSellingPrice: boolean;
  includeUnitAndMoq: boolean;
  includeImages: boolean;
}

export interface GlobalProductImportRecord {
  id: string;
  globalProductId: string;
  merchantProductId: string;
  productName: string;
  sku: string;
  category: GlobalProductCategory;
  imageUrl: string;
  destinationCatalogueId: string;
  destinationCatalogueName: string;
  importedAt: string;
}

export interface GlobalProductImportStoreState {
  merchantBusinessId: string;
  importedRecords: GlobalProductImportRecord[];
  updatedAt: string;
}
