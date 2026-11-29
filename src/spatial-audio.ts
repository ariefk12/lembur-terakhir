import * as THREE from 'three';
import impactPCM from './assets/shroud-impact.pcm?url&inline';
import type { ProceduralAudio } from './audio';
import { getRoomSurface, type FootstepSurface } from './comfort';
import { getRoomAt } from './rooms';

export interface SpatialCue {
  type: 'landing' | 'footstep' | 'knock' | 'door' | 'whisper' | 'laugh' | 'cloth' | 'ring' | 'applause' | 'typekey' | 'margin' | 'traySlide';
  position: { x: number; y?: number; z: number };
  intensity?: number;
  source?: string;
  surface?: FootstepSurface;
  /** Use one impact when gameplay schedules each pulse of a knock sequence. */
  singleKnock?: boolean;
}
interface Voice {
  position: THREE.Vector3;
  intensity: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode;
  panner: PannerNode;
}

/** Short procedural cues share the game's context, mute bus, and session pause. */
export class SpatialAudio {
  private listener = new THREE.Vector3(0, 1.65, 0);
  private forward = new THREE.Vector3(0, 0, -1);
  private voices = new Set<Voice>();
  private paused = false;
  private muted = false;
  private nextRefresh = 0;
  private ghostBuffers=new WeakMap<BaseAudioContext,Map<string,AudioBuffer>>();
  private noiseState = 0x5137a2;
  private ray = new THREE.Ray();
  private hit = new THREE.Vector3();

  constructor(private audio: Pick<ProceduralAudio, 'getSpatialBus'> & Partial<Pick<ProceduralAudio, 'emitCaption'>>, private colliders: THREE.Box3[]) {}

  updateListener(camera: THREE.PerspectiveCamera): void {
    this.listener.copy(camera.position); camera.getWorldDirection(this.forward);
    const bus = this.audio.getSpatialBus(false) || this.audio.getSpatialBus(false, 'ambient'); if (!bus || this.paused) return;
    this.syncListener(bus.context);
    if (bus.context.currentTime >= this.nextRefresh) {
      this.nextRefresh = bus.context.currentTime + 0.12;
      this.voices.forEach((voice) => this.syncVoice(voice, bus.context));
    }
  }

  sampleAcoustics(position: SpatialCue['position']): { distance: number; occluded: boolean; gain: number; cutoff: number } {
    const source = new THREE.Vector3(position.x, position.y ?? 0.2, position.z);
    const distance = source.distanceTo(this.listener);
    let occluded = false;
    if (distance > 0.05) {
      this.ray.set(source, this.listener.clone().sub(source).normalize());
      for (const box of this.colliders) {
        if (box.isEmpty() || box.max.y < 0.5) continue;
        if (this.ray.intersectBox(box, this.hit)) {
          const hitDistance = source.distanceTo(this.hit);
          if (hitDistance > 0.08 && hitDistance < distance - 0.08) { occluded = true; break; }
        }
      }
    }
    return { distance, occluded, gain: 1 / (1 + (distance / 6) ** 2) * (occluded ? 0.22 : 1), cutoff: occluded ? 650 : 7200 };
  }

  play(cue: SpatialCue): boolean {
    if (this.paused || !Number.isFinite(cue.position.x) || !Number.isFinite(cue.position.z)) return false;
    const acoustics = this.sampleAcoustics(cue.position); if (acoustics.distance > 24) return false;
    const intensity = Math.max(0, Math.min(1, cue.intensity ?? 0.3));
    if (acoustics.gain * intensity * .36 < .0015) return false;
    const channel = cue.source === 'building-ambient' ? 'ambient' : 'effects';
    const ghost=cue.source?.startsWith('ghost:')??false;
    const emitCaption=()=>{
      const dx=cue.position.x-this.listener.x,dz=cue.position.z-this.listener.z;
      const front=dx*this.forward.x+dz*this.forward.z,right=dx*-this.forward.z+dz*this.forward.x;
      const direction=Math.abs(right)>Math.abs(front)?right>0?'kanan':'kiri':front>=0?'depan':'belakang';
      this.audio.emitCaption?.({kind:cue.type,direction,distance:acoustics.distance>7?'jauh':'dekat',occluded:acoustics.occluded},channel,ghost);
    };
    if(ghost)emitCaption();
    if(this.muted)return false;
    const bus = this.audio.getSpatialBus(true, channel); if (!bus || bus.context.state !== 'running') return false;
    while (this.voices.size >= 8) this.endVoice(this.voices.values().next().value!);
    const { context } = bus; this.syncListener(context);
    const surface=cue.surface??getRoomSurface(getRoomAt(cue.position.x,cue.position.z));
    const key=cue.type+'/'+surface;
    let cache=this.ghostBuffers.get(context);
    if(ghost&&!cache){cache=new Map();this.ghostBuffers.set(context,cache);}
    let buffer=ghost?cache?.get(key):undefined;
    if(!buffer){buffer=this.makeBuffer(context,cue,surface);if(ghost)cache?.set(key,buffer);}
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain(), panner = context.createPanner();
    source.buffer = buffer; filter.type = 'lowpass';
    panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse';
    panner.refDistance = 1.5; panner.maxDistance = 24; panner.rolloffFactor = 0.7;
    const voice: Voice = { source, gain, filter, panner,
      position: new THREE.Vector3(cue.position.x, cue.position.y ?? 0.2, cue.position.z),
      intensity };
    panner.setPosition(voice.position.x, voice.position.y, voice.position.z);
    source.connect(filter); filter.connect(gain); gain.connect(panner); panner.connect(bus.output);
    this.voices.add(voice); this.syncVoice(voice, context);
    source.onended = () => this.endVoice(voice, false);
    source.start();
    if(!ghost)emitCaption();
    return true;
  }

  private makeBuffer(context:BaseAudioContext,cue:SpatialCue,surface:FootstepSurface){
    if(cue.type==='landing'){
      const raw=atob(impactPCM.slice(impactPCM.indexOf(',')+1));
      const impact=context.createBuffer(1,raw.length,12000);
      const channel=impact.getChannelData(0);
      for(let i=0;i<raw.length;i++)channel[i]=(raw.charCodeAt(i)-128)/128;
      return impact;
    }
    const stepFrequency = { tile: 150, carpet: 80, wood: 110, concrete: 125, metal: 310 }[surface];
    const duration = cue.type==='typekey'?.065:cue.type==='margin'?.52:cue.type==='traySlide'?.65:cue.type === 'applause' ? 1.8 : cue.type === 'ring' ? 1.2 : ['whisper','laugh','cloth'].includes(cue.type) ? .85 : cue.type === 'knock' ? (cue.singleKnock ? .105 : .34) : cue.type === 'door' ? .28 : surface === 'carpet' ? .12 : .17;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      this.noiseState ^= this.noiseState << 13; this.noiseState ^= this.noiseState >>> 17; this.noiseState ^= this.noiseState << 5;
      const noise = (this.noiseState >>> 0) / 4294967296 * 2 - 1, t = i / context.sampleRate;
      if(cue.type==='typekey'){
        data[i]=(noise*.58+Math.sin(2*Math.PI*1250*t)*.35)*Math.exp(-t*83);continue;
      }
      if(cue.type==='margin'){
        data[i]=(.52*Math.sin(2*Math.PI*1350*t)+.23*Math.sin(2*Math.PI*2560*t))*Math.exp(-t*8.5);continue;
      }
      if(cue.type==='traySlide'){
        data[i]=(noise*.45+Math.sin(2*Math.PI*(320-100*t)*t)*.18)*Math.sin(Math.PI*i/data.length)**2;continue;
      }
      if (cue.type === 'applause') {
        const phase = t % .24;
        const envelope = Math.exp(-phase * 34) * Math.min(1, (duration - t) * 4);
        data[i] = noise * envelope * .8;
        continue;
      }
      if (cue.type === 'ring') {
        const pulse = t % .3;
        const envelope = pulse < .22 ? Math.sin(Math.PI * pulse / .22) ** 2 : 0;
        data[i] = (Math.sin(2 * Math.PI * 660 * t) + Math.sin(2 * Math.PI * 880 * t)) * .3 * envelope;
        continue;
      }
      const phase = cue.type === 'knock' && !cue.singleKnock ? t % 0.105 : t;
      const envelope = Math.exp(-phase * (cue.type === 'knock' ? 52 : cue.type === 'door' ? 19 : surface === 'carpet' ? 42 : 28));
      const frequency = cue.type === 'knock' ? 145 : cue.type === 'door' ? surface === 'metal' ? 430 - t * 600 : 160 - t * 240 : stepFrequency;
      if(cue.type==='whisper'||cue.type==='cloth'||cue.type==='laugh'){
        const env=Math.sin(Math.PI*i/data.length)**1.6;
        if(cue.type==='laugh'){
          // Eerie Indonesian Kuntilanak breathy vocal-formant giggle ("hi..hi..hi..") with pitch fall
          const syllable=t%0.175;
          const syllEnv=syllable<0.12?Math.sin(Math.PI*syllable/0.12)**1.4:0.08*Math.exp(-(syllable-0.12)*22);
          const f0=420-t*95+Math.sin(t*28)*18;
          const vocal=(
            Math.sin(2*Math.PI*f0*t)*.36+
            Math.sin(2*Math.PI*(f0*2.15)*t)*.24+
            Math.sin(2*Math.PI*(f0*3.6)*t)*.14+
            noise*.28
          );
          data[i]=vocal*syllEnv*env*.72;
        }else if(cue.type==='cloth'){
          // Dry coarse shroud fabric scraping against floor/air
          const drag=0.65+0.35*Math.sin(t*31);
          data[i]=(noise*.48+Math.sin(2*Math.PI*115*t)*.09)*drag*env;
        }else{
          // Breathy cold whisper with sibilant shimmer
          const pulse=0.55+0.45*Math.sin(t*14+Math.sin(t*5));
          data[i]=noise*pulse*env*.42;
        }
        continue;
      }
      data[i] = (Math.sin(2 * Math.PI * frequency * phase) * .65 + noise * .25) * envelope * (surface === 'carpet' && cue.type === 'footstep' ? .65 : 1);
    }
    return buffer;
  }

  setPaused(paused: boolean): void { this.paused = paused; if (paused) this.stopAll(); }
  setMuted(muted: boolean): void { this.muted = muted; if (muted) this.stopAll(); }
  stopAll(): void { [...this.voices].forEach((voice) => this.endVoice(voice)); }
  getActiveVoiceCount(): number { return this.voices.size; }

  private syncListener(context: AudioContext): void {
    const listener = context.listener;
    if (listener.positionX) {
      listener.positionX.value = this.listener.x; listener.positionY.value = this.listener.y; listener.positionZ.value = this.listener.z;
      listener.forwardX.value = this.forward.x; listener.forwardY.value = this.forward.y; listener.forwardZ.value = this.forward.z;
      listener.upX.value = 0; listener.upY.value = 1; listener.upZ.value = 0;
    } else { listener.setPosition(this.listener.x, this.listener.y, this.listener.z); listener.setOrientation(this.forward.x, this.forward.y, this.forward.z, 0, 1, 0); }
  }
  private syncVoice(voice: Voice, context: AudioContext): void {
    const acoustics = this.sampleAcoustics(voice.position);
    voice.filter.frequency.setTargetAtTime(acoustics.cutoff, context.currentTime, 0.035);
    voice.gain.gain.setTargetAtTime(this.muted || this.paused ? 0 : voice.intensity * acoustics.gain * 0.36, context.currentTime, 0.025);
  }
  private endVoice(voice: Voice, stop = true): void {
    if (!this.voices.delete(voice)) return;
    if (stop) { try { voice.source.stop(); } catch { /* Already ended. */ } }
    voice.source.disconnect(); voice.filter.disconnect(); voice.gain.disconnect(); voice.panner.disconnect();
  }
}
