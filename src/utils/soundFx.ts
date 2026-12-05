class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCustomerArrive() {
    this.playTone(660, 0.14, 'triangle', 0.06, 0);
    this.playTone(880, 0.2, 'triangle', 0.06, 0.09);
  }

  playGrillPlace() {
    this.playTone(210, 0.1, 'sawtooth', 0.04, 0);
    this.playTone(170, 0.12, 'triangle', 0.04, 0.05);
  }

  playPerfectReady() {
    this.playTone(587.33, 0.12, 'sine', 0.07, 0);
    this.playTone(880, 0.22, 'sine', 0.07, 0.08);
  }

  playBurntAlert() {
    this.playTone(165, 0.18, 'sawtooth', 0.07, 0);
    this.playTone(130, 0.24, 'sawtooth', 0.07, 0.12);
  }

  playToppingClick() {
    this.playTone(520, 0.06, 'sine', 0.04, 0);
  }

  playServeSuccess(withTip: boolean) {
    this.playTone(523.25, 0.1, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.07, 0.08);
    if (withTip) {
      this.playTone(1046.5, 0.22, 'sine', 0.08, 0.16);
    }
  }

  playServeFail() {
    this.playTone(240, 0.16, 'triangle', 0.07, 0);
    this.playTone(180, 0.24, 'triangle', 0.07, 0.12);
  }

  playDayComplete() {
    this.playTone(523.25, 0.15, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.07, 0.12);
    this.playTone(783.99, 0.18, 'triangle', 0.07, 0.24);
    this.playTone(1046.5, 0.35, 'sine', 0.08, 0.36);
  }
}

export const soundFx = new SoundEngine();
