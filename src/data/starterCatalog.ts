// Starter Bengali grocery catalog items (user-triggered one-click import, <= 10 docs)
export interface StarterProduct {
  name: string;
  category: string;
  unit: string;
  sku: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  lowStockAlert: number;
  imageUrl: string;
}

export const STARTER_GROCERY_ITEMS: StarterProduct[] = [
  {
    name: 'মিনিকেট চাল',
    category: 'চাল ও ডাল',
    unit: 'কেজি',
    sku: 'RC-101',
    buyPrice: 68,
    sellPrice: 75,
    stock: 120,
    lowStockAlert: 20,
    imageUrl: '/src/assets/images/prod_rice_dal_1798649166801.jpg',
  },
  {
    name: 'দেশি মসুর ডাল',
    category: 'চাল ও ডাল',
    unit: 'কেজি',
    sku: 'DL-102',
    buyPrice: 122,
    sellPrice: 135,
    stock: 45,
    lowStockAlert: 10,
    imageUrl: '/src/assets/images/prod_rice_dal_1798649166801.jpg',
  },
  {
    name: 'সয়াবিন তেল (১ লিটার)',
    category: 'তেল ও ঘি',
    unit: 'বোতল',
    sku: 'OL-201',
    buyPrice: 162,
    sellPrice: 175,
    stock: 36,
    lowStockAlert: 8,
    imageUrl: '/src/assets/images/prod_oil_ghee_1798649166463.jpg',
  },
  {
    name: 'খাঁটি সরিষার তেল (৫০০ মি.লি.)',
    category: 'তেল ও ঘি',
    unit: 'বোতল',
    sku: 'OL-202',
    buyPrice: 145,
    sellPrice: 165,
    stock: 18,
    lowStockAlert: 5,
    imageUrl: '/src/assets/images/prod_oil_ghee_1798649166463.jpg',
  },
  {
    name: 'আয়োডিনযুক্ত লবণ (১ কেজি)',
    category: 'মসলা ও লবণ',
    unit: 'প্যাকেট',
    sku: 'SP-301',
    buyPrice: 34,
    sellPrice: 40,
    stock: 50,
    lowStockAlert: 10,
    imageUrl: '/src/assets/images/prod_spices_salt_1798649168964.jpg',
  },
  {
    name: 'হলুদ গুঁড়া (২০০ গ্রাম)',
    category: 'মসলা ও লবণ',
    unit: 'প্যাকেট',
    sku: 'SP-302',
    buyPrice: 82,
    sellPrice: 95,
    stock: 22,
    lowStockAlert: 6,
    imageUrl: '/src/assets/images/prod_spices_salt_1798649168964.jpg',
  },
  {
    name: 'সাদা চিনি',
    category: 'চিনি ও গুড়',
    unit: 'কেজি',
    sku: 'SG-401',
    buyPrice: 118,
    sellPrice: 130,
    stock: 60,
    lowStockAlert: 15,
    imageUrl: '/src/assets/images/prod_sugar_flour_1798649166721.jpg',
  },
  {
    name: 'ফার্মের ডিম',
    category: 'দুগ্ধ ও ডিম',
    unit: 'ডজন',
    sku: 'EG-501',
    buyPrice: 132,
    sellPrice: 150,
    stock: 14,
    lowStockAlert: 4,
    imageUrl: '/src/assets/images/prod_eggs_dairy_1798649168136.jpg',
  },
  {
    name: 'প্যাকেট আটা (২ কেজি)',
    category: 'আটা, ময়দা ও সুজি',
    unit: 'প্যাকেট',
    sku: 'FL-601',
    buyPrice: 98,
    sellPrice: 115,
    stock: 28,
    lowStockAlert: 6,
    imageUrl: '/src/assets/images/prod_sugar_flour_1798649166721.jpg',
  },
  {
    name: 'চা পাতা (৪০০ গ্রাম)',
    category: 'চা ও পানীয়',
    unit: 'প্যাকেট',
    sku: 'TE-701',
    buyPrice: 185,
    sellPrice: 210,
    stock: 16,
    lowStockAlert: 5,
    imageUrl: '/src/assets/images/prod_tea_snacks_1798649167132.jpg',
  },
];
