import { Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { reverseAudioEngine } from '../audio/reverseAudioEngine';
import { AudioSettings, Language, ReverseTimeSnapshot } from '../types/clock';
import { pad2, toBengaliDigits } from '../utils/reverseTime';
import { MusicSettingsPanel } from './MusicSettingsPanel';

interface MusicClockViewProps {
  snapshot: ReverseTimeSnapshot;
  lang: Language;
  useBengaliNumerals: boolean;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  audioSettings: AudioSettings;
  onUpdateAudioSettings: (next: Partial<AudioSettings>) => void;
  onResetAudioDefaults: () => void;
}

const BAR_COUNT = 36;

export function MusicClockView({
  snapshot,
  lang,
  useBengaliNumerals,
  isMusicPlaying,
  onToggleMusic,
  audioSettings,
  onUpdateAudioSettings,
  onResetAudioDefaults,
}: MusicClockViewProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(true);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const smoothedLevelsRef = useRef<number[]>(new Array(BAR_COUNT).fill(0.08));
  const beatImpulseRef = useRef<number>(0);
  const lastSecRef = useRef<number>(snapshot.seconds);

  // Trigger visual pulse impulse on each backward second tick
  useEffect(() => {
    if (snapshot.seconds !== lastSecRef.current) {
      lastSecRef.current = snapshot.seconds;
      if (isMusicPlaying) {
        beatImpulseRef.current = 1.0;
      }
    }
  }, [snapshot.seconds, isMusicPlaying]);

  // 60fps real-time AnalyserNode + beat-synced visualizer bar animation (transform: scaleY only)
  useEffect(() => {
    let rafId = 0;
    const freqData = new Uint8Array(64);

    const animate = () => {
      const analyser = reverseAudioEngine.getAnalyser();
      if (analyser && isMusicPlaying) {
        analyser.getByteFrequencyData(freqData);
      }

      beatImpulseRef.current *= 0.91;

      const center = (BAR_COUNT - 1) / 2;

      for (let i = 0; i < BAR_COUNT; i++) {
        const el = barRefs.current[i];
        if (!el) continue;

        let targetLevel = 0.08;

        if (isMusicPlaying) {
          const distFromCenter = Math.abs(i - center) / center;
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor(distFromCenter * 24) + 1
          );
          const audioEnergy = (freqData[binIndex] || 0) / 255;

          const waveShape = Math.cos(distFromCenter * Math.PI * 0.45);
          const rhythmicLift = beatImpulseRef.current * 0.42 * waveShape;
          targetLevel = Math.min(
            1,
            Math.max(0.1, audioEnergy * 1.18 + rhythmicLift)
          );
        }

        const prev = smoothedLevelsRef.current[i];
        const next = prev + (targetLevel - prev) * (targetLevel > prev ? 0.45 : 0.14);
        smoothedLevelsRef.current[i] = next;

        el.style.transform = `scaleY(${next.toFixed(3)})`;
        el.style.opacity = isMusicPlaying
          ? (0.45 + next * 0.55).toFixed(2)
          : '0.25';
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isMusicPlaying]);

  const rawTime = `${pad2(snapshot.hours24)}:${pad2(snapshot.minutes)}:${pad2(snapshot.seconds)}`;
  const formattedTime =
    lang === 'bn' && useBengaliNumerals ? toBengaliDigits(rawTime) : rawTime;

  const trackLabelMap: Record<AudioSettings['preset'], { bn: string; en: string }> = {
    kalimba: { bn: 'ক্যালিম্বা ও জলতরঙ্গ', en: 'Kalimba Chime' },
    piano: { bn: 'নৈশ পিয়ানো', en: 'Nocturne Piano' },
    tibetan: { bn: 'তিব্বতি বেল', en: 'Tibetan Bell' },
    celestial: { bn: 'নক্ষত্র প্যাড', en: 'Celestial Pad' },
    bamboo: { bn: 'বাঁশির সুর', en: 'Bamboo Flute' },
  };

  const effectLabelMap: Record<AudioSettings['effect'], { bn: string; en: string }> = {
    none: { bn: 'ইফেক্ট বন্ধ', en: 'No Effect' },
    rain: { bn: 'রাতের বৃষ্টি', en: 'Night Rain' },
    ocean: { bn: 'সমুদ্রের ঢেউ', en: 'Ocean Waves' },
    wind: { bn: 'মৃদু হাওয়া', en: 'Night Breeze' },
    vinyl: { bn: 'ভিন্টেজ আবহ', en: 'Warm Room' },
  };

  const volPercent = Math.round(audioSettings.masterVolume * 100);
  const volLabel =
    lang === 'bn' && useBengaliNumerals
      ? `${toBengaliDigits(volPercent)}%`
      : `${volPercent}%`;

  return (
    <section
      aria-label={lang === 'bn' ? 'ক্লক উইথ মিউজিক' : 'Clock with Music'}
      className="w-full flex flex-col items-center justify-center py-4 sm:py-8"
    >
      <div className="w-full max-w-4xl bg-[#0B0F17] border border-white/[0.08] rounded-2xl px-6 py-8 sm:px-12 sm:py-10 flex flex-col items-center">
        {/* Quiet Unboxed Metadata Summary */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-400 mb-6">
          <span>{trackLabelMap[audioSettings.preset][lang]}</span>
          <span aria-hidden="true">·</span>
          <span>{effectLabelMap[audioSettings.effect][lang]}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-amber-400/90">
            {isMusicPlaying
              ? lang === 'bn'
                ? `সুর সচল · ${volLabel}`
                : `Playing · ${volLabel}`
              : lang === 'bn'
                ? 'শুরু করতে ক্লিক করুন'
                : 'Ready to Play'}
          </span>
        </div>

        {/* Synchronized Reverse Digital Readout */}
        <div className="font-mono-tabular text-5xl sm:text-7xl font-semibold tracking-tight text-slate-100 select-none">
          {formattedTime.slice(0, -2)}
          <span className="text-amber-400">{formattedTime.slice(-2)}</span>
        </div>

        {/* Live Rhythm Visualizer Bars Stage */}
        <div
          aria-hidden="true"
          className="w-full max-w-2xl h-32 sm:h-40 mt-7 mb-7 px-2 flex items-end justify-between gap-1 sm:gap-1.5 border-b border-white/[0.08] pb-3"
        >
          {Array.from({ length: BAR_COUNT }, (_, idx) => {
            const isCenterBand = Math.abs(idx - (BAR_COUNT - 1) / 2) < 9;
            return (
              <div
                key={idx}
                ref={(node) => {
                  barRefs.current[idx] = node;
                }}
                style={{
                  transform: 'scaleY(0.08)',
                  transformOrigin: 'bottom center',
                }}
                className={`flex-1 h-full rounded-t-sm will-change-transform ${
                  isCenterBand
                    ? 'bg-gradient-to-t from-amber-500/80 to-amber-300'
                    : 'bg-gradient-to-t from-sky-500/60 to-amber-400/85'
                }`}
              />
            );
          })}
        </div>

        {/* Primary Action Row: One-Click Play/Pause + Quick Master Volume + Settings Panel Toggle */}
        <div className="w-full flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onToggleMusic}
            className={`min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
              isMusicPlaying
                ? 'bg-[#161D2B] text-amber-300 border border-amber-400/40 hover:bg-[#1C2536]'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {isMusicPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{lang === 'bn' ? 'সুর থামান' : 'Pause Rhythm'}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'এক ক্লিকে সুর চালু করুন'
                    : 'Start Ambient Music'}
                </span>
              </>
            )}
          </button>

          {/* Compact Master Volume Quick Control */}
          <div className="min-h-[46px] px-3.5 py-2 rounded-xl bg-[#07090E]/80 border border-white/[0.08] flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateAudioSettings({
                  masterVolume: audioSettings.masterVolume > 0 ? 0 : 0.7,
                })
              }
              aria-label={lang === 'bn' ? 'মিউট/আনমিউট' : 'Mute or unmute'}
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            >
              {audioSettings.masterVolume === 0 ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audioSettings.masterVolume}
              onChange={(e) =>
                onUpdateAudioSettings({
                  masterVolume: parseFloat(e.target.value),
                })
              }
              aria-label={lang === 'bn' ? 'মাস্টার ভলিউম' : 'Master Volume'}
              className="chronometer-slider w-24 sm:w-28"
            />
            <span className="font-mono-tabular text-xs text-slate-300 w-9 text-right">
              {volLabel}
            </span>
          </div>

          {/* Toggle Settings Panel Button */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            aria-expanded={isSettingsOpen}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-medium border inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
              isSettingsOpen
                ? 'bg-[#131B2A] border-amber-400/50 text-amber-300'
                : 'bg-[#111723] border-white/[0.1] text-slate-200 hover:border-amber-400/40 hover:text-amber-300'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>
              {isSettingsOpen
                ? lang === 'bn'
                  ? 'সেটিংস লুকান'
                  : 'Hide Settings'
                : lang === 'bn'
                  ? 'অডিও সেটিংস'
                  : 'Audio Settings'}
            </span>
          </button>
        </div>

        {/* Dedicated Music & Sound Effect Settings Panel */}
        {isSettingsOpen && (
          <MusicSettingsPanel
            lang={lang}
            useBengaliNumerals={useBengaliNumerals}
            settings={audioSettings}
            onUpdateSettings={onUpdateAudioSettings}
            onResetDefaults={onResetAudioDefaults}
          />
        )}
      </div>
    </section>
  );
}
