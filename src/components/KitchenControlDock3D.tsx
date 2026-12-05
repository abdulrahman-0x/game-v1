import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Coffee,
  Trash2,
  Send,
  Camera,
  Check,
  X,
  Lock,
  Unlock,
  RotateCcw,
} from 'lucide-react';
import { DISHES, DRINKS, TOPPINGS } from '../data/gameCatalog';
import {
  ActiveCustomer,
  AssemblyTray,
  DishId,
  DrinkId,
  GrillSlot,
  ToppingId,
} from '../types/game';
import { CameraPreset } from './BistroViewport3D';
import { DishIllustration, DrinkIllustration } from './DishIllustration';

interface KitchenControlDock3DProps {
  unlockedDishes: DishId[];
  unlockedDrinks: DrinkId[];
  grillSlots: GrillSlot[];
  tray: AssemblyTray;
  selectedCustomer: ActiveCustomer | null;
  cameraPreset: CameraPreset;
  cameraLocked: boolean;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  onToggleCameraLock: () => void;
  onStartCooking: (dishId: DishId) => void;
  onTakeFromGrill: (slotIndex: number) => void;
  onDiscardBurnt: (slotIndex: number) => void;
  onToggleTopping: (toppingId: ToppingId) => void;
  onSelectDrink: (drinkId: DrinkId) => void;
  onClearTray: () => void;
  onServeCustomer: (customerId: string) => void;
}

export const KitchenControlDock3D: React.FC<KitchenControlDock3DProps> = ({
  unlockedDishes,
  unlockedDrinks,
  grillSlots,
  tray,
  selectedCustomer,
  cameraPreset,
  cameraLocked,
  onChangeCameraPreset,
  onToggleCameraLock,
  onStartCooking,
  onTakeFromGrill,
  onDiscardBurnt,
  onToggleTopping,
  onSelectDrink,
  onClearTray,
  onServeCustomer,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const hasFreeGrill = grillSlots.some((s) => s.dishId === null);
  const availableToppings: ToppingId[] = tray.dishId
    ? DISHES[tray.dishId].allowedToppings
    : (Object.keys(TOPPINGS) as ToppingId[]);

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] flex flex-col items-center pointer-events-none"
      dir="rtl"
    >
      {/* Collapse / Expand Toggle + Camera View Switcher */}
      <div className="pointer-events-auto flex items-center gap-1.5 mb-1.5 bg-[#1E242B]/95 border border-stone-700 rounded-t-xl px-2.5 py-1 text-xs text-stone-200">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-stone-700/70 transition-colors whitespace-nowrap cursor-pointer"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>إظهار أدوات المطبخ</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>إخفاء لوحة المطبخ</span>
            </>
          )}
        </button>

        <span className="text-stone-600" aria-hidden="true">
          |
        </span>

        <div className="flex items-center gap-1 flex-wrap">
          <Camera className="w-3.5 h-3.5 text-stone-400 ml-1" />
          {(
            [
              { id: 'overview', label: 'نظرة شاملة' },
              { id: 'counter', label: 'الزبائن' },
              { id: 'kitchen', label: 'الشواية' },
            ] as Array<{ id: CameraPreset; label: string }>
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onChangeCameraPreset(cam.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                cameraPreset === cam.id
                  ? 'bg-[#D95D24] text-white font-bold'
                  : 'text-stone-300 hover:bg-stone-700/70'
              }`}
            >
              {cam.label}
            </button>
          ))}

          <span className="text-stone-600 mx-0.5" aria-hidden="true">
            |
          </span>

          <button
            type="button"
            onClick={() => onChangeCameraPreset(cameraPreset)}
            title="إعادة ضبط زاوية الكاميرا"
            className="px-2 py-1 rounded-md text-[11px] text-stone-300 hover:bg-stone-700/70 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>ضبط</span>
          </button>

          <button
            type="button"
            onClick={onToggleCameraLock}
            className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
              cameraLocked
                ? 'bg-emerald-700 text-white font-bold'
                : 'text-stone-300 hover:bg-stone-700/70'
            }`}
          >
            {cameraLocked ? (
              <>
                <Lock className="w-3 h-3" />
                <span>مثبّتة</span>
              </>
            ) : (
              <>
                <Unlock className="w-3 h-3" />
                <span>تحريك حر</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Solid Dock Body (Zero backdrop-filter over WebGL) */}
      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-2xl bg-[#1E242B]/95 border border-stone-700 p-3 text-stone-100 shadow-lg space-y-2.5">
          {/* Row 1: Grill Dish Picker + Active Burner Quick-Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-700/80">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[#F28C52] flex items-center gap-1 ml-1">
                <Flame className="w-3.5 h-3.5" />
                الشواية:
              </span>
              {unlockedDishes.map((dishId) => (
                <button
                  key={dishId}
                  type="button"
                  disabled={!hasFreeGrill}
                  onClick={() => onStartCooking(dishId)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    hasFreeGrill
                      ? 'bg-[#262E37] border-stone-600 hover:border-[#D95D24] text-white cursor-pointer'
                      : 'bg-stone-800/40 border-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <DishIllustration dishId={dishId} className="w-5 h-5" />
                  <span>{DISHES[dishId].name}</span>
                </button>
              ))}
            </div>

            {/* Active Burner Controls */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {grillSlots.map((slot) => {
                if (!slot.dishId) return null;
                const isPerfect = slot.stage === 'perfect';
                const isBurnt = slot.stage === 'burnt';
                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    disabled={!isBurnt && Boolean(tray.dishId)}
                    onClick={() =>
                      isBurnt
                        ? onDiscardBurnt(slot.slotIndex)
                        : onTakeFromGrill(slot.slotIndex)
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      isBurnt
                        ? 'bg-red-600 hover:bg-red-500 text-white'
                        : isPerfect
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-600/80 hover:bg-amber-600 text-white'
                    }`}
                  >
                    <span>
                      شعلة {slot.slotIndex + 1}: {DISHES[slot.dishId].name}
                    </span>
                    <span className="font-mono tabular-nums">
                      {isBurnt
                        ? 'تخلص'
                        : isPerfect
                        ? 'ارفع الآن!'
                        : `${Math.round(slot.progress)}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Toppings, Drinks & Serve */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Toppings & Selected Customer Quick Match */}
            <div className="flex-1 min-w-[260px] space-y-1.5">
              {selectedCustomer && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-stone-300">
                  <span className="font-bold text-white">
                    طلب {selectedCustomer.name}:
                  </span>
                  {selectedCustomer.order.requiredToppings.map((req) => {
                    const has = tray.toppings.includes(req);
                    return (
                      <span
                        key={req}
                        className={`inline-flex items-center gap-0.5 ${
                          has ? 'text-emerald-400 font-bold' : 'text-stone-300'
                        }`}
                      >
                        {has && <Check className="w-3 h-3" />}
                        {TOPPINGS[req].name}
                      </span>
                    );
                  })}
                  {selectedCustomer.order.excludedToppings.map((ex) => {
                    const bad = tray.toppings.includes(ex);
                    return (
                      <span
                        key={ex}
                        className={`inline-flex items-center gap-0.5 ${
                          bad ? 'text-red-400 font-bold' : 'text-stone-400'
                        }`}
                      >
                        <X className="w-3 h-3" />
                        بدون {TOPPINGS[ex].name}
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1">
                {availableToppings.map((tId) => {
                  const topping = TOPPINGS[tId];
                  const active = tray.toppings.includes(tId);
                  return (
                    <button
                      key={tId}
                      type="button"
                      disabled={!tray.dishId}
                      onClick={() => onToggleTopping(tId)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                        !tray.dishId
                          ? 'bg-stone-800/40 border-stone-800 text-stone-500 cursor-not-allowed'
                          : active
                          ? 'bg-[#D95D24] border-[#F28C52] text-white font-bold cursor-pointer'
                          : 'bg-[#262E37] border-stone-600 text-stone-200 hover:border-stone-400 cursor-pointer'
                      }`}
                    >
                      {topping.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drinks & Serve Action */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <Coffee className="w-3.5 h-3.5 text-amber-400" />
              {(['none', ...unlockedDrinks] as DrinkId[]).map((drinkId) => {
                const active = tray.drinkId === drinkId;
                return (
                  <button
                    key={drinkId}
                    type="button"
                    onClick={() => onSelectDrink(drinkId)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                        : 'bg-[#262E37] border-stone-600 text-stone-300 hover:border-stone-400'
                    }`}
                  >
                    {drinkId !== 'none' && (
                      <DrinkIllustration drinkId={drinkId} className="w-3.5 h-3.5" />
                    )}
                    <span>{DRINKS[drinkId].name}</span>
                  </button>
                );
              })}

              {tray.dishId && (
                <button
                  type="button"
                  onClick={onClearTray}
                  title="تفريغ الصينية"
                  className="p-1.5 rounded-lg bg-stone-800 hover:bg-red-900/60 text-red-300 border border-stone-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                disabled={!tray.dishId || !selectedCustomer}
                onClick={() => {
                  if (selectedCustomer) {
                    onServeCustomer(selectedCustomer.instanceId);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  tray.dishId && selectedCustomer
                    ? 'bg-[#D95D24] hover:bg-[#B84A18] text-white cursor-pointer'
                    : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {selectedCustomer && tray.dishId
                    ? `تقديم لـ ${selectedCustomer.name}`
                    : 'جهّز واختر زبونًا'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
