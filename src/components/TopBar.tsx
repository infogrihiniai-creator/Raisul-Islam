import { ClockMode, Language } from '../types/clock';

interface TopBarProps {
  mode: ClockMode;
  onSelectMode: (mode: ClockMode) => void;
  lang: Language;
  onToggleLang: () => void;
  onScrollToPhilosophy: () => void;
}

export function TopBar({
  mode,
  onSelectMode,
  lang,
  onToggleLang,
  onScrollToPhilosophy,
}: TopBarProps) {
  const navItems: { id: ClockMode; labelBn: string; labelEn: string }[] = [
    { id: 'digital', labelBn: 'ডিজিটাল ক্লক', labelEn: 'Digital Clock' },
    { id: 'analog', labelBn: 'অ্যানালগ ক্লক', labelEn: 'Analog Clock' },
    { id: 'music', labelBn: 'ক্লক ও মিউজিক', labelEn: 'Clock & Music' },
  ];

  return (
    <header className="w-full border-b border-white/[0.08] bg-[#07090E]/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectMode('digital')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 cursor-pointer"
        >
          {lang === 'bn' ? 'রিভার্স ক্লক' : 'Reverse Clock'}
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label={lang === 'bn' ? 'প্রধান ন্যাভিগেশন' : 'Primary Navigation'}
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
                  isActive
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {lang === 'bn' ? item.labelBn : item.labelEn}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-amber-400"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onScrollToPhilosophy}
            className="py-1 text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
          >
            {lang === 'bn' ? 'সময়-দর্শন' : 'Philosophy'}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action (Language Switch) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="min-h-[40px] px-4 py-2 text-xs font-medium tracking-wide text-slate-100 bg-[#0E131D] border border-white/[0.12] rounded-lg hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {lang === 'bn' ? 'English' : 'বাংলা'}
          </button>
        </div>
      </div>
    </header>
  );
}
