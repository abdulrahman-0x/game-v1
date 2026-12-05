import React from 'react';
import {
  Play,
  Check,
  Coins,
  Wrench,
  HeartHandshake,
  Utensils,
} from 'lucide-react';
import {
  DISHES,
  DRINKS,
  UPGRADE_CATALOG,
  UpgradeCatalogItem,
  getDayTargetRevenue,
} from '../data/gameCatalog';
import { RestaurantSave } from '../types/game';
import {
  getUnlockedDishesForDay,
  getUpgradeCurrentValue,
  getUpgradePrice,
  isUpgradeMaxed,
} from '../utils/gameLogic';
import { DishIllustration } from './DishIllustration';

interface UpgradeShopModalProps {
  save: RestaurantSave;
  onBuyUpgrade: (item: UpgradeCatalogItem) => void;
  onStartNextDay: () => void;
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  save,
  onBuyUpgrade,
  onStartNextDay,
}) => {
  const nextDay = save.day + 1;
  const nextTarget = getDayTargetRevenue(nextDay);
  const nextDishes = getUnlockedDishesForDay(nextDay);

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Shop Header */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-stone-500">
              الاستعداد لليوم {nextDay} · الهدف المطلوب {nextTarget} ج.م
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-stone-900 mt-1 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-[#D95D24]" />
              <span>تطوير المطبخ والصالة</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-stone-200 flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-[11px] text-stone-500">الرصيد المتاح</div>
                <div className="font-mono tabular-nums font-bold text-lg text-stone-900">
                  {save.cash} ج.م
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartNextDay}
              className="px-6 py-3.5 rounded-xl bg-[#D95D24] hover:bg-[#B84A18] text-white font-display font-bold text-base transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>ابدأ اليوم {nextDay}</span>
            </button>
          </div>
        </div>

        {/* Upgrades Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {UPGRADE_CATALOG.map((item) => {
            const currentVal = getUpgradeCurrentValue(save.upgrades, item.key);
            const maxed = isUpgradeMaxed(item, save.upgrades);
            const price = getUpgradePrice(item, save.upgrades);
            const canAfford = save.cash >= price;

            return (
              <div
                key={item.key}
                className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-base text-stone-900">
                      {item.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-stone-500 shrink-0">
                      المستوى {currentVal}/{item.maxLevel}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                  {maxed ? (
                    <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                      <Check className="w-4 h-4" />
                      مكتمل التطوير
                    </span>
                  ) : (
                    <>
                      <span className="font-mono tabular-nums font-bold text-sm text-stone-900">
                        {price} ج.م
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(item)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          canAfford
                            ? 'bg-stone-900 hover:bg-stone-800 text-white cursor-pointer'
                            : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'شراء الترقية' : 'رصيد غير كافٍ'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Info Strip: Unlocked Menu + Regular Customers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <h3 className="font-display font-bold text-base text-stone-900 mb-3 flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#D95D24]" />
              <span>قائمة الطعام المفتوحة لليوم {nextDay}</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {nextDishes.map((dishId) => {
                const dish = DISHES[dishId];
                return (
                  <div
                    key={dishId}
                    className="rounded-xl bg-[#FAF6F0] border border-stone-200 p-2.5 flex items-center gap-2"
                  >
                    <DishIllustration dishId={dishId} className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900 truncate">
                        {dish.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-stone-600">
                        {dish.price} ج.م
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <h3 className="font-display font-bold text-base text-stone-900 mb-3 flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-emerald-700" />
              <span>الزبائن الدائمون ({save.regulars.length})</span>
            </h3>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {save.regulars.map((reg) => (
                <div
                  key={reg.name}
                  className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-stone-900">{reg.name}</span>
                    <span className="text-stone-600 mr-2">
                      · يفضل {DISHES[reg.favoriteDishId].name}
                      {reg.favoriteDrinkId !== 'none'
                        ? ` + ${DRINKS[reg.favoriteDrinkId].name}`
                        : ''}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                    {reg.visits} زيارات
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
