import { RADIO_STATIONS, SoundType } from './types';
import { normalizeAudioVolumes, getRoomSurface, type AudioVolumes, type AudioCaption, type FootstepSurface } from './comfort';

export type ExtraSoundType =
  | 'camera_fail'
  | 'uv_clue'
  | 'whisper_stinger'
  | 'boss_glitch'
  | 'dawn_chime';

export type AnySoundType = SoundType | ExtraSoundType;

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private retryContextAfter = 0;
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private isMuted = false;
  private ambientStarted = false;
  private iosUnlocked = false;
  private sessionPaused = false;
  private spatialGain: GainNode | null = null;
  private outputGain: GainNode | null = null;
  private channelGains: Partial<Record<keyof AudioVolumes, GainNode>> = {};
  private volumes: AudioVolumes = { ambient: 1, radio: 1, effects: 1 };
  private ambientSpatialGain: GainNode | null = null;
  private surface: FootstepSurface = 'tile';
  private captionListener: ((caption: AudioCaption) => void) | null = null;
  private stepNoise = 0x60e4b3;

  // v3.0 Office Radio FM Sequencer
  private radioStationIndex = 1; // Default 1: 98.8 FM Lo-Fi Kopi Senja
  private radioTimer: number | null = null;
  private radioStep = 0;

  constructor() {
    this.setupMobileAudioUnlock();
  }

  /**
   * iOS Safari & Mobile Chrome block Web Audio until a direct user gesture (touchend/pointerdown).
   * We attach a one-time global unlock listener that resumes AudioContext and plays a 1-sample silent buffer.
   */
  private setupMobileAudioUnlock(): void {
    const unlock = () => {
      if (this.iosUnlocked || this.sessionPaused || this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      try {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        // Play a 1-sample silent buffer to unlock iOS Safari audio output channel
        const silentBuffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = silentBuffer;
        source.connect(this.getOutput(ctx));
        source.start(0);
        this.iosUnlocked = true;
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('touchend', unlock);
        window.removeEventListener('keydown', unlock);
      } catch {
        // Ignore unlock errors
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      if (performance.now() < this.retryContextAfter) return null;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          // Mobile browsers can temporarily run out of audio contexts.
          this.retryContextAfter = performance.now() + 1000;
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted && !this.sessionPaused) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.outputGain && this.ctx) this.outputGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.025);
    if (this.spatialGain && this.ctx) this.spatialGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.025);
    if (!muted && !this.sessionPaused && this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        muted ? 0 : 0.035,
        this.ctx.currentTime,
        0.1
      );
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /** Session pause preserves both the user's mute choice and selected FM station. */
  public setSessionPaused(paused: boolean): void {
    if (this.sessionPaused === paused) return;
    this.sessionPaused = paused;
    if (paused) {
      this.stopRadio();
      this.ctx?.suspend().catch(() => {});
    } else {
      if (this.ctx && !this.isMuted) this.ctx.resume().catch(() => {});
      this.restartRadioLoop();
    }
  }

  public getSessionPaused(): boolean { return this.sessionPaused; }
  /** True once a user gesture has unlocked audio; ambience beds wait for this instead of creating a context. */
  public isRunning(): boolean { return this.ctx?.state === 'running' && !this.sessionPaused; }

  public setVolumes(patch: Partial<AudioVolumes>): AudioVolumes {
    this.volumes = normalizeAudioVolumes({ ...this.volumes, ...patch });
    if (this.ctx) for (const channel of ['ambient', 'radio', 'effects'] as const) {
      this.channelGains[channel]?.gain.setTargetAtTime(this.volumes[channel], this.ctx.currentTime, .025);
    }
    return this.getVolumes();
  }
  public getVolumes(): AudioVolumes { return { ...this.volumes }; }
  public setSurface(room: string): void { this.surface = getRoomSurface(room); }
  public getSurface(): FootstepSurface { return this.surface; }
  public setCaptionListener(listener: ((caption: AudioCaption) => void) | null): void { this.captionListener = listener; }
  public emitCaption(caption: AudioCaption, channel: keyof AudioVolumes = 'effects', visualCue = false): void {
    if (this.sessionPaused || (!visualCue && (this.isMuted || this.volumes[channel] <= 0))) return;
    try { this.captionListener?.({ ...caption }); } catch { /* Captions must never interrupt a sound. */ }
  }

  private getChannelOutput(context: AudioContext, channel: keyof AudioVolumes): GainNode {
    let bus = this.channelGains[channel];
    if (!bus) { bus = context.createGain(); bus.gain.value = this.volumes[channel];
      bus.connect(this.getOutput(context)); this.channelGains[channel] = bus; }
    return bus;
  }

  private getOutput(context: AudioContext): GainNode {
    if (!this.outputGain) {
      this.outputGain = context.createGain();
      this.outputGain.gain.value = this.isMuted ? 0 : 1;
      this.outputGain.connect(context.destination);
    }
    return this.outputGain;
  }

  public getSpatialBus(create = true, channel: 'ambient' | 'effects' = 'effects'): { context: AudioContext; output: AudioNode } | null {
    if (this.sessionPaused || this.isMuted || this.volumes[channel] <= 0) return null;
    const context = create ? this.ensureContext() : this.ctx;
    let bus = channel === 'ambient' ? this.ambientSpatialGain : this.spatialGain;
    if (!context || (!create && !bus)) return null;
    if (!bus) {
      bus = context.createGain(); bus.gain.value = 1;
      bus.connect(this.getChannelOutput(context, channel));
      if (channel === 'ambient') this.ambientSpatialGain = bus; else this.spatialGain = bus;
    }
    return { context, output: bus };
  }

  public getRadioStation(): number {
    return this.radioStationIndex;
  }

  public getRadioStationName(): string {
    return RADIO_STATIONS[this.radioStationIndex]?.name || RADIO_STATIONS[0].name;
  }

  public setRadioStation(stationIndex: number, playSwitchSfx = false): { index: number; name: string } {
    const normalized = ((stationIndex % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    this.radioStationIndex = normalized;
    this.radioStep = 0;

    if (playSwitchSfx) {
      this.play('radio_switch');
    }

    this.restartRadioLoop();
    return {
      index: this.radioStationIndex,
      name: this.getRadioStationName(),
    };
  }

  public cycleRadioStation(): { index: number; name: string } {
    return this.setRadioStation(this.radioStationIndex + 1, true);
  }

  public stopRadio(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  private restartRadioLoop(): void {
    this.stopRadio();
    if (this.radioStationIndex === 0 || this.sessionPaused) return;

    const intervalMs =
      this.radioStationIndex === 1
        ? 420 // Lo-Fi Kopi Senja
        : this.radioStationIndex === 2
        ? 210 // Dangdut Koplo Pantura
        : 360; // 66.6 FM Malam Jumat Kliwon

    this.radioTimer = window.setInterval(() => {
      this.tickRadioSequencer();
    }, intervalMs);
  }

  private tickRadioSequencer(): void {
    if (this.isMuted || this.sessionPaused || this.radioStationIndex === 0 || this.volumes.radio <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const step = this.radioStep++;

    if (this.radioStationIndex === 1) {
      // 98.8 FM Lo-Fi Kopi Senja: Warm Rhodes 7th Chords + Vinyl Hi-hat tick
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [293.66, 349.23, 440.0, 523.25], // Dm7
        [196.0, 246.94, 293.66, 349.23], // G7
      ];
      if (step % 4 === 0) {
        const chord = chords[Math.floor(step / 4) % chords.length];
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.014, now);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'radio'));
          osc.start(now);
          osc.stop(now + 1.5);
        });
      }
      // Soft lo-fi vinyl hat on off-beats
      if (step % 2 === 1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25 + (step % 3) * 130, now);
        gain.gain.setValueAtTime(0.008, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'radio'));
        osc.start(now);
        osc.stop(now + 0.2);
      }
    } else if (this.radioStationIndex === 2) {
      // 104.2 FM Dangdut Koplo Pantura: Ketipung "Tak-Tung-Dut" + Upbeat Bass
      const barStep = step % 8;
      // Bassline
      if (barStep === 0 || barStep === 3 || barStep === 4 || barStep === 6) {
        const bassNotes = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bassNotes[barStep], now);
        gain.gain.setValueAtTime(0.028, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'radio'));
        osc.start(now);
        osc.stop(now + 0.19);
      }
      // Kendang Ketipung "Dut!" pitch-bend on syncopated steps (2, 5, 7)
      if (barStep === 2 || barStep === 5 || barStep === 7) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(barStep === 7 ? 240 : 175, now);
        osc.frequency.exponentialRampToValueAtTime(barStep === 7 ? 310 : 95, now + 0.12);
        gain.gain.setValueAtTime(0.032, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'radio'));
        osc.start(now);
        osc.stop(now + 0.15);
      }
      // Suling / Synth lead ornament
      if (barStep === 1 || barStep === 4) {
        const leadNotes = [440, 523.25, 587.33, 659.25, 587.33, 523.25];
        const f = leadNotes[Math.floor(step / 2) % leadNotes.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.012, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'radio'));
        osc.start(now);
        osc.stop(now + 0.2);
      }
    } else if (this.radioStationIndex === 3) {
      // 66.6 FM Malam Jumat Kliwon: Eerie Javanese Pelog Gamelan Bonang & Gong
      const pelogScale = [261.63, 277.18, 311.13, 392.0, 415.3, 523.25];
      const f = pelogScale[(step * 3 + Math.floor(step / 4)) % pelogScale.length];

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(f, now);
      // Slight metallic inharmonic overtone characteristic of gamelan bronze
      osc2.frequency.setValueAtTime(f * 1.414, now);

      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.65);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.getChannelOutput(ctx, 'radio'));

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.68);
      osc2.stop(now + 0.68);

      // Deep Gong Ageng every 8 steps
      if (step % 8 === 0) {
        const gong = ctx.createOscillator();
        const gongGain = ctx.createGain();
        gong.type = 'sine';
        gong.frequency.setValueAtTime(65.41, now);
        gongGain.gain.setValueAtTime(0.032, now);
        gongGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.6);
        gong.connect(gongGain);
        gongGain.connect(this.getChannelOutput(ctx, 'radio'));
        gong.start(now);
        gong.stop(now + 1.65);
      }
    }
  }

  public startAmbientHum(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.radioTimer === null && this.radioStationIndex !== 0) {
      this.restartRadioLoop();
    }

    if (this.ambientStarted) return;

    try {
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.isMuted ? 0 : 0.035;

      // Low 50Hz AC / Neon ballast hum + 100Hz harmonic
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 50;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 100;

      // Lowpass filter so it sounds like warm fluorescent tube + AC duct hum
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 160;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(this.getChannelOutput(ctx, 'ambient'));

      osc1.start();
      osc2.start();

      this.ambientGain = masterGain;
      this.ambientOsc1 = osc1;
      this.ambientOsc2 = osc2;
      this.ambientStarted = true;
    } catch {
      // Ignore audio autoplay blocks until user interaction
    }
  }

  public setAmbientTension(highTension: boolean): void {
    if (!this.ctx || !this.ambientGain || !this.ambientOsc1 || this.isMuted || this.sessionPaused) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.setTargetAtTime(highTension ? 0.065 : 0.035, now, 0.3);
    this.ambientOsc1.frequency.setTargetAtTime(highTension ? 46 : 50, now, 0.4);
  }

  /** Surface colour uses a private noise stream, independent of gameplay RNG. */
  public playFootstep(sprinting = false, surface: FootstepSurface = this.surface): boolean {
    if (this.isMuted || this.sessionPaused || this.volumes.effects <= 0) return false;
    const ctx = this.ensureContext(); if (!ctx) return false;
    const profiles = { tile: [290, .065, 1.9], carpet: [105, .085, .6], wood: [165, .085, 2.2],
      concrete: [215, .075, 1.1], metal: [470, .11, 3.1] };
    const [frequency, duration, resonance] = profiles[surface] || profiles.tile;
    const rand = () => { this.stepNoise ^= this.stepNoise << 13; this.stepNoise ^= this.stepNoise >>> 17; this.stepNoise ^= this.stepNoise << 5; return (this.stepNoise >>> 0) / 4294967296; };
    // Every footfall differs a little: pitch, weight and the heel-to-toe gap.
    const pitch = 0.92 + rand() * 0.16, weight = 0.88 + rand() * 0.24;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (duration + .05)), ctx.sampleRate), data = buffer.getChannelData(0);
    const toe = (surface === 'carpet' ? .045 : .032) + rand() * .012;
    for (let i = 0; i < data.length; i++) {
      const noise = rand() * 2 - 1, t = i / ctx.sampleRate;
      const heel = Math.exp(-t / (duration * .28));
      const roll = t > toe ? Math.exp(-(t - toe) / (duration * .2)) * .55 : 0;
      const body = Math.sin(t * frequency * pitch * Math.PI * 2) * .22;
      data[i] = (noise * (surface === 'carpet' ? .45 : .72) + body) * (heel + roll);
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = frequency * pitch * (sprinting ? 1.12 : 1); filter.Q.value = resonance;
    const now = ctx.currentTime; const level = (sprinting ? .16 : .11) * (surface === 'carpet' ? .65 : 1) * weight;
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(.0008, now + duration + .05);
    const out = this.getChannelOutput(ctx, 'effects');
    source.connect(filter); filter.connect(gain); gain.connect(out);
    const nodes: AudioNode[] = [source, filter, gain];
    // Hard floors answer back: a short, dull slap from the nearest wall.
    if (surface === 'tile' || surface === 'concrete' || surface === 'metal') {
      const delay = ctx.createDelay(.2), echo = ctx.createGain(), dull = ctx.createBiquadFilter();
      delay.delayTime.value = surface === 'concrete' ? .075 : .052; dull.type = 'lowpass'; dull.frequency.value = surface === 'metal' ? 2400 : 1500;
      echo.gain.value = surface === 'metal' ? .22 : .16;
      gain.connect(delay); delay.connect(dull); dull.connect(echo); echo.connect(out);
      nodes.push(delay, dull, echo);
    }
    // Old office parquet and hotel boards sometimes creak under weight.
    if (surface === 'wood' && rand() < .16) {
      const creak = ctx.createOscillator(), cg = ctx.createGain(), cf = ctx.createBiquadFilter();
      const start = now + .03, hz = 150 + rand() * 90;
      creak.type = 'sawtooth'; creak.frequency.setValueAtTime(hz, start); creak.frequency.linearRampToValueAtTime(hz * .78, start + .22);
      cf.type = 'bandpass'; cf.frequency.value = 900; cf.Q.value = 6;
      cg.gain.setValueAtTime(.0001, start); cg.gain.exponentialRampToValueAtTime(.018 * weight, start + .04); cg.gain.exponentialRampToValueAtTime(.0001, start + .26);
      creak.connect(cf); cf.connect(cg); cg.connect(out); creak.start(start); creak.stop(start + .27);
      creak.onended = () => { creak.disconnect(); cf.disconnect(); cg.disconnect(); };
    }
    source.onended = () => { setTimeout(() => nodes.forEach(node => node.disconnect()), 300); };
    source.start(now);
    return true;
  }

  public playIceHook():void {
    const bus=this.getSpatialBus();if(!bus)return;
    const {context,output}=bus;
    const scrape=context.createBuffer(1,Math.ceil(context.sampleRate*.5),context.sampleRate);
    const data=scrape.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/context.sampleRate, edge=Math.max(0,Math.sin(Math.PI*t/.5));
      data[i]=(Math.random()-.5)*edge*(.55+.45*Math.sin(t*237));
    }
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=scrape;filter.type='bandpass';filter.frequency.value=1640;filter.Q.value=1.3;
    gain.gain.value=.17;source.connect(filter);filter.connect(gain);gain.connect(output);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start();
  }

  public playFairOrgan():void {
    const bus=this.getSpatialBus();if(!bus)return;
    const {context,output}=bus;
    for(const [i,hz] of [392,493.88,440,392].entries()){
      const start=context.currentTime+i*.21,reed=context.createOscillator(),gain=context.createGain();
      reed.type='triangle';reed.frequency.value=hz;
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.055,start+.028);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.20);
      reed.connect(gain);gain.connect(output);reed.start(start);reed.stop(start+.21);
      reed.onended=()=>{reed.disconnect();gain.disconnect();};
    }
  }

  public racketTap(pan:number,delay=0):void {
    if(this.isMuted||this.sessionPaused||!this.volumes.effects)return;
    const ctx=this.ensureContext();if(!ctx)return;
    const tone=ctx.createOscillator(),gain=ctx.createGain(),position=ctx.createStereoPanner();
    const t=ctx.currentTime+delay;tone.type='triangle';tone.frequency.setValueAtTime(1240,t);tone.frequency.exponentialRampToValueAtTime(240,t+.052);
    gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.setValueAtTime(.11,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.072);
    position.pan.value=pan;tone.connect(gain);gain.connect(position);position.connect(this.getChannelOutput(ctx,'effects'));
    tone.onended=()=>{tone.disconnect();gain.disconnect();position.disconnect();};tone.start(t);tone.stop(t+.078);
  }
  public playDoorAccent(material: 'wood' | 'metal' = 'wood', opening = true): boolean {
    if (this.isMuted || this.sessionPaused || this.volumes.effects <= 0) return false;
    const ctx = this.ensureContext(); if (!ctx) return false;
    const out = this.getChannelOutput(ctx, 'effects'), now = ctx.currentTime;
    const metal = material === 'metal';
    // 1. Latch: a dry click before anything moves.
    const latch = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .03), ctx.sampleRate), ld = latch.getChannelData(0);
    for (let i = 0; i < ld.length; i++) { this.stepNoise ^= this.stepNoise << 13; this.stepNoise ^= this.stepNoise >>> 17; this.stepNoise ^= this.stepNoise << 5;
      ld[i] = ((this.stepNoise >>> 0) / 4294967296 * 2 - 1) * Math.exp(-i / ctx.sampleRate * 180); }
    const latchSrc = ctx.createBufferSource(), latchFilter = ctx.createBiquadFilter(), latchGain = ctx.createGain();
    latchSrc.buffer = latch; latchFilter.type = 'highpass'; latchFilter.frequency.value = metal ? 2200 : 1400; latchGain.gain.value = .05;
    latchSrc.connect(latchFilter); latchFilter.connect(latchGain); latchGain.connect(out); latchSrc.start(now);
    // 2. Rail rumble / hinge groan while the panel travels.
    const travel = .34;
    const rumble = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * travel), ctx.sampleRate), rd = rumble.getChannelData(0);
    let last = 0;
    for (let i = 0; i < rd.length; i++) { this.stepNoise ^= this.stepNoise << 13; this.stepNoise ^= this.stepNoise >>> 17; this.stepNoise ^= this.stepNoise << 5;
      last = (last + .05 * ((this.stepNoise >>> 0) / 4294967296 * 2 - 1)) / 1.05; rd[i] = last * 4 * Math.sin(Math.PI * i / rd.length); }
    const rumbleSrc = ctx.createBufferSource(), rumbleFilter = ctx.createBiquadFilter(), rumbleGain = ctx.createGain();
    rumbleSrc.buffer = rumble; rumbleFilter.type = 'bandpass'; rumbleFilter.frequency.value = metal ? 520 : 260; rumbleFilter.Q.value = 1.2;
    rumbleGain.gain.value = metal ? .05 : .04;
    rumbleSrc.connect(rumbleFilter); rumbleFilter.connect(rumbleGain); rumbleGain.connect(out); rumbleSrc.start(now + .03);
    // 3. Stop: the original pitched thunk, now landing at the end of the travel.
    const oscillator = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), end = now + .03 + travel * (opening ? .92 : .8);
    oscillator.type = metal ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(metal ? 510 : opening ? 165 : 130, end);
    oscillator.frequency.exponentialRampToValueAtTime(metal ? 175 : 72, end + .18);
    filter.type = 'lowpass'; filter.frequency.value = metal ? 1200 : 440;
    gain.gain.setValueAtTime(.0001, now); gain.gain.setValueAtTime(opening ? .025 : .034, end); gain.gain.exponentialRampToValueAtTime(.0008, end + .22);
    oscillator.connect(filter); filter.connect(gain); gain.connect(out);
    oscillator.onended = () => { oscillator.disconnect(); filter.disconnect(); gain.disconnect(); latchSrc.disconnect(); latchFilter.disconnect(); latchGain.disconnect();
      rumbleSrc.disconnect(); rumbleFilter.disconnect(); rumbleGain.disconnect(); };
    oscillator.start(now); oscillator.stop(end + .23); return true;
  }

  /** Paper handled close to the ear: a short crinkle when a document or ticket is lifted. */
  public playPaper(): boolean {
    if (this.isMuted || this.sessionPaused || this.volumes.effects <= 0) return false;
    const ctx = this.ensureContext(); if (!ctx || ctx.state !== 'running') return false;
    const duration = .32, buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate), data = buffer.getChannelData(0);
    let crinkle = 0;
    for (let i = 0; i < data.length; i++) {
      this.stepNoise ^= this.stepNoise << 13; this.stepNoise ^= this.stepNoise >>> 17; this.stepNoise ^= this.stepNoise << 5;
      const r = (this.stepNoise >>> 0) / 4294967296;
      if (r > .9965) crinkle = 1; crinkle *= .996;
      const t = i / data.length;
      data[i] = (r * 2 - 1) * (.25 + crinkle) * Math.sin(Math.PI * Math.min(1, t * 1.4)) ** 1.5;
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 3400; filter.Q.value = .7; gain.gain.value = .045;
    source.connect(filter); filter.connect(gain); gain.connect(this.getChannelOutput(ctx, 'effects'));
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start(); return true;
  }

  public play(type: AnySoundType): void {
    if (this.isMuted || this.sessionPaused || (this.volumes.effects <= 0 && type !== 'ambient')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.ambientStarted) {
      this.startAmbientHum();
    }

    const now = ctx.currentTime;

    switch (type) {
      case 'ambient':
        this.startAmbientHum();
        break;

      case 'radio_switch': {
        // Short FM radio static burst + tuning dial beep
        const bufferSize = Math.floor(ctx.sampleRate * 0.09);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.35;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.08, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        noise.connect(nGain);
        nGain.connect(this.getChannelOutput(ctx, 'effects'));
        noise.start(now);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880 + this.radioStationIndex * 180, now + 0.05);
        gain.gain.setValueAtTime(0.11, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now + 0.05);
        osc.stop(now + 0.17);
        break;
      }

      case 'footstep':
      case 'sprint_step': {
        this.playFootstep(type === 'sprint_step');
        break;
      }

      case 'keyboard': {
        for (let i = 0; i < 3; i++) {
          const t = now + i * 0.045;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(900 + Math.random() * 500, t);
          osc.frequency.exponentialRampToValueAtTime(200, t + 0.025);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.03);
        }
        break;
      }

      case 'wa_notif': {
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(880, now);
        osc1.frequency.setValueAtTime(1174.66, now + 0.09);
        gain1.gain.setValueAtTime(0.18, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc1.connect(gain1);
        gain1.connect(this.getChannelOutput(ctx, 'effects'));
        osc1.start(now);
        osc1.stop(now + 0.36);
        break;
      }

      case 'phone_ring': {
        for (let b = 0; b < 2; b++) {
          const start = now + b * 0.28;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(750, start);
          osc.frequency.setValueAtTime(950, start + 0.05);
          osc.frequency.setValueAtTime(750, start + 0.1);
          osc.frequency.setValueAtTime(950, start + 0.15);
          gain.gain.setValueAtTime(0.07, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(start);
          osc.stop(start + 0.23);
        }
        break;
      }

      case 'elevator_ding': {
        const freqs = [1046.5, 783.99];
        freqs.forEach((f, idx) => {
          const t = now + idx * 0.28;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.78);
        });
        break;
      }

      case 'coffee_slurp': {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((freq, idx) => {
          const t = now + idx * 0.065;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.19);
        });
        break;
      }

      case 'camera_shutter': {
        // Crisp phone camera "Cekrek!" mechanical shutter + flash charge whine
        const bufferSize = Math.floor(ctx.sampleRate * 0.045);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
        }
        const click1 = ctx.createBufferSource();
        click1.buffer = buffer;
        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.26, now);
        click1.connect(clickGain);
        clickGain.connect(this.getChannelOutput(ctx, 'effects'));
        click1.start(now);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, now + 0.03);
        osc.frequency.exponentialRampToValueAtTime(2800, now + 0.16);
        gain.gain.setValueAtTime(0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now + 0.03);
        osc.stop(now + 0.18);
        break;
      }

      case 'vending_buy': {
        // Coin/QRIS beep + heavy can drop clunk
        const beep = ctx.createOscillator();
        const beepGain = ctx.createGain();
        beep.type = 'sine';
        beep.frequency.setValueAtTime(1318.5, now);
        beep.frequency.setValueAtTime(1567.98, now + 0.08);
        beepGain.gain.setValueAtTime(0.15, now);
        beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        beep.connect(beepGain);
        beepGain.connect(this.getChannelOutput(ctx, 'effects'));
        beep.start(now);
        beep.stop(now + 0.21);

        const thud = ctx.createOscillator();
        const thudGain = ctx.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(160, now + 0.22);
        thud.frequency.exponentialRampToValueAtTime(55, now + 0.38);
        thudGain.gain.setValueAtTime(0.22, now + 0.22);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        thud.connect(thudGain);
        thudGain.connect(this.getChannelOutput(ctx, 'effects'));
        thud.start(now + 0.22);
        thud.stop(now + 0.41);
        break;
      }

      case 'heartbeat': {
        // Low double thump "Lub-Dub" when sanity is low or near anomaly
        [0, 0.18].forEach((offset, idx) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 75 : 65, t);
          osc.frequency.exponentialRampToValueAtTime(32, t + 0.14);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.16);
        });
        break;
      }

      case 'jumpscare': {
        const dest = this.getChannelOutput(ctx, 'effects');
        // Layer 1: Sub-bass chest-thump drop (56Hz -> 24Hz)
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(62, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 0.55);
        subGain.gain.setValueAtTime(0.45, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        sub.connect(subGain);
        subGain.connect(dest);
        sub.start(now);
        sub.stop(now + 0.88);

        // Layer 2: Broadband impact transient + resonant metallic horror screech
        const dur = 0.9;
        const nBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const nData = nBuf.getChannelData(0);
        for (let i = 0; i < nData.length; i++) {
          const t = i / ctx.sampleRate;
          const slam = t < 0.06 ? 1 : Math.exp(-(t - 0.06) * 5.2);
          nData[i] = (Math.random() * 2 - 1) * slam;
        }
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = nBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(3.2, now);
        bp.frequency.setValueAtTime(1650, now);
        bp.frequency.exponentialRampToValueAtTime(340, now + 0.8);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.32, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noiseSrc.connect(bp);
        bp.connect(nGain);
        nGain.connect(dest);
        noiseSrc.start(now);

        // Layer 3: Dissonant tritone + minor-2nd horror string cluster (dark, not retro)
        const freqs = [138.59, 146.83, 196.0, 277.18, 415.3];
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, now);
        lp.frequency.exponentialRampToValueAtTime(420, now + 0.85);
        lp.connect(dest);
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 0.78 : 0.91), now + 0.82);
          gain.gain.setValueAtTime(0.065, now);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.88);
          osc.connect(gain);
          gain.connect(lp);
          osc.start(now);
          osc.stop(now + 0.9);
        });
        break;
      }

      case 'printer_jam': {
        for (let i = 0; i < 5; i++) {
          const t = now + i * 0.07;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140 + (i % 2) * 55, t);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.002, t + 0.06);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.065);
        }
        break;
      }

      case 'weird_hum': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(196, now);
        osc.frequency.linearRampToValueAtTime(185, now + 1.1);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now);
        osc.stop(now + 1.25);
        break;
      }

      case 'click': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now);
        osc.stop(now + 0.045);
        break;
      }

      case 'ui_click': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(840, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now);
        osc.stop(now + 0.04);
        break;
      }

      case 'door_slide': {
        // Pneumatic elevator door slide + metallic latch thud
        const duration = 0.42;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.45;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(380, now);
        filter.frequency.linearRampToValueAtTime(220, now + duration);
        filter.Q.value = 1.4;

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.16, now);
        nGain.gain.exponentialRampToValueAtTime(0.005, now + duration);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.getChannelOutput(ctx, 'effects'));
        noise.start(now);

        // Soft metallic latch click at the end
        const latch = ctx.createOscillator();
        const latchGain = ctx.createGain();
        latch.type = 'triangle';
        latch.frequency.setValueAtTime(140, now + 0.36);
        latch.frequency.exponentialRampToValueAtTime(65, now + 0.45);
        latchGain.gain.setValueAtTime(0.14, now + 0.36);
        latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
        latch.connect(latchGain);
        latchGain.connect(this.getChannelOutput(ctx, 'effects'));
        latch.start(now + 0.36);
        latch.stop(now + 0.47);
        break;
      }

      case 'elevator_rumble': {
        // 1.0s deep elevator cable/motor rumble
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(52, now);
        osc1.frequency.linearRampToValueAtTime(44, now + 0.95);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(86, now);
        osc2.frequency.linearRampToValueAtTime(72, now + 0.95);

        filter.type = 'lowpass';
        filter.frequency.value = 135;

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.18);
        gain.gain.setValueAtTime(0.14, now + 0.75);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.08);
        osc2.stop(now + 1.08);
        break;
      }

      case 'power_outage': {
        // Breaker relay clack + descending power-down hum
        const clack = ctx.createOscillator();
        const clackGain = ctx.createGain();
        clack.type = 'square';
        clack.frequency.setValueAtTime(220, now);
        clack.frequency.exponentialRampToValueAtTime(60, now + 0.07);
        clackGain.gain.setValueAtTime(0.18, now);
        clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        clack.connect(clackGain);
        clackGain.connect(this.getChannelOutput(ctx, 'effects'));
        clack.start(now);
        clack.stop(now + 0.09);

        const whine = ctx.createOscillator();
        const whineGain = ctx.createGain();
        whine.type = 'sawtooth';
        whine.frequency.setValueAtTime(280, now + 0.04);
        whine.frequency.exponentialRampToValueAtTime(38, now + 0.72);
        whineGain.gain.setValueAtTime(0.11, now + 0.04);
        whineGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        whine.connect(whineGain);
        whineGain.connect(this.getChannelOutput(ctx, 'effects'));
        whine.start(now + 0.04);
        whine.stop(now + 0.76);
        break;
      }

      case 'success': {
        const freqs = [523.25, 659.25, 783.99];
        freqs.forEach((f, i) => {
          const t = now + i * 0.08;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.15, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.26);
        });
        break;
      }

      case 'fail': {
        const freqs = [311.13, 277.18, 233.08];
        freqs.forEach((f, i) => {
          const t = now + i * 0.12;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.13, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.29);
        });
        break;
      }

      case 'badge_unlock': {
        // Bright uplifting trophy chord arpeggio (C5 - E5 - G5 - C6) + shimmer
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          const t = now + i * 0.075;
          const osc = ctx.createOscillator();
          const harm = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);

          harm.type = 'sine';
          harm.frequency.setValueAtTime(f * 2, t);

          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + (i === 3 ? 0.55 : 0.24));

          osc.connect(gain);
          harm.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));

          osc.start(t);
          harm.start(t);
          osc.stop(t + 0.58);
          harm.stop(t + 0.58);
        });
        break;
      }

      case 'cat_meow': {
        // Cute synth "Meooow!" formant pitch envelope
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(430, now + 0.42);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(1040, now);
        overtone.frequency.exponentialRampToValueAtTime(1720, now + 0.11);
        overtone.frequency.exponentialRampToValueAtTime(860, now + 0.42);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(950, now);
        filter.frequency.linearRampToValueAtTime(1400, now + 0.12);
        filter.frequency.linearRampToValueAtTime(700, now + 0.42);
        filter.Q.value = 1.6;

        gain.gain.setValueAtTime(0.005, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
        gain.gain.setValueAtTime(0.15, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

        osc.connect(filter);
        overtone.connect(filter);
        filter.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.46);
        overtone.stop(now + 0.46);
        break;
      }

      case 'boss_alarm': {
        // Tense corporate office alert / Final Boss klaxon pulse (2 gentle cycles)
        for (let b = 0; b < 2; b++) {
          const start = now + b * 0.42;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(510, start);
          osc.frequency.linearRampToValueAtTime(360, start + 0.34);

          filter.type = 'lowpass';
          filter.frequency.value = 1200;

          gain.gain.setValueAtTime(0.005, start);
          gain.gain.linearRampToValueAtTime(0.11, start + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));

          osc.start(start);
          osc.stop(start + 0.38);
        }
        break;
      }

      case 'quick_turn': {
        // Light crisp air swoosh for 180-degree quick turn
        const duration = 0.15;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.45;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(380, now);
        filter.frequency.exponentialRampToValueAtTime(1150, now + 0.07);
        filter.frequency.exponentialRampToValueAtTime(340, now + duration);
        filter.Q.value = 1.5;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        noise.start(now);
        break;
      }

      case 'emf_beep': {
        // Subtle K2 EMF meter chirp (gentle volume so it's atmospheric)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1780, now);
        osc.frequency.exponentialRampToValueAtTime(2120, now + 0.045);
        gain.gain.setValueAtTime(0.004, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
        osc.connect(gain);
        gain.connect(this.getChannelOutput(ctx, 'effects'));
        osc.start(now);
        osc.stop(now + 0.07);
        break;
      }

      case 'uv_click': {
        // Crisp UV torch mechanical switch + subtle purple ballast charge hum
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(1250, now);
        clickOsc.frequency.exponentialRampToValueAtTime(640, now + 0.032);
        clickGain.gain.setValueAtTime(0.11, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
        clickOsc.connect(clickGain);
        clickGain.connect(this.getChannelOutput(ctx, 'effects'));
        clickOsc.start(now);
        clickOsc.stop(now + 0.045);

        const humOsc = ctx.createOscillator();
        const humGain = ctx.createGain();
        humOsc.type = 'sine';
        humOsc.frequency.setValueAtTime(420, now + 0.02);
        humOsc.frequency.exponentialRampToValueAtTime(780, now + 0.14);
        humGain.gain.setValueAtTime(0.005, now + 0.02);
        humGain.gain.linearRampToValueAtTime(0.045, now + 0.07);
        humGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
        humOsc.connect(humGain);
        humGain.connect(this.getChannelOutput(ctx, 'effects'));
        humOsc.start(now + 0.02);
        humOsc.stop(now + 0.18);
        break;
      }

      case 'cctv_alert': {
        // Two-tone security camera sweep / Boss Sidak alert beep
        const tones = [980, 740, 980];
        tones.forEach((f, idx) => {
          const t = now + idx * 0.14;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.055, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.12);
        });
        break;
      }

      case 'combo_up': {
        // Uplifting 4-note combo streak fanfare (G5 -> B5 -> D6 -> G6)
        const notes = [783.99, 987.77, 1174.66, 1567.98];
        notes.forEach((f, idx) => {
          const t = now + idx * 0.065;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.13, t);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + (idx === 3 ? 0.38 : 0.18));
          osc.connect(gain);
          gain.connect(this.getChannelOutput(ctx, 'effects'));
          osc.start(t);
          osc.stop(t + 0.4);
        });
        break;
      }

      case 'locker_open': {
        // Metallic locker latch clack + resonant steel door thud
        const latch = ctx.createOscillator();
        const latchGain = ctx.createGain();
        latch.type = 'square';
        latch.frequency.setValueAtTime(480, now);
        latch.frequency.exponentialRampToValueAtTime(160, now + 0.05);
        latchGain.gain.setValueAtTime(0.1, now);
        latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        latch.connect(latchGain);
        latchGain.connect(this.getChannelOutput(ctx, 'effects'));
        latch.start(now);
        latch.stop(now + 0.06);

        const thud = ctx.createOscillator();
        const thudGain = ctx.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(190, now + 0.07);
        thud.frequency.exponentialRampToValueAtTime(72, now + 0.24);
        thudGain.gain.setValueAtTime(0.16, now + 0.07);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        thud.connect(thudGain);
        thudGain.connect(this.getChannelOutput(ctx, 'effects'));
        thud.start(now + 0.07);
        thud.stop(now + 0.27);
        break;
      }

      case 'camera_fail':
        this.playCameraFail();
        break;

      case 'uv_clue':
        this.playUvClue();
        break;

      case 'whisper_stinger':
        this.playWhisperStinger();
        break;

      case 'boss_glitch':
        this.playBossGlitch();
        break;

      case 'dawn_chime':
        this.playDawnChime();
        break;
    }
  }

  private prepareEffectsCtx(): { ctx: AudioContext; now: number; out: GainNode } | null {
    if (this.isMuted || this.sessionPaused || this.volumes.effects <= 0) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (!this.ambientStarted) {
      this.startAmbientHum();
    }
    return { ctx, now: ctx.currentTime, out: this.getChannelOutput(ctx, 'effects') };
  }

  public playCameraFail(): void {
    const setup = this.prepareEffectsCtx();
    if (!setup) return;
    const { ctx, now, out } = setup;

    // Flat dull shutter clack
    const clackSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.04));
    const clackBuf = ctx.createBuffer(1, clackSamples, ctx.sampleRate);
    const clackData = clackBuf.getChannelData(0);
    for (let i = 0; i < clackSamples; i++) {
      clackData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clackSamples * 0.22));
    }
    const clackSrc = ctx.createBufferSource();
    clackSrc.buffer = clackBuf;
    const clackFilter = ctx.createBiquadFilter();
    clackFilter.type = 'bandpass';
    clackFilter.frequency.setValueAtTime(560, now);
    clackFilter.Q.value = 1.2;
    const clackGain = ctx.createGain();
    clackGain.gain.setValueAtTime(0.14, now);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    clackSrc.connect(clackFilter);
    clackFilter.connect(clackGain);
    clackGain.connect(out);
    clackSrc.onended = () => { clackSrc.disconnect(); clackFilter.disconnect(); clackGain.disconnect(); };
    clackSrc.start(now);

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(185, now);
    thud.frequency.exponentialRampToValueAtTime(82, now + 0.055);
    thudGain.gain.setValueAtTime(0.1, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.onended = () => { thud.disconnect(); thudGain.disconnect(); };
    thud.start(now);
    thud.stop(now + 0.065);

    // Comedic HRD descending two-note error beep ("tet-tooot")
    const notes: Array<[number, number, number, number]> = [
      [0.07, 0.1, 415.3, 370.0],
      [0.18, 0.18, 311.13, 246.94],
    ];
    for (const [offset, dur, fStart, fEnd] of notes) {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.linearRampToValueAtTime(fEnd, t + dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1050, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.onended = () => { osc.disconnect(); lp.disconnect(); gain.disconnect(); };
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }
  }

  public playUvClue(): void {
    const setup = this.prepareEffectsCtx();
    if (!setup) return;
    const { ctx, now, out } = setup;

    // Eerie crystalline UV resonance shimmer (F#m9 shimmer cluster)
    const freqs = [739.99, 880.0, 1108.73, 1661.22];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.04;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const hp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(f, t);
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(f * 1.005, t);

      hp.type = 'highpass';
      hp.frequency.setValueAtTime(480, t);

      gain.gain.setValueAtTime(0.002, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + 0.72);

      oscA.connect(hp);
      oscB.connect(hp);
      hp.connect(gain);
      gain.connect(out);

      oscA.onended = () => { oscA.disconnect(); oscB.disconnect(); hp.disconnect(); gain.disconnect(); };
      oscA.start(t);
      oscB.start(t);
      oscA.stop(t + 0.74);
      oscB.stop(t + 0.74);
    });
  }

  public playWhisperStinger(): void {
    const setup = this.prepareEffectsCtx();
    if (!setup) return;
    const { ctx, now, out } = setup;

    // Soft stereo filtered noise breath
    const dur = 0.72;
    const samples = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < samples; i++) {
      const env = Math.sin((i / samples) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, now);
    bp.frequency.linearRampToValueAtTime(2350, now + 0.28);
    bp.frequency.linearRampToValueAtTime(920, now + dur);
    bp.Q.value = 3.2;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.004, now);
    nGain.gain.linearRampToValueAtTime(0.085, now + 0.18);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    noise.connect(bp);
    bp.connect(nGain);

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      const startPan = Math.random() < 0.5 ? -0.6 : 0.6;
      panner.pan.setValueAtTime(startPan, now);
      panner.pan.linearRampToValueAtTime(-startPan * 0.75, now + dur);
      nGain.connect(panner);
      panner.connect(out);
    } else {
      nGain.connect(out);
    }
    noise.onended = () => {
      noise.disconnect(); bp.disconnect(); nGain.disconnect(); panner?.disconnect();
    };
    noise.start(now);

    // Sub-bass dread rumble
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(56, now);
    sub.frequency.exponentialRampToValueAtTime(40, now + 0.68);
    subGain.gain.setValueAtTime(0.004, now);
    subGain.gain.linearRampToValueAtTime(0.085, now + 0.12);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.7);
    sub.connect(subGain);
    subGain.connect(out);
    sub.onended = () => { sub.disconnect(); subGain.disconnect(); };
    sub.start(now);
    sub.stop(now + 0.72);
  }

  public playBossGlitch(): void {
    const setup = this.prepareEffectsCtx();
    if (!setup) return;
    const { ctx, now, out } = setup;

    // Retro bit-crushed static burst (sample-and-hold noise)
    const dur = 0.2;
    const samples = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let held = 0;
    for (let i = 0; i < samples; i++) {
      if (i % 9 === 0) held = Math.random() * 2 - 1;
      data[i] = held * (1 - i / samples);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.13, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noise.onended = () => { noise.disconnect(); bp.disconnect(); nGain.disconnect(); };
    noise.start(now);

    // Glitchy quantized hologram recoil sweep
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    const steps = [680, 410, 560, 210, 105];
    steps.forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.042));
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, now);
    oGain.gain.setValueAtTime(0.1, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(lp);
    lp.connect(oGain);
    oGain.connect(out);
    osc.onended = () => { osc.disconnect(); lp.disconnect(); oGain.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDawnChime(): void {
    const setup = this.prepareEffectsCtx();
    if (!setup) return;
    const { ctx, now, out } = setup;

    // Warm hopeful major-7th/9th morning elevator & sunrise chime (Cmaj9)
    const chord = [523.25, 659.25, 783.99, 987.77, 1318.51];
    chord.forEach((f, idx) => {
      const t = now + idx * 0.105;
      const ringDur = idx === chord.length - 1 ? 1.25 : 0.85;
      const fund = ctx.createOscillator();
      const over = ctx.createOscillator();
      const gain = ctx.createGain();

      fund.type = 'sine';
      fund.frequency.setValueAtTime(f, t);
      over.type = 'triangle';
      over.frequency.setValueAtTime(f * 2, t);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.28, t);

      gain.gain.setValueAtTime(0.002, t);
      gain.gain.linearRampToValueAtTime(0.105, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0007, t + ringDur);

      fund.connect(gain);
      over.connect(overGain);
      overGain.connect(gain);
      gain.connect(out);

      fund.onended = () => {
        fund.disconnect(); over.disconnect(); overGain.disconnect(); gain.disconnect();
      };
      fund.start(t);
      over.start(t);
      fund.stop(t + ringDur + 0.02);
      over.stop(t + ringDur + 0.02);
    });
  }

  public playEmfBeep(level: number): void {
    if (this.isMuted || this.sessionPaused || this.volumes.effects <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.ambientStarted) {
      this.startAmbientHum();
    }
    const now = ctx.currentTime;
    const baseFreq = 1480 + Math.max(1, Math.min(5, level)) * 220;
    const vol = level >= 4 ? 0.055 : 0.038;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.045);
    gain.gain.setValueAtTime(0.004, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    osc.connect(gain);
    gain.connect(this.getChannelOutput(ctx, 'effects'));
    osc.start(now);
    osc.stop(now + 0.07);
  }
}
