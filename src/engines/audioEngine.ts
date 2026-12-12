// Pure Web Audio API procedural sound synthesizer + browser speech narration fallback.
// Zero remote audio URLs; 100% offline-ready and synchronized to simulation state.

export type SoundEffectType =
  | 'SCAN'
  | 'DOOR_CLOSE'
  | 'DOOR_OPEN'
  | 'WARNING_TONE'
  | 'EXCURSION_ALARM'
  | 'INCIDENT_ASSIGNED'
  | 'ESCALATION_TONE'
  | 'CONTINGENCY_CLICK'
  | 'COMPRESSOR_RESTART'
  | 'QA_RESOLUTION_CHIME';

class VitaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private compressorOsc: OscillatorNode | null = null;
  private airflowNoiseNode: AudioBufferSourceNode | null = null;
  private airflowFilter: BiquadFilterNode | null = null;

  private isUnlocked = false;
  private isMuted = false;
  private volume = 0.55;
  private sfxEnabled = true;
  private narrationEnabled = true;
  private isPaused = false;
  private currentRefMode: 'NORMAL' | 'FAULT' | 'RESTORED' = 'NORMAL';

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.masterGain);

      this.setupAmbientBeds();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.isUnlocked = true;
    this.syncAmbientState();
  }

  private setupAmbientBeds(): void {
    if (!this.ctx || !this.ambientGain) return;

    // Subtle low vehicle engine + road hum (~58 Hz triangle filtered)
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 125;
    const engineGain = this.ctx.createGain();
    engineGain.gain.value = 0.14;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 56;
    this.engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(this.ambientGain);
    this.engineOsc.start();

    // Refrigeration compressor hum (~118 Hz sine/saw blend)
    const compFilter = this.ctx.createBiquadFilter();
    compFilter.type = 'lowpass';
    compFilter.frequency.value = 210;
    const compGain = this.ctx.createGain();
    compGain.gain.value = 0.08;

    this.compressorOsc = this.ctx.createOscillator();
    this.compressorOsc.type = 'sawtooth';
    this.compressorOsc.frequency.value = 118;
    this.compressorOsc.connect(compFilter);
    compFilter.connect(compGain);
    compGain.connect(this.ambientGain);
    this.compressorOsc.start();

    // Soft filtered white noise for road & refrigerated air circulation
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.airflowNoiseNode = this.ctx.createBufferSource();
    this.airflowNoiseNode.buffer = buffer;
    this.airflowNoiseNode.loop = true;

    this.airflowFilter = this.ctx.createBiquadFilter();
    this.airflowFilter.type = 'bandpass';
    this.airflowFilter.frequency.value = 480;
    this.airflowFilter.Q.value = 0.9;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.045;

    this.airflowNoiseNode.connect(this.airflowFilter);
    this.airflowFilter.connect(noiseGain);
    noiseGain.connect(this.ambientGain);
    this.airflowNoiseNode.start();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
    if (muted) {
      this.stopNarration();
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.syncAmbientState();
  }

  public setNarrationEnabled(enabled: boolean): void {
    this.narrationEnabled = enabled;
    if (!enabled) this.stopNarration();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.syncAmbientState();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (paused) {
        window.speechSynthesis.pause();
      } else {
        window.speechSynthesis.resume();
      }
    }
  }

  public setAmbientActive(active: boolean): void {
    if (!this.ctx || !this.ambientGain || !this.isUnlocked) return;
    const shouldPlay = active && this.sfxEnabled && !this.isPaused && !this.isMuted;
    this.ambientGain.gain.setTargetAtTime(shouldPlay ? 0.85 : 0, this.ctx.currentTime, 0.25);
  }

  private syncAmbientState(): void {
    if (!this.ctx || !this.ambientGain || !this.isUnlocked) return;
    if (this.isPaused || !this.sfxEnabled) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
  }

  public updateRefrigerationAcousticState(mode: 'NORMAL' | 'FAULT' | 'RESTORED'): void {
    if (this.currentRefMode === mode) return;
    this.currentRefMode = mode;
    if (!this.ctx || !this.compressorOsc || !this.airflowFilter) return;

    const now = this.ctx.currentTime;
    if (mode === 'FAULT') {
      // Compressor sputters downward in pitch and airflow drops
      this.compressorOsc.frequency.setTargetAtTime(62, now, 0.45);
      this.airflowFilter.frequency.setTargetAtTime(190, now, 0.45);
    } else if (mode === 'RESTORED') {
      this.compressorOsc.frequency.setTargetAtTime(124, now, 0.55);
      this.airflowFilter.frequency.setTargetAtTime(520, now, 0.55);
    } else {
      this.compressorOsc.frequency.setTargetAtTime(118, now, 0.3);
      this.airflowFilter.frequency.setTargetAtTime(480, now, 0.3);
    }
  }

  public playSfx(type: SoundEffectType): void {
    if (!this.isUnlocked || !this.ctx || !this.masterGain || !this.sfxEnabled || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const tone = (freq: number, dur: number, oscType: OscillatorType, gainVal: number, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (type) {
      case 'SCAN':
        tone(1480, 0.06, 'sine', 0.11, 0);
        tone(1920, 0.07, 'sine', 0.09, 0.055);
        break;
      case 'DOOR_OPEN':
        tone(140, 0.18, 'triangle', 0.18, 0);
        tone(105, 0.22, 'sine', 0.14, 0.08);
        break;
      case 'DOOR_CLOSE':
        tone(110, 0.12, 'triangle', 0.22, 0);
        tone(78, 0.16, 'sine', 0.24, 0.04);
        break;
      case 'WARNING_TONE':
        tone(660, 0.16, 'sine', 0.16, 0);
        tone(554, 0.2, 'sine', 0.14, 0.18);
        break;
      case 'EXCURSION_ALARM':
        // Restrained clinical two-pulse medical cold-chain alarm
        tone(880, 0.16, 'triangle', 0.22, 0);
        tone(880, 0.16, 'triangle', 0.22, 0.22);
        tone(698, 0.24, 'triangle', 0.2, 0.44);
        break;
      case 'INCIDENT_ASSIGNED':
        tone(523.25, 0.11, 'sine', 0.12, 0);
        tone(659.25, 0.14, 'sine', 0.12, 0.11);
        break;
      case 'ESCALATION_TONE':
        tone(784, 0.18, 'sawtooth', 0.08, 0);
        tone(932, 0.22, 'sawtooth', 0.08, 0.2);
        break;
      case 'CONTINGENCY_CLICK':
        tone(980, 0.04, 'sine', 0.14, 0);
        tone(1320, 0.06, 'sine', 0.14, 0.05);
        break;
      case 'COMPRESSOR_RESTART': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55, now);
        osc.frequency.exponentialRampToValueAtTime(126, now + 0.65);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.75);
        break;
      }
      case 'QA_RESOLUTION_CHIME':
        tone(523.25, 0.22, 'sine', 0.12, 0);
        tone(659.25, 0.25, 'sine', 0.12, 0.1);
        tone(783.99, 0.35, 'sine', 0.13, 0.2);
        break;
    }
  }

  public speakNarration(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!this.narrationEnabled || this.isMuted || this.isPaused) return;

    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    utter.pitch = 0.96;
    utter.volume = Math.min(1, this.volume + 0.15);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith('en-IN')) ||
      voices.find((v) => v.lang.startsWith('en-GB')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  }

  public stopNarration(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new VitaAudioEngine();
