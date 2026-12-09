import { RotateCcw } from 'lucide-react';
import { AnalogMotion, Language, ReverseTimeSnapshot } from '../types/clock';
import {
  getCounterClockwiseAngles,
  pad2,
  toBengaliDigits,
} from '../utils/reverseTime';

interface AnalogClockViewProps {
  snapshot: ReverseTimeSnapshot;
  lang: Language;
  motion: AnalogMotion;
  onToggleMotion: () => void;
  useBengaliNumerals: boolean;
  onSyncNow: () => void;
}

export function AnalogClockView({
  snapshot,
  lang,
  motion,
  onToggleMotion,
  useBengaliNumerals,
  onSyncNow,
}: AnalogClockViewProps) {
  const isSmooth = motion === 'smooth';
  const { hourAngle, minuteAngle, secondAngle } = getCounterClockwiseAngles(
    snapshot.ccwDialDate,
    isSmooth
  );

  // Reversed dial indices: 12 at top (0°), then 11, 10, 9... going clockwise
  // so that counter-clockwise movement progresses 12 -> 1 -> 2 -> 3...
  const dialNumbers = Array.from({ length: 12 }, (_, idx) => {
    const numeral = idx === 0 ? 12 : idx;
    // Counter-clockwise placement: numeral n sits at -(n * 30) degrees from top
    const angleDeg = -(idx * 30);
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    const radius = 138;
    const x = 200 + radius * Math.cos(angleRad);
    const y = 200 + radius * Math.sin(angleRad);
    const label =
      lang === 'bn' && useBengaliNumerals
        ? toBengaliDigits(numeral)
        : String(numeral);
    return { numeral, x, y, label };
  });

  const minuteTicks = Array.from({ length: 60 }, (_, idx) => {
    const angleDeg = -(idx * 6);
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    const isHour = idx % 5 === 0;
    const outerR = 178;
    const innerR = isHour ? 164 : 171;
    return {
      idx,
      isHour,
      x1: 200 + innerR * Math.cos(angleRad),
      y1: 200 + innerR * Math.sin(angleRad),
      x2: 200 + outerR * Math.cos(angleRad),
      y2: 200 + outerR * Math.sin(angleRad),
    };
  });

  const fmtTime = (h: number, m: number, s: number) => {
    const base = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    return lang === 'bn' && useBengaliNumerals ? toBengaliDigits(base) : base;
  };

  return (
    <section
      aria-label={lang === 'bn' ? 'অ্যানালগ রিভার্স ক্লক' : 'Analog Reverse Clock'}
      className="w-full flex flex-col items-center justify-center py-4 sm:py-8"
    >
      <div className="w-full max-w-4xl bg-[#0B0F17] border border-white/[0.08] rounded-2xl px-6 py-8 sm:px-12 sm:py-10 flex flex-col items-center">
        {/* Unboxed Dial Metadata */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-400 mb-6">
          <span>
            {lang === 'bn'
              ? 'উল্টো ক্রমের ডায়াল (১২ → ১ → ২ বামদিকে)'
              : 'Reversed Dial Sequence (12 → 1 → 2 Leftward)'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-400/90">
            {lang === 'bn' ? 'বামাবর্ত ঘূর্ণন (Counter-Clockwise)' : 'Counter-Clockwise Sweep'}
          </span>
        </div>

        {/* Precision SVG Reverse Analog Chronometer */}
        <div className="relative w-full max-w-[360px] sm:max-w-[400px] aspect-square flex items-center justify-center">
          <svg
            viewBox="0 0 400 400"
            className="w-full h-full select-none"
            role="img"
            aria-label={
              lang === 'bn'
                ? 'বামদিকে ঘূর্ণায়মান উল্টো অ্যানালগ ঘড়ি'
                : 'Counter-clockwise analog reverse clock'
            }
          >
            <defs>
              <radialGradient id="dialSurface" cx="50%" cy="45%" r="58%">
                <stop offset="0%" stopColor="#141A26" />
                <stop offset="70%" stopColor="#0B0F17" />
                <stop offset="100%" stopColor="#07090E" />
              </radialGradient>
              <linearGradient id="bezelRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.18)" />
                <stop offset="50%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="100%" stopColor="rgba(245,158,11,0.22)" />
              </linearGradient>
            </defs>

            {/* Outer Bezel */}
            <circle
              cx="200"
              cy="200"
              r="194"
              fill="#080B12"
              stroke="url(#bezelRing)"
              strokeWidth="2"
            />

            {/* Main Obsidian Dial */}
            <circle
              cx="200"
              cy="200"
              r="186"
              fill="url(#dialSurface)"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="1"
            />

            {/* Inner Chapter Ring */}
            <circle
              cx="200"
              cy="200"
              r="112"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />

            {/* Subtle Counter-Clockwise Direction Guide Arc at 12 o'clock */}
            <path
              d="M 224 106 A 96 96 0 0 0 176 106"
              fill="none"
              stroke="rgba(245, 158, 11, 0.45)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <polygon
              points="174,106 182,101 180,111"
              fill="rgba(245, 158, 11, 0.7)"
            />
            <text
              x="200"
              y="124"
              textAnchor="middle"
              className="fill-slate-400 text-[9px] font-mono-tabular tracking-[0.2em]"
            >
              CCW ↺
            </text>

            {/* 60 Tick Marks */}
            {minuteTicks.map((t) => (
              <line
                key={t.idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isHour ? '#E2E8F0' : 'rgba(148, 163, 184, 0.35)'}
                strokeWidth={t.isHour ? '2.2' : '1'}
                strokeLinecap="round"
              />
            ))}

            {/* Reversed Dial Numbers (12 at top; 11, 10, 9... clockwise; 1, 2, 3... counter-clockwise) */}
            {dialNumbers.map((item) => (
              <text
                key={item.numeral}
                x={item.x}
                y={item.y}
                textAnchor="middle"
                dominantBaseline="central"
                className={`font-display font-semibold ${
                  item.numeral % 3 === 0
                    ? 'fill-slate-100 text-[20px]'
                    : 'fill-slate-300 text-[17px]'
                }`}
              >
                {item.label}
              </text>
            ))}

            {/* Sub-dial at 6 o'clock showing continuous backward seconds */}
            <g transform="translate(200, 266)">
              <circle
                cx="0"
                cy="0"
                r="26"
                fill="#07090E"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="1"
              />
              <text
                x="0"
                y="-5"
                textAnchor="middle"
                dominantBaseline="central"
                className="font-mono-tabular fill-amber-400 text-[13px] font-semibold"
              >
                {lang === 'bn' && useBengaliNumerals
                  ? toBengaliDigits(pad2(snapshot.seconds))
                  : pad2(snapshot.seconds)}
              </text>
              <text
                x="0"
                y="11"
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-slate-500 text-[7px] tracking-wider"
              >
                {lang === 'bn' ? 'উল্টো সে.' : 'REV SEC'}
              </text>
            </g>

            {/* Hour Hand (Counter-Clockwise) */}
            <g transform={`rotate(${hourAngle}, 200, 200)`}>
              <polygon
                points="200,104 205.5,194 200,218 194.5,194"
                fill="#F1F5F9"
              />
              <line
                x1="200"
                y1="116"
                x2="200"
                y2="178"
                stroke="#0B0F17"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>

            {/* Minute Hand (Counter-Clockwise) */}
            <g transform={`rotate(${minuteAngle}, 200, 200)`}>
              <polygon
                points="200,64 204,194 200,222 196,194"
                fill="#E2E8F0"
              />
              <line
                x1="200"
                y1="78"
                x2="200"
                y2="174"
                stroke="#0B0F17"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Second Hand (Counter-Clockwise, Horological Amber) */}
            <g transform={`rotate(${secondAngle}, 200, 200)`}>
              <line
                x1="200"
                y1="236"
                x2="200"
                y2="48"
                stroke="#F59E0B"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="200" cy="222" r="4" fill="#F59E0B" />
            </g>

            {/* Center Pinion Cap */}
            <circle cx="200" cy="200" r="7" fill="#F59E0B" />
            <circle cx="200" cy="200" r="3" fill="#07090E" />
          </svg>
        </div>

        {/* Footer Controls & Synchronized Reverse Stream Readout */}
        <div className="w-full border-t border-white/[0.07] mt-6 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <span className="text-slate-400">
              {lang === 'bn' ? 'উল্টো স্রোত:' : 'Reverse Stream:'}
            </span>
            <span className="font-mono-tabular font-semibold text-amber-400">
              {fmtTime(snapshot.hours24, snapshot.minutes, snapshot.seconds)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onToggleMotion}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.1] text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {motion === 'tick'
                ? lang === 'bn'
                  ? 'মসৃণ সুইপ চালু করুন'
                  : 'Switch to Smooth Sweep'
                : lang === 'bn'
                  ? '১ সেকেন্ড টিক চালু করুন'
                  : 'Switch to 1Hz Tick'}
            </button>

            <button
              type="button"
              onClick={onSyncNow}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.1] text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রিসেট করুন' : 'Reset to Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
