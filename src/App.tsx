import { AudioLines, Clock, Compass, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { reverseAudioEngine } from './audio/reverseAudioEngine';
import { AnalogClockView } from './components/AnalogClockView';
import { DigitalClockView } from './components/DigitalClockView';
import { MusicClockView } from './components/MusicClockView';
import { TopBar } from './components/TopBar';
import {
  AnalogMotion,
  AudioSettings,
  ClockMode,
  Language,
  ReverseTimeSnapshot,
} from './types/clock';
import { computeReverseSnapshot } from './utils/reverseTime';

const PREF_STORAGE_KEY = 'reverse_clock_prefs_v2';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  preset: 'kalimba',
  effect: 'rain',
  masterVolume: 0.7,
  musicVolume: 0.8,
  effectVolume: 0.4,
  reverbMix: 0.35,
  tickEnabled: true,
};

interface StoredPrefs {
  lang?: Language;
  use24Hour?: boolean;
  useBengaliNumerals?: boolean;
  analogMotion?: AnalogMotion;
  audioSettings?: Partial<AudioSettings>;
}

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(PREF_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredPrefs;
  } catch {
    return {};
  }
}

export default function App() {
  const initialPrefs = loadPrefs();

  const [mode, setMode] = useState<ClockMode>('digital');
  const [lang, setLang] = useState<Language>(initialPrefs.lang ?? 'bn');
  const [use24Hour, setUse24Hour] = useState<boolean>(
    initialPrefs.use24Hour ?? true
  );
  const [useBengaliNumerals, setUseBengaliNumerals] = useState<boolean>(
    initialPrefs.useBengaliNumerals ?? false
  );
  const [analogMotion, setAnalogMotion] = useState<AnalogMotion>(
    initialPrefs.analogMotion ?? 'tick'
  );
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => ({
    ...DEFAULT_AUDIO_SETTINGS,
    ...(initialPrefs.audioSettings ?? {}),
  }));
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);

  // Capture session opening anchor immediately so time runs backward from launch
  const anchorRef = useRef<{ epochMs: number; perfMs: number }>({
    epochMs: Date.now(),
    perfMs: performance.now(),
  });

  const [snapshot, setSnapshot] = useState<ReverseTimeSnapshot>(() =>
    computeReverseSnapshot(
      anchorRef.current.epochMs,
      anchorRef.current.perfMs,
      anchorRef.current.perfMs
    )
  );

  const lastBeatSecondRef = useRef<number>(snapshot.seconds);
  const philosophyRef = useRef<HTMLElement | null>(null);

  // Sync audioSettings into Web Audio engine & persist preferences
  useEffect(() => {
    reverseAudioEngine.updateSettings(audioSettings);
    try {
      const prefs: StoredPrefs = {
        lang,
        use24Hour,
        useBengaliNumerals,
        analogMotion,
        audioSettings,
      };
      localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, use24Hour, useBengaliNumerals, analogMotion, audioSettings]);

  // Continuous backward clock loop
  useEffect(() => {
    let rafId = 0;
    let lastRenderPerf = 0;

    const tick = (nowPerf: number) => {
      const minInterval =
        mode === 'analog' && analogMotion === 'smooth' ? 16 : 45;

      if (nowPerf - lastRenderPerf >= minInterval) {
        lastRenderPerf = nowPerf;
        const nextSnap = computeReverseSnapshot(
          anchorRef.current.epochMs,
          anchorRef.current.perfMs,
          nowPerf
        );
        setSnapshot(nextSnap);

        if (nextSnap.seconds !== lastBeatSecondRef.current) {
          lastBeatSecondRef.current = nextSnap.seconds;
          if (reverseAudioEngine.getPlaying()) {
            reverseAudioEngine.triggerSecondBeat(
              nextSnap.seconds,
              nextSnap.minutes
            );
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, analogMotion]);

  const handleSyncNow = useCallback(() => {
    const nowEpoch = Date.now();
    const nowPerf = performance.now();
    anchorRef.current = { epochMs: nowEpoch, perfMs: nowPerf };
    const nextSnap = computeReverseSnapshot(nowEpoch, nowPerf, nowPerf);
    lastBeatSecondRef.current = nextSnap.seconds;
    setSnapshot(nextSnap);
  }, []);

  const handleToggleMusic = useCallback(() => {
    if (isMusicPlaying) {
      reverseAudioEngine.stop();
      setIsMusicPlaying(false);
    } else {
      reverseAudioEngine.updateSettings(audioSettings);
      reverseAudioEngine.start();
      reverseAudioEngine.triggerSecondBeat(snapshot.seconds, snapshot.minutes);
      setIsMusicPlaying(true);
    }
  }, [isMusicPlaying, audioSettings, snapshot.seconds, snapshot.minutes]);

  const handleUpdateAudioSettings = useCallback(
    (partial: Partial<AudioSettings>) => {
      setAudioSettings((prev) => ({ ...prev, ...partial }));
    },
    []
  );

  const handleResetAudioDefaults = useCallback(() => {
    setAudioSettings({ ...DEFAULT_AUDIO_SETTINGS });
  }, []);

  const handleScrollToPhilosophy = useCallback(() => {
    philosophyRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const modeTabs: {
    id: ClockMode;
    labelBn: string;
    labelEn: string;
    icon: typeof Clock;
  }[] = [
    {
      id: 'digital',
      labelBn: 'ডিজিটাল ক্লক',
      labelEn: 'Digital Clock',
      icon: Clock,
    },
    {
      id: 'analog',
      labelBn: 'অ্যানালগ ক্লক',
      labelEn: 'Analog Clock',
      icon: Compass,
    },
    {
      id: 'music',
      labelBn: 'ক্লক ও মিউজিক',
      labelEn: 'Clock with Music',
      icon: AudioLines,
    },
  ];

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      <TopBar
        mode={mode}
        onSelectMode={setMode}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
        onScrollToPhilosophy={handleScrollToPhilosophy}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16 flex flex-col items-center">
        {/* Editorial Intro & Mode Switcher */}
        <div className="w-full max-w-4xl flex flex-col items-center text-center mb-4">
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-slate-100 text-balance">
            {lang === 'bn'
              ? 'উল্টো স্রোতে প্রবাহিত সময়'
              : 'Time Flowing in Reverse'}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-400 max-w-xl">
            {lang === 'bn'
              ? 'অ্যাপটি খোলার মুহূর্ত থেকেই প্রতিটি ঘণ্টা, মিনিট ও সেকেন্ড স্বাভাবিক নিয়মের বিপরীতে পেছনের দিকে প্রবাহিত হচ্ছে।'
              : 'From the moment it opens, every hour, minute, and second moves backward against conventional direction.'}
          </p>

          {/* Primary 3-Mode Selector */}
          <div className="mt-7 w-full flex flex-wrap items-center justify-center gap-3">
            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'ঘড়ির মোড' : 'Clock Modes'}
              className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-[#0B0F17] border border-white/[0.08] rounded-xl"
            >
              {modeTabs.map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setMode(tab.id)}
                    className={`min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-slate-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {isMusicPlaying && mode !== 'music' && (
              <button
                type="button"
                onClick={handleToggleMusic}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B0F17] border border-amber-400/35 text-amber-300 text-xs font-medium inline-flex items-center gap-2 hover:bg-[#111723] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {audioSettings.masterVolume === 0 ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{lang === 'bn' ? 'সুর থামান' : 'Pause Music'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Clock Stage */}
        <div className="w-full">
          {mode === 'digital' && (
            <DigitalClockView
              snapshot={snapshot}
              lang={lang}
              use24Hour={use24Hour}
              onToggle24Hour={() => setUse24Hour((prev) => !prev)}
              useBengaliNumerals={useBengaliNumerals}
              onToggleBengaliNumerals={() =>
                setUseBengaliNumerals((prev) => !prev)
              }
              onSyncNow={handleSyncNow}
            />
          )}

          {mode === 'analog' && (
            <AnalogClockView
              snapshot={snapshot}
              lang={lang}
              motion={analogMotion}
              onToggleMotion={() =>
                setAnalogMotion((prev) => (prev === 'tick' ? 'smooth' : 'tick'))
              }
              useBengaliNumerals={useBengaliNumerals}
              onSyncNow={handleSyncNow}
            />
          )}

          {mode === 'music' && (
            <MusicClockView
              snapshot={snapshot}
              lang={lang}
              useBengaliNumerals={useBengaliNumerals}
              isMusicPlaying={isMusicPlaying}
              onToggleMusic={handleToggleMusic}
              audioSettings={audioSettings}
              onUpdateAudioSettings={handleUpdateAudioSettings}
              onResetAudioDefaults={handleResetAudioDefaults}
            />
          )}
        </div>

        {/* Horological Philosophy Section */}
        <section
          ref={philosophyRef}
          id="philosophy"
          className="w-full max-w-4xl mt-12 pt-10 border-t border-white/[0.08]"
        >
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-100">
            {lang === 'bn'
              ? 'তিনটি মোডে উল্টো সময়ের দর্শন'
              : 'Three Perspectives of Reverse Time'}
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                {lang === 'bn' ? '০১. ডিজিটাল রিভার্সাল' : '01. Digital Reversal'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {lang === 'bn'
                  ? 'প্রতি সেকেন্ডে ঘণ্টা, মিনিট ও সেকেন্ড ক্রমান্বয়ে পেছনের দিকে কমতে থাকে—যেন সময়ের স্রোত অতীতের দিকে ফিরে যাচ্ছে।'
                  : 'Hours, minutes, and seconds steadily decrement second by second, visualizing time receding continuously.'}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                {lang === 'bn'
                  ? '০২. বামাবর্ত অ্যানালগ ডায়াল'
                  : '02. Counter-Clockwise Dial'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {lang === 'bn'
                  ? 'ডায়ালের ১২ থেকে ১, ২, ৩... সংখ্যাগুলো উল্টো ক্রমে সাজানো এবং তিনটি কাঁটাই ডানদিকের বদলে বাম দিকে ঘোরে।'
                  : 'Numerals progress leftward around the dial while hour, minute, and second hands sweep counter-clockwise.'}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                {lang === 'bn'
                  ? '০৩. ছন্দময় সুর ও ভিজ্যুয়ালাইজার'
                  : '03. Rhythmic Soundscape'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {lang === 'bn'
                  ? 'এক ক্লিকেই প্রতিটি উল্টো সেকেন্ডের তালে শান্ত সুর বাজে এবং লাইভ স্পেকট্রাম বারগুলো ছন্দের সাথে ওঠানামা করে।'
                  : 'With one click, calm generative notes chime on every backward second while live frequency bars dance in sync.'}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
