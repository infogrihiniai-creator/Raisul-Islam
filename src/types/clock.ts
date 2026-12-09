export type ClockMode = 'digital' | 'analog' | 'music';

export type Language = 'bn' | 'en';

export type SoundPreset =
  | 'kalimba'
  | 'piano'
  | 'tibetan'
  | 'celestial'
  | 'bamboo';

export type AmbientEffect = 'none' | 'rain' | 'ocean' | 'wind' | 'vinyl';

export type AnalogMotion = 'tick' | 'smooth';

export interface AudioSettings {
  preset: SoundPreset;
  effect: AmbientEffect;
  masterVolume: number;
  musicVolume: number;
  effectVolume: number;
  reverbMix: number;
  tickEnabled: boolean;
}

export interface ReverseTimeSnapshot {
  /** Reverse wall-clock Date object flowing backward from initial open moment */
  reverseDate: Date;
  /** Elapsed milliseconds since session anchor */
  elapsedMs: number;
  /** Continuous real-world equivalent moving forward for counter-clockwise reversed dial */
  ccwDialDate: Date;
  hours24: number;
  hours12: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
  isPM: boolean;
  /** Reverse second fraction: goes 0.999 -> 0.000 within each backward second */
  reverseSecondFraction: number;
}
