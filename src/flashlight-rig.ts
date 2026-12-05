import * as THREE from 'three';

/**
 * Shared hand-held flashlight feel for every chapter.
 *
 * The rig only changes how the *light* is aimed and how bright it is. Gameplay
 * code that needs the true view direction (beam checks, photo framing) keeps
 * using the camera itself, so the sway never changes what the player can solve.
 */
class FlashlightRig {
  /** Camera-local rotation lag (radians) that eases toward zero. */
  private lagYaw = 0;
  private lagPitch = 0;
  private velYaw = 0;
  private velPitch = 0;
  private lastYaw: number | null = null;
  private lastPitch: number | null = null;
  private bobPhase = 0;
  private bobAmount = 0;
  private instability = 0;
  private flickerTime = 0;
  private flickerHold = 0;
  private dropout = 0;
  private seed = 0x2f6e2b1;
  private reduced = false;
  /** Multiplier the chapter flashlights apply on top of their own intensity. */
  intensityScale = 1;
  private readonly local = new THREE.Vector3();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly quat = new THREE.Quaternion();
  private readonly cameraQuat = new THREE.Quaternion();
  private readonly hand = new THREE.Vector3(0.16, -0.14, -0.05);

  private random(): number {
    this.seed ^= this.seed << 13; this.seed ^= this.seed >>> 17; this.seed ^= this.seed << 5;
    return (this.seed >>> 0) / 4294967296;
  }

  setReducedEffects(reduced: boolean): void {
    this.reduced = reduced;
    if (reduced) { this.lagYaw = this.lagPitch = this.velYaw = this.velPitch = 0; this.intensityScale = 1; }
  }

  /** 0 = steady, 1 = an anomaly is right next to the player. */
  setInstability(level: number): void {
    this.instability = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
  }

  getInstability(): number { return this.instability; }

  /** Feed the look angles and walking state once per frame (from the controls). */
  update(dt: number, yaw: number, pitch: number, moving: boolean, sprinting: boolean, bobPhase: number): void {
    const step = Math.min(0.1, Math.max(0, dt));
    if (this.reduced || step <= 0) {
      this.lastYaw = yaw; this.lastPitch = pitch;
      this.intensityScale = 1; return;
    }
    if (this.lastYaw === null || this.lastPitch === null) { this.lastYaw = yaw; this.lastPitch = pitch; }
    let dYaw = yaw - this.lastYaw;
    dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
    const dPitch = pitch - this.lastPitch;
    this.lastYaw = yaw; this.lastPitch = pitch;
    // Large jumps are teleports or quick turns: reset instead of whipping the beam.
    if (Math.abs(dYaw) > 0.6 || Math.abs(dPitch) > 0.6) { this.lagYaw = this.lagPitch = this.velYaw = this.velPitch = 0; }
    else {
      // The hand trails the head a little, then springs back (critically damped-ish).
      this.lagYaw -= dYaw * 0.55;
      this.lagPitch -= dPitch * 0.55;
    }
    const k = 70, c = 15;
    this.velYaw += (-k * this.lagYaw - c * this.velYaw) * step;
    this.velPitch += (-k * this.lagPitch - c * this.velPitch) * step;
    this.lagYaw = THREE.MathUtils.clamp(this.lagYaw + this.velYaw * step, -0.09, 0.09);
    this.lagPitch = THREE.MathUtils.clamp(this.lagPitch + this.velPitch * step, -0.07, 0.07);
    this.bobPhase = bobPhase;
    this.bobAmount = THREE.MathUtils.lerp(this.bobAmount, moving ? (sprinting ? 1 : 0.6) : 0, 1 - Math.exp(-step * 6));

    // Natural flicker: a weak battery contact that worsens when something is near.
    this.flickerTime += step;
    let scale = 1;
    if (this.instability > 0.02) {
      this.flickerHold -= step;
      if (this.flickerHold <= 0) {
        const roll = this.random();
        this.flickerHold = 0.04 + this.random() * (0.3 - this.instability * 0.22);
        this.dropout = roll < this.instability * 0.42 ? 0.1 + this.random() * 0.45 : roll < this.instability * 0.8 ? 0.72 + this.random() * 0.18 : 1;
      }
      const hum = 1 - this.instability * 0.12 * (0.5 + 0.5 * Math.sin(this.flickerTime * 37.0));
      scale = this.dropout * hum;
    } else {
      this.dropout = 1; this.flickerHold = 0;
    }
    this.intensityScale = THREE.MathUtils.lerp(this.intensityScale, scale, 1 - Math.exp(-step * 38));
  }

  /** World-space origin and direction for a flashlight held in the right hand. */
  aim(camera: THREE.Camera, outPosition: THREE.Vector3, outDirection: THREE.Vector3): void {
    camera.updateMatrixWorld();
    const bob = this.reduced ? 0 : this.bobAmount;
    const swayX = Math.sin(this.bobPhase * 0.5) * 0.012 * bob;
    const swayY = Math.abs(Math.sin(this.bobPhase * 0.5)) * 0.01 * bob;
    this.local.set(this.hand.x + swayX, this.hand.y - swayY, this.hand.z);
    outPosition.copy(this.local).applyMatrix4(camera.matrixWorld);
    this.euler.set(this.lagPitch + swayY * 0.9, this.lagYaw - swayX * 0.8 + 0.012, 0, 'YXZ');
    this.quat.setFromEuler(this.euler).premultiply(camera.getWorldQuaternion(this.cameraQuat));
    outDirection.set(0, 0, -1).applyQuaternion(this.quat).normalize();
  }
}

export const flashlightRig = new FlashlightRig();

let cookie: THREE.Texture | null = null;
/**
 * Procedural phone-LED beam pattern (hot core, soft reflector ring, faint lens
 * rings). Three.js only applies SpotLight.map when the light casts shadows, so
 * the chapters assign it on Ultra quality.
 */
export function getFlashlightCookie(): THREE.Texture | null {
  if (cookie) return cookie;
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  let seed = 0x51ed27;
  const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const speckle = new Float32Array(64);
  for (let i = 0; i < speckle.length; i++) speckle[i] = rand();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1, dy = (y + 0.5) / size * 2 - 1;
      const r = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const core = Math.exp(-((r / 0.3) ** 2)) * 0.9;
      const ring = Math.exp(-(((r - 0.58) / 0.09) ** 2)) * 0.32;
      const lensRings = 0.06 * Math.sin(r * 62) * Math.exp(-r * 2.2);
      const body = (1 - smoothstep(0.62, 0.98, r)) * 0.42;
      const flaw = 1 - 0.07 * speckle[Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 63)] * smoothstep(0.35, 0.8, r);
      const v = Math.max(0, Math.min(1, (core + ring + body + lensRings) * flaw));
      const i = (y * size + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.round(v * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.name = 'LemburFlashlightCookie';
  cookie = texture;
  return cookie;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
