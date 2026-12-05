import React, { useState } from 'react';
import { Play, RotateCcw, Star, Flame, Users, Award } from 'lucide-react';
import { BISTRO_BACKDROP_PATH, PERSONALITIES } from '../data/gameCatalog';
import { PersonalityType, RestaurantSave } from '../types/game';

interface TitleScreenProps {
  existingSave: RestaurantSave | null;
  onStartNew: () => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  onStartNew,
  onContinue,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const personalityOrder: PersonalityType[] = [
    'impatient',
    'calm',
    'meticulous',
    'angry',
    'regular',
  ];

  const hasProgress =
    existingSave !== null &&
    (existingSave.day > 1 || existingSave.totalCustomersServed > 0);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-stone-900 flex flex-col">
      {/* Main Hero Container */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 flex-1 flex flex-col justify-center gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Right Column (RTL first): Brand & CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-white rounded-2xl border border-stone-200 p-6 sm:p-8">
            <div>
              <div className="text-xs font-medium text-stone-500 flex items-center gap-2">
                <span>محاكاة وإدارة مطعم</span>
                <span aria-hidden="true">·</span>
                <span>تجربة تفاعلية ثلاثية الأبعاد 3D</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-stone-900 mt-3 leading-tight [text-wrap:balance]">
                مطعم على مزاجك
              </h1>

              <p className="mt-4 text-base text-stone-600 leading-relaxed">
                أدر مطعمك خطوة بخطوة: استقبل زبائن بشخصيات متباينة، راقب درجة
                نضج الشواية لحظة بلحظة، طابق الإضافات بدقة، ووسّع مطبخك مع كل
                يوم عمل جديد.
              </p>

              {/* Core Pillars */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-stone-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <Flame className="w-4 h-4 text-[#D95D24]" />
                    <span>طهي مباشر</span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    ارفع الوجبة في المنطقة المثالية قبل أن تحترق.
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <Users className="w-4 h-4 text-[#D95D24]" />
                    <span>فهم الزبائن</span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    صبر ومزاج وذوق مختلف لكل شخصية.
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <Award className="w-4 h-4 text-[#D95D24]" />
                    <span>توسع يومي</span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    افتح أطباقًا جديدة ومعدات ومساعدين.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 pt-6 border-t border-stone-200 flex flex-wrap items-center gap-3">
              {hasProgress && existingSave ? (
                <>
                  <button
                    type="button"
                    onClick={onContinue}
                    className="px-6 py-3 rounded-xl bg-[#D95D24] hover:bg-[#B84A18] text-white font-display font-bold text-base transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>استئناف العمل · اليوم {existingSave.day}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartNew}
                    className="px-5 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium text-sm transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>بدء مطعم جديد</span>
                  </button>
                  <div className="w-full text-xs text-stone-500 mt-1 flex items-center gap-3 tabular-nums">
                    <span>الرصيد: {existingSave.cash} ج.م</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      السمعة: {existingSave.reputation.toFixed(1)}
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    </span>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartNew}
                  className="px-7 py-3.5 rounded-xl bg-[#D95D24] hover:bg-[#B84A18] text-white font-display font-bold text-base transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>افتح المطعم وابدأ اليوم الأول</span>
                </button>
              )}
            </div>
          </div>

          {/* Left Column: 2D Bistro Visual */}
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-stone-200 bg-[#EFE5D5] relative min-h-[280px]">
            {!heroImgFailed ? (
              <img
                src={BISTRO_BACKDROP_PATH}
                alt="داخل مطعم على مزاجك"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EFE5D5] to-[#DFCBB0] p-8 text-center">
                <span className="font-display font-bold text-2xl text-stone-700">
                  مطعم على مزاجك
                </span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 text-white">
              <div className="text-xs text-stone-200">قائمة متدرجة عبر الأيام</div>
              <div className="font-display font-bold text-lg mt-0.5">
                من البرجر الكلاسيكي إلى الكفتة والكبدة والستيك المشوي
              </div>
            </div>
          </div>
        </div>

        {/* Customer Personalities Guide */}
        <section aria-label="دليل شخصيات الزبائن" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-stone-900">
              تعرّف على شخصيات زبائنك
            </h2>
            <span className="text-xs text-stone-500">
              النجاح يعتمد على موازنة الوقت والدقة مع كل شخصية
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {personalityOrder.map((pType) => {
              const cfg = PERSONALITIES[pType];
              return (
                <div
                  key={pType}
                  className="bg-white rounded-xl border border-stone-200 p-3.5 flex items-start gap-3"
                >
                  <img
                    src={cfg.portraitPath}
                    alt={cfg.label}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0 bg-[#FAF6F0]"
                  />
                  <div className="min-w-0">
                    <div
                      className="font-display font-bold text-sm"
                      style={{ color: cfg.accentHex }}
                    >
                      {cfg.label}
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                      {cfg.shortHint}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
