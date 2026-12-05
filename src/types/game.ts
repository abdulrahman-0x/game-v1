export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'DAY_SUMMARY'
  | 'UPGRADE_SHOP';

export type PersonalityType =
  | 'impatient'
  | 'calm'
  | 'meticulous'
  | 'angry'
  | 'regular';

export type DishId =
  | 'classic_burger'
  | 'double_burger'
  | 'hotdog'
  | 'kofta'
  | 'kebda'
  | 'steak';

export type ToppingId =
  | 'cheese'
  | 'lettuce'
  | 'tomato'
  | 'onion'
  | 'pickles'
  | 'classic_sauce'
  | 'spicy_sauce'
  | 'tahina';

export type DrinkId = 'none' | 'mango' | 'lemon_mint' | 'cola';

export type CookStage = 'raw' | 'cooking' | 'perfect' | 'burnt';

export type DonenessTarget = 'medium' | 'well_done';

export interface DishDefinition {
  id: DishId;
  name: string;
  category: string;
  price: number;
  ingredientCost: number;
  cookDurationSec: number;
  unlockDay: number;
  supportsDoneness?: boolean;
  allowedToppings: ToppingId[];
  defaultToppings: ToppingId[];
}

export interface ToppingDefinition {
  id: ToppingId;
  name: string;
  cost: number;
  color: string;
}

export interface DrinkDefinition {
  id: DrinkId;
  name: string;
  price: number;
  cost: number;
  unlockDay: number;
  accentColor: string;
}

export interface PersonalityConfig {
  type: PersonalityType;
  label: string;
  shortHint: string;
  basePatienceSec: number;
  patienceDecayMultiplier: number;
  accuracyWeight: number;
  qualityWeight: number;
  speedWeight: number;
  tipMultiplier: number;
  portraitPath: string;
  accentHex: string;
}

export interface CustomerOrder {
  dishId: DishId;
  requiredToppings: ToppingId[];
  excludedToppings: ToppingId[];
  donenessTarget?: DonenessTarget;
  drinkId: DrinkId;
  totalPrice: number;
  noteText: string;
}

export interface ActiveCustomer {
  instanceId: string;
  seatIndex: number;
  name: string;
  personality: PersonalityType;
  patience: number;
  maxPatience: number;
  mood: number; // 0 to 100
  order: CustomerOrder;
  arrivedAtMs: number;
  isReturningRegular: boolean;
  visitsCount: number;
  reactionMessage?: string;
}

export interface GrillSlot {
  slotIndex: number;
  dishId: DishId | null;
  progress: number; // 0 to 100+ (perfect window ~62..86, >96 burnt)
  stage: CookStage;
  startedAtMs: number | null;
  lockedByHelper?: boolean;
}

export interface AssemblyTray {
  dishId: DishId | null;
  cookQuality: number; // 0..100
  cookStage: CookStage | null;
  toppings: ToppingId[];
  drinkId: DrinkId;
}

export interface UpgradesState {
  grillSlots: number; // 2 -> 3 -> 4
  grillSpeedLevel: number; // 1..3
  sweetSpotLevel: number; // 1..3
  counterSeats: number; // 3 -> 4
  ambianceLevel: number; // 1..3 (slows patience decay)
  drinkAssistant: boolean; // auto-pours requested drink onto tray when dish is plated
  grillAssistant: boolean; // prevents burning on slot 0 or auto-alerts
}

export interface ServeFeedback {
  id: string;
  seatIndex: number;
  customerName: string;
  satisfaction: number;
  tip: number;
  earned: number;
  verdictLabel: string;
  comment: string;
  isPositive: boolean;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  personality: PersonalityType;
  rating: number; // 1..5
  comment: string;
}

export interface DayStats {
  dayNumber: number;
  targetRevenue: number;
  revenue: number;
  tips: number;
  ingredientCosts: number;
  wasteCosts: number;
  customersServed: number;
  customersLeft: number;
  perfectCooks: number;
  exactOrders: number;
  satisfactionSum: number;
  reviews: CustomerReview[];
}

export interface RegularCustomerRecord {
  name: string;
  favoriteDishId: DishId;
  favoriteToppings: ToppingId[];
  favoriteDrinkId: DrinkId;
  visits: number;
  loyalty: number; // 0..100
}

export interface RestaurantSave {
  restaurantName: string;
  day: number;
  cash: number;
  reputation: number; // 1.0 .. 5.0
  totalReviewsCount: number;
  totalCustomersServed: number;
  upgrades: UpgradesState;
  regulars: RegularCustomerRecord[];
  unlockedDishes: DishId[];
}
