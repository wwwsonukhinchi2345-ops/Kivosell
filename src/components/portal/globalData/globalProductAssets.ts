import bucketsImg from '../../../assets/images/global_bucket_set_1795693123835.jpg';
import crockeryImg from '../../../assets/images/global_dinner_crockery_1795693125905.jpg';
import kitchenImg from '../../../assets/images/global_kitchen_containers_1795693125624.jpg';
import mugsImg from '../../../assets/images/global_plastic_mugs_1795693124302.jpg';
import storageImg from '../../../assets/images/global_storage_crates_1795693126271.jpg';
import bottlesImg from '../../../assets/images/global_water_bottles_1795693125236.jpg';
import type {
  GlobalProductImageKey,
  GlobalProductItem,
} from '../../../types/globalProduct';
import type { ProductImage } from '../../../types/portal';
import { createProductImageId } from '../../../utils/productStorage';

const GLOBAL_IMAGE_MAP: Record<GlobalProductImageKey, string> = {
  buckets: bucketsImg,
  mugs: mugsImg,
  bottles: bottlesImg,
  kitchen: kitchenImg,
  storage: storageImg,
  crockery: crockeryImg,
};

const GLOBAL_SECONDARY_IMAGE_MAP: Record<GlobalProductImageKey, string> = {
  buckets: storageImg,
  mugs: crockeryImg,
  bottles: kitchenImg,
  kitchen: bottlesImg,
  storage: bucketsImg,
  crockery: mugsImg,
};

export function resolveGlobalProductPrimaryImage(
  imageKey: GlobalProductImageKey
): string {
  return GLOBAL_IMAGE_MAP[imageKey] || bucketsImg;
}

export function resolveGlobalProductGallery(
  product: GlobalProductItem
): ProductImage[] {
  const primaryUrl = GLOBAL_IMAGE_MAP[product.imageKey] || bucketsImg;
  const secondaryUrl = GLOBAL_SECONDARY_IMAGE_MAP[product.imageKey] || primaryUrl;

  const images: ProductImage[] = [
    {
      id: createProductImageId(),
      url: primaryUrl,
      fileName: `${product.skuCode.toLowerCase()}-primary.jpg`,
      isPrimary: true,
      order: 0,
    },
  ];

  if (secondaryUrl && secondaryUrl !== primaryUrl) {
    images.push({
      id: createProductImageId(),
      url: secondaryUrl,
      fileName: `${product.skuCode.toLowerCase()}-assortment.jpg`,
      isPrimary: false,
      order: 1,
    });
  }

  return images;
}
