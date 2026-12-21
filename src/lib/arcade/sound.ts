const SFX_MUTE_KEY = "arcade_sfx_muted_v1";
const BGM_MUTE_KEY = "arcade_bgm_muted_v1";

export type BgmTrack = "hub" | "action" | "mind";

interface TrackConfig {
  bpm: number;
  bass: number[];
  arp: number[];
  wave: OscillatorType;
  cutoff: number;
}

const TRACKS: Record<BgmTrack, TrackConfig> = {
  // Warm atmospheric console lounge (PS5/Xbox inspired)
  hub: {
    bpm: 92,
    bass: [110, 0, 110, 0, 130.81, 0, 98, 0, 87.31, 0, 87.31, 0, 98, 0, 110, 0],
    arp: [220, 261.63, 329.63, 392, 261.63, 329.63, 392, 493.88, 174.61, 220, 261.63, 349.23, 196, 246.94, 293.66, 392],
    wave: "sine",
    cutoff: 720,
  },
  // Upbeat arcade synthwave (Star Drop, Mole Blitz)
  action: {
    bpm: 132,
    bass: [110, 110, 220, 110, 130.81, 130.81, 261.63, 130.81, 146.83, 146.83, 293.66, 146.83, 123.47, 123.47, 246.94, 196],
    arp: [440, 523.25, 659.25, 523.25, 523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 493.88, 587.33, 783.99, 659.25],
    wave: "triangle",
    cutoff: 1150,
  },
  // Focused lo-fi / puzzle groove (Mind Arena, Cipher Flip, Shard Puzzle, Spin Forge)
  mind: {
    bpm: 106,
    bass: [130.81, 0, 196, 0, 146.83, 0, 220, 0, 110, 0, 164.81, 0, 123.47, 0, 196, 0],
    arp: [329.63, 392, 493.88, 392, 349.23, 440, 523.25, 440, 261.63, 329.63, 392, 329.63, 293.66, 392, 493.88, 392],
    wave: "sine",
    cutoff: 880,
  },
};

class ArcadeSoundManager {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private bgmMuted = false;
  private prefsLoaded = false;

  private activeTrack: BgmTrack | null = null;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private unlockBound = false;

  private loadPrefs(): void {
    if (this.prefsLoaded || typeof window === "undefined") return;
    this.prefsLoaded = true;
    try {
      this.sfxMuted = window.localStorage.getItem(SFX_MUTE_KEY) === "1";
      this.bgmMuted = window.localStorage.getItem(BGM_MUTE_KEY) === "1";
    } catch {
      this.sfxMuted = false;
      this.bgmMuted = false;
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.loadPrefs();

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private bindUnlock(): void {
    if (this.unlockBound || typeof window === "undefined") return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.getOrCreateContext();
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().then(() => {
          if (this.activeTrack && !this.bgmMuted && !this.bgmTimer) {
            this.beginBgmLoop();
          }
        });
      } else if (this.activeTrack && !this.bgmMuted && !this.bgmTimer) {
        this.beginBgmLoop();
      }
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  private ensureSfxContext(): AudioContext | null {
    this.loadPrefs();
    if (this.sfxMuted) return null;
    return this.getOrCreateContext();
  }

  public isMuted(): boolean {
    this.loadPrefs();
    return this.sfxMuted;
  }

  public isBgmMuted(): boolean {
    this.loadPrefs();
    return this.bgmMuted;
  }

  public toggleMute(): boolean {
    this.loadPrefs();
    const next = !this.sfxMuted;
    this.sfxMuted = next;
    try {
      window.localStorage.setItem(SFX_MUTE_KEY, next ? "1" : "0");
    } catch {
      // Ignore
    }
    if (!next) this.click();
    return next;
  }

  public toggleBgm(): boolean {
    this.loadPrefs();
    const next = !this.bgmMuted;
    this.bgmMuted = next;
    try {
      window.localStorage.setItem(BGM_MUTE_KEY, next ? "1" : "0");
    } catch {
      // Ignore
    }

    if (next) {
      this.clearBgmLoop();
    } else if (this.activeTrack) {
      this.getOrCreateContext();
      this.beginBgmLoop();
    }
    return next;
  }

  public startBgm(track: BgmTrack): void {
    this.loadPrefs();
    this.bindUnlock();
    if (this.activeTrack === track && this.bgmTimer) return;

    this.activeTrack = track;
    this.bgmStep = 0;
    this.clearBgmLoop();

    if (this.bgmMuted) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === "running") {
      this.beginBgmLoop();
    }
  }

  public stopBgm(): void {
    this.activeTrack = null;
    this.clearBgmLoop();
  }

  private clearBgmLoop(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private beginBgmLoop(): void {
    this.clearBgmLoop();
    if (!this.activeTrack || this.bgmMuted) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    const cfg = TRACKS[this.activeTrack];
    if (!this.bgmFilter || !this.bgmGain) {
      this.bgmFilter = ctx.createBiquadFilter();
      this.bgmFilter.type = "lowpass";
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = 0.22;
      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(ctx.destination);
    }
    this.bgmFilter.frequency.setValueAtTime(cfg.cutoff, ctx.currentTime);

    const stepMs = (60 / cfg.bpm / 2) * 1000;

    const playStep = () => {
      if (!this.activeTrack || this.bgmMuted || !this.ctx || this.ctx.state !== "running") return;
      const trackCfg = TRACKS[this.activeTrack];
      const idx = this.bgmStep % trackCfg.bass.length;
      const bassFreq = trackCfg.bass[idx];
      const arpFreq = trackCfg.arp[idx];
      const now = this.ctx.currentTime;

      if (bassFreq > 0 && this.bgmFilter) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(bassFreq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + stepMs / 1000);
        osc.connect(g);
        g.connect(this.bgmFilter);
        osc.start(now);
        osc.stop(now + stepMs / 1000 + 0.02);
      }

      if (arpFreq > 0 && this.bgmFilter) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = trackCfg.wave;
        osc.frequency.setValueAtTime(arpFreq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (stepMs / 1000) * 0.9);
        osc.connect(g);
        g.connect(this.bgmFilter);
        osc.start(now);
        osc.stop(now + stepMs / 1000);
      }

      this.bgmStep += 1;
    };

    playStep();
    this.bgmTimer = setInterval(playStep, stepMs);
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.08,
    endFreq?: number
  ): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 40), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public bootChime(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    // PlayStation/Xbox inspired warm harmonic chord swell
    const freqs = [220, 329.63, 440, 554.37, 659.25];
    freqs.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.55, "sine", 0.055), i * 85);
    });
  }

  public countdown(final = false): void {
    this.tone(final ? 880 : 440, final ? 0.22 : 0.11, "triangle", final ? 0.09 : 0.06);
  }

  public click(): void {
    this.tone(540, 0.05, "triangle", 0.05, 420);
  }

  public tick(): void {
    this.tone(860, 0.03, "square", 0.035, 620);
  }

  public flip(): void {
    this.tone(420, 0.07, "sine", 0.05, 640);
  }

  public score(): void {
    this.tone(660, 0.09, "triangle", 0.07, 990);
  }

  public combo(level = 2): void {
    const base = Math.min(520 + level * 70, 1200);
    this.tone(base, 0.11, "triangle", 0.08, base * 1.35);
  }

  public powerup(): void {
    [523.25, 659.25, 987.77].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.12, "sine", 0.07), i * 45);
    });
  }

  public fever(): void {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.14, "triangle", 0.075), i * 50);
    });
  }

  public lifeline(): void {
    this.tone(720, 0.14, "sine", 0.06, 1080);
  }

  public hit(): void {
    this.tone(740, 0.08, "triangle", 0.08, 1080);
  }

  public bomb(): void {
    this.tone(150, 0.25, "sawtooth", 0.08, 55);
  }

  public miss(): void {
    this.tone(210, 0.18, "sawtooth", 0.06, 95);
  }

  public win(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      setTimeout(() => this.tone(freq, 0.16, "triangle", 0.07), idx * 75);
    });
  }

  public gameOver(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    [360, 290, 220].forEach((freq, idx) => {
      setTimeout(() => this.tone(freq, 0.18, "sawtooth", 0.05), idx * 100);
    });
  }
}

export const arcadeSound = new ArcadeSoundManager();
