import {
  CUSTOMER_NAMES,
  DISHES,
  DRINKS,
  PERSONALITIES,
  TOPPINGS,
  UpgradeCatalogItem,
} from '../data/gameCatalog';
import {
  ActiveCustomer,
  AssemblyTray,
  CookStage,
  CustomerOrder,
  DishId,
  DonenessTarget,
  DrinkId,
  PersonalityType,
  RegularCustomerRecord,
  RestaurantSave,
  ServeFeedback,
  ToppingId,
  UpgradesState,
} from '../types/game';

const SAVE_STORAGE_KEY = 'matam_ala_mazajak_save_v1';

export function createInitialSave(
  restaurantName = 'مطعم على مزاجك'
): RestaurantSave {
  return {
    restaurantName,
    day: 1,
    cash: 120,
    reputation: 4.2,
    totalReviewsCount: 3,
    totalCustomersServed: 0,
    upgrades: {
      grillSlots: 2,
      grillSpeedLevel: 1,
      sweetSpotLevel: 1,
      counterSeats: 3,
      ambianceLevel: 1,
      drinkAssistant: false,
      grillAssistant: false,
    },
    regulars: [
      {
        name: 'عم محمود',
        favoriteDishId: 'classic_burger',
        favoriteToppings: ['cheese', 'onion', 'classic_sauce'],
        favoriteDrinkId: 'mango',
        visits: 1,
        loyalty: 60,
      },
    ],
    unlockedDishes: ['classic_burger', 'double_burger'],
  };
}

export function loadSave(): RestaurantSave | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RestaurantSave;
    if (!parsed || typeof parsed.day !== 'number' || !parsed.upgrades) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function persistSave(save: RestaurantSave): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getUnlockedDishesForDay(day: number): DishId[] {
  return (Object.keys(DISHES) as DishId[]).filter(
    (id) => DISHES[id].unlockDay <= day
  );
}

export function getUnlockedDrinksForDay(day: number): DrinkId[] {
  return (Object.keys(DRINKS) as DrinkId[]).filter(
    (id) => id !== 'none' && DRINKS[id].unlockDay <= day
  );
}

export function getSweetSpotRange(sweetSpotLevel: number): {
  min: number;
  max: number;
  burnAt: number;
} {
  // Generous sweet spot & delayed burn so players have time to assemble orders
  // Level 1: 56..90, burn at 114
  // Level 2: 52..93, burn at 118
  // Level 3: 48..96, burn at 122
  const extra = (sweetSpotLevel - 1) * 4;
  return {
    min: 56 - extra,
    max: 90 + Math.floor(extra * 0.75),
    burnAt: 114 + (sweetSpotLevel - 1) * 4,
  };
}

export function computeCookStage(
  progress: number,
  sweetSpotLevel: number
): CookStage {
  const { min, max, burnAt } = getSweetSpotRange(sweetSpotLevel);
  if (progress >= burnAt) return 'burnt';
  if (progress >= min && progress <= max) return 'perfect';
  if (progress < 32) return 'raw';
  return 'cooking';
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateCustomer(
  day: number,
  seatIndex: number,
  upgrades: UpgradesState,
  regulars: RegularCustomerRecord[],
  existingNames: string[]
): ActiveCustomer {
  const availablePersonalities: PersonalityType[] =
    day <= 2
      ? ['calm', 'impatient', 'meticulous', 'regular']
      : ['calm', 'impatient', 'meticulous', 'angry', 'regular'];

  const personality = pickRandom(availablePersonalities);
  const config = PERSONALITIES[personality];

  const unlockedDishes = getUnlockedDishesForDay(day);
  const unlockedDrinks = getUnlockedDrinksForDay(day);

  let customerName = '';
  let dishId: DishId = pickRandom(unlockedDishes);
  let requiredToppings: ToppingId[] = [];
  let excludedToppings: ToppingId[] = [];
  let drinkId: DrinkId = 'none';
  let isReturningRegular = false;
  let visitsCount = 1;
  let noteText = '';
  let donenessTarget: DonenessTarget | undefined;

  if (personality === 'regular' && regulars.length > 0 && Math.random() < 0.75) {
    const candidatePool = regulars.filter(
      (r) => !existingNames.includes(r.name)
    );
    const chosen =
      candidatePool.length > 0
        ? pickRandom(candidatePool)
        : pickRandom(regulars);
    customerName = chosen.name;
    dishId = unlockedDishes.includes(chosen.favoriteDishId)
      ? chosen.favoriteDishId
      : unlockedDishes[0];
    requiredToppings = chosen.favoriteToppings.filter((t) =>
      DISHES[dishId].allowedToppings.includes(t)
    );
    drinkId =
      chosen.favoriteDrinkId !== 'none' &&
      unlockedDrinks.includes(chosen.favoriteDrinkId)
        ? chosen.favoriteDrinkId
        : 'none';
    isReturningRegular = true;
    visitsCount = chosen.visits + 1;
    noteText = 'طلبي المعتاد لو سمحت!';
  } else {
    const namesPool = CUSTOMER_NAMES[personality].filter(
      (n) => !existingNames.includes(n)
    );
    customerName =
      namesPool.length > 0
        ? pickRandom(namesPool)
        : pickRandom(CUSTOMER_NAMES[personality]);

    const dish = DISHES[dishId];
    const baseToppings = [...dish.allowedToppings];
    const shuffled = [...baseToppings].sort(() => Math.random() - 0.5);
    const maxToppingsForDay = day <= 2 ? 2 : 3;
    const targetCount =
      personality === 'meticulous'
        ? Math.min(maxToppingsForDay + 1, 3)
        : Math.min(maxToppingsForDay, Math.floor(Math.random() * 2) + 1);

    requiredToppings = shuffled.slice(0, targetCount);

    const remaining = shuffled.slice(targetCount);
    if (
      remaining.length > 0 &&
      (personality === 'meticulous' || (day >= 2 && Math.random() < 0.3))
    ) {
      excludedToppings = [remaining[0]];
    }

    if (Math.random() < (day >= 2 ? 0.68 : 0.5)) {
      drinkId = pickRandom(unlockedDrinks);
    }

    if (dish.supportsDoneness) {
      donenessTarget = Math.random() < 0.55 ? 'medium' : 'well_done';
    }

    if (excludedToppings.length > 0) {
      noteText = `بدون ${TOPPINGS[excludedToppings[0]].name} نهائيًا`;
    } else if (personality === 'impatient') {
      noteText = 'مستعجل جدًا لو أمكن بسرعة';
    } else if (personality === 'calm') {
      noteText = 'على مهلك، المهم التسوية المظبوطة';
    } else if (personality === 'meticulous') {
      noteText = 'تأكد من كل الإضافات بالضبط';
    } else if (personality === 'angry') {
      noteText = 'بلاش أي غلط في الطلب!';
    }
  }

  const dishDef = DISHES[dishId];
  const drinkDef = DRINKS[drinkId];
  const totalPrice = dishDef.price + drinkDef.price;

  // Ambiance upgrade slows patience decay; base patience scales slightly gentler early on
  const ambianceBonus = 1 + (upgrades.ambianceLevel - 1) * 0.14;
  const maxPatience = Math.round(config.basePatienceSec * ambianceBonus);

  const order: CustomerOrder = {
    dishId,
    requiredToppings,
    excludedToppings,
    donenessTarget,
    drinkId,
    totalPrice,
    noteText,
  };

  return {
    instanceId: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    seatIndex,
    name: customerName,
    personality,
    patience: maxPatience,
    maxPatience,
    mood: personality === 'angry' ? 74 : 88,
    order,
    arrivedAtMs: Date.now(),
    isReturningRegular,
    visitsCount,
  };
}

export function evaluateOrderDelivery(
  customer: ActiveCustomer,
  tray: AssemblyTray
): {
  feedback: ServeFeedback;
  isExactOrder: boolean;
  isPerfectCook: boolean;
  rating: number;
  ingredientCost: number;
} {
  const config = PERSONALITIES[customer.personality];
  const order = customer.order;
  const targetDish = DISHES[order.dishId];
  const targetDrink = DRINKS[order.drinkId];

  const ingredientCost =
    targetDish.ingredientCost +
    (tray.drinkId !== 'none' ? DRINKS[tray.drinkId].cost : 0) +
    tray.toppings.reduce((sum, t) => sum + TOPPINGS[t].cost, 0);

  // 1. Wrong main dish is a critical failure
  if (!tray.dishId || tray.dishId !== order.dishId) {
    return {
      feedback: {
        id: `fb_${Date.now()}`,
        seatIndex: customer.seatIndex,
        customerName: customer.name,
        satisfaction: 15,
        tip: 0,
        earned: Math.round(order.totalPrice * 0.25),
        verdictLabel: 'طبق خاطئ!',
        comment: `هذا ليس ${targetDish.name} الذي طلبته!`,
        isPositive: false,
      },
      isExactOrder: false,
      isPerfectCook: false,
      rating: 1,
      ingredientCost,
    };
  }

  // 2. Accuracy Score (required toppings, excluded toppings, drink)
  let accuracyPoints = 100;
  let missingCount = 0;
  let extraForbiddenCount = 0;

  for (const req of order.requiredToppings) {
    if (!tray.toppings.includes(req)) {
      missingCount++;
    }
  }
  for (const excl of order.excludedToppings) {
    if (tray.toppings.includes(excl)) {
      extraForbiddenCount++;
    }
  }

  const wrongExtraToppings = tray.toppings.filter(
    (t) =>
      !order.requiredToppings.includes(t) &&
      !order.excludedToppings.includes(t)
  ).length;

  accuracyPoints -= missingCount * 24;
  accuracyPoints -= extraForbiddenCount * 40;
  accuracyPoints -= wrongExtraToppings * 12;

  const drinkMatched = tray.drinkId === order.drinkId;
  if (!drinkMatched) {
    accuracyPoints -= order.drinkId === 'none' ? 10 : 28;
  }

  accuracyPoints = Math.max(0, Math.min(100, accuracyPoints));
  const isExactOrder =
    missingCount === 0 &&
    extraForbiddenCount === 0 &&
    wrongExtraToppings === 0 &&
    drinkMatched;

  // 3. Cook quality score
  const isPerfectCook = tray.cookStage === 'perfect';
  const qualityScore =
    tray.cookStage === 'burnt'
      ? 15
      : tray.cookStage === 'perfect'
      ? 100
      : Math.max(40, tray.cookQuality);

  // 4. Speed / Patience score
  const patienceRatio = Math.max(0, customer.patience / customer.maxPatience);
  const speedScore = Math.round(Math.min(100, patienceRatio * 125));

  // Weighted final satisfaction
  const rawSatisfaction =
    accuracyPoints * config.accuracyWeight +
    qualityScore * config.qualityWeight +
    speedScore * config.speedWeight;

  // Mood modifier
  const moodBonus = (customer.mood - 70) * 0.15;
  const satisfaction = Math.round(
    Math.max(5, Math.min(100, rawSatisfaction + moodBonus))
  );

  // Calculate price & tip
  let paidRatio = 1.0;
  if (satisfaction < 45) paidRatio = 0.65;
  else if (satisfaction < 65) paidRatio = 0.85;

  const baseEarned = Math.round(
    (targetDish.price + (drinkMatched ? targetDrink.price : 0)) * paidRatio
  );

  let tip = 0;
  if (satisfaction >= 85) {
    tip = Math.round(baseEarned * 0.22 * config.tipMultiplier);
  } else if (satisfaction >= 70) {
    tip = Math.round(baseEarned * 0.1 * config.tipMultiplier);
  }

  const rating =
    satisfaction >= 90
      ? 5
      : satisfaction >= 75
      ? 4
      : satisfaction >= 55
      ? 3
      : satisfaction >= 35
      ? 2
      : 1;

  let verdictLabel = 'خدمة مقبولة';
  let comment = 'شكرًا على الوجبة.';

  if (satisfaction >= 90) {
    verdictLabel = 'ممتاز على المزاج!';
    comment = customer.isReturningRegular
      ? 'دائمًا بنفس الجودة الرائعة، أراكم قريبًا!'
      : 'طعم مثالي وخدمة سريعة ومضبوطة!';
  } else if (satisfaction >= 75) {
    verdictLabel = 'جيد جدًا';
    comment = !isPerfectCook
      ? 'الطلب صحيح لكن التسوية كانت تحتاج دقة أكثر.'
      : 'تجربة طيبة وسأعود مجددًا.';
  } else if (extraForbiddenCount > 0) {
    verdictLabel = 'خطأ في المكونات';
    comment = `طلبت بدون ${TOPPINGS[order.excludedToppings[0]].name} ووصلني بالخطأ!`;
  } else if (!drinkMatched && order.drinkId !== 'none') {
    verdictLabel = 'المشروب ناقص';
    comment = `نسيت ${targetDrink.name} مع الطلب.`;
  } else if (missingCount > 0) {
    verdictLabel = 'إضافات ناقصة';
    comment = 'بعض الإضافات المطلوبة لم تكن موجودة.';
  } else if (tray.cookStage === 'burnt') {
    verdictLabel = 'طعام محترق';
    comment = 'اللحم محترق قليلًا وأفسد الطعم.';
  } else {
    verdictLabel = 'تأخير في التقديم';
    comment = 'الانتظار كان طويلًا هذه المرة.';
  }

  return {
    feedback: {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      seatIndex: customer.seatIndex,
      customerName: customer.name,
      satisfaction,
      tip,
      earned: baseEarned + tip,
      verdictLabel,
      comment,
      isPositive: satisfaction >= 70,
    },
    isExactOrder,
    isPerfectCook,
    rating,
    ingredientCost,
  };
}

export function getUpgradeCurrentValue(
  upgrades: UpgradesState,
  key: string
): number {
  switch (key) {
    case 'grillSlots':
      return upgrades.grillSlots;
    case 'grillSpeedLevel':
      return upgrades.grillSpeedLevel;
    case 'sweetSpotLevel':
      return upgrades.sweetSpotLevel;
    case 'counterSeats':
      return upgrades.counterSeats;
    case 'ambianceLevel':
      return upgrades.ambianceLevel;
    case 'drinkAssistant':
      return upgrades.drinkAssistant ? 1 : 0;
    case 'grillAssistant':
      return upgrades.grillAssistant ? 1 : 0;
    default:
      return 0;
  }
}

export function getUpgradeLevelCountForPrice(
  upgrades: UpgradesState,
  key: string
): number {
  switch (key) {
    case 'grillSlots':
      return upgrades.grillSlots - 2; // starts at 2
    case 'counterSeats':
      return upgrades.counterSeats - 3; // starts at 3
    case 'grillSpeedLevel':
    case 'sweetSpotLevel':
    case 'ambianceLevel':
      return (upgrades[key] as number) - 1; // starts at 1
    case 'drinkAssistant':
      return upgrades.drinkAssistant ? 1 : 0;
    case 'grillAssistant':
      return upgrades.grillAssistant ? 1 : 0;
    default:
      return 0;
  }
}

export function getUpgradePrice(
  item: UpgradeCatalogItem,
  upgrades: UpgradesState
): number {
  const purchasedSteps = getUpgradeLevelCountForPrice(upgrades, item.key);
  return item.basePrice + purchasedSteps * item.priceStep;
}

export function isUpgradeMaxed(
  item: UpgradeCatalogItem,
  upgrades: UpgradesState
): boolean {
  return getUpgradeCurrentValue(upgrades, item.key) >= item.maxLevel;
}

export function applyUpgradePurchase(
  save: RestaurantSave,
  item: UpgradeCatalogItem
): RestaurantSave {
  if (isUpgradeMaxed(item, save.upgrades)) return save;
  const price = getUpgradePrice(item, save.upgrades);
  if (save.cash < price) return save;

  const nextUpgrades = { ...save.upgrades };
  switch (item.key) {
    case 'grillSlots':
      nextUpgrades.grillSlots += 1;
      break;
    case 'grillSpeedLevel':
      nextUpgrades.grillSpeedLevel += 1;
      break;
    case 'sweetSpotLevel':
      nextUpgrades.sweetSpotLevel += 1;
      break;
    case 'counterSeats':
      nextUpgrades.counterSeats += 1;
      break;
    case 'ambianceLevel':
      nextUpgrades.ambianceLevel += 1;
      break;
    case 'drinkAssistant':
      nextUpgrades.drinkAssistant = true;
      break;
    case 'grillAssistant':
      nextUpgrades.grillAssistant = true;
      break;
  }

  return {
    ...save,
    cash: save.cash - price,
    upgrades: nextUpgrades,
  };
}
