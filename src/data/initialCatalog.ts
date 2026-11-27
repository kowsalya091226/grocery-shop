import type { Category, ChennaiArea, Product } from '../types/domain';
import type { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'kowsalya091226@gmail.com';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_chennai_grocery_1795775864966.jpg';

export const CHENNAI_DEFAULT_CENTER: { label: string; lat: number; lng: number } = {
  label: 'T. Nagar, Chennai',
  lat: 13.0418,
  lng: 80.2341,
};

export const CHENNAI_AREAS: ChennaiArea[] = [
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341, pincode: '600017' },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565, pincode: '600020' },
  { name: 'Anna Nagar', lat: 13.085, lng: 80.2101, pincode: '600040' },
  { name: 'Velachery', lat: 12.9815, lng: 80.218, pincode: '600042' },
  { name: 'Mylapore', lat: 13.0368, lng: 80.2676, pincode: '600004' },
  { name: 'Nungambakkam', lat: 13.0569, lng: 80.2425, pincode: '600034' },
  { name: 'Kodambakkam', lat: 13.0521, lng: 80.2255, pincode: '600024' },
  { name: 'Thiruvanmiyur', lat: 12.983, lng: 80.2594, pincode: '600041' },
  { name: 'Guindy', lat: 13.0067, lng: 80.2206, pincode: '600032' },
  { name: 'Porur', lat: 13.0382, lng: 80.1565, pincode: '600116' },
  { name: 'Tambaram', lat: 12.9249, lng: 80.1, pincode: '600045' },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462, pincode: '600044' },
  { name: 'Perambur', lat: 13.1187, lng: 80.2332, pincode: '600011' },
  { name: 'Royapettah', lat: 13.054, lng: 80.2641, pincode: '600014' },
  { name: 'Sholinganallur', lat: 12.901, lng: 80.2279, pincode: '600119' },
  { name: 'Besant Nagar', lat: 13.0002, lng: 80.2668, pincode: '600090' },
];

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat_vegetables',
    name: 'Vegetables',
    slug: 'vegetables',
    description: 'Farm-fresh daily vegetables sourced across Chennai local markets.',
    sortOrder: 1,
  },
  {
    id: 'cat_fruits',
    name: 'Fruits',
    slug: 'fruits',
    description: 'Seasonal bananas, mangoes, citrus, and fresh table fruits.',
    sortOrder: 2,
  },
  {
    id: 'cat_rice_grains',
    name: 'Rice and grains',
    slug: 'rice-and-grains',
    description: 'Ponni rice, Sona Masoori, Idli rice, and whole millets.',
    sortOrder: 3,
  },
  {
    id: 'cat_pulses',
    name: 'Pulses',
    slug: 'pulses',
    description: 'Toor dal, urad dal, moong dal, and traditional lentils.',
    sortOrder: 4,
  },
  {
    id: 'cat_cooking_oil',
    name: 'Cooking oil',
    slug: 'cooking-oil',
    description: 'Cold-pressed gingelly, groundnut, sunflower, and coconut oils.',
    sortOrder: 5,
  },
  {
    id: 'cat_dairy',
    name: 'Dairy products',
    slug: 'dairy-products',
    description: 'Fresh milk, curd, paneer, and ghee from neighbourhood dairies.',
    sortOrder: 6,
  },
  {
    id: 'cat_essentials',
    name: 'Grocery essentials',
    slug: 'grocery-essentials',
    description: 'Sugar, salt, jaggery, spices, tea, and everyday pantry staples.',
    sortOrder: 7,
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod_tomato',
    name: 'Tomato',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/prod_fresh_tomatoes_1795775865165.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_onion',
    name: 'Onion',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_onion_1795781660561.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_potato',
    name: 'Potato',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_potato_1795781661890.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_carrot',
    name: 'Carrot',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_carrot_1795781661286.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_brinjal',
    name: 'Brinjal',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_brinjal_1795781660994.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_beans',
    name: 'Beans',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_beans_1795781661092.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_cabbage',
    name: 'Cabbage',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_cabbage_1795781661776.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_cauliflower',
    name: 'Cauliflower',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 piece',
    imageUrl: '/src/assets/images/item_cauliflower_1795781661521.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_green_chilli',
    name: 'Green Chilli',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_green_chilli_1795781662704.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_drumstick',
    name: 'Drumstick',
    categoryId: 'cat_vegetables',
    categoryName: 'Vegetables',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_drumstick_1795781662075.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_banana',
    name: 'Banana',
    categoryId: 'cat_fruits',
    categoryName: 'Fruits',
    unit: '1 dozen',
    imageUrl: '/src/assets/images/item_banana_1795781662304.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_apple',
    name: 'Apple',
    categoryId: 'cat_fruits',
    categoryName: 'Fruits',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_apple_1795781662374.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_orange',
    name: 'Orange',
    categoryId: 'cat_fruits',
    categoryName: 'Fruits',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_orange_1795781662078.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_rice',
    name: 'Rice',
    categoryId: 'cat_rice_grains',
    categoryName: 'Rice and grains',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_rice.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_dal',
    name: 'Toor Dal',
    categoryId: 'cat_pulses',
    categoryName: 'Pulses',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_toor_dal_1795781663315.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_urad_dal',
    name: 'Urad Dal',
    categoryId: 'cat_pulses',
    categoryName: 'Pulses',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_urad_dal_1795781663191.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_sugar',
    name: 'Sugar',
    categoryId: 'cat_essentials',
    categoryName: 'Grocery essentials',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_sugar.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_cooking_oil',
    name: 'Cooking Oil',
    categoryId: 'cat_cooking_oil',
    categoryName: 'Cooking oil',
    unit: '1 litre',
    imageUrl: '/src/assets/images/item_cooking_oil_1795781664047.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_milk',
    name: 'Milk',
    categoryId: 'cat_dairy',
    categoryName: 'Dairy products',
    unit: '1 litre',
    imageUrl: '/src/assets/images/item_milk_1795781664611.jpg',
    imageFocalPoint: 'center center',
    isPopular: true,
    isActive: true,
  },
  {
    id: 'prod_wheat_flour',
    name: 'Wheat Flour',
    categoryId: 'cat_rice_grains',
    categoryName: 'Rice and grains',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_wheat_flour_1795781665262.jpg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_rava',
    name: 'Rava',
    categoryId: 'cat_rice_grains',
    categoryName: 'Rice and grains',
    unit: '1 kg',
    imageUrl: '/src/assets/images/item_rava.svg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_tea_powder',
    name: 'Tea Powder',
    categoryId: 'cat_essentials',
    categoryName: 'Grocery essentials',
    unit: '250 g',
    imageUrl: '/src/assets/images/item_tea_powder.svg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_egg',
    name: 'Egg',
    categoryId: 'cat_dairy',
    categoryName: 'Dairy products',
    unit: '1 piece',
    imageUrl: '/src/assets/images/item_egg.svg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
  {
    id: 'prod_coconut',
    name: 'Coconut',
    categoryId: 'cat_essentials',
    categoryName: 'Grocery essentials',
    unit: '1 piece',
    imageUrl: '/src/assets/images/item_coconut.svg',
    imageFocalPoint: 'center center',
    isPopular: false,
    isActive: true,
  },
];

export const SAMPLE_SHOPS: Array<{
  key: 'quickart' | 'freshmart' | 'dailymart';
  name: 'Quickart' | 'Freshmart' | 'Dailymart';
  area: string;
  tagline: string;
}> = [
  { key: 'quickart', name: 'Quickart', area: 'T. Nagar (Sample)', tagline: 'Sample Quick-Delivery Store' },
  { key: 'freshmart', name: 'Freshmart', area: 'Adyar (Sample)', tagline: 'Sample Fresh Produce Store' },
  { key: 'dailymart', name: 'Dailymart', area: 'Anna Nagar (Sample)', tagline: 'Sample Daily Value Store' },
];

export const SAMPLE_PRICE_MATRIX: Record<
  string,
  { quickart: number; freshmart: number; dailymart: number }
> = {
  prod_tomato: { quickart: 35, freshmart: 40, dailymart: 32 },
  prod_onion: { quickart: 45, freshmart: 42, dailymart: 48 },
  prod_potato: { quickart: 30, freshmart: 34, dailymart: 32 },
  prod_carrot: { quickart: 50, freshmart: 45, dailymart: 55 },
  prod_brinjal: { quickart: 40, freshmart: 38, dailymart: 42 },
  prod_beans: { quickart: 60, freshmart: 55, dailymart: 58 },
  prod_cabbage: { quickart: 35, freshmart: 38, dailymart: 32 },
  prod_cauliflower: { quickart: 40, freshmart: 45, dailymart: 42 },
  prod_green_chilli: { quickart: 70, freshmart: 65, dailymart: 75 },
  prod_drumstick: { quickart: 60, freshmart: 55, dailymart: 62 },
  prod_banana: { quickart: 50, freshmart: 55, dailymart: 48 },
  prod_apple: { quickart: 160, freshmart: 150, dailymart: 170 },
  prod_orange: { quickart: 90, freshmart: 95, dailymart: 85 },
  prod_rice: { quickart: 65, freshmart: 70, dailymart: 62 },
  prod_dal: { quickart: 120, freshmart: 115, dailymart: 125 },
  prod_urad_dal: { quickart: 110, freshmart: 105, dailymart: 115 },
  prod_sugar: { quickart: 45, freshmart: 44, dailymart: 46 },
  prod_cooking_oil: { quickart: 150, freshmart: 145, dailymart: 155 },
  prod_milk: { quickart: 30, freshmart: 32, dailymart: 31 },
  prod_wheat_flour: { quickart: 48, freshmart: 50, dailymart: 45 },
  prod_rava: { quickart: 55, freshmart: 52, dailymart: 58 },
  prod_tea_powder: { quickart: 95, freshmart: 100, dailymart: 90 },
  prod_egg: { quickart: 7, freshmart: 8, dailymart: 7.5 },
  prod_coconut: { quickart: 35, freshmart: 38, dailymart: 32 },
};

export const SAMPLE_DATA_LAST_UPDATED = '27 Nov 2026, 09:30 AM';

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function toMillis(val?: Timestamp | Date | string | null): number {
  if (!val) return 0;
  if (typeof val === 'string') return Date.parse(val) || 0;
  if (val instanceof Date) return val.getTime();
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return 0;
}

export function formatTimestamp(val?: Timestamp | Date | string | null): string {
  const ms = toMillis(val);
  if (!ms) return 'Recently updated';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function sanitizeSlugId(prefix: string, name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${slug || 'item'}_${suffix}`;
}

export const SUGGESTED_CHENNAI_PRICES: Record<string, number> = {
  prod_tomato: 35,
  prod_onion: 45,
  prod_potato: 32,
  prod_carrot: 50,
  prod_brinjal: 40,
  prod_beans: 58,
  prod_cabbage: 35,
  prod_cauliflower: 42,
  prod_green_chilli: 70,
  prod_drumstick: 60,
  prod_banana: 50,
  prod_apple: 160,
  prod_orange: 90,
  prod_rice: 65,
  prod_dal: 120,
  prod_urad_dal: 110,
  prod_sugar: 45,
  prod_cooking_oil: 150,
  prod_milk: 31,
  prod_wheat_flour: 48,
  prod_rava: 55,
  prod_tea_powder: 95,
  prod_egg: 7.5,
  prod_coconut: 35,
};

export function getSuggestedChennaiPrice(product: Product, shopIndex = 0): number {
  const matrix = SAMPLE_PRICE_MATRIX[product.id];
  if (matrix) {
    const mod = shopIndex % 3;
    if (mod === 0) return matrix.quickart;
    if (mod === 1) return matrix.freshmart;
    return matrix.dailymart;
  }

  let base = SUGGESTED_CHENNAI_PRICES[product.id];
  if (!base) {
    const cat = product.categoryName.toLowerCase();
    if (cat.includes('oil')) base = 150;
    else if (cat.includes('pulse') || cat.includes('dal')) base = 115;
    else if (cat.includes('fruit')) base = 100;
    else if (cat.includes('dairy')) base = 32;
    else if (cat.includes('rice') || cat.includes('grain')) base = 58;
    else if (cat.includes('vegetable')) base = 46;
    else base = 55;
  }

  if (shopIndex <= 0) return base;

  let hash = 0;
  for (let i = 0; i < product.id.length; i += 1) {
    hash = (hash * 31 + product.id.charCodeAt(i)) % 97;
  }
  const offsetSteps = [-3, -2, 2, 4, 5, -2, 3, 4];
  const delta = offsetSteps[(hash + shopIndex) % offsetSteps.length];
  return Math.max(5, Math.round((base + delta) * 2) / 2);
}
