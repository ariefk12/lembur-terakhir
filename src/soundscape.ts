import * as THREE from 'three';
import type { ProceduralAudio } from './audio';

export type SoundscapeChapter = 'home' | 'office' | 'bus' | 'terminal' | 'hotel' | 'baggage' | 'finale' | 'silent';

export interface SoundscapeFrame {
  /** False while paused, hidden, loading or in a menu overlay: beds fade out. */
  active: boolean;
  chapter: SoundscapeChapter;
  /** 0..1 dread: nearby anomaly, chase, low sanity. */
  tension: number;
  camera: THREE.Camera;
  /** Scene being drawn, used to find the nearest fluorescent fixture. */
  scene?: THREE.Scene | null;
}

interface BedMix { room: number; roomCutoff: number; buzz: number; rain: number; rainTone: number; engine: number }

const MIX: Record<SoundscapeChapter, BedMix> = {
  home:     { room: 0.05, roomCutoff: 220, buzz: 0.018, rain: 0.07, rainTone: 2600, engine: 0 },
  office:   { room: 0.045, roomCutoff: 240, buzz: 0.02, rain: 0.045, rainTone: 2400, engine: 0 },
  bus:      { room: 0.03, roomCutoff: 160, buzz: 0.008, rain: 0.075, rainTone: 1800, engine: 0.06 },
  terminal: { room: 0.035, roomCutoff: 200, buzz: 0.016, rain: 0.085, rainTone: 3000, engine: 0.012 },
  hotel:    { room: 0.035, roomCutoff: 260, buzz: 0.012, rain: 0.04, rainTone: 2000, engine: 0 },
  baggage:  { room: 0.05, roomCutoff: 190, buzz: 0.014, rain: 0.02, rainTone: 1700, engine: 0 },
  finale:   { room: 0.02, roomCutoff: 300, buzz: 0, rain: 0.012, rainTone: 2600, engine: 0 },
  silent:   { room: 0, roomCutoff: 200, buzz: 0, rain: 0, rainTone: 2400, engine: 0 },
};

interface Graph {
  context: AudioContext;
  master: GainNode;
  room: GainNode; roomFilter: BiquadFilterNode;
  buzz: GainNode; buzzPanner: PannerNode;
  rain: GainNode; rainFilter: BiquadFilterNode;
  engine: GainNode;
  drone: GainNode; droneFilter: BiquadFilterNode;
  unease: GainNode; uneaseFilter: BiquadFilterNode;
  sources: AudioScheduledSourceNode[];
}

/**
 * Layered, procedural ambience on the player's Ambient volume channel. Every bed
 * is generated once and only gains move per frame, so it costs almost nothing.
 * Dread comes from slow layers (room tone thinning, a detuned drone, a heartbeat)
 * rather than loud stingers.
 */
export class Soundscape {
  private graph: Graph | null = null;
  private failed = false;
  private chapter: SoundscapeChapter = 'silent';
  private tension = 0;
  private nextDrop = 0;
  private nextBeat = 0;
  private lampRefresh = 0;
  private lamps: THREE.PointLight[] = [];
  private lampScene: THREE.Scene | null = null;
  private listener = new THREE.Vector3();
  private forward = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private seed = 0x1b873593;

  constructor(private audio: Pick<ProceduralAudio, 'getSpatialBus' | 'isRunning'>) {}

  private random(): number {
    this.seed ^= this.seed << 13; this.seed ^= this.seed >>> 17; this.seed ^= this.seed << 5;
    return (this.seed >>> 0) / 4294967296;
  }

  private noiseBuffer(context: AudioContext, seconds: number, color: 'brown' | 'pink'): AudioBuffer {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = this.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
      else {
        b0 = 0.99765 * b0 + white * 0.099046; b1 = 0.963 * b1 + white * 0.2965164; b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      }
    }
    // Crossfade the loop seam so long beds never click.
    const fade = Math.min(2048, Math.floor(length / 8));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[length - fade + i] = data[length - fade + i] * (1 - t) + data[i] * t;
    }
    return buffer;
  }

  private build(): Graph | null {
    if (this.graph || this.failed) return this.graph;
    // Never create or resume an AudioContext before the player's first gesture.
    if (!this.audio.isRunning()) return null;
    const bus = this.audio.getSpatialBus(true, 'ambient');
    if (!bus) return null;
    try {
      const { context, output } = bus;
      const master = context.createGain(); master.gain.value = 0; master.connect(output);
      const sources: AudioScheduledSourceNode[] = [];
      const loop = (buffer: AudioBuffer) => { const s = context.createBufferSource(); s.buffer = buffer; s.loop = true; sources.push(s); return s; };

      // Room tone / AC duct / distant genset.
      const brown = this.noiseBuffer(context, 6, 'brown');
      const roomSrc = loop(brown), roomFilter = context.createBiquadFilter(), room = context.createGain();
      roomFilter.type = 'lowpass'; roomFilter.frequency.value = 220; roomFilter.Q.value = 0.4; room.gain.value = 0;
      roomSrc.connect(roomFilter); roomFilter.connect(room); room.connect(master);

      // Fluorescent ballast buzz, positioned at the nearest lit fixture.
      const buzz = context.createGain(); buzz.gain.value = 0;
      const buzzPanner = context.createPanner();
      buzzPanner.panningModel = 'equalpower'; buzzPanner.distanceModel = 'inverse';
      buzzPanner.refDistance = 1.2; buzzPanner.rolloffFactor = 1.1; buzzPanner.maxDistance = 18;
      const buzzBand = context.createBiquadFilter(); buzzBand.type = 'bandpass'; buzzBand.frequency.value = 1150; buzzBand.Q.value = 0.8;
      for (const [hz, type, level] of [[100, 'sawtooth', 0.5], [200, 'square', 0.18], [300, 'sawtooth', 0.12]] as const) {
        const osc = context.createOscillator(), g = context.createGain();
        osc.type = type; osc.frequency.value = hz + (this.random() - 0.5) * 0.4; g.gain.value = level;
        osc.connect(g); g.connect(buzzBand); sources.push(osc);
      }
      buzzBand.connect(buzz); buzz.connect(buzzPanner); buzzPanner.connect(master);

      // Rain on glass and roofs: pink noise shaped into a bright hiss.
      const pink = this.noiseBuffer(context, 5, 'pink');
      const rainSrc = loop(pink), rainHigh = context.createBiquadFilter(), rainFilter = context.createBiquadFilter(), rain = context.createGain();
      rainHigh.type = 'highpass'; rainHigh.frequency.value = 520;
      rainFilter.type = 'lowpass'; rainFilter.frequency.value = 2400; rainFilter.Q.value = 0.3; rain.gain.value = 0;
      rainSrc.connect(rainHigh); rainHigh.connect(rainFilter); rainFilter.connect(rain); rain.connect(master);

      // Bus diesel idle: a low pulse with a slow wobble.
      const engine = context.createGain(); engine.gain.value = 0;
      const engineOsc = context.createOscillator(), engineLfo = context.createOscillator(), engineLfoGain = context.createGain(), engineFilter = context.createBiquadFilter();
      engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 31; engineLfo.frequency.value = 0.35; engineLfoGain.gain.value = 1.6;
      engineFilter.type = 'lowpass'; engineFilter.frequency.value = 140;
      engineLfo.connect(engineLfoGain); engineLfoGain.connect(engineOsc.frequency);
      engineOsc.connect(engineFilter); engineFilter.connect(engine); engine.connect(master);
      sources.push(engineOsc, engineLfo);

      // Dread drone: detuned A/C minor-third pair that beats slowly against itself.
      const drone = context.createGain(); drone.gain.value = 0;
      const droneFilter = context.createBiquadFilter(); droneFilter.type = 'lowpass'; droneFilter.frequency.value = 260; droneFilter.Q.value = 2;
      for (const [hz, type] of [[55, 'sine'], [55.7, 'sine'], [65.4, 'triangle'], [110.3, 'sine']] as const) {
        const osc = context.createOscillator(); osc.type = type; osc.frequency.value = hz;
        const g = context.createGain(); g.gain.value = hz > 100 ? 0.25 : 0.55;
        osc.connect(g); g.connect(droneFilter); sources.push(osc);
      }
      droneFilter.connect(drone); drone.connect(master);

      // Unease: breathy noise band that slowly sweeps when something is close.
      const unease = context.createGain(); unease.gain.value = 0;
      const uneaseSrc = loop(pink), uneaseFilter = context.createBiquadFilter();
      uneaseFilter.type = 'bandpass'; uneaseFilter.frequency.value = 520; uneaseFilter.Q.value = 3.2;
      uneaseSrc.connect(uneaseFilter); uneaseFilter.connect(unease); unease.connect(master);

      const now = context.currentTime;
      for (const s of sources) s.start(now + this.random() * 0.05);
      master.gain.setTargetAtTime(1, now, 0.8);
      this.graph = { context, master, room, roomFilter, buzz, buzzPanner, rain, rainFilter, engine, drone, droneFilter, unease, uneaseFilter, sources };
      return this.graph;
    } catch {
      this.failed = true;
      return null;
    }
  }

  update(dt: number, frame: SoundscapeFrame): void {
    const graph = this.build();
    if (!graph) return;
    const { context } = graph;
    if (context.state !== 'running') return;
    const now = context.currentTime;
    const active = frame.active && frame.chapter !== 'silent';
    const chapterChanged = frame.chapter !== this.chapter;
    this.chapter = frame.chapter;
    const mix = MIX[active ? frame.chapter : 'silent'];
    // Chapter changes crossfade slowly, like walking out of one space into another.
    const fade = chapterChanged ? 1.6 : 0.45;
    this.tension += (Math.max(0, Math.min(1, frame.tension)) - this.tension) * (1 - Math.exp(-Math.max(0, dt) * 1.6));
    const t = active ? this.tension : 0;

    // Dread hollows the room out: the comforting hum thins as tension rises.
    graph.room.gain.setTargetAtTime(mix.room * (1 - 0.45 * t), now, fade);
    graph.roomFilter.frequency.setTargetAtTime(mix.roomCutoff * (1 - 0.35 * t), now, fade);
    graph.rain.gain.setTargetAtTime(mix.rain * (1 - 0.3 * t), now, fade);
    graph.rainFilter.frequency.setTargetAtTime(mix.rainTone, now, fade);
    graph.engine.gain.setTargetAtTime(mix.engine, now, fade);
    graph.drone.gain.setTargetAtTime(0.075 * Math.pow(t, 1.4), now, 0.9);
    graph.droneFilter.frequency.setTargetAtTime(180 + 260 * t, now, 0.9);
    graph.unease.gain.setTargetAtTime(t > 0.35 ? 0.05 * (t - 0.35) / 0.65 : 0, now, 0.7);
    graph.uneaseFilter.frequency.setTargetAtTime(420 + 360 * Math.sin(now * 0.21) * t, now, 0.5);

    this.updateListener(graph, frame.camera);
    this.updateBuzz(graph, frame, mix, active, dt);

    // Individual drops ticking on the nearest pane.
    if (active && mix.rain > 0.03 && now >= this.nextDrop) {
      this.nextDrop = now + 0.06 + this.random() * (0.45 - mix.rain * 3);
      this.drop(graph, mix.rain);
    }
    // Heartbeat surfaces only when dread is high, and quickens as it climbs.
    if (active && t > 0.58 && now >= this.nextBeat) {
      const bpm = 64 + (t - 0.58) / 0.42 * 52;
      this.nextBeat = now + 60 / bpm;
      this.heartbeat(graph, (t - 0.58) / 0.42);
    }
  }

  private updateListener(graph: Graph, camera: THREE.Camera): void {
    camera.getWorldPosition(this.listener);
    camera.getWorldDirection(this.forward);
    const l = graph.context.listener;
    if (l.positionX) {
      // The spatial cue system also writes the listener; writing the same values keeps both in agreement.
      l.positionX.value = this.listener.x; l.positionY.value = this.listener.y; l.positionZ.value = this.listener.z;
      l.forwardX.value = this.forward.x; l.forwardY.value = this.forward.y; l.forwardZ.value = this.forward.z;
      l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
    } else {
      l.setPosition(this.listener.x, this.listener.y, this.listener.z);
      l.setOrientation(this.forward.x, this.forward.y, this.forward.z, 0, 1, 0);
    }
  }

  private updateBuzz(graph: Graph, frame: SoundscapeFrame, mix: BedMix, active: boolean, dt: number): void {
    const now = graph.context.currentTime;
    this.lampRefresh -= dt;
    if (frame.scene && (frame.scene !== this.lampScene || this.lampRefresh <= 0)) {
      this.lampScene = frame.scene; this.lampRefresh = 1.2; this.lamps = [];
      frame.scene.traverse(object => { if (object instanceof THREE.PointLight) this.lamps.push(object); });
    }
    let best: THREE.PointLight | null = null, bestD = 81;
    for (const lamp of this.lamps) {
      if (!lamp.visible || lamp.intensity <= 0.05 || !lamp.parent) continue;
      const d = lamp.getWorldPosition(this.tmp).distanceToSquared(this.listener);
      if (d < bestD) { bestD = d; best = lamp; }
    }
    if (!best || !active) { graph.buzz.gain.setTargetAtTime(0, now, 0.25); return; }
    best.getWorldPosition(this.tmp);
    const p = graph.buzzPanner;
    if (p.positionX) { p.positionX.setTargetAtTime(this.tmp.x, now, 0.08); p.positionY.setTargetAtTime(this.tmp.y, now, 0.08); p.positionZ.setTargetAtTime(this.tmp.z, now, 0.08); }
    else p.setPosition(this.tmp.x, this.tmp.y, this.tmp.z);
    // Buzz follows the lamp itself, so anomaly flicker and power cuts are audible too.
    const level = Math.min(1.4, best.intensity / 1.3);
    graph.buzz.gain.setTargetAtTime(mix.buzz * level, now, 0.03);
  }

  private drop(graph: Graph, amount: number): void {
    const { context, master } = graph;
    const now = context.currentTime;
    const osc = context.createOscillator(), g = context.createGain(), f = context.createBiquadFilter();
    osc.type = 'sine';
    const hz = 2400 + this.random() * 3800;
    osc.frequency.setValueAtTime(hz, now); osc.frequency.exponentialRampToValueAtTime(hz * 0.62, now + 0.03);
    f.type = 'highpass'; f.frequency.value = 1500;
    const peak = (0.004 + this.random() * 0.01) * Math.min(1.5, amount * 14);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(peak, now + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(f); f.connect(g); g.connect(master);
    osc.onended = () => { osc.disconnect(); f.disconnect(); g.disconnect(); };
    osc.start(now); osc.stop(now + 0.05);
  }

  private heartbeat(graph: Graph, strength: number): void {
    const { context, master } = graph;
    const now = context.currentTime;
    for (const [offset, hz, level] of [[0, 54, 1], [0.16, 47, 0.72]] as const) {
      const osc = context.createOscillator(), g = context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz * 1.4, now + offset); osc.frequency.exponentialRampToValueAtTime(hz, now + offset + 0.06);
      const peak = (0.05 + 0.08 * strength) * level;
      g.gain.setValueAtTime(0.0001, now + offset); g.gain.exponentialRampToValueAtTime(peak, now + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
      osc.connect(g); g.connect(master);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
      osc.start(now + offset); osc.stop(now + offset + 0.22);
    }
  }

  /** Distant thunder that follows a soft lightning flash after a believable delay. */
  thunder(strength: number): void {
    const graph = this.graph;
    if (!graph || graph.context.state !== 'running' || this.chapter === 'silent') return;
    const { context, master } = graph;
    const start = context.currentTime + 1.2 + this.random() * 2.4;
    const duration = 3.2 + this.random() * 1.8;
    const buffer = this.noiseBuffer(context, duration, 'brown');
    const src = context.createBufferSource(), f = context.createBiquadFilter(), g = context.createGain();
    src.buffer = buffer; f.type = 'lowpass'; f.frequency.value = 170; f.Q.value = 0.6;
    const peak = Math.min(0.22, 0.09 + strength * 0.7);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.35);
    g.gain.setTargetAtTime(peak * 0.55, start + 0.5, 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(f); f.connect(g); g.connect(master);
    src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); };
    src.start(start); src.stop(start + duration);
  }

  /** Briefly pull the beds down, e.g. under a chapter title card. */
  duck(seconds: number): void {
    const graph = this.graph;
    if (!graph) return;
    const now = graph.context.currentTime;
    graph.master.gain.cancelScheduledValues(now);
    graph.master.gain.setTargetAtTime(0.25, now, 0.25);
    graph.master.gain.setTargetAtTime(1, now + Math.max(0.3, seconds), 0.9);
  }
}
