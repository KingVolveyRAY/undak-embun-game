import { EngineEvent } from "./engine";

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

class NusantaraAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEl: HTMLAudioElement | null = null;
  private bgmTargetVol = 0.42;
  private chatterTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.bgmEl) {
      const audio = new Audio("/audio/soundtrack.mp3");
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = this.bgmTargetVol;
      this.bgmEl = audio;
    }
    return this.bgmEl;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopVoiceChatter();
      if (this.bgmEl) this.bgmEl.pause();
    } else {
      this.unlockAndStart();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setDucked(ducked: boolean): void {
    this.bgmTargetVol = ducked ? 0.2 : 0.42;
    if (this.bgmEl) {
      this.bgmEl.volume = this.bgmTargetVol;
    }
  }

  public unlockAndStart(): void {
    if (this.muted) return;
    this.ensureContext();
    const bgm = this.ensureBgm();
    if (bgm && bgm.paused) {
      bgm.volume = this.bgmTargetVol;
      bgm.play().catch(() => {});
    }
  }

  public stopAmbient(): void {
    this.stopVoiceChatter();
    if (this.bgmEl) {
      this.bgmEl.pause();
    }
  }

  public stopVoiceChatter(): void {
    if (typeof window === "undefined") return;
    for (const id of this.chatterTimers) {
      window.clearTimeout(id);
    }
    this.chatterTimers = [];
  }

  /**
   * Plays one charming 8-bit/16-bit pixelated speech syllable ("Animalese / Undertale style")
   * modulated by the character being spoken so dialogues sound expressive and alive.
   */
  public playVoiceSyllable(voice: VoiceProfile, char = "a"): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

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

    const vol = spec.wave === "triangle" ? 0.14 : 0.085;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + spec.dur + 0.015);
  }

  /**
   * Plays a short burst of pixelated talking blips for quick interactions, toasts, and greetings.
   */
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
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(sound: NonNullable<EngineEvent["sound"]>): void {
    if (this.muted) return;
    switch (sound) {
      case "dig":
        this.playTone(150, "triangle", 0.14, 0.12, 72);
        this.playTone(95, "square", 0.05, 0.08, 55, 0.03);
        break;
      case "water":
        this.playTone(460, "sine", 0.09, 0.14, 680);
        this.playTone(580, "sine", 0.06, 0.16, 840, 0.05);
        break;
      case "chop":
        this.playTone(210, "triangle", 0.15, 0.1, 88);
        break;
      case "mine":
        this.playTone(520, "square", 0.07, 0.09, 260);
        this.playTone(780, "triangle", 0.06, 0.11, 410, 0.02);
        break;
      case "harvest":
        this.playTone(440, "triangle", 0.11, 0.12);
        this.playTone(587.33, "triangle", 0.11, 0.18, undefined, 0.07);
        break;
      case "coin":
        this.playTone(784, "sine", 0.1, 0.1);
        this.playTone(1046.5, "sine", 0.11, 0.22, undefined, 0.06);
        break;
      case "kentongan":
        this.playTone(340, "triangle", 0.18, 0.16, 260);
        this.playTone(355, "triangle", 0.15, 0.18, 270, 0.18);
        break;
      case "bite":
        this.playTone(620, "square", 0.09, 0.08);
        this.playTone(880, "square", 0.1, 0.12, undefined, 0.09);
        break;
      case "catch":
        this.playTone(392, "triangle", 0.11, 0.12);
        this.playTone(440, "triangle", 0.11, 0.12, undefined, 0.08);
        this.playTone(587.33, "triangle", 0.12, 0.24, undefined, 0.16);
        break;
      case "pet":
        this.playVoicePhrase("ayam", "kukuruyuk", 3);
        break;
      case "hit":
        this.playTone(180, "sawtooth", 0.1, 0.1, 75);
        break;
      case "door":
        this.playTone(230, "triangle", 0.12, 0.11, 160);
        this.playTone(290, "triangle", 0.09, 0.12, 220, 0.07);
        break;
      case "dawn":
        this.playTone(392, "sine", 0.08, 0.24);
        this.playTone(440, "sine", 0.09, 0.24, undefined, 0.16);
        this.playTone(587.33, "sine", 0.1, 0.42, undefined, 0.32);
        break;
      case "error":
        this.playTone(170, "square", 0.07, 0.14, 120);
        break;
    }
  }
}

export const gameAudio = new NusantaraAudio();
