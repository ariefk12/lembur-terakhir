import { gameStorage } from './game-storage';
import type { GraphicsQuality } from './types';

export const PERFORMANCE_AUTO_STORAGE_KEY = 'lembur_terakhir_adaptive_resolution_v14';
export interface PerformanceDiagnostics {
  quality: GraphicsQuality;
  automatic: boolean;
  fps: number | null;
  pixelRatio: number;
  basePixelRatio: number;
  level: number;
  reason: 'warming' | 'stable' | 'saving' | 'recovering' | 'manual';
}
const FACTORS = [1, .85, .70, .55] as const;
const BATTERY_FRAME_MS = 1000 / 30;
const cap = (quality: GraphicsQuality) => quality === 'low' ? 1 : quality === 'high' ? 2 : 1.5;
const safeDpr = (value: number) => Number.isFinite(value) && value > 0 ? Math.max(.5, Math.min(4, value)) : 1;

/** Controls adaptive resolution and the optional frame cap independently of the graphics preset. */
export class AdaptivePerformance {
  private quality: GraphicsQuality;
  private automatic: boolean;
  private dpr: number;
  private level = 0;
  private samples: number[] = [];
  private sampleSeconds = 0;
  private elapsed = 0;
  private sinceChange = 8;
  private lowSeconds = 0;
  private highSeconds = 0;
  private fps: number | null = null;
  private reason: PerformanceDiagnostics['reason'] = 'warming';
  private batterySaver = false;
  private lastDrawMs: number | null = null;
  private nextDrawMs = 0;
  private readingStartMs = 0;
  private renderedFrames = 0;
  private renderedFps: number | null = null;

  constructor(options: { quality: GraphicsQuality; devicePixelRatio: number; automatic?: boolean }) {
    this.quality = options.quality;
    this.dpr = safeDpr(options.devicePixelRatio);
    this.automatic = options.automatic !== false;
    if (!this.automatic) this.reason = 'manual';
  }
  getPixelRatio(): number { return Math.round(Math.min(this.dpr, cap(this.quality)) * FACTORS[this.level] * 1000) / 1000; }
  getDiagnostics(): PerformanceDiagnostics {
    const fps = this.batterySaver ? this.renderedFps : this.fps;
    return { quality: this.quality, automatic: this.automatic, fps: fps === null ? null : Math.round(fps), pixelRatio: this.getPixelRatio(), basePixelRatio: Math.min(this.dpr, cap(this.quality)), level: this.level, reason: this.reason };
  }

  setBatterySaver(enabled: boolean): void {
    if (this.batterySaver === enabled) return;
    this.batterySaver = enabled;
    this.lastDrawMs = null;
    this.renderedFps = null;
  }

  /** Gate only the GPU draw. Physics, input, audio and the session clock keep every animation tick. */
  shouldRenderFrame(nowMs: number, force = false): boolean {
    if (!this.batterySaver || !Number.isFinite(nowMs)) return true;
    if (this.lastDrawMs === null || nowMs < this.lastDrawMs || nowMs - this.lastDrawMs > 1000) {
      this.readingStartMs = nowMs;
      this.renderedFrames = 0;
      this.renderedFps = null;
      this.nextDrawMs = nowMs + BATTERY_FRAME_MS;
    } else {
      // Tolerate fractional RAF timestamps and carry the phase across 60/90/120/144 Hz displays.
      const overdueMs = nowMs + 0.1 - this.nextDrawMs;
      if (overdueMs < 0 && !force) return false;
      if (overdueMs >= 0) this.nextDrawMs += (1 + Math.floor(overdueMs / BATTERY_FRAME_MS)) * BATTERY_FRAME_MS;
      this.renderedFrames++;
      const windowMs = nowMs - this.readingStartMs;
      if (windowMs >= 1000) {
        this.renderedFps = this.renderedFrames * 1000 / windowMs;
        this.readingStartMs = nowMs;
        this.renderedFrames = 0;
      }
    }
    this.lastDrawMs = nowMs;
    return true;
  }
  resetSamples(): void {
    this.samples = []; this.sampleSeconds = 0; this.elapsed = 0;
    this.sinceChange = 8; this.lowSeconds = 0; this.highSeconds = 0; this.fps = null;
    this.reason = this.automatic ? 'warming' : 'manual';
  }
  setQuality(quality: GraphicsQuality, devicePixelRatio?: number): number {
    this.quality = quality; if (devicePixelRatio !== undefined) this.dpr = safeDpr(devicePixelRatio);
    this.level = 0; this.resetSamples(); return this.getPixelRatio();
  }
  setDevicePixelRatio(value: number): number { this.dpr = safeDpr(value); this.resetSamples(); return this.getPixelRatio(); }
  setAutomatic(enabled: boolean): number {
    this.automatic = enabled; if (!enabled) this.level = 0;
    this.resetSamples(); return this.getPixelRatio();
  }
  /** Feed unclamped render-frame seconds, and false whenever paused, hidden or transitioning. */
  sample(frameDeltaSec: number, active = true): number | null {
    if (!active) { this.lowSeconds = 0; this.highSeconds = 0; this.samples = []; this.sampleSeconds = 0; return null; }
    if (!Number.isFinite(frameDeltaSec) || frameDeltaSec <= 0 || frameDeltaSec > 1) return null;
    this.samples.push(frameDeltaSec); this.sampleSeconds += frameDeltaSec;
    while (this.sampleSeconds - this.samples[0] >= 3 && this.samples.length > 1) this.sampleSeconds -= this.samples.shift()!;
    this.elapsed += frameDeltaSec; this.sinceChange += frameDeltaSec;
    if (this.sampleSeconds < 2 || this.samples.length < 8) return null;
    this.fps = this.samples.length / this.sampleSeconds;
    if (!this.automatic) { this.reason = 'manual'; return null; }
    if (this.elapsed < 5) { this.reason = 'warming'; return null; }
    if (this.fps < 30) { this.lowSeconds += frameDeltaSec; this.highSeconds = 0; }
    else if (this.fps > 53) { this.highSeconds += frameDeltaSec; this.lowSeconds = 0; }
    else { this.lowSeconds = 0; this.highSeconds = 0; }
    const down = this.lowSeconds >= 4 && this.level < FACTORS.length - 1;
    const up = this.highSeconds >= 12 && this.level > 0;
    if (this.sinceChange >= 8 && (down || up)) {
      this.level += down ? 1 : -1; this.reason = down ? 'saving' : 'recovering';
      this.sinceChange = 0; this.lowSeconds = 0; this.highSeconds = 0;
      return this.getPixelRatio();
    }
    this.reason = 'stable'; return null;
  }
}

export function readAdaptivePreference(storage?: Pick<Storage, 'getItem'>): boolean {
  try { const target = storage ?? gameStorage; return target?.getItem(PERFORMANCE_AUTO_STORAGE_KEY) !== '0'; } catch { return true; }
}
export function saveAdaptivePreference(enabled: boolean, storage?: Pick<Storage, 'setItem'>): void {
  try { const target = storage ?? gameStorage; target?.setItem(PERFORMANCE_AUTO_STORAGE_KEY, enabled ? '1' : '0'); } catch { /* Preference storage may be unavailable. */ }
}
