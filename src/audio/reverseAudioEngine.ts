import { AmbientEffect, AudioSettings, SoundPreset } from '../types/clock';

/**
 * Generative Web Audio synthesizer & ambient soundscape engine.
 * Combines 5 relaxing melodic clock tracks synchronized to 1Hz reverse-second
 * ticks with continuous procedural sound effects (rain, ocean, wind, vinyl)
 * and real-time AnalyserNode telemetry for the visualizer bars.
 */
class ReverseAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private effectGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private delayNode: DelayNode | null = null;

  // Active ambient effect nodes so they can be cleanly swapped/stopped
  private activeEffectStopper: (() => void) | null = null;
  private activeEffectType: AmbientEffect = 'none';

  private isPlaying = false;
  private settings: AudioSettings = {
    preset: 'kalimba',
    effect: 'rain',
    masterVolume: 0.7,
    musicVolume: 0.8,
    effectVolume: 0.4,
    reverbMix: 0.35,
    tickEnabled: true,
  };
  private stepIndex = 0;

  private readonly scales: Record<SoundPreset, number[][]> = {
    kalimba: [
      [587.33, 523.25, 440.0, 349.23, 329.63, 293.66],
      [523.25, 466.16, 392.0, 349.23, 293.66, 233.08],
      [587.33, 466.16, 392.0, 349.23, 293.66, 261.63],
      [523.25, 440.0, 392.0, 329.63, 293.66, 220.0],
    ],
    piano: [
      [440.0, 392.0, 329.63, 293.66, 261.63, 220.0],
      [392.0, 349.23, 293.66, 261.63, 220.0, 196.0],
      [440.0, 349.23, 329.63, 261.63, 220.0, 174.61],
      [392.0, 329.63, 293.66, 246.94, 220.0, 196.0],
    ],
    tibetan: [
      [528.0, 432.0, 396.0, 352.0, 297.0, 264.0],
      [480.0, 432.0, 360.0, 324.0, 270.0, 240.0],
      [528.0, 440.0, 396.0, 330.0, 297.0, 220.0],
      [495.0, 440.0, 396.0, 330.0, 264.0, 220.0],
    ],
    celestial: [
      [392.0, 349.23, 329.63, 293.66, 246.94, 196.0],
      [440.0, 392.0, 329.63, 293.66, 261.63, 220.0],
      [349.23, 329.63, 293.66, 246.94, 220.0, 174.61],
      [392.0, 329.63, 293.66, 246.94, 196.0, 164.81],
    ],
    bamboo: [
      [659.25, 587.33, 523.25, 440.0, 392.0, 329.63],
      [587.33, 523.25, 440.0, 392.0, 329.63, 293.66],
      [659.25, 523.25, 440.0, 392.0, 329.63, 261.63],
      [587.33, 493.88, 440.0, 392.0, 329.63, 293.66],
    ],
  };

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.masterVolume;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicVolume;

      this.effectGain = this.ctx.createGain();
      this.effectGain.gain.value = this.settings.effectVolume;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.25;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.8;

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.375;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1400;

      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.36;

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = this.settings.reverbMix;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.wetGain);

      this.wetGain.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.effectGain.connect(this.masterGain);

      this.masterGain.connect(compressor);
      compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public start(): void {
    this.ensureContext();
    this.isPlaying = true;
    this.syncAmbientEffect();
  }

  public stop(): void {
    this.isPlaying = false;
    this.stopAmbientEffect();
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public updateSettings(next: AudioSettings): void {
    const prevEffect = this.settings.effect;
    this.settings = { ...next };

    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain?.gain.setTargetAtTime(next.masterVolume, now, 0.04);
      this.musicGain?.gain.setTargetAtTime(next.musicVolume, now, 0.04);
      this.effectGain?.gain.setTargetAtTime(next.effectVolume, now, 0.04);
      this.wetGain?.gain.setTargetAtTime(next.reverbMix * 0.75, now, 0.04);
    }

    if (this.isPlaying && prevEffect !== next.effect) {
      this.syncAmbientEffect();
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  /**
   * Creates a looping noise buffer for procedural rain, ocean, wind, or vinyl effects.
   */
  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    return buffer;
  }

  private stopAmbientEffect(): void {
    if (this.activeEffectStopper) {
      this.activeEffectStopper();
      this.activeEffectStopper = null;
    }
    this.activeEffectType = 'none';
  }

  private syncAmbientEffect(): void {
    const targetEffect = this.settings.effect;
    if (targetEffect === this.activeEffectType && this.activeEffectStopper) {
      return;
    }

    this.stopAmbientEffect();

    if (!this.isPlaying || targetEffect === 'none') {
      return;
    }

    const ctx = this.ensureContext();
    if (!this.effectGain) return;

    const now = ctx.currentTime;
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.gain.linearRampToValueAtTime(1.0, now + 0.6);
    layerGain.connect(this.effectGain);

    const buffer = this.createPinkNoiseBuffer(ctx, 4);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const cleanups: (() => void)[] = [];

    if (targetEffect === 'rain') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1650;
      filter.Q.value = 0.55;

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'lowpass';
      highShelf.frequency.value = 4200;

      source.connect(filter);
      filter.connect(highShelf);
      highShelf.connect(layerGain);
      source.start(now);

      // Gentle random rain droplet pings
      const dropInterval = window.setInterval(() => {
        if (!this.isPlaying || this.settings.effect !== 'rain' || !this.ctx) return;
        if (Math.random() > 0.65) return;
        const t = this.ctx.currentTime;
        const dropOsc = this.ctx.createOscillator();
        const dropGain = this.ctx.createGain();
        const f = 950 + Math.random() * 1400;
        dropOsc.type = 'sine';
        dropOsc.frequency.setValueAtTime(f, t);
        dropOsc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.07);
        dropGain.gain.setValueAtTime(0.0001, t);
        dropGain.gain.linearRampToValueAtTime(0.035, t + 0.008);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        dropOsc.connect(dropGain);
        dropGain.connect(layerGain);
        dropOsc.start(t);
        dropOsc.stop(t + 0.1);
      }, 240);

      cleanups.push(() => window.clearInterval(dropInterval));
    } else if (targetEffect === 'ocean') {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 480;
      lowpass.Q.value = 0.7;

      // Slow wave swell LFO (~0.11 Hz = ~9 second wave cycle)
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 340;

      const waveAmp = ctx.createGain();
      waveAmp.gain.value = 0.75;

      const ampLfoDepth = ctx.createGain();
      ampLfoDepth.gain.value = 0.35;

      lfo.connect(lfoDepth);
      lfoDepth.connect(lowpass.frequency);

      lfo.connect(ampLfoDepth);
      ampLfoDepth.connect(waveAmp.gain);

      source.connect(lowpass);
      lowpass.connect(waveAmp);
      waveAmp.connect(layerGain);

      source.start(now);
      lfo.start(now);

      cleanups.push(() => {
        try {
          lfo.stop();
        } catch {
          // ignore
        }
      });
    } else if (targetEffect === 'wind') {
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 520;
      bandpass.Q.value = 2.4;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.16;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;

      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      source.connect(bandpass);
      bandpass.connect(layerGain);

      source.start(now);
      lfo.start(now);

      cleanups.push(() => {
        try {
          lfo.stop();
        } catch {
          // ignore
        }
      });
    } else if (targetEffect === 'vinyl') {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 900;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.4;

      source.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(layerGain);
      source.start(now);

      // Subtle warm vintage crackles
      const crackleInterval = window.setInterval(() => {
        if (!this.isPlaying || this.settings.effect !== 'vinyl' || !this.ctx) return;
        if (Math.random() > 0.45) return;
        const t = this.ctx.currentTime;
        const popOsc = this.ctx.createOscillator();
        const popGain = this.ctx.createGain();
        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(1400 + Math.random() * 1800, t);
        popGain.gain.setValueAtTime(0.025, t);
        popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
        popOsc.connect(popGain);
        popGain.connect(layerGain);
        popOsc.start(t);
        popOsc.stop(t + 0.02);
      }, 190);

      cleanups.push(() => window.clearInterval(crackleInterval));
    }

    this.activeEffectType = targetEffect;
    this.activeEffectStopper = () => {
      cleanups.forEach((fn) => fn());
      if (this.ctx) {
        const stopAt = this.ctx.currentTime + 0.25;
        layerGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
        try {
          source.stop(stopAt);
        } catch {
          // ignore
        }
      } else {
        try {
          source.stop();
        } catch {
          // ignore
        }
      }
    };
  }

  /**
   * Called strictly when the reverse clock transitions to a new second.
   */
  public triggerSecondBeat(reverseSecond: number, reverseMinute: number): void {
    if (!this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!this.musicGain || !this.delayNode) return;

    const now = ctx.currentTime;
    const preset = this.settings.preset;
    const bar = Math.floor(((59 - reverseSecond) + reverseMinute * 60) / 8) % 4;
    const chord = this.scales[preset][bar];
    const noteFreq = chord[this.stepIndex % chord.length];
    this.stepIndex += 1;

    if (this.settings.tickEnabled) {
      this.playSoftTick(ctx, now, reverseSecond % 2 === 0);
    }

    if (preset === 'kalimba') {
      this.playKalimbaNote(ctx, now, noteFreq);
    } else if (preset === 'piano') {
      this.playFeltPianoNote(ctx, now, noteFreq);
    } else if (preset === 'tibetan') {
      this.playTibetanBellNote(ctx, now, noteFreq);
    } else if (preset === 'celestial') {
      this.playCelestialPadNote(ctx, now, noteFreq);
    } else {
      this.playBambooFluteNote(ctx, now, noteFreq);
    }

    if (reverseSecond % 4 === 0) {
      const bassFreq = chord[chord.length - 1] / 2;
      this.playWarmPadBass(ctx, now, bassFreq);
    }
  }

  private playSoftTick(ctx: AudioContext, now: number, isEven: boolean): void {
    if (!this.musicGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isEven ? 920 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.035);

    filter.type = 'bandpass';
    filter.frequency.value = isEven ? 1100 : 880;
    filter.Q.value = 2.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + 0.065);
  }

  private playKalimbaNote(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain || !this.delayNode) return;
    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.65);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    fundamental.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);

    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    fundamental.start(now);
    overtone.start(now);
    fundamental.stop(now + 0.9);
    overtone.stop(now + 0.9);
  }

  private playFeltPianoNote(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain || !this.delayNode) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.002, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 1.1);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);

    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.3);
    osc2.stop(now + 1.3);
  }

  private playTibetanBellNote(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain || !this.delayNode) return;
    const partials = [1, 2.0, 2.756];
    const gains = [0.2, 0.08, 0.035];

    partials.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);

      const dur = 1.6 / (idx + 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gains[idx], now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.musicGain!);
      gain.connect(this.delayNode!);

      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  private playCelestialPadNote(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain || !this.delayNode) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);

    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.9);
    osc2.stop(now + 1.9);
  }

  private playBambooFluteNote(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain || !this.delayNode) return;
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    vibrato.type = 'sine';
    vibrato.frequency.value = 4.6;
    vibratoGain.gain.value = 3.2;

    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    osc.connect(filter);
    filter.connect(gain);

    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    osc.start(now);
    vibrato.start(now);
    osc.stop(now + 1.0);
    vibrato.stop(now + 1.0);
  }

  private playWarmPadBass(ctx: AudioContext, now: number, freq: number): void {
    if (!this.musicGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.value = 320;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + 3.3);
  }
}

export const reverseAudioEngine = new ReverseAudioEngine();
