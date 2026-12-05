import React from 'react';
import {
  TrendingUp,
  Star,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';
import { DISHES, DRINKS, PERSONALITIES } from '../data/gameCatalog';
import { DayStats, DishId, DrinkId } from '../types/game';

interface DaySummaryModalProps {
  stats: DayStats;
  currentCash: number;
  reputation: number;
  onProceedToShop: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({
  stats,
  currentCash,
  reputation,
  onProceedToShop,
}) => {
  const netProfit =
    stats.revenue + stats.tips - stats.ingredientCosts - stats.wasteCosts;
  const hitTarget = stats.revenue + stats.tips >= stats.targetRevenue;
  const avgSatisfaction =
    stats.customersServed > 0
      ? Math.round(stats.satisfactionSum / stats.customersServed)
      : 0;

  const nextDay = stats.dayNumber + 1;
  const nextDayUnlocksDishes = (Object.keys(DISHES) as DishId[]).filter(
    (id) => DISHES[id].unlockDay === nextDay
  );
  const nextDayUnlocksDrinks = (Object.keys(DRINKS) as DrinkId[]).filter(
    (id) => id !== 'none' && DRINKS[id].unlockDay === nextDay
  );

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-8 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-3xl w-full bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <div className="text-xs text-stone-500">تقرير نهاية الوردية</div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-stone-900 mt-1">
              ملخص اليوم {stats.dayNumber}
            </h2>
          </div>

          <div
            className={`px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 ${
              hitTarget
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {hitTarget ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>تحقق هدف اليوم ({stats.targetRevenue} ج.م)</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4" />
                <span>لم يكتمل هدف اليوم ({stats.targetRevenue} ج.م)</span>
              </>
            )}
          </div>
        </div>

        {/* Financial Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 p-3.5">
            <div className="text-xs text-stone-500">إجمالي الدخل</div>
            <div className="font-mono tabular-nums font-bold text-xl text-stone-900 mt-1">
              {stats.revenue + stats.tips} ج.م
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
              منها {stats.tips} ج.م إكراميات
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 p-3.5">
            <div className="text-xs text-stone-500">التكاليف والهدر</div>
            <div className="font-mono tabular-nums font-bold text-xl text-stone-900 mt-1">
              {stats.ingredientCosts + stats.wasteCosts} ج.م
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
              هدر احتراق: {stats.wasteCosts} ج.م
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 p-3.5">
            <div className="text-xs text-stone-500">صافي ربح اليوم</div>
            <div
              className={`font-mono tabular-nums font-bold text-xl mt-1 ${
                netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {netProfit >= 0 ? `+${netProfit}` : netProfit} ج.م
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
              الرصيد الحالي: {currentCash} ج.م
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 p-3.5">
            <div className="text-xs text-stone-500">السمعة والرضا</div>
            <div className="font-mono tabular-nums font-bold text-xl text-stone-900 mt-1 flex items-center gap-1.5">
              <span>{reputation.toFixed(1)}</span>
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
              متوسط الرضا: {avgSatisfaction}%
            </div>
          </div>
        </div>

        {/* Service Operational Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm border-y border-stone-200 py-4">
          <div>
            <span className="text-stone-500 text-xs block">زبائن تم خدمتهم</span>
            <strong className="font-mono tabular-nums text-stone-900">
              {stats.customersServed}
            </strong>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">غادروا قبل التقديم</span>
            <strong className="font-mono tabular-nums text-red-700">
              {stats.customersLeft}
            </strong>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">تسويات مثالية</span>
            <strong className="font-mono tabular-nums text-emerald-700">
              {stats.perfectCooks}
            </strong>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">طلبات مطابقة 100%</span>
            <strong className="font-mono tabular-nums text-stone-900">
              {stats.exactOrders}
            </strong>
          </div>
        </div>

        {/* Next Day Unlock Preview */}
        {(nextDayUnlocksDishes.length > 0 || nextDayUnlocksDrinks.length > 0) && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="text-sm text-amber-950">
              <span className="font-bold">جديد في اليوم {nextDay}: </span>
              <span>
                يُفتح في القائمة{' '}
                {[
                  ...nextDayUnlocksDishes.map((id) => DISHES[id].name),
                  ...nextDayUnlocksDrinks.map((id) => DRINKS[id].name),
                ].join(' و ')}
                !
              </span>
            </div>
          </div>
        )}

        {/* Recent Customer Reviews */}
        <div>
          <h3 className="font-display font-bold text-base text-stone-900 mb-2.5">
            انطباعات الزبائن اليوم
          </h3>
          {stats.reviews.length === 0 ? (
            <p className="text-sm text-stone-500">لم تُسجل تقييمات اليوم.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pl-1">
              {stats.reviews.slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-lg border border-stone-200 p-3 text-xs bg-[#FAF6F0]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">
                      {rev.customerName} ·{' '}
                      <span className="font-normal text-stone-600">
                        {PERSONALITIES[rev.personality].label}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-700">
                      {rev.rating}/5 ★
                    </span>
                  </div>
                  <p className="text-stone-600 mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onProceedToShop}
            className="px-6 py-3 rounded-xl bg-[#D95D24] hover:bg-[#B84A18] text-white font-display font-bold text-sm sm:text-base transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>متجر تطوير المطبخ</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
