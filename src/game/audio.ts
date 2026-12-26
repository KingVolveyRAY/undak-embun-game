import type { SoundEffectKind } from "./engine";
import type { SceneId, WeatherId } from "./types";

export type VoiceProfile =
  | "narrator"
  | "pak_lurah"
  | "bu_sari"
  | "kang_asep"
  | "mbah_karso"
  | "ayam"
  | "bebek";

interface VoiceSpec {
  baseFreq: number;
  spread: number;
  wave: OscillatorType;
  filterFreq: number;
  dur: number;
  stepMs: number;
}

const VOICE_SPECS: Record<VoiceProfile, VoiceSpec> = {
  narrator: { baseFreq: 320, spread: 95, wave: "square", filterFreq: 1350, dur: 0.052, stepMs: 62 },
  pak_lurah: { baseFreq: 200, spread: 58, wave: "triangle", filterFreq: 920, dur: 0.068, stepMs: 74 },
  bu_sari: { baseFreq: 430, spread: 120, wave: "square", filterFreq: 1850, dur: 0.048, stepMs: 56 },
  kang_asep: { baseFreq: 168, spread: 48, wave: "sawtooth", filterFreq: 780, dur: 0.064, stepMs: 72 },
  mbah_karso: { baseFreq: 230, spread: 64, wave: "triangle", filterFreq: 1050, dur: 0.072, stepMs: 80 },
  ayam: { baseFreq: 560, spread: 140, wave: "square", filterFreq: 2100, dur: 0.045, stepMs: 55 },
  bebek: { baseFreq: 260, spread: 75, wave: "sawtooth", filterFreq: 1100, dur: 0.075, stepMs: 85 },
};

export interface AudioSettings {
  muted: boolean;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

const AUDIO_PREFS_KEY = "undak_embun_audio_v2";

class NusantaraAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmVolume = 0.48;
  private sfxVolume = 0.8;
  private ducked = false;

  private bgmEl: HTMLAudioElement | null = null;
  private bgmSource: MediaElementAudioSourceNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmGain: GainNode | null = null;

  // Spatial Cave Echo Bus (Delay + Feedback + Lowpass for genuine echoing cave SFX & drips!)
  private sfxDryGain: GainNode | null = null;
  private caveEchoSend: GainNode | null = null;
  private caveDelay: DelayNode | null = null;
  private caveFeedback: GainNode | null = null;
  private caveFilter: BiquadFilterNode | null = null;

  // Ambient Soundscape Layers (Cave Tense Drone, Rain Curtain, Coastal Waves)
  private noiseBuffer: AudioBuffer | null = null;
  private ambNoiseSrc: AudioBufferSourceNode | null = null;
  private ambNoiseFilter: BiquadFilterNode | null = null;
  private ambNoiseGain: GainNode | null = null;

  private caveDroneOsc1: OscillatorNode | null = null;
  private caveDroneOsc2: OscillatorNode | null = null;
  private caveDroneFilter: BiquadFilterNode | null = null;
  private caveDroneGain: GainNode | null = null;

  private currentScene: SceneId = "ladang";
  private currentWeather: WeatherId = "cerah";
  private currentTimeMinutes = 390;
  private currentCaveFloor = 1;

  private ambientPulseTimer: number | null = null;
  private chatterTimers: number[] = [];

  constructor() {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(AUDIO_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AudioSettings>;
          if (typeof parsed.muted === "boolean") this.muted = parsed.muted;
          if (typeof parsed.bgmVolume === "number") this.bgmVolume = Math.max(0, Math.min(1, parsed.bgmVolume));
          if (typeof parsed.sfxVolume === "number") this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  private persistPrefs(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({ muted: this.muted, bgmVolume: this.bgmVolume, sfxVolume: this.sfxVolume }),
      );
    } catch {
      // ignore
    }
  }

  public getSettings(): AudioSettings {
    return { muted: this.muted, bgmVolume: this.bgmVolume, sfxVolume: this.sfxVolume };
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.persistPrefs();
    this.applyEnvironmentMix();
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.persistPrefs();
    this.applyEnvironmentMix();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.setupAudioGraph(this.ctx);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupAudioGraph(ctx: AudioContext): void {
    // 1. SFX Dry Bus + Cave Feedback-Delay Echo Bus
    this.sfxDryGain = ctx.createGain();
    this.sfxDryGain.gain.value = this.sfxVolume;
    this.sfxDryGain.connect(ctx.destination);

    this.caveEchoSend = ctx.createGain();
    this.caveEchoSend.gain.value = 0; // turned up automatically inside "gua"!

    this.caveDelay = ctx.createDelay(1.0);
    this.caveDelay.delayTime.value = 0.34;

    this.caveFilter = ctx.createBiquadFilter();
    this.caveFilter.type = "lowpass";
    this.caveFilter.frequency.value = 1750;

    this.caveFeedback = ctx.createGain();
    this.caveFeedback.gain.value = 0.48;

    this.caveEchoSend.connect(this.caveDelay);
    this.caveDelay.connect(this.caveFilter);
    this.caveFilter.connect(this.caveFeedback);
    this.caveFeedback.connect(this.caveDelay);
    this.caveFilter.connect(ctx.destination);

    // 2. Reusable 2-second white noise buffer for Rain, Ocean Waves, Wood Cracks, Dirt, Sword Whoosh
    const sampleRate = ctx.sampleRate;
    const buf = ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;

    // 3. Ambient Filtered Noise Bed (Rain / Ocean Waves / Mountain Wind)
    const ambSrc = ctx.createBufferSource();
    ambSrc.buffer = buf;
    ambSrc.loop = true;
    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = "bandpass";
    ambFilter.frequency.value = 900;
    ambFilter.Q.value = 0.7;
    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.0001;
    ambSrc.connect(ambFilter);
    ambFilter.connect(ambGain);
    ambGain.connect(ctx.destination);
    ambSrc.start();
    this.ambNoiseSrc = ambSrc;
    this.ambNoiseFilter = ambFilter;
    this.ambNoiseGain = ambGain;

    // 4. Tense Echoing Subterranean Cave Drone (active only inside "gua")
    const d1 = ctx.createOscillator();
    const d2 = ctx.createOscillator();
    const dFilter = ctx.createBiquadFilter();
    const dGain = ctx.createGain();
    d1.type = "triangle";
    d2.type = "sawtooth";
    d1.frequency.value = 55; // A1
    d2.frequency.value = 82.41; // E2 dark fifth
    dFilter.type = "lowpass";
    dFilter.frequency.value = 180;
    dGain.gain.value = 0.0001;
    d1.connect(dFilter);
    d2.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(ctx.destination);
    d1.start();
    d2.start();
    this.caveDroneOsc1 = d1;
    this.caveDroneOsc2 = d2;
    this.caveDroneFilter = dFilter;
    this.caveDroneGain = dGain;

    // 5. Periodic spatial ambiance pulse (Cave echoing water drips, night crickets, ocean wave swell!)
    this.startAmbientPulseLoop();
  }

  private startAmbientPulseLoop(): void {
    if (typeof window === "undefined" || this.ambientPulseTimer !== null) return;
    this.ambientPulseTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;

      if (this.currentScene === "gua") {
        // Echoing subterranean water droplet + occasional tense low rumble!
        if (Math.random() < 0.58) {
          const base = 740 + Math.random() * 520;
          this.playTone(base, "sine", 0.055, 0.11, base * 1.42, 0, true);
        }
        if (Math.random() < 0.28) {
          // Eerie echoing minor cave chime
          const notes = [220, 233.08, 261.63, 196, 174.61];
          const n = notes[Math.floor(Math.random() * notes.length)];
          this.playTone(n, "sine", 0.045, 0.65, n * 0.99, 0.05, true);
        }
      } else if (this.currentScene === "pesisir") {
        // Gentle ocean wave swell modulation
        if (this.ambNoiseGain && this.ctx) {
          const now = this.ctx.currentTime;
          const peak = Math.max(0.0001, 0.055 * this.bgmVolume);
          const trough = Math.max(0.0001, 0.018 * this.bgmVolume);
          this.ambNoiseGain.gain.cancelScheduledValues(now);
          this.ambNoiseGain.gain.setTargetAtTime(peak, now, 0.9);
          this.ambNoiseGain.gain.setTargetAtTime(trough, now + 1.3, 1.0);
        }
      } else if (
        this.currentScene !== "rumah" &&
        this.currentTimeMinutes >= 1120 &&
        this.currentWeather !== "hujan"
      ) {
        // Cozy Nusantara village night crickets!
        if (Math.random() < 0.45) {
          this.playTone(3950, "sine", 0.018, 0.055, 4120);
          this.playTone(3950, "sine", 0.016, 0.055, 4120, 0.09);
        }
      }
    }, 2600);
  }

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.bgmEl) {
      const audio = new Audio("/audio/soundtrack.mp3");
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = this.bgmVolume;
      this.bgmEl = audio;
    }
    if (this.ctx && !this.bgmSource) {
      try {
        this.bgmSource = this.ctx.createMediaElementSource(this.bgmEl);
        this.bgmFilter = this.ctx.createBiquadFilter();
        this.bgmFilter.type = "lowpass";
        this.bgmFilter.frequency.value = 18000;
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmVolume;
        this.bgmSource.connect(this.bgmFilter);
        this.bgmFilter.connect(this.bgmGain);
        this.bgmGain.connect(this.ctx.destination);
        this.bgmEl.volume = 1; // GainNode now controls BGM volume smoothly!
      } catch {
        // Fallback to direct element volume if already attached
      }
    }
    return this.bgmEl;
  }

  /**
   * Dynamically adapts BGM acoustics, Cave Echo Reverb, Cave Tension Drone,
   * Rain soundscape, Coastal Waves, and Indoor Muffling to match player's exact location!
   */
  public setEnvironment(
    scene: SceneId,
    weather: WeatherId,
    timeMinutes: number,
    caveFloor = 1,
  ): void {
    const changed =
      scene !== this.currentScene ||
      weather !== this.currentWeather ||
      caveFloor !== this.currentCaveFloor ||
      Math.abs(timeMinutes - this.currentTimeMinutes) > 15;
    this.currentScene = scene;
    this.currentWeather = weather;
    this.currentTimeMinutes = timeMinutes;
    this.currentCaveFloor = caveFloor;
    if (changed) {
      this.applyEnvironmentMix();
    }
  }

  private applyEnvironmentMix(): void {
    if (this.sfxDryGain && this.ctx) {
      this.sfxDryGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.08);
    }

    const duckMult = this.ducked ? 0.5 : 1.0;
    const isCave = this.currentScene === "gua";
    const isIndoor = this.currentScene === "rumah";
    const isCoastal = this.currentScene === "pesisir";
    const isHighland = this.currentScene === "lembah";
    const isRain = !isCave && !isIndoor && (this.currentWeather === "hujan" || this.currentWeather === "gerimis");

    // 1. BGM Filter + Volume per location
    const targetBgm = this.muted
      ? 0
      : isCave
        ? 0.02 * this.bgmVolume // Village BGM recedes deeply inside cave so tense cave drone shines!
        : isIndoor
          ? 0.52 * this.bgmVolume * duckMult
          : isHighland
            ? 0.65 * this.bgmVolume * duckMult
            : 0.9 * this.bgmVolume * duckMult;

    const targetCutoff = isCave ? 420 : isIndoor ? 1350 : isHighland ? 4800 : 18500;

    if (this.bgmGain && this.bgmFilter && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setTargetAtTime(Math.max(0.0001, targetBgm), now, 0.35);
      this.bgmFilter.frequency.setTargetAtTime(targetCutoff, now, 0.35);
    } else if (this.bgmEl) {
      this.bgmEl.volume = Math.max(0, Math.min(1, targetBgm));
    }

    // 2. Cave Echo Reverb Send (huge echoing acoustics inside Gua Tambang!)
    if (this.caveEchoSend && this.caveDelay && this.caveFeedback && this.ctx) {
      const now = this.ctx.currentTime;
      const echoWet = !this.muted && isCave ? 0.52 * this.sfxVolume : 0.0001;
      const delaySec = Math.min(0.46, 0.3 + this.currentCaveFloor * 0.008);
      this.caveEchoSend.gain.setTargetAtTime(echoWet, now, 0.25);
      this.caveDelay.delayTime.setTargetAtTime(delaySec, now, 0.25);
      this.caveFeedback.gain.setTargetAtTime(isCave ? 0.5 : 0.05, now, 0.25);
    }

    // 3. Tense Subterranean Cave Drone (scales slightly darker on deeper floors!)
    if (this.caveDroneGain && this.caveDroneOsc1 && this.caveDroneOsc2 && this.caveDroneFilter && this.ctx) {
      const now = this.ctx.currentTime;
      const droneVol = !this.muted && isCave ? Math.max(0.0001, 0.14 * this.bgmVolume * duckMult) : 0.0001;
      const baseHz = Math.max(42, 58 - this.currentCaveFloor * 0.65);
      this.caveDroneOsc1.frequency.setTargetAtTime(baseHz, now, 0.4);
      this.caveDroneOsc2.frequency.setTargetAtTime(baseHz * 1.498, now, 0.4); // moody fifth
      this.caveDroneFilter.frequency.setTargetAtTime(Math.max(130, 210 - this.currentCaveFloor * 3), now, 0.4);
      this.caveDroneGain.gain.setTargetAtTime(droneVol, now, 0.45);
    }

    // 4. Environmental Noise Bed (Rain / Coastal Waves / Highland Breeze)
    if (this.ambNoiseGain && this.ambNoiseFilter && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.muted) {
        this.ambNoiseGain.gain.setTargetAtTime(0.0001, now, 0.25);
      } else if (isRain) {
        this.ambNoiseFilter.type = "bandpass";
        this.ambNoiseFilter.frequency.setTargetAtTime(this.currentWeather === "hujan" ? 1350 : 1750, now, 0.3);
        this.ambNoiseFilter.Q.setTargetAtTime(0.55, now, 0.3);
        const rainVol = (this.currentWeather === "hujan" ? 0.075 : 0.036) * this.bgmVolume;
        this.ambNoiseGain.gain.setTargetAtTime(Math.max(0.0001, rainVol), now, 0.4);
      } else if (isCoastal) {
        this.ambNoiseFilter.type = "lowpass";
        this.ambNoiseFilter.frequency.setTargetAtTime(520, now, 0.3);
        this.ambNoiseGain.gain.setTargetAtTime(Math.max(0.0001, 0.035 * this.bgmVolume), now, 0.4);
      } else if (isHighland) {
        this.ambNoiseFilter.type = "bandpass";
        this.ambNoiseFilter.frequency.setTargetAtTime(620, now, 0.3);
        this.ambNoiseFilter.Q.setTargetAtTime(1.4, now, 0.3);
        this.ambNoiseGain.gain.setTargetAtTime(Math.max(0.0001, 0.025 * this.bgmVolume), now, 0.4);
      } else {
        this.ambNoiseGain.gain.setTargetAtTime(0.0001, now, 0.35);
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.persistPrefs();
    if (muted) {
      this.stopVoiceChatter();
      if (this.bgmEl) this.bgmEl.pause();
    } else {
      this.unlockAndStart();
    }
    this.applyEnvironmentMix();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.applyEnvironmentMix();
  }

  public unlockAndStart(): void {
    if (this.muted) return;
    this.ensureContext();
    const bgm = this.ensureBgm();
    if (bgm && bgm.paused) {
      bgm.play().catch(() => {});
    }
    this.applyEnvironmentMix();
  }

  public stopAmbient(): void {
    this.stopVoiceChatter();
    if (this.bgmEl) this.bgmEl.pause();
    if (this.ambientPulseTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.ambientPulseTimer);
      this.ambientPulseTimer = null;
    }
  }

  public stopVoiceChatter(): void {
    if (typeof window === "undefined") return;
    for (const id of this.chatterTimers) {
      window.clearTimeout(id);
    }
    this.chatterTimers = [];
  }

  public playVoiceSyllable(voice: VoiceProfile, char = "a"): void {
    if (this.muted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxDryGain) return;

    const clean = char.toLowerCase();
    if (clean === " " || clean === "," || clean === "." || clean === ":" || clean === "!") return;

    const spec = VOICE_SPECS[voice] || VOICE_SPECS.narrator;
    const code = clean.charCodeAt(0);
    const vowelBoost = "aiueo".includes(clean) ? 1.12 : 0.96;
    const hash = ((code * 37) % 100) / 100;
    const startFreq = (spec.baseFreq + hash * spec.spread) * vowelBoost;
    const endFreq = startFreq * (hash > 0.5 ? 1.14 : 0.88);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = spec.wave;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + spec.dur);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(spec.filterFreq + hash * 320, now);
    filter.Q.setValueAtTime(2.6, now);

    const vol = spec.wave === "triangle" ? 0.13 : 0.08;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxDryGain);

    osc.start(now);
    osc.stop(now + spec.dur + 0.015);
  }

  public playVoicePhrase(voice: VoiceProfile, phrase: string, maxSyllables = 8): void {
    if (this.muted || typeof window === "undefined") return;
    this.stopVoiceChatter();
    const spec = VOICE_SPECS[voice] || VOICE_SPECS.narrator;
    const letters = phrase.replace(/[^a-zA-Z0-9 ]/g, "").slice(0, maxSyllables * 3);
    let count = 0;
    let delayMs = 0;

    for (let i = 0; i < letters.length && count < maxSyllables; i += 2) {
      const ch = letters[i];
      if (ch === " ") {
        delayMs += 45;
        continue;
      }
      const scheduledDelay = delayMs;
      const timerId = window.setTimeout(() => {
        this.playVoiceSyllable(voice, ch);
      }, scheduledDelay);
      this.chatterTimers.push(timerId);
      delayMs += spec.stepMs;
      count++;
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    volume: number,
    duration: number,
    endFreq?: number,
    delay = 0,
    sendToCaveEcho = false,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxDryGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxDryGain);
    if ((sendToCaveEcho || this.currentScene === "gua") && this.caveEchoSend) {
      gain.connect(this.caveEchoSend);
    }
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    volume: number,
    duration: number,
    delay = 0,
    q = 1.0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxDryGain) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxDryGain);
    if (this.currentScene === "gua" && this.caveEchoSend) {
      gain.connect(this.caveEchoSend);
    }
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public play(sound: SoundEffectKind): void {
    if (this.muted || this.sfxVolume <= 0.01) return;
    switch (sound) {
      case "dig": // Memacul tanah sawah: low earth thud + dirt crunch
        this.playTone(135, "triangle", 0.19, 0.11, 58);
        this.playNoiseBurst("bandpass", 650, 220, 0.16, 0.11, 0.01, 1.1);
        break;

      case "chop": // Menebang kayu: crisp hollow timber thunk + bark crack
        this.playTone(230, "triangle", 0.22, 0.09, 92);
        this.playTone(410, "square", 0.06, 0.04, 180, 0.01);
        this.playNoiseBurst("bandpass", 1500, 480, 0.15, 0.09, 0.015, 1.8);
        break;

      case "mine": // Membelah batu / menambang bijih ore: metallic pickaxe clink + rock shatter
        this.playTone(1180, "triangle", 0.14, 0.12, 860, 0, true);
        this.playTone(1760, "sine", 0.09, 0.14, 1480, 0.01, true);
        this.playTone(165, "triangle", 0.16, 0.09, 72, 0.01, true);
        this.playNoiseBurst("highpass", 1600, 620, 0.13, 0.13, 0.02, 0.9);
        break;

      case "water": // Menyiram gembor: refreshing water splash + bubbling droplets
        this.playNoiseBurst("bandpass", 1900, 900, 0.11, 0.16, 0, 1.2);
        this.playTone(520, "sine", 0.09, 0.11, 780, 0.02);
        this.playTone(680, "sine", 0.07, 0.12, 980, 0.07);
        break;

      case "sword": // Ayun pedang: crisp sweeping blade whoosh
        this.playNoiseBurst("bandpass", 2400, 420, 0.18, 0.13, 0, 1.4);
        this.playTone(480, "triangle", 0.06, 0.08, 190, 0.01);
        break;

      case "hit": // Pukul monster: meaty impact crunch
        this.playTone(175, "sawtooth", 0.16, 0.09, 64);
        this.playNoiseBurst("lowpass", 1100, 260, 0.14, 0.08);
        break;

      case "monster_die": // Monster tumbang
        this.playTone(340, "triangle", 0.12, 0.14, 110);
        this.playTone(520, "sine", 0.09, 0.16, 780, 0.09);
        break;

      case "player_hurt": // Pemain terkena serangan
        this.playTone(145, "sawtooth", 0.16, 0.16, 70);
        this.playTone(110, "square", 0.08, 0.14, 55, 0.04);
        break;

      case "pickup": // Mendapatkan barang (item get chime!)
        this.playTone(659.25, "triangle", 0.11, 0.09);
        this.playTone(880, "triangle", 0.12, 0.14, undefined, 0.055);
        break;

      case "harvest": // Panen tanaman
        this.playTone(440, "triangle", 0.12, 0.11);
        this.playTone(587.33, "triangle", 0.13, 0.16, undefined, 0.06);
        this.playNoiseBurst("highpass", 2600, 1400, 0.06, 0.07);
        break;

      case "coin": // Rupiah / transaksi
        this.playTone(987.77, "sine", 0.11, 0.09);
        this.playTone(1318.51, "sine", 0.13, 0.22, undefined, 0.06);
        break;

      case "cast": // Melempar pancing: rod whoosh + water plop
        this.playNoiseBurst("bandpass", 1800, 620, 0.12, 0.12, 0, 1.5);
        this.playTone(260, "sine", 0.13, 0.12, 540, 0.14);
        this.playNoiseBurst("bandpass", 1100, 480, 0.08, 0.09, 0.16, 1.1);
        break;

      case "bite": // Ikan menyambar kail!
        this.playTone(680, "square", 0.1, 0.08);
        this.playTone(960, "square", 0.12, 0.12, undefined, 0.08);
        this.playNoiseBurst("bandpass", 1600, 650, 0.12, 0.12, 0.02);
        break;

      case "catch": // Berhasil menangkap ikan!
        this.playTone(523.25, "triangle", 0.12, 0.11);
        this.playTone(659.25, "triangle", 0.12, 0.11, undefined, 0.08);
        this.playTone(783.99, "triangle", 0.13, 0.12, undefined, 0.16);
        this.playTone(1046.5, "sine", 0.14, 0.28, undefined, 0.24);
        break;

      case "wakeup": // Bangun tidur pagi: sapaan kokok ayam lembut + nada pentatonik pagi Nusantara
        this.playTone(520, "triangle", 0.07, 0.09, 760, 0.02);
        this.playTone(760, "triangle", 0.06, 0.15, 620, 0.13);
        this.playTone(392, "sine", 0.1, 0.22, undefined, 0.3);
        this.playTone(440, "sine", 0.1, 0.22, undefined, 0.44);
        this.playTone(523.25, "sine", 0.11, 0.26, undefined, 0.58);
        this.playTone(659.25, "sine", 0.12, 0.42, undefined, 0.72);
        break;

      case "dawn": // Mulai tidur malam
        this.playTone(392, "sine", 0.08, 0.25);
        this.playTone(329.63, "sine", 0.08, 0.3, undefined, 0.18);
        this.playTone(261.63, "sine", 0.09, 0.45, undefined, 0.36);
        break;

      case "footstep": { // Langkah kaki kontekstual (rumput, kayu, batu gua menggema, pasir)
        if (this.currentScene === "gua") {
          this.playTone(210 + Math.random() * 40, "triangle", 0.045, 0.045, 95, 0, true);
        } else if (this.currentScene === "rumah") {
          this.playTone(145 + Math.random() * 20, "triangle", 0.045, 0.045, 85);
        } else if (this.currentScene === "pesisir") {
          this.playNoiseBurst("bandpass", 1200, 600, 0.045, 0.055);
        } else {
          this.playNoiseBurst("lowpass", 650, 260, 0.045, 0.045);
        }
        break;
      }

      case "hoofstep": // Derap kaki Kuda Sumbawa!
        this.playTone(170, "triangle", 0.09, 0.05, 82);
        this.playTone(215, "triangle", 0.07, 0.045, 110, 0.065);
        this.playNoiseBurst("bandpass", 900, 380, 0.055, 0.05, 0.01);
        break;

      case "mount": // Naik / turun Kuda
        this.playTone(310, "sawtooth", 0.07, 0.13, 470);
        this.playTone(470, "triangle", 0.07, 0.16, 260, 0.11);
        break;

      case "bus": // Klakson & mesin Bus Desa
        this.playTone(277.18, "sawtooth", 0.09, 0.24);
        this.playTone(349.23, "sawtooth", 0.08, 0.24);
        this.playTone(277.18, "sawtooth", 0.08, 0.32, undefined, 0.3);
        this.playTone(349.23, "sawtooth", 0.08, 0.32, undefined, 0.3);
        this.playTone(88, "triangle", 0.1, 0.65, 125, 0.15);
        break;

      case "forge": // Tempa alat & pedang di Bengkel Pandai Besi Kang Asep!
        this.playTone(1320, "triangle", 0.15, 0.22, 1240);
        this.playTone(1980, "sine", 0.09, 0.24, 1900, 0.01);
        this.playTone(1320, "triangle", 0.14, 0.24, 1240, 0.22);
        this.playNoiseBurst("highpass", 2400, 800, 0.11, 0.24, 0.36); // steam quench!
        break;

      case "powerup": // Minum Jamu Keraton / Buah Dewata (Max Stamina +!)
        this.playTone(392, "triangle", 0.11, 0.14);
        this.playTone(493.88, "triangle", 0.11, 0.14, undefined, 0.09);
        this.playTone(587.33, "triangle", 0.12, 0.16, undefined, 0.18);
        this.playTone(783.99, "sine", 0.14, 0.34, undefined, 0.27);
        this.playTone(1046.5, "sine", 0.12, 0.42, undefined, 0.36);
        break;

      case "stairs": // Turun / naik tangga gua (menggema!)
        this.playTone(190, "triangle", 0.1, 0.08, 120, 0, true);
        this.playTone(165, "triangle", 0.09, 0.08, 105, 0.11, true);
        this.playTone(140, "triangle", 0.08, 0.1, 90, 0.22, true);
        break;

      case "eat": // Makan / minum
        this.playNoiseBurst("bandpass", 1200, 520, 0.1, 0.07);
        this.playNoiseBurst("bandpass", 1100, 480, 0.09, 0.07, 0.11);
        this.playTone(520, "sine", 0.08, 0.14, 740, 0.18);
        break;

      case "kentongan":
        this.playTone(340, "triangle", 0.18, 0.16, 260);
        this.playTone(355, "triangle", 0.15, 0.18, 270, 0.18);
        break;

      case "pet":
        this.playVoicePhrase("ayam", "kukuruyuk", 3);
        break;

      case "door":
        this.playTone(230, "triangle", 0.12, 0.11, 160);
        this.playTone(290, "triangle", 0.09, 0.12, 220, 0.07);
        break;

      case "error":
        this.playTone(170, "square", 0.07, 0.14, 120);
        break;
    }
  }
}

export const gameAudio = new NusantaraAudio();
