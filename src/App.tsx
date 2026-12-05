import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Star,
  Coins,
  Clock,
  Target,
  Home,
} from 'lucide-react';
import {
  DISHES,
  PERSONALITIES,
  UpgradeCatalogItem,
  getCustomersQuotaForDay,
  getDayDurationSec,
  getDayTargetRevenue,
} from './data/gameCatalog';
import {
  ActiveCustomer,
  AssemblyTray,
  DayStats,
  DishId,
  DrinkId,
  GamePhase,
  GrillSlot,
  RestaurantSave,
  ServeFeedback,
  ToppingId,
} from './types/game';
import {
  applyUpgradePurchase,
  clearSave,
  computeCookStage,
  createInitialSave,
  evaluateOrderDelivery,
  generateCustomer,
  getSweetSpotRange,
  getUnlockedDishesForDay,
  getUnlockedDrinksForDay,
  loadSave,
  persistSave,
} from './utils/gameLogic';
import { soundFx } from './utils/soundFx';
import { TitleScreen } from './components/TitleScreen';
import { DaySummaryModal } from './components/DaySummaryModal';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import {
  BistroViewport3D,
  CameraPreset,
} from './components/BistroViewport3D';
import { KitchenControlDock3D } from './components/KitchenControlDock3D';

function createEmptyGrill(count: number): GrillSlot[] {
  return Array.from({ length: count }, (_, idx) => ({
    slotIndex: idx,
    dishId: null,
    progress: 0,
    stage: 'raw',
    startedAtMs: null,
  }));
}

function createEmptyTray(): AssemblyTray {
  return {
    dishId: null,
    cookQuality: 0,
    cookStage: null,
    toppings: [],
    drinkId: 'none',
  };
}

function createFreshDayStats(dayNumber: number): DayStats {
  return {
    dayNumber,
    targetRevenue: getDayTargetRevenue(dayNumber),
    revenue: 0,
    tips: 0,
    ingredientCosts: 0,
    wasteCosts: 0,
    customersServed: 0,
    customersLeft: 0,
    perfectCooks: 0,
    exactOrders: 0,
    satisfactionSum: 0,
    reviews: [],
  };
}

export default function App() {
  const [save, setSave] = useState<RestaurantSave>(() => {
    return loadSave() || createInitialSave();
  });
  const [hasStoredSave, setHasStoredSave] = useState<boolean>(() => {
    return loadSave() !== null;
  });

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [cameraLocked, setCameraLocked] = useState(false);

  // Active Day Simulation State
  const [timeRemaining, setTimeRemaining] = useState<number>(85);
  const [customers, setCustomers] = useState<ActiveCustomer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );
  const [grillSlots, setGrillSlots] = useState<GrillSlot[]>(() =>
    createEmptyGrill(2)
  );
  const [tray, setTray] = useState<AssemblyTray>(() => createEmptyTray());
  const [dayStats, setDayStats] = useState<DayStats>(() =>
    createFreshDayStats(1)
  );
  const [feedbacks, setFeedbacks] = useState<ServeFeedback[]>([]);

  const spawnedTodayRef = useRef<number>(0);
  const spawnCooldownRef = useRef<number>(1.5);
  const perfectAlertedSlotsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (hasStoredSave) {
      persistSave(save);
    }
  }, [save, hasStoredSave]);

  const toggleMute = () => {
    const next = !muted;
    soundFx.muted = next;
    setMuted(next);
  };

  const beginWorkDay = (activeSave: RestaurantSave) => {
    const duration = getDayDurationSec(activeSave.day);
    spawnedTodayRef.current = 0;
    spawnCooldownRef.current = 1.0;
    perfectAlertedSlotsRef.current.clear();

    setTimeRemaining(duration);
    setCustomers([]);
    setSelectedCustomerId(null);
    setGrillSlots(createEmptyGrill(activeSave.upgrades.grillSlots));
    setTray(createEmptyTray());
    setDayStats(createFreshDayStats(activeSave.day));
    setFeedbacks([]);
    setCameraPreset('overview');
    setCameraTrigger((n) => n + 1);
    setPhase('PLAYING');
  };

  const handleStartNewGame = () => {
    clearSave();
    const fresh = createInitialSave();
    setSave(fresh);
    setHasStoredSave(true);
    persistSave(fresh);
    beginWorkDay(fresh);
  };

  const handleContinueGame = () => {
    const loaded = loadSave() || save;
    setSave(loaded);
    setHasStoredSave(true);
    beginWorkDay(loaded);
  };

  const pushFeedback = (fb: ServeFeedback) => {
    setFeedbacks((prev) => [
      ...prev.filter((item) => item.seatIndex !== fb.seatIndex),
      fb,
    ]);
    setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== fb.id));
    }, 3400);
  };

  // Main 100ms Game Loop while PLAYING
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const tickMs = 100;
    const dt = tickMs / 1000;

    const timer = window.setInterval(() => {
      setTimeRemaining((prevTime) => Math.max(0, prevTime - dt));

      setGrillSlots((prevSlots) => {
        const speedMultiplier = 1 + (save.upgrades.grillSpeedLevel - 1) * 0.16;
        const sweetRange = getSweetSpotRange(save.upgrades.sweetSpotLevel);

        return prevSlots.map((slot) => {
          if (!slot.dishId || slot.stage === 'burnt') return slot;
          const dish = DISHES[slot.dishId];
          const step = (100 / dish.cookDurationSec) * speedMultiplier * dt;
          let nextProgress = slot.progress + step;

          const isGuarded =
            save.upgrades.grillAssistant && slot.slotIndex < 2;
          if (isGuarded && nextProgress >= sweetRange.max - 2) {
            nextProgress = sweetRange.max - 2;
          }

          const nextStage = computeCookStage(
            nextProgress,
            save.upgrades.sweetSpotLevel
          );

          if (
            nextStage === 'perfect' &&
            slot.stage !== 'perfect' &&
            !perfectAlertedSlotsRef.current.has(slot.slotIndex)
          ) {
            perfectAlertedSlotsRef.current.add(slot.slotIndex);
            soundFx.playPerfectReady();
          }
          if (nextStage === 'burnt') {
            soundFx.playBurntAlert();
          }

          return {
            ...slot,
            progress: nextProgress,
            stage: nextStage,
          };
        });
      });

      setCustomers((prevCustomers) => {
        const remaining: ActiveCustomer[] = [];
        const departed: ActiveCustomer[] = [];

        for (const cust of prevCustomers) {
          const pCfg = PERSONALITIES[cust.personality];
          const nextPatience =
            cust.patience - dt * pCfg.patienceDecayMultiplier;
          const patiencePct = nextPatience / cust.maxPatience;

          let nextMood = cust.mood;
          if (patiencePct < 0.55) {
            const moodDrop =
              cust.personality === 'angry'
                ? 4.2 * dt
                : cust.personality === 'impatient'
                ? 3.4 * dt
                : 2.0 * dt;
            nextMood = Math.max(10, cust.mood - moodDrop);
          }

          if (nextPatience <= 0) {
            departed.push(cust);
          } else {
            remaining.push({
              ...cust,
              patience: nextPatience,
              mood: nextMood,
            });
          }
        }

        if (departed.length > 0) {
          soundFx.playServeFail();
          departed.forEach((d) => {
            pushFeedback({
              id: `left_${d.instanceId}`,
              seatIndex: d.seatIndex,
              customerName: d.name,
              satisfaction: 0,
              tip: 0,
              earned: 0,
              verdictLabel: 'غادر الزبون!',
              comment: 'نفد صبره بسبب طول الانتظار.',
              isPositive: false,
            });
          });

          setDayStats((prevStats) => ({
            ...prevStats,
            customersLeft: prevStats.customersLeft + departed.length,
            reviews: [
              ...departed.map((d) => ({
                id: `rev_left_${d.instanceId}`,
                customerName: d.name,
                personality: d.personality,
                rating: 1,
                comment: 'انتظرت طويلاً وغادرت دون استلام طلبي.',
              })),
              ...prevStats.reviews,
            ],
          }));

          setSave((prevSave) => {
            const newTotalReviews =
              prevSave.totalReviewsCount + departed.length;
            const newRep = Math.max(
              1.0,
              Math.min(
                5.0,
                (prevSave.reputation * prevSave.totalReviewsCount +
                  departed.length * 1.5) /
                  newTotalReviews
              )
            );
            return {
              ...prevSave,
              reputation: Number(newRep.toFixed(2)),
              totalReviewsCount: newTotalReviews,
            };
          });
        }

        return remaining;
      });

      spawnCooldownRef.current -= dt;
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [phase, save.upgrades]);

  // Spawn customers & detect end of day cleanly
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const quota = getCustomersQuotaForDay(save.day);
    const canStillSpawn = timeRemaining > 8 && spawnedTodayRef.current < quota;

    if (
      canStillSpawn &&
      customers.length < save.upgrades.counterSeats &&
      spawnCooldownRef.current <= 0
    ) {
      const occupiedSeats = new Set(customers.map((c) => c.seatIndex));
      let freeSeat = -1;
      for (let i = 0; i < save.upgrades.counterSeats; i++) {
        if (!occupiedSeats.has(i)) {
          freeSeat = i;
          break;
        }
      }

      if (freeSeat !== -1) {
        const newCust = generateCustomer(
          save.day,
          freeSeat,
          save.upgrades,
          save.regulars,
          customers.map((c) => c.name)
        );
        spawnedTodayRef.current += 1;
        spawnCooldownRef.current = Math.max(4.5, 9.0 - save.day * 0.6);
        soundFx.playCustomerArrive();
        setCustomers((prev) => [...prev, newCust]);
        if (!selectedCustomerId) {
          setSelectedCustomerId(newCust.instanceId);
        }
      }
    }

    const shiftEnded =
      (timeRemaining <= 0 && customers.length === 0) ||
      (spawnedTodayRef.current >= quota &&
        customers.length === 0 &&
        timeRemaining < getDayDurationSec(save.day) - 10);

    if (shiftEnded) {
      soundFx.playDayComplete();
      setPhase('DAY_SUMMARY');
    }
  }, [
    phase,
    timeRemaining,
    customers,
    save.day,
    save.upgrades,
    save.regulars,
    selectedCustomerId,
  ]);

  const handleStartCooking = (dishId: DishId) => {
    const freeIdx = grillSlots.findIndex((s) => s.dishId === null);
    if (freeIdx === -1) return;

    soundFx.playGrillPlace();
    perfectAlertedSlotsRef.current.delete(freeIdx);

    setGrillSlots((prev) =>
      prev.map((slot) =>
        slot.slotIndex === freeIdx
          ? {
              ...slot,
              dishId,
              progress: 4,
              stage: 'raw',
              startedAtMs: Date.now(),
            }
          : slot
      )
    );
  };

  const handleTakeFromGrill = (slotIndex: number) => {
    if (tray.dishId) return;
    const slot = grillSlots.find((s) => s.slotIndex === slotIndex);
    if (!slot || !slot.dishId || slot.stage === 'burnt') return;

    const quality =
      slot.stage === 'perfect'
        ? 100
        : Math.max(35, Math.min(90, Math.round(slot.progress)));

    let autoDrink: DrinkId = tray.drinkId;
    if (save.upgrades.drinkAssistant) {
      const target =
        customers.find(
          (c) =>
            c.instanceId === selectedCustomerId &&
            c.order.dishId === slot.dishId
        ) || customers.find((c) => c.order.dishId === slot.dishId);
      if (target) {
        autoDrink = target.order.drinkId;
      }
    }

    soundFx.playToppingClick();
    setTray({
      dishId: slot.dishId,
      cookQuality: quality,
      cookStage: slot.stage,
      toppings: [],
      drinkId: autoDrink,
    });

    perfectAlertedSlotsRef.current.delete(slotIndex);
    setGrillSlots((prev) =>
      prev.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              dishId: null,
              progress: 0,
              stage: 'raw',
              startedAtMs: null,
            }
          : s
      )
    );
  };

  const handleDiscardBurnt = (slotIndex: number) => {
    const slot = grillSlots.find((s) => s.slotIndex === slotIndex);
    if (!slot || !slot.dishId) return;

    const waste = DISHES[slot.dishId].ingredientCost;
    setDayStats((prev) => ({
      ...prev,
      wasteCosts: prev.wasteCosts + waste,
    }));
    setSave((prev) => ({
      ...prev,
      cash: Math.max(0, prev.cash - waste),
    }));

    perfectAlertedSlotsRef.current.delete(slotIndex);
    setGrillSlots((prev) =>
      prev.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              dishId: null,
              progress: 0,
              stage: 'raw',
              startedAtMs: null,
            }
          : s
      )
    );
  };

  const handleToggleTopping = (toppingId: ToppingId) => {
    if (!tray.dishId) return;
    soundFx.playToppingClick();
    setTray((prev) => {
      const exists = prev.toppings.includes(toppingId);
      return {
        ...prev,
        toppings: exists
          ? prev.toppings.filter((t) => t !== toppingId)
          : [...prev.toppings, toppingId],
      };
    });
  };

  const handleSelectDrink = (drinkId: DrinkId) => {
    soundFx.playToppingClick();
    setTray((prev) => ({ ...prev, drinkId }));
  };

  const handleClearTray = () => {
    if (tray.dishId) {
      const waste = Math.round(DISHES[tray.dishId].ingredientCost * 0.7);
      setDayStats((prev) => ({
        ...prev,
        wasteCosts: prev.wasteCosts + waste,
      }));
    }
    setTray(createEmptyTray());
  };

  const handleServeCustomer = (customerId: string) => {
    if (!tray.dishId) return;
    const customer = customers.find((c) => c.instanceId === customerId);
    if (!customer) return;

    const result = evaluateOrderDelivery(customer, tray);
    const { feedback, isExactOrder, isPerfectCook, rating, ingredientCost } =
      result;

    if (feedback.isPositive) {
      soundFx.playServeSuccess(feedback.tip > 0);
    } else {
      soundFx.playServeFail();
    }

    pushFeedback(feedback);

    const netCashDelta = feedback.earned - ingredientCost;
    const baseRevEarned = feedback.earned - feedback.tip;

    setCustomers((prev) => {
      const filtered = prev.filter((c) => c.instanceId !== customerId);
      if (selectedCustomerId === customerId) {
        setSelectedCustomerId(filtered[0]?.instanceId ?? null);
      }
      return filtered;
    });

    setTray(createEmptyTray());

    setDayStats((prev) => ({
      ...prev,
      revenue: prev.revenue + baseRevEarned,
      tips: prev.tips + feedback.tip,
      ingredientCosts: prev.ingredientCosts + ingredientCost,
      customersServed: prev.customersServed + 1,
      perfectCooks: prev.perfectCooks + (isPerfectCook ? 1 : 0),
      exactOrders: prev.exactOrders + (isExactOrder ? 1 : 0),
      satisfactionSum: prev.satisfactionSum + feedback.satisfaction,
      reviews: [
        {
          id: `rev_${feedback.id}`,
          customerName: customer.name,
          personality: customer.personality,
          rating,
          comment: feedback.comment,
        },
        ...prev.reviews,
      ],
    }));

    setSave((prev) => {
      const nextCount = prev.totalReviewsCount + 1;
      const nextRep = Math.max(
        1.0,
        Math.min(5.0, (prev.reputation * prev.totalReviewsCount + rating) / nextCount)
      );

      const nextRegulars = [...prev.regulars];
      const existingRegIdx = nextRegulars.findIndex(
        (r) => r.name === customer.name
      );

      if (existingRegIdx >= 0) {
        const reg = nextRegulars[existingRegIdx];
        nextRegulars[existingRegIdx] = {
          ...reg,
          visits: reg.visits + 1,
          loyalty: Math.max(
            0,
            Math.min(100, reg.loyalty + (feedback.isPositive ? 8 : -12))
          ),
        };
      } else if (feedback.satisfaction >= 85 && nextRegulars.length < 6) {
        nextRegulars.push({
          name: customer.name,
          favoriteDishId: customer.order.dishId,
          favoriteToppings: customer.order.requiredToppings,
          favoriteDrinkId: customer.order.drinkId,
          visits: 1,
          loyalty: 75,
        });
      }

      return {
        ...prev,
        cash: Math.max(0, prev.cash + netCashDelta),
        reputation: Number(nextRep.toFixed(2)),
        totalReviewsCount: nextCount,
        totalCustomersServed: prev.totalCustomersServed + 1,
        regulars: nextRegulars,
      };
    });
  };

  const handleBuyUpgrade = (item: UpgradeCatalogItem) => {
    soundFx.playToppingClick();
    setSave((prev) => applyUpgradePurchase(prev, item));
  };

  const handleStartNextDay = () => {
    const nextDay = save.day + 1;
    const updatedSave: RestaurantSave = {
      ...save,
      day: nextDay,
      unlockedDishes: getUnlockedDishesForDay(nextDay),
    };
    setSave(updatedSave);
    beginWorkDay(updatedSave);
  };

  if (phase === 'TITLE_MENU') {
    return (
      <TitleScreen
        existingSave={hasStoredSave ? save : null}
        onStartNew={handleStartNewGame}
        onContinue={handleContinueGame}
      />
    );
  }

  if (phase === 'DAY_SUMMARY') {
    return (
      <DaySummaryModal
        stats={dayStats}
        currentCash={save.cash}
        reputation={save.reputation}
        onProceedToShop={() => setPhase('UPGRADE_SHOP')}
      />
    );
  }

  if (phase === 'UPGRADE_SHOP') {
    return (
      <UpgradeShopModal
        save={save}
        onBuyUpgrade={handleBuyUpgrade}
        onStartNextDay={handleStartNextDay}
      />
    );
  }

  const unlockedDishes = getUnlockedDishesForDay(save.day);
  const unlockedDrinks = getUnlockedDrinksForDay(save.day);
  const dailyEarnings = dayStats.revenue + dayStats.tips;
  const targetPct = Math.min(
    100,
    Math.round((dailyEarnings / dayStats.targetRevenue) * 100)
  );
  const selectedCustomer =
    customers.find((c) => c.instanceId === selectedCustomerId) ||
    customers[0] ||
    null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F0E6D6] text-stone-900 select-none">
      {/* Compact Top HUD Overlay (No backdrop-filter over WebGL) */}
      <header className="fixed top-0 inset-x-0 z-20 bg-white/95 border-b border-stone-200 px-4 sm:px-6 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-extrabold text-base sm:text-lg text-stone-900 whitespace-nowrap shrink-0">
              {save.restaurantName}
            </span>
            <span className="text-xs text-stone-500 whitespace-nowrap shrink-0">
              اليوم {save.day}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-4 sm:gap-6 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <Clock className="w-4 h-4 text-[#D95D24]" />
              <span className="font-bold">
                {timeRemaining > 0
                  ? `${Math.ceil(timeRemaining)}ث`
                  : 'وقت الإغلاق'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <Target className="w-4 h-4 text-emerald-700" />
              <span>
                الهدف: <strong>{dailyEarnings}</strong> / {dayStats.targetRevenue}{' '}
                ({targetPct}%)
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <Coins className="w-4 h-4 text-amber-600" />
              <span className="font-bold">{save.cash} ج.م</span>
            </div>

            <div className="flex items-center gap-1 font-mono tabular-nums">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span className="font-bold">{save.reputation.toFixed(1)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                setPhase(phase === 'PAUSED' ? 'PLAYING' : 'PAUSED')
              }
              className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {phase === 'PAUSED' ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>استكمال</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>إيقاف مؤقت</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport 3D Interactive Bistro & Kitchen */}
      <main className="w-full h-full pt-12">
        <BistroViewport3D
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          cameraLocked={cameraLocked}
          upgrades={save.upgrades}
          customers={customers}
          selectedCustomerId={selectedCustomer?.instanceId ?? null}
          grillSlots={grillSlots}
          tray={tray}
          unlockedDrinks={unlockedDrinks}
          feedbacks={feedbacks}
          onSelectCustomer={setSelectedCustomerId}
          onServeCustomer={handleServeCustomer}
          onTakeFromGrill={handleTakeFromGrill}
          onDiscardBurnt={handleDiscardBurnt}
          onSelectDrink={handleSelectDrink}
        />
      </main>

      {/* Collapsible Bottom Control Dock */}
      <KitchenControlDock3D
        unlockedDishes={unlockedDishes}
        unlockedDrinks={unlockedDrinks}
        grillSlots={grillSlots}
        tray={tray}
        selectedCustomer={selectedCustomer}
        cameraPreset={cameraPreset}
        cameraLocked={cameraLocked}
        onChangeCameraPreset={(preset) => {
          setCameraPreset(preset);
          setCameraTrigger((n) => n + 1);
        }}
        onToggleCameraLock={() => setCameraLocked((prev) => !prev)}
        onStartCooking={handleStartCooking}
        onTakeFromGrill={handleTakeFromGrill}
        onDiscardBurnt={handleDiscardBurnt}
        onToggleTopping={handleToggleTopping}
        onSelectDrink={handleSelectDrink}
        onClearTray={handleClearTray}
        onServeCustomer={handleServeCustomer}
      />

      {/* Pause Overlay Modal (solid overlay, no backdrop-blur) */}
      {phase === 'PAUSED' && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 max-w-sm w-full p-6 text-center space-y-4">
            <h2 className="font-display font-extrabold text-2xl text-stone-900">
              اللعبة متوقفة مؤقتًا
            </h2>
            <p className="text-sm text-stone-600">
              اليوم {save.day} · الرصيد الحالي {save.cash} ج.م
            </p>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#D95D24] hover:bg-[#B84A18] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                متابعة الوردية
              </button>
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>العودة للقائمة الرئيسية</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
