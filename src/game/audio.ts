import { EngineEvent } from "./engine";

class NusantaraAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAmbient();
    } else {
      this.startAmbient();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlockAndStart(): void {
    if (this.muted) return;
    this.ensureContext();
    this.startAmbient();
  }

  public startAmbient(): void {
    if (this.muted || typeof window === "undefined" || this.bgmTimer !== null) return;
    // Gentle Javanese/Sundanese Pelog pentatonic pluck pattern (D4, Eb4, G4, A4, Bb4, D5)
    const pelog = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33];
    const pattern = [0, 2, 3, 2, 4, 3, 2, 1, 0, 2, 5, 3, 2, 0, 1, 2];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const freq = pelog[pattern[this.bgmStep % pattern.length]];
      this.bgmStep++;
      // Play soft occasional chimes with natural breathing space
      if (this.bgmStep % 3 === 0) return;
      this.playTone(freq, "triangle", 0.032, 0.7, freq * 0.996);
    }, 850);
  }

  public stopAmbient(): void {
    if (this.bgmTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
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
        // Hollow bamboo resonant knock (double hit)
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
        this.playTone(520, "sine", 0.08, 0.12, 660);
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
