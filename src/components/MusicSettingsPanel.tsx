import {
  CloudRain,
  Disc3,
  Music,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import {
  AmbientEffect,
  AudioSettings,
  Language,
  SoundPreset,
} from '../types/clock';
import { toBengaliDigits } from '../utils/reverseTime';

interface MusicSettingsPanelProps {
  lang: Language;
  useBengaliNumerals: boolean;
  settings: AudioSettings;
  onUpdateSettings: (next: Partial<AudioSettings>) => void;
  onResetDefaults: () => void;
}

export function MusicSettingsPanel({
  lang,
  useBengaliNumerals,
  settings,
  onUpdateSettings,
  onResetDefaults,
}: MusicSettingsPanelProps) {
  const fmtPct = (val: number) => {
    const pct = Math.round(val * 100);
    return lang === 'bn' && useBengaliNumerals
      ? `${toBengaliDigits(pct)}%`
      : `${pct}%`;
  };

  const tracks: {
    id: SoundPreset;
    nameBn: string;
    nameEn: string;
    descBn: string;
    descEn: string;
  }[] = [
    {
      id: 'kalimba',
      nameBn: 'জলতরঙ্গ ও ক্যালিম্বা',
      nameEn: 'Kalimba & Rain Chime',
      descBn: 'স্নিগ্ধ কাঠের সুর ও মৃদু প্রতিধ্বনি',
      descEn: 'Warm wooden harmonic plucks',
    },
    {
      id: 'piano',
      nameBn: 'নৈশ ফেল্ট পিয়ানো',
      nameEn: 'Nocturne Felt Piano',
      descBn: 'নরম মখমলে রিভার্স কর্ড',
      descEn: 'Soft muted nocturnal chords',
    },
    {
      id: 'tibetan',
      nameBn: 'তিব্বতি সিঙ্গিং বেল',
      nameEn: 'Tibetan Singing Bell',
      descBn: 'শান্ত ধাতব ঘণ্টা ও গভীর কম্পন',
      descEn: 'Pure meditative bowl overtones',
    },
    {
      id: 'celestial',
      nameBn: 'গভীর নক্ষত্র প্যাড',
      nameEn: 'Celestial Ambient Pad',
      descBn: 'প্রশান্ত দীর্ঘস্থায়ী মহাকাশীয় সুর',
      descEn: 'Slow-blooming ethereal synth chords',
    },
    {
      id: 'bamboo',
      nameBn: 'নদী ও বাঁশির সুর',
      nameEn: 'Bamboo Flute Breeze',
      descBn: 'কোমল পেন্টাটনিক বাঁশির আবেশ',
      descEn: 'Gentle breathy pentatonic phrasing',
    },
  ];

  const effects: {
    id: AmbientEffect;
    nameBn: string;
    nameEn: string;
    icon: typeof CloudRain;
  }[] = [
    { id: 'none', nameBn: 'ইফেক্ট বন্ধ', nameEn: 'No Effect', icon: VolumeX },
    { id: 'rain', nameBn: 'রাতের মৃদু বৃষ্টি', nameEn: 'Night Rain', icon: CloudRain },
    { id: 'ocean', nameBn: 'শান্ত সমুদ্রের ঢেউ', nameEn: 'Ocean Waves', icon: Waves },
    { id: 'wind', nameBn: 'মৃদু হাওয়া', nameEn: 'Night Breeze', icon: Wind },
    { id: 'vinyl', nameBn: 'ভিন্টেজ আবহ', nameEn: 'Warm Room', icon: Disc3 },
  ];

  const sliders: {
    key: 'masterVolume' | 'musicVolume' | 'effectVolume' | 'reverbMix';
    labelBn: string;
    labelEn: string;
    value: number;
  }[] = [
    {
      key: 'masterVolume',
      labelBn: 'মাস্টার ভলিউম',
      labelEn: 'Master Volume',
      value: settings.masterVolume,
    },
    {
      key: 'musicVolume',
      labelBn: 'মিউজিক ট্র্যাক ভলিউম',
      labelEn: 'Music Track Level',
      value: settings.musicVolume,
    },
    {
      key: 'effectVolume',
      labelBn: 'সাউন্ড ইফেক্ট ভলিউম',
      labelEn: 'Sound Effect Level',
      value: settings.effectVolume,
    },
    {
      key: 'reverbMix',
      labelBn: 'ইকো ও স্পেস গভীরতা',
      labelEn: 'Echo & Space Depth',
      value: settings.reverbMix,
    },
  ];

  return (
    <div
      role="region"
      aria-label={lang === 'bn' ? 'অডিও ও মিউজিক সেটিংস' : 'Audio & Music Settings'}
      className="w-full mt-8 pt-7 border-t border-white/[0.08] flex flex-col gap-7"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            {lang === 'bn'
              ? 'মিউজিক ও সাউন্ড ইফেক্ট সেটিংস'
              : 'Music & Sound Effect Settings'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn'
              ? 'আপনার পছন্দমতো রিলাক্সিং সুর, প্রাকৃতিক আবহ ও ভলিউম সমন্বয় করুন'
              : 'Choose a relaxing track, layer ambient sound effects, and balance output levels'}
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#111723] border border-white/[0.09] text-slate-300 hover:border-amber-400/50 hover:text-amber-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{lang === 'bn' ? 'ডিফল্ট সেটিংস' : 'Reset Defaults'}</span>
        </button>
      </div>

      {/* Section 1: Relaxing Music Tracks */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-3">
          <Music className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>
            {lang === 'bn' ? 'রিলাক্সিং মিউজিক ট্র্যাক' : 'Relaxing Music Tracks'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {tracks.map((track) => {
            const active = settings.preset === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onUpdateSettings({ preset: track.id })}
                className={`text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-[#131B2A] border-amber-400/55'
                    : 'bg-[#07090E]/70 border-white/[0.07] hover:border-white/[0.16] hover:bg-[#0F1522]'
                }`}
              >
                <div
                  className={`text-sm font-medium ${
                    active ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  {lang === 'bn' ? track.nameBn : track.nameEn}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {lang === 'bn' ? track.descBn : track.descEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Ambient Sound Effects */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>
            {lang === 'bn'
              ? 'সাউন্ড ইফেক্ট (ব্যাকগ্রাউন্ড আবহ)'
              : 'Ambient Sound Effects'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {effects.map((fx) => {
            const Icon = fx.icon;
            const active = settings.effect === fx.id;
            return (
              <button
                key={fx.id}
                type="button"
                onClick={() => onUpdateSettings({ effect: fx.id })}
                className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-[#131B2A] border-amber-400/55 text-amber-300'
                    : 'bg-[#07090E]/70 border-white/[0.07] text-slate-300 hover:border-white/[0.16] hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? fx.nameBn : fx.nameEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: Volume Controls & 1Hz Tick Toggle */}
      <div className="bg-[#07090E]/60 border border-white/[0.07] rounded-xl p-4 sm:p-5 flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {sliders.map((item) => (
            <div key={item.key} className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={`slider-${item.key}`}
                  className="text-slate-300 font-medium inline-flex items-center gap-1.5"
                >
                  {item.key === 'masterVolume' && (
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
                </label>
                <span className="font-mono-tabular text-amber-400">
                  {fmtPct(item.value)}
                </span>
              </div>
              <input
                id={`slider-${item.key}`}
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={item.value}
                onChange={(e) =>
                  onUpdateSettings({ [item.key]: parseFloat(e.target.value) })
                }
                className="chronometer-slider w-full"
              />
            </div>
          ))}
        </div>

        {/* 1Hz Clock Tick Sound Toggle & Quick Mute */}
        <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300">
            <span className="font-medium">
              {lang === 'bn'
                ? 'প্রতি সেকেন্ডের টিক ধ্বনি'
                : '1Hz Chronometer Tick'}
            </span>
            <span className="text-slate-500 ml-2">
              {lang === 'bn'
                ? '· সুরের সাথে মৃদু ঘড়ির টিক-টক তাল'
                : '· Soft escapement pulse on each second'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ tickEnabled: !settings.tickEnabled })
              }
              aria-pressed={settings.tickEnabled}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                settings.tickEnabled
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                  : 'bg-[#111723] border-white/[0.09] text-slate-400 hover:text-slate-200'
              }`}
            >
              {settings.tickEnabled
                ? lang === 'bn'
                  ? 'টিক ধ্বনি চালু'
                  : 'Tick Sound On'
                : lang === 'bn'
                  ? 'টিক ধ্বনি বন্ধ'
                  : 'Tick Sound Off'}
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  masterVolume: settings.masterVolume > 0 ? 0 : 0.7,
                })
              }
              className="min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium bg-[#111723] border border-white/[0.09] text-slate-300 hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {settings.masterVolume === 0
                ? lang === 'bn'
                  ? 'আনমিউট করুন'
                  : 'Unmute'
                : lang === 'bn'
                  ? 'মিউট করুন'
                  : 'Mute All'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
