import {
  DishDefinition,
  DishId,
  DrinkDefinition,
  DrinkId,
  PersonalityConfig,
  PersonalityType,
  ToppingDefinition,
  ToppingId,
} from '../types/game';

export const PORTRAIT_PATHS: Record<PersonalityType, string> = {
  impatient: '/src/assets/images/customer_impatient_1796506843592.jpg',
  calm: '/src/assets/images/customer_calm_1796506842753.jpg',
  meticulous: '/src/assets/images/customer_meticulous_1796506843551.jpg',
  angry: '/src/assets/images/customer_angry_1796506843309.jpg',
  regular: '/src/assets/images/customer_regular_1796506844959.jpg',
};

export const BISTRO_BACKDROP_PATH =
  '/src/assets/images/bistro_counter_backdrop_1796506843258.jpg';

export const PERSONALITIES: Record<PersonalityType, PersonalityConfig> = {
  impatient: {
    type: 'impatient',
    label: 'مستعجل',
    shortHint: 'صبره متوسط ويكافئ السرعة بإكرامية ممتازة',
    basePatienceSec: 48,
    patienceDecayMultiplier: 1.15,
    accuracyWeight: 0.35,
    qualityWeight: 0.25,
    speedWeight: 0.4,
    tipMultiplier: 1.3,
    portraitPath: PORTRAIT_PATHS.impatient,
    accentHex: '#D97706',
  },
  calm: {
    type: 'calm',
    label: 'هادئ',
    shortHint: 'ينتظر برحابة صدر لكنه يقدّر جودة الطهي المثالية',
    basePatienceSec: 72,
    patienceDecayMultiplier: 0.8,
    accuracyWeight: 0.35,
    qualityWeight: 0.45,
    speedWeight: 0.2,
    tipMultiplier: 1.1,
    portraitPath: PORTRAIT_PATHS.calm,
    accentHex: '#0F766E',
  },
  meticulous: {
    type: 'meticulous',
    label: 'دقيق',
    shortHint: 'يركز على مطابقة الإضافات والمنع بدقة تامة',
    basePatienceSec: 62,
    patienceDecayMultiplier: 0.95,
    accuracyWeight: 0.55,
    qualityWeight: 0.3,
    speedWeight: 0.15,
    tipMultiplier: 1.25,
    portraitPath: PORTRAIT_PATHS.meticulous,
    accentHex: '#4338CA',
  },
  angry: {
    type: 'angry',
    label: 'عصبي',
    shortHint: 'سريع الغضب من التأخير والأخطاء — قدّمه أولًا',
    basePatienceSec: 46,
    patienceDecayMultiplier: 1.2,
    accuracyWeight: 0.4,
    qualityWeight: 0.3,
    speedWeight: 0.3,
    tipMultiplier: 1.2,
    portraitPath: PORTRAIT_PATHS.angry,
    accentHex: '#B91C1C',
  },
  regular: {
    type: 'regular',
    label: 'زبون دائم',
    shortHint: 'يحب طلبه المعتاد ويدفع بسخاء مع ثبات الجودة',
    basePatienceSec: 64,
    patienceDecayMultiplier: 0.88,
    accuracyWeight: 0.4,
    qualityWeight: 0.35,
    speedWeight: 0.25,
    tipMultiplier: 1.45,
    portraitPath: PORTRAIT_PATHS.regular,
    accentHex: '#15803D',
  },
};

export const TOPPINGS: Record<ToppingId, ToppingDefinition> = {
  cheese: { id: 'cheese', name: 'جبنة شيدر', cost: 4, color: '#F59E0B' },
  lettuce: { id: 'lettuce', name: 'خس طازج', cost: 2, color: '#22C55E' },
  tomato: { id: 'tomato', name: 'طماطم', cost: 2, color: '#EF4444' },
  onion: { id: 'onion', name: 'بصل مشوي', cost: 2, color: '#A855F7' },
  pickles: { id: 'pickles', name: 'مخلل', cost: 2, color: '#65A30D' },
  classic_sauce: {
    id: 'classic_sauce',
    name: 'صوص كلاسيك',
    cost: 3,
    color: '#EA580C',
  },
  spicy_sauce: {
    id: 'spicy_sauce',
    name: 'صوص حار',
    cost: 3,
    color: '#DC2626',
  },
  tahina: { id: 'tahina', name: 'طحينة', cost: 3, color: '#D6B88C' },
};

export const DISHES: Record<DishId, DishDefinition> = {
  classic_burger: {
    id: 'classic_burger',
    name: 'برجر كلاسيك',
    category: 'البرجر',
    price: 55,
    ingredientCost: 16,
    cookDurationSec: 5.5,
    unlockDay: 1,
    allowedToppings: [
      'cheese',
      'lettuce',
      'tomato',
      'onion',
      'pickles',
      'classic_sauce',
      'spicy_sauce',
    ],
    defaultToppings: ['cheese', 'lettuce', 'classic_sauce'],
  },
  double_burger: {
    id: 'double_burger',
    name: 'دبل برجر',
    category: 'البرجر',
    price: 82,
    ingredientCost: 24,
    cookDurationSec: 7.0,
    unlockDay: 1,
    allowedToppings: [
      'cheese',
      'lettuce',
      'tomato',
      'onion',
      'pickles',
      'classic_sauce',
      'spicy_sauce',
    ],
    defaultToppings: ['cheese', 'onion', 'classic_sauce'],
  },
  hotdog: {
    id: 'hotdog',
    name: 'هوت دوج مشوي',
    category: 'الهوت دوج',
    price: 50,
    ingredientCost: 14,
    cookDurationSec: 4.8,
    unlockDay: 2,
    allowedToppings: [
      'cheese',
      'onion',
      'pickles',
      'classic_sauce',
      'spicy_sauce',
    ],
    defaultToppings: ['pickles', 'classic_sauce'],
  },
  kebda: {
    id: 'kebda',
    name: 'ساندوتش كبدة',
    category: 'الأكلات الشعبية',
    price: 56,
    ingredientCost: 16,
    cookDurationSec: 5.2,
    unlockDay: 3,
    allowedToppings: ['onion', 'pickles', 'spicy_sauce', 'tahina'],
    defaultToppings: ['tahina', 'pickles'],
  },
  kofta: {
    id: 'kofta',
    name: 'كفتة مشوية',
    category: 'المشويات',
    price: 80,
    ingredientCost: 25,
    cookDurationSec: 6.8,
    unlockDay: 4,
    allowedToppings: ['tomato', 'onion', 'pickles', 'tahina', 'spicy_sauce'],
    defaultToppings: ['tahina', 'onion', 'tomato'],
  },
  steak: {
    id: 'steak',
    name: 'ستيك مشوي',
    category: 'الستيك',
    price: 118,
    ingredientCost: 38,
    cookDurationSec: 8.0,
    unlockDay: 5,
    supportsDoneness: true,
    allowedToppings: ['cheese', 'onion', 'classic_sauce', 'spicy_sauce'],
    defaultToppings: ['classic_sauce'],
  },
};

export const DRINKS: Record<DrinkId, DrinkDefinition> = {
  none: {
    id: 'none',
    name: 'بدون مشروب',
    price: 0,
    cost: 0,
    unlockDay: 1,
    accentColor: '#94A3B8',
  },
  mango: {
    id: 'mango',
    name: 'عصير مانجو',
    price: 22,
    cost: 6,
    unlockDay: 1,
    accentColor: '#F59E0B',
  },
  lemon_mint: {
    id: 'lemon_mint',
    name: 'ليمون نعناع',
    price: 20,
    cost: 5,
    unlockDay: 2,
    accentColor: '#10B981',
  },
  cola: {
    id: 'cola',
    name: 'مشروب غازي',
    price: 18,
    cost: 5,
    unlockDay: 1,
    accentColor: '#DC2626',
  },
};

export interface UpgradeCatalogItem {
  key: string;
  title: string;
  description: string;
  maxLevel: number;
  basePrice: number;
  priceStep: number;
}

export const UPGRADE_CATALOG: UpgradeCatalogItem[] = [
  {
    key: 'grillSlots',
    title: 'توسيع الشواية',
    description: 'إضافة شعلة طهي جديدة لاستيعاب طلبات أكثر في نفس الوقت.',
    maxLevel: 4,
    basePrice: 120,
    priceStep: 140,
  },
  {
    key: 'grillSpeedLevel',
    title: 'شواية احترافية أسرع',
    description: 'رفع كفاءة الحرارة لتقليل مدة الشواء بنسبة 15% لكل مستوى.',
    maxLevel: 3,
    basePrice: 110,
    priceStep: 140,
  },
  {
    key: 'sweetSpotLevel',
    title: 'منظم حرارة دقيق',
    description: 'توسيع نطاق التسوية المثالية على الشواية وتقليل خطر الاحتراق.',
    maxLevel: 3,
    basePrice: 100,
    priceStep: 120,
  },
  {
    key: 'counterSeats',
    title: 'مقعد إضافي على المنضدة',
    description: 'استقبال 4 زبائن بالتوازي لزيادة مبيعات اليوم.',
    maxLevel: 4,
    basePrice: 180,
    priceStep: 180,
  },
  {
    key: 'ambianceLevel',
    title: 'تحسين أجواء الصالة',
    description: 'مقاعد مريحة وإضاءة دافئة تبطئ نفاد صبر الزبائن بنسبة 15% لكل مستوى.',
    maxLevel: 3,
    basePrice: 95,
    priceStep: 120,
  },
  {
    key: 'drinkAssistant',
    title: 'مساعد المشروبات الآلي',
    description: 'يجهز المشروب المطلوب تلقائيًا بمجرد وضع الوجبة على صينية التجميع.',
    maxLevel: 1,
    basePrice: 220,
    priceStep: 0,
  },
  {
    key: 'grillAssistant',
    title: 'مساعد الشواية (حماية من الاحتراق)',
    description: 'يراقب أول شعلتين ويرفع الطعام تلقائيًا قبل الاحتراق للحفاظ على الجودة.',
    maxLevel: 1,
    basePrice: 320,
    priceStep: 0,
  },
];

export const CUSTOMER_NAMES: Record<PersonalityType, string[]> = {
  impatient: ['كريم', 'يارا', 'زياد', 'مرام'],
  calm: ['سلمى', 'عمر', 'نادين', 'طارق'],
  meticulous: ['أ. شريف', 'د. ليلى', 'م. هاني', 'رنا'],
  angry: ['رامي', 'مصطفى', 'وائل', 'باسم'],
  regular: ['عم محمود', 'حسام', 'أميرة', 'أبو يوسف'],
};

export function getDayTargetRevenue(day: number): number {
  return Math.round(200 + (day - 1) * 90);
}

export function getDayDurationSec(day: number): number {
  return Math.min(130, 90 + (day - 1) * 8);
}

export function getCustomersQuotaForDay(day: number): number {
  return Math.min(15, 5 + day * 2);
}
