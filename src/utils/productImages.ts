export interface PresetProductImage {
  label: string;
  url: string;
}

export const PRESET_PRODUCT_IMAGES: PresetProductImage[] = [
  {
    label: 'চাল ও ডাল',
    url: '/src/assets/images/prod_rice_dal_1798649166801.jpg',
  },
  {
    label: 'তেল ও ঘি',
    url: '/src/assets/images/prod_oil_ghee_1798649166463.jpg',
  },
  {
    label: 'মসলা ও লবণ',
    url: '/src/assets/images/prod_spices_salt_1798649168964.jpg',
  },
  {
    label: 'চিনি ও আটা',
    url: '/src/assets/images/prod_sugar_flour_1798649166721.jpg',
  },
  {
    label: 'ডিম ও দুধ',
    url: '/src/assets/images/prod_eggs_dairy_1798649168136.jpg',
  },
  {
    label: 'চা ও বিস্কুট',
    url: '/src/assets/images/prod_tea_snacks_1798649167132.jpg',
  },
  {
    label: 'সাধারণ মুদি',
    url: '/src/assets/images/bengali_spices_pantry_1798647272628.jpg',
  },
];

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'চাল ও ডাল': '/src/assets/images/prod_rice_dal_1798649166801.jpg',
  'তেল ও ঘি': '/src/assets/images/prod_oil_ghee_1798649166463.jpg',
  'মসলা ও লবণ': '/src/assets/images/prod_spices_salt_1798649168964.jpg',
  'আটা, ময়দা ও সুজি': '/src/assets/images/prod_sugar_flour_1798649166721.jpg',
  'চিনি ও গুড়': '/src/assets/images/prod_sugar_flour_1798649166721.jpg',
  'দুগ্ধ ও ডিম': '/src/assets/images/prod_eggs_dairy_1798649168136.jpg',
  'চা ও পানীয়': '/src/assets/images/prod_tea_snacks_1798649167132.jpg',
  'বিস্কুট ও স্ন্যাকস': '/src/assets/images/prod_tea_snacks_1798649167132.jpg',
  'সাবান ও পরিচ্ছন্নতা': '/src/assets/images/bengali_spices_pantry_1798647272628.jpg',
  'অন্যান্য': '/src/assets/images/bengali_spices_pantry_1798647272628.jpg',
};

export function getCategoryFallbackImage(category: string): string {
  return (
    CATEGORY_IMAGE_MAP[category] ||
    '/src/assets/images/bengali_spices_pantry_1798647272628.jpg'
  );
}

export function getProductImageUrl(product: {
  imageUrl?: string;
  category: string;
}): string {
  const custom = product.imageUrl?.trim();
  if (custom) return custom;
  return getCategoryFallbackImage(product.category);
}
