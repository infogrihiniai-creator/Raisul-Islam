import { RotateCcw } from 'lucide-react';
import { Language, ReverseTimeSnapshot } from '../types/clock';
import {
  formatElapsedDrift,
  formatReverseDate,
  pad2,
  toBengaliDigits,
} from '../utils/reverseTime';

interface DigitalClockViewProps {
  snapshot: ReverseTimeSnapshot;
  lang: Language;
  use24Hour: boolean;
  onToggle24Hour: () => void;
  useBengaliNumerals: boolean;
  onToggleBengaliNumerals: () => void;
  onSyncNow: () => void;
}

export function DigitalClockView({
  snapshot,
  lang,
  use24Hour,
  onToggle24Hour,
  useBengaliNumerals,
  onToggleBengaliNumerals,
  onSyncNow,
}: DigitalClockViewProps) {
  const rawHour = use24Hour ? snapshot.hours24 : snapshot.hours12;
  const hourStr = pad2(rawHour);
  const minStr = pad2(snapshot.minutes);
  const secStr = pad2(snapshot.seconds);

  const fmt = (val: string) =>
    lang === 'bn' && useBengaliNumerals ? toBengaliDigits(val) : val;

  const driftText = fmt(formatElapsedDrift(snapshot.elapsedMs));
  const dateText = formatReverseDate(snapshot.reverseDate, lang);
  const meridiemLabel = snapshot.isPM
    ? lang === 'bn'
      ? 'অপরাহ্ণ (PM)'
      : 'PM'
    : lang === 'bn'
      ? 'পূর্বাহ্ণ (AM)'
      : 'AM';

  // 60 precision segments receding from 59 down to 0
  const ticks = Array.from({ length: 60 }, (_, idx) => idx);

  return (
    <section
      aria-label={lang === 'bn' ? 'ডিজিটাল রিভার্স ক্লক' : 'Digital Reverse Clock'}
      className="w-full flex flex-col items-center justify-center py-6 sm:py-10"
    >
      {/* Main Horological Digital Enclosure */}
      <div className="w-full max-w-4xl bg-[#0B0F17] border border-white/[0.08] rounded-2xl px-6 py-10 sm:px-12 sm:py-14 flex flex-col items-center">
        {/* Subtle unboxed top descriptor */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-400 mb-8">
          <span>
            {lang === 'bn' ? 'বিপরীতমুখী সময় প্রবাহ' : 'Reverse Temporal Flow'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {use24Hour
              ? lang === 'bn'
                ? '২৪ ঘণ্টা ফরম্যাট'
                : '24-Hour Chronometer'
              : meridiemLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-amber-400/90">
            {lang === 'bn' ? `প্রবাহ ${driftText}` : `Drift ${driftText}`}
          </span>
        </div>

        {/* Monumental Tabular Time Display */}
        <div className="flex items-baseline justify-center gap-2 sm:gap-5 select-none">
          {/* Hours */}
          <div className="flex flex-col items-center">
            <span className="font-mono-tabular text-[3.5rem] sm:text-[6.25rem] md:text-[7.5rem] leading-none font-semibold tracking-tight text-slate-100">
              {fmt(hourStr)}
            </span>
            <span className="mt-3 text-xs sm:text-sm text-slate-400">
              {lang === 'bn' ? 'ঘণ্টা' : 'Hours'}
            </span>
          </div>

          <span
            aria-hidden="true"
            className="font-mono-tabular text-[2.75rem] sm:text-[5rem] md:text-[6rem] leading-none font-normal text-slate-500 -translate-y-4 sm:-translate-y-6"
          >
            :
          </span>

          {/* Minutes */}
          <div className="flex flex-col items-center">
            <span className="font-mono-tabular text-[3.5rem] sm:text-[6.25rem] md:text-[7.5rem] leading-none font-semibold tracking-tight text-slate-100">
              {fmt(minStr)}
            </span>
            <span className="mt-3 text-xs sm:text-sm text-slate-400">
              {lang === 'bn' ? 'মিনিট' : 'Minutes'}
            </span>
          </div>

          <span
            aria-hidden="true"
            className="font-mono-tabular text-[2.75rem] sm:text-[5rem] md:text-[6rem] leading-none font-normal text-slate-500 -translate-y-4 sm:-translate-y-6"
          >
            :
          </span>

          {/* Seconds (highlighted in warm horological amber) */}
          <div className="flex flex-col items-center">
            <span className="font-mono-tabular text-[3.5rem] sm:text-[6.25rem] md:text-[7.5rem] leading-none font-semibold tracking-tight text-amber-400">
              {fmt(secStr)}
            </span>
            <span className="mt-3 text-xs sm:text-sm text-amber-400/80">
              {lang === 'bn' ? 'সেকেন্ড ↓' : 'Seconds ↓'}
            </span>
          </div>
        </div>

        {/* 60-Segment Depleting Reverse Second Rail */}
        <div className="w-full max-w-2xl mt-10">
          <div
            aria-hidden="true"
            className="flex items-end gap-[2px] sm:gap-[3px] h-5"
          >
            {ticks.map((idx) => {
              const isMajor = idx % 5 === 0;
              const isRemaining = idx <= snapshot.seconds;
              const isCurrent = idx === snapshot.seconds;
              return (
                <div
                  key={idx}
                  className={`flex-1 rounded-[1px] transition-colors duration-150 ${
                    isMajor ? 'h-4' : 'h-2.5'
                  } ${
                    isCurrent
                      ? 'bg-amber-400'
                      : isRemaining
                        ? 'bg-amber-500/45'
                        : 'bg-white/[0.08]'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-500 mt-2">
            <span>{fmt('00')}</span>
            <span>
              {lang === 'bn'
                ? '← সেকেন্ড পেছনের দিকে কমছে'
                : '← Seconds receding toward zero'}
            </span>
            <span>{fmt('59')}</span>
          </div>
        </div>

        {/* Hairline Divider & Date */}
        <div className="w-full border-t border-white/[0.07] mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-300">{dateText}</p>

          {/* Interactive Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onToggle24Hour}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.1] text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {use24Hour
                ? lang === 'bn'
                  ? '১২ ঘণ্টা মোড'
                  : 'Switch to 12H'
                : lang === 'bn'
                  ? '২৪ ঘণ্টা মোড'
                  : 'Switch to 24H'}
            </button>

            {lang === 'bn' && (
              <button
                type="button"
                onClick={onToggleBengaliNumerals}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.1] text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {useBengaliNumerals ? '0–9 সংখ্যা' : '০–৯ বাংলা সংখ্যা'}
              </button>
            )}

            <button
              type="button"
              onClick={onSyncNow}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.1] text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'বর্তমান সময়ে রিসেট' : 'Reset to Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
