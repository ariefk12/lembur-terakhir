import * as THREE from 'three';
import { GraphicsQuality } from './types';
import { flashlightRig } from './flashlight-rig';
import { RenderBatcher } from './render-batcher';

export interface VisualMoodState {
  sanityStress: number;
  uvActive: number;
  fearPulse: number;
  blackout: number;
  reducedEffects?: boolean;
  /** 0..1 dread level (nearby anomaly, chase, low sanity). Drives lens and grain. */
  tension?: number;
}

/** Player-facing cinematic toggles. All of them are skipped on Low quality. */
export interface PostFxPrefs { bloom: boolean; filmGrain: boolean; lensEffects: boolean }
export const DEFAULT_POST_FX: Readonly<PostFxPrefs> = { bloom: true, filmGrain: true, lensEffects: true };

export type ChapterGrade = 'home' | 'office' | 'bus' | 'terminal' | 'hotel' | 'baggage' | 'finale';

export interface FlashlightFxState {
  mode: 'normal' | 'uv' | 'off';
  /** Flashlight colour used for the beam haze (defaults to a warm white LED). */
  color?: number;
}

interface GradePreset {
  exposure: number; contrast: number; saturation: number;
  shadowTint: [number, number, number]; highlightTint: [number, number, number];
  /** Scales ambient/hemisphere light while drawing, so lamps and the flashlight carve the dark. */
  ambientScale: number;
  haze: number; mist: number; lightning: boolean;
}

const GRADES: Record<ChapterGrade, GradePreset> = {
  home:     { exposure: 0.96, contrast: 1.16, saturation: 0.84, shadowTint: [0.86, 0.99, 1.07], highlightTint: [1.07, 1.0, 0.88], ambientScale: 0.72, haze: 0.9, mist: 0.32, lightning: true },
  office:   { exposure: 1.0, contrast: 1.13, saturation: 0.88, shadowTint: [0.88, 1.0, 1.06], highlightTint: [1.05, 1.0, 0.9], ambientScale: 0.62, haze: 0.85, mist: 0.24, lightning: true },
  bus:      { exposure: 1.0, contrast: 1.1, saturation: 0.9, shadowTint: [0.88, 0.98, 1.05], highlightTint: [1.08, 0.99, 0.84], ambientScale: 0.82, haze: 0.75, mist: 0.12, lightning: true },
  terminal: { exposure: 0.98, contrast: 1.12, saturation: 0.86, shadowTint: [0.86, 1.0, 1.08], highlightTint: [1.06, 1.0, 0.88], ambientScale: 0.78, haze: 1.0, mist: 0.42, lightning: true },
  hotel:    { exposure: 1.0, contrast: 1.1, saturation: 0.9, shadowTint: [0.9, 0.99, 1.04], highlightTint: [1.07, 1.0, 0.86], ambientScale: 0.82, haze: 0.8, mist: 0.2, lightning: true },
  baggage:  { exposure: 0.97, contrast: 1.12, saturation: 0.86, shadowTint: [0.88, 1.0, 1.05], highlightTint: [1.06, 0.99, 0.87], ambientScale: 0.78, haze: 1.1, mist: 0.28, lightning: false },
  finale:   { exposure: 1.02, contrast: 1.04, saturation: 1.0, shadowTint: [0.97, 0.99, 1.02], highlightTint: [1.04, 1.0, 0.94], ambientScale: 1, haze: 0.3, mist: 0.16, lightning: false },
};

/** Phones and tablets: keep Standard quality inside a mobile GPU budget. */
export const isCoarseDevice = (): boolean => {
  try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints ?? 0) > 0; }
  catch { return false; }
};

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

const FULLSCREEN_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Brightness-thresholded 4-tap downsample: the first bloom level. */
const BRIGHT_FRAGMENT = `
  uniform sampler2D tInput;
  uniform vec2 uSourceTexel;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;
  void main() {
    vec2 o = uSourceTexel * 0.5;
    vec3 c = texture2D(tInput, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tInput, vUv + vec2(o.x, -o.y)).rgb
           + texture2D(tInput, vUv + vec2(-o.x, o.y)).rgb + texture2D(tInput, vUv + vec2(o.x, o.y)).rgb;
    c *= 0.25;
    float br = max(c.r, max(c.g, c.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    float contribution = max(soft, br - uThreshold) / max(br, 1e-4);
    // Clamp fireflies so a single hot pixel never blooms into a flash.
    gl_FragColor = vec4(min(c * contribution, vec3(6.0)), 1.0);
  }
`;

/** 9-tap gaussian using linear sampling (5 fetches). */
const BLUR_FRAGMENT = `
  uniform sampler2D tInput;
  uniform vec2 uDirection;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(tInput, vUv).rgb * 0.2270270270;
    sum += (texture2D(tInput, vUv + uDirection * 1.3846153846).rgb + texture2D(tInput, vUv - uDirection * 1.3846153846).rgb) * 0.3162162162;
    sum += (texture2D(tInput, vUv + uDirection * 3.2307692308).rgb + texture2D(tInput, vUv - uDirection * 3.2307692308).rgb) * 0.0702702703;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COPY_FRAGMENT = `
  uniform sampler2D tInput;
  uniform vec2 uSourceTexel;
  varying vec2 vUv;
  void main() {
    vec2 o = uSourceTexel * 0.5;
    vec3 c = texture2D(tInput, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tInput, vUv + vec2(o.x, -o.y)).rgb
           + texture2D(tInput, vUv + vec2(-o.x, o.y)).rgb + texture2D(tInput, vUv + vec2(o.x, o.y)).rgb;
    gl_FragColor = vec4(c * 0.25, 1.0);
  }
`;

const COMPOSITE_FRAGMENT = `
  uniform sampler2D tScene;
  uniform sampler2D tDepth;
  uniform sampler2D tBloom;
  uniform sampler2D tBloom2;
  uniform vec2 texelSize;
  uniform float time;
  uniform float uBloomStrength;
  uniform float uBloom2Strength;
  uniform float uSanityStress;
  uniform float uUvTint;
  uniform float uFearPulse;
  uniform float uBlackout;
  uniform float uTension;
  uniform float uLens;
  uniform float uGrain;
  uniform float uExposure;
  uniform float uContrast;
  uniform float uSaturation;
  uniform vec3 uShadowTint;
  uniform vec3 uHighlightTint;
  uniform float uLightning;
  uniform float uDepthFx;
  uniform mat4 uInvProj;
  uniform mat4 uCamWorld;
  uniform vec3 uCamPos;
  uniform float uMist;
  uniform vec3 uMistColor;
  uniform float uFloorY;
  uniform float uFlashOn;
  uniform vec3 uFlashPos;
  uniform vec3 uFlashDir;
  uniform vec3 uFlashColor;
  uniform float uFlashCosOuter;
  uniform float uFlashCosInner;
  uniform float uFlashRange;
  uniform float uFlashHaze;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Single-scattering through the flashlight cone, integrated up to the first surface.
  float flashlightBeam(vec3 rayOrigin, vec3 rayDir, float rayLength) {
    float len = min(rayLength, uFlashRange);
    float stepLen = len / float(HAZE_STEPS);
    // Interleaved gradient noise: an even dither that reads as smooth haze, not sparkle.
    vec2 ignPos = gl_FragCoord.xy + 5.588238 * float(int(fract(time * 0.5) * 8.0));
    float jitter = fract(52.9829189 * fract(dot(ignPos, vec2(0.06711056, 0.00583715))));
    float acc = 0.0;
    for (int i = 0; i < HAZE_STEPS; i++) {
      float t = (float(i) + jitter) * stepLen;
      vec3 p = rayOrigin + rayDir * t;
      vec3 l = p - uFlashPos;
      float d = max(length(l), 1e-3);
      float cone = smoothstep(uFlashCosOuter, uFlashCosInner, dot(l / d, uFlashDir));
      float atten = 1.0 / (1.0 + d * d * 0.11) * (1.0 - smoothstep(uFlashRange * 0.55, uFlashRange, d));
      // Slow drifting density so the beam reads as air, not a cone of glass.
      float swirl = 0.62 + 0.38 * sin(p.x * 1.7 + time * 0.35) * sin(p.y * 2.3 - time * 0.27) * sin(p.z * 1.4 + time * 0.21);
      acc += cone * atten * swirl;
    }
    return acc * stepLen;
  }

  void main() {
    vec2 edge = (vUv - 0.5) * 2.0;
    float distSq = dot(edge, edge);
    float edgeMask = smoothstep(0.32, 1.35, distSq);
    float lensStress = uTension * uLens;

    // Peripheral chromatic edge on sanity stress and rising dread; the centre stays sharp.
    vec2 caShift = edge * texelSize * ((2.2 * uSanityStress + 3.0 * lensStress) * edgeMask);
    vec3 baseColor = texture2D(tScene, vUv).rgb;
    float rEdge = texture2D(tScene, clamp(vUv + caShift, 0.0, 1.0)).r;
    float bEdge = texture2D(tScene, clamp(vUv - caShift, 0.0, 1.0)).b;
    float caMix = smoothstep(0.0, 0.05, uSanityStress + lensStress) * edgeMask * 0.85;
    vec3 color = mix(baseColor, vec3(rEdge, baseColor.g, bEdge), caMix);

    if (uDepthFx > 0.5) {
      float depth = texture2D(tDepth, vUv).x;
      vec4 ndc = vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
      vec4 viewPos = uInvProj * ndc;
      viewPos.xyz /= viewPos.w;
      vec3 worldPos = (uCamWorld * vec4(viewPos.xyz, 1.0)).xyz;
      bool sky = depth >= 0.99999;
      vec3 toPixel = worldPos - uCamPos;
      float dist = sky ? 60.0 : length(toPixel);
      vec3 rayDir = toPixel / max(length(toPixel), 1e-4);

      // Layered ground mist that pools near the floor and drifts very slowly.
      float height = max(0.0, worldPos.y - uFloorY);
      float drift = 0.62 + 0.38 * sin(worldPos.x * 0.43 + time * 0.06) * sin(worldPos.z * 0.37 - time * 0.045);
      float mist = uMist * exp(-height * 1.3) * drift * (1.0 - exp(-dist * 0.08));
      color = mix(color, uMistColor, clamp(mist, 0.0, 0.55));

      if (uFlashOn > 0.001) {
        // Open sky has no surface to stop the beam: keep it short so it never fills the frame.
        float beam = flashlightBeam(uCamPos, rayDir, sky ? min(uFlashRange, 7.0) : dist);
        color += uFlashColor * beam * uFlashHaze * uFlashOn;
      }
    }

    color += texture2D(tBloom, vUv).rgb * uBloomStrength + texture2D(tBloom2, vUv).rgb * uBloom2Strength;

    // Soft, distant lightning: a cool lift that is strongest near the top of the frame.
    color *= 1.0 + uLightning * vec3(0.62, 0.74, 0.98) * (0.45 + 0.55 * vUv.y);

    color *= uExposure;
    float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
    // Split-tone: cold fluorescent shadows, sodium/amber highlights.
    color *= mix(uShadowTint, uHighlightTint, smoothstep(0.04, 0.75, luminance));
    color = mix(vec3(luminance), color, uSaturation * (1.0 - 0.22 * uTension));

    // Desaturated cold dread tint on sanity stress (never jarring).
    color = mix(color, vec3(luminance) * vec3(0.86, 0.95, 1.06),
                uSanityStress * (0.18 + 0.22 * edgeMask));

    // Cool blacklight UV violet/cyan phosphor boost on highlights when UV is active.
    float hiMask = smoothstep(0.26, 0.92, luminance);
    vec3 halo = texture2D(tBloom, vUv).rgb;
    vec3 uvColor = color * vec3(0.95, 0.93, 1.14)
                 + halo * (0.28 * uUvTint) * vec3(0.55, 0.82, 1.25)
                 + vec3(0.04, 0.015, 0.085) * (hiMask * uUvTint);
    color = mix(color, uvColor, uUvTint);

    // Deepen shadow contrast during breaker blackout while keeping flashlight pools legible.
    float shadowCurve = mix(0.68, 1.04, smoothstep(0.0, 0.28, luminance));
    color = mix(color, color * shadowCurve, uBlackout);

    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>

    // Filmic contrast in display space: deeper blacks, protected highlights.
    vec3 display = clamp(gl_FragColor.rgb, 0.0, 1.0);
    vec3 sCurve = display * display * (3.0 - 2.0 * display);
    gl_FragColor.rgb = mix(display, sCurve, clamp(uContrast - 1.0, 0.0, 0.6) * 1.6);

    float vignetteBase = smoothstep(0.34, 1.55, distSq);
    float breathe = 0.5 + 0.5 * sin(time * (1.4 + 1.6 * uTension));
    float tensionVig = lensStress * (0.16 + 0.06 * breathe) * smoothstep(0.18, 1.4, distSq);
    float blackoutVig = uBlackout * 0.28 * smoothstep(0.22, 1.45, distSq);
    float stressVig = uSanityStress * 0.14 * edgeMask;
    gl_FragColor.rgb *= 1.0 - clamp(vignetteBase * (0.2 + 0.1 * uLens) + blackoutVig + stressVig + tensionVig, 0.0, 0.7);

    // Gentle pulsing crimson edge vignette when danger / Sidak spikes.
    float pulseWave = 0.68 + 0.32 * sin(time * 4.2);
    float fearEdge = smoothstep(0.45, 1.55, distSq) * uFearPulse * pulseWave;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.52, 0.04, 0.08), clamp(fearEdge * 0.55, 0.0, 0.55));

    // Luminance-aware film grain (stronger in the dark, like a high-ISO phone sensor) plus dither.
    float lumaOut = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
    float grain = hash12(gl_FragCoord.xy + fract(time * 23.0) * vec2(113.0, 71.0)) - 0.5;
    float grainAmount = uGrain * (0.016 + 0.022 * uTension) * (1.0 - 0.6 * lumaOut);
    float dither = (hash12(gl_FragCoord.xy * 1.37) - 0.5) / 255.0;
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + grain * grainAmount + dither, 0.0, 1.0);
  }
`;

const DUST_VERTEX = `
  attribute float aSeed;
  uniform vec3 uCamPos;
  uniform float uBox;
  uniform float time;
  uniform vec3 uFlashPos;
  uniform vec3 uFlashDir;
  uniform float uCosOuter;
  uniform float uCosInner;
  uniform float uRange;
  uniform float uFlashOn;
  uniform float uScale;
  uniform float uAmbient;
  varying float vAlpha;
  void main() {
    vec3 drift = vec3(sin(time * 0.11 + aSeed * 6.0), sin(time * 0.07 + aSeed * 9.0) * 0.6 - 0.035 * time, cos(time * 0.09 + aSeed * 4.0)) * 0.35;
    vec3 p = position * uBox + drift;
    p = uCamPos + (mod(p - uCamPos + 0.5 * uBox, uBox) - 0.5 * uBox);
    vec3 l = p - uFlashPos;
    float d = max(length(l), 1e-3);
    float cone = smoothstep(uCosOuter, uCosInner, dot(l / d, uFlashDir));
    float atten = 1.0 - smoothstep(uRange * 0.3, uRange * 0.62, d);
    float twinkle = 0.55 + 0.45 * sin(time * (1.3 + aSeed * 2.0) + aSeed * 40.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vAlpha = (uFlashOn * cone * atten + uAmbient) * twinkle * smoothstep(0.3, 0.9, -mv.z);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uScale * (0.55 + aSeed) / max(-mv.z, 0.05), 1.0, 5.0);
  }
`;

const DUST_FRAGMENT = `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.25, 0.0, dot(c, c)) * vAlpha;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

interface SceneCache {
  checkedFrame: number;
  /** Objects chosen by the last distance-cull evaluation, re-applied until the next one. */
  culled: THREE.Object3D[];
  cullFrame: number;
  ambients: THREE.Light[];
  small: THREE.Object3D[];
  /** World-space bounding radius per entry in `small`, measured at refresh time. */
  radii: number[];
}

/**
 * Cinematic renderer shared by every chapter.
 * Low renders straight to the canvas (unchanged budget for phones). Medium and
 * High render an HDR scene buffer with depth, then: two-level bloom, depth-aware
 * ground mist, volumetric flashlight haze, chapter grading and film finish.
 */
export class OfficeVisuals {
  private target: THREE.WebGLRenderTarget | null = null;
  private bloomA: THREE.WebGLRenderTarget | null = null;
  private bloomB: THREE.WebGLRenderTarget | null = null;
  private bloomC: THREE.WebGLRenderTarget | null = null;
  private bloomD: THREE.WebGLRenderTarget | null = null;
  private quality: GraphicsQuality = 'low';
  private prefs: PostFxPrefs = { ...DEFAULT_POST_FX };
  private grade: ChapterGrade = 'office';
  private size = new THREE.Vector2();
  private screen = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private targetMood: Required<VisualMoodState> = {
    sanityStress: 0, uvActive: 0, fearPulse: 0, blackout: 0, reducedEffects: false, tension: 0,
  };
  private currentMood = { sanityStress: 0, uvActive: 0, fearPulse: 0, blackout: 0, tension: 0 };
  private lastElapsed: number | null = null;
  private flashlight: FlashlightFxState = { mode: 'off' };
  private lightning = 0;
  private lightningTimer = 26;
  private lightningPulses: number[] = [];
  private lightningListener: ((strength: number) => void) | null = null;
  private frame = 0;
  private caches = new WeakMap<THREE.Object3D, SceneCache>();
  private sortOrigin = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private flashPos = new THREE.Vector3();
  private flashDir = new THREE.Vector3();
  private dust: THREE.Points;
  private dustMaterial: THREE.ShaderMaterial;
  private stats = { culled: 0, lightsHidden: 0 };
  /** Rolling CPU timings (ms) of the render phases, for diagnostics and the benchmark. */
  private timings = { prepare: 0, scene: 0, post: 0, cache: 0, matrices: 0, traverse: 0, lights: 0, cull: 0, batch: 0 };
  private visibleLights: THREE.PointLight[] = [];
  private culledNow: THREE.Object3D[] = [];
  private lastCullCamera: THREE.Camera | null = null;
  private batchCandidates: THREE.Mesh[] = [];
  private batcher = new RenderBatcher();
  private envTexture: THREE.Texture | null = null;
  private envScenes = new WeakSet<THREE.Scene>();

  private brightMaterial = new THREE.ShaderMaterial({
    name: 'LemburBloomBright', depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tInput: { value: null }, uSourceTexel: { value: new THREE.Vector2(1, 1) }, uThreshold: { value: 0.86 }, uKnee: { value: 0.45 } },
    vertexShader: FULLSCREEN_VERTEX, fragmentShader: BRIGHT_FRAGMENT,
  });
  private blurMaterial = new THREE.ShaderMaterial({
    name: 'LemburBloomBlur', depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tInput: { value: null }, uDirection: { value: new THREE.Vector2(1, 0) } },
    vertexShader: FULLSCREEN_VERTEX, fragmentShader: BLUR_FRAGMENT,
  });
  private copyMaterial = new THREE.ShaderMaterial({
    name: 'LemburBloomCopy', depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tInput: { value: null }, uSourceTexel: { value: new THREE.Vector2(1, 1) } },
    vertexShader: FULLSCREEN_VERTEX, fragmentShader: COPY_FRAGMENT,
  });
  private material = new THREE.ShaderMaterial({
    name: 'LemburCinematicComposite',
    depthTest: false,
    depthWrite: false,
    defines: { HAZE_STEPS: 6 },
    uniforms: {
      tScene: { value: null },
      tDepth: { value: null },
      tBloom: { value: null },
      tBloom2: { value: null },
      texelSize: { value: new THREE.Vector2(1, 1) },
      time: { value: 0 },
      uBloomStrength: { value: 0 },
      uBloom2Strength: { value: 0 },
      uSanityStress: { value: 0 },
      uUvTint: { value: 0 },
      uFearPulse: { value: 0 },
      uBlackout: { value: 0 },
      uTension: { value: 0 },
      uLens: { value: 1 },
      uGrain: { value: 1 },
      uExposure: { value: 1 },
      uContrast: { value: 1.1 },
      uSaturation: { value: 0.9 },
      uShadowTint: { value: new THREE.Vector3(1, 1, 1) },
      uHighlightTint: { value: new THREE.Vector3(1, 1, 1) },
      uLightning: { value: 0 },
      uDepthFx: { value: 0 },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uCamPos: { value: new THREE.Vector3() },
      uMist: { value: 0 },
      uMistColor: { value: new THREE.Color(0x101820) },
      uFloorY: { value: 0 },
      uFlashOn: { value: 0 },
      uFlashPos: { value: new THREE.Vector3() },
      uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
      uFlashColor: { value: new THREE.Color(0xfff2d8) },
      uFlashCosOuter: { value: Math.cos(0.42) },
      uFlashCosInner: { value: Math.cos(0.2) },
      uFlashRange: { value: 16 },
      uFlashHaze: { value: 0.03 },
    },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
  });

  constructor(private renderer: THREE.WebGLRenderer) {
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);

    // World-anchored dust that only shows where the flashlight (or a faint lamp glow) catches it.
    const count = 900;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    let s = 0x9e3779b9;
    const rand = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    for (let i = 0; i < count; i++) {
      positions[i * 3] = rand(); positions[i * 3 + 1] = rand(); positions[i * 3 + 2] = rand();
      seeds[i] = rand();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    this.dustMaterial = new THREE.ShaderMaterial({
      name: 'LemburFlashlightDust',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: {
        uCamPos: { value: new THREE.Vector3() }, uBox: { value: 7 }, time: { value: 0 },
        uFlashPos: { value: new THREE.Vector3() }, uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
        uCosOuter: { value: Math.cos(0.42) }, uCosInner: { value: Math.cos(0.18) }, uRange: { value: 16 },
        uFlashOn: { value: 0 }, uScale: { value: 4 }, uAmbient: { value: 0.03 },
        uColor: { value: new THREE.Color(0xfff0d6).multiplyScalar(0.9) },
      },
      vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT,
    });
    this.dust = new THREE.Points(geometry, this.dustMaterial);
    this.dust.name = 'lemburFlashlightDust';
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 5;
    this.dust.userData.noCull = true;
    this.applyGrade();
  }

  private get postActive(): boolean { return this.quality !== 'low'; }
  /** Touch devices on Standard: no MSAA (high-DPI panels hide aliasing), quarter-res bloom, shorter haze march. */
  private readonly coarse = isCoarseDevice();
  private get mobileLite(): boolean { return this.coarse && this.quality === 'medium'; }

  private resetMoodUniforms(): void {
    this.currentMood.sanityStress = 0;
    this.currentMood.uvActive = 0;
    this.currentMood.fearPulse = 0;
    this.currentMood.blackout = 0;
    this.currentMood.tension = 0;
    const u = this.material.uniforms;
    u.uSanityStress.value = 0; u.uUvTint.value = 0; u.uFearPulse.value = 0; u.uBlackout.value = 0; u.uTension.value = 0;
  }

  setQuality(quality: GraphicsQuality): void {
    const changed = quality !== this.quality;
    this.quality = quality;
    if (changed) this.disposeTargets();
    this.material.defines.HAZE_STEPS = quality === 'high' ? 12 : this.coarse ? 4 : 8;
    this.material.needsUpdate = true;
    if (quality === 'low' || this.targetMood.reducedEffects) {
      this.resetMoodUniforms();
    }
    this.applyPrefs();
    this.resize();
  }

  getQuality(): GraphicsQuality { return this.quality; }

  setPostFx(prefs: Partial<PostFxPrefs>): void {
    this.prefs = { ...this.prefs, ...prefs };
    this.applyPrefs();
  }

  getPostFx(): PostFxPrefs { return { ...this.prefs }; }

  private applyPrefs(): void {
    const u = this.material.uniforms;
    const high = this.quality === 'high';
    u.uBloomStrength.value = this.prefs.bloom ? (high ? 0.42 : 0.36) : 0;
    u.uBloom2Strength.value = this.prefs.bloom && high ? 0.3 : 0;
    u.uGrain.value = this.prefs.filmGrain ? 1 : 0;
    u.uLens.value = this.prefs.lensEffects && !this.targetMood.reducedEffects ? 1 : 0;
  }

  setGrade(grade: ChapterGrade): void {
    if (this.grade === grade) return;
    this.grade = grade;
    this.applyGrade();
  }

  getGrade(): ChapterGrade { return this.grade; }

  private applyGrade(): void {
    const g = GRADES[this.grade];
    const u = this.material.uniforms;
    u.uExposure.value = g.exposure;
    u.uContrast.value = g.contrast;
    u.uSaturation.value = g.saturation;
    u.uShadowTint.value.set(...g.shadowTint);
    u.uHighlightTint.value.set(...g.highlightTint);
    u.uMist.value = g.mist;
    u.uFlashHaze.value = 0.034 * g.haze;
  }

  setFlashlight(state: FlashlightFxState): void { this.flashlight = state; }

  /** Called with the flash strength whenever soft lightning starts (for thunder). */
  setLightningListener(listener: ((strength: number) => void) | null): void { this.lightningListener = listener; }

  getDiagnostics(): { quality: GraphicsQuality; grade: ChapterGrade; post: boolean; culledLastFrame: number; lightsHidden: number; batchedMeshes: number; proxyDraws: number; prefs: PostFxPrefs; timings: Record<string, number> } {
    return { quality: this.quality, grade: this.grade, post: this.postActive, culledLastFrame: this.stats.culled, lightsHidden: this.stats.lightsHidden,
      ...this.batcher.stats(), prefs: { ...this.prefs }, timings: { ...this.timings } } as ReturnType<OfficeVisuals['getDiagnostics']>;
  }

  /** Turn draw-time instancing on or off (diagnostics and A/B checks). */
  setBatching(enabled: boolean): void { this.batcher.enabled = enabled; }

  setMoodState(mood: VisualMoodState): void {
    const reducedChanged = Boolean(mood.reducedEffects) !== this.targetMood.reducedEffects;
    this.targetMood = {
      sanityStress: clamp01(mood.sanityStress),
      uvActive: clamp01(mood.uvActive),
      fearPulse: clamp01(mood.fearPulse),
      blackout: clamp01(mood.blackout),
      reducedEffects: Boolean(mood.reducedEffects),
      tension: clamp01(mood.tension ?? 0),
    };
    if (reducedChanged) this.applyPrefs();
    if (this.targetMood.reducedEffects || this.quality === 'low') {
      this.resetMoodUniforms();
    }
  }

  updateTime(elapsed: number): void {
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    this.material.uniforms.time.value = safeElapsed;
    this.dustMaterial.uniforms.time.value = safeElapsed;

    let dt = 0.016;
    if (this.lastElapsed !== null) {
      const delta = safeElapsed - this.lastElapsed;
      dt = delta >= 0 ? Math.min(0.25, delta) : 0.016;
    }
    this.lastElapsed = safeElapsed;
    this.updateLightning(dt);

    if (this.targetMood.reducedEffects || this.quality === 'low') {
      this.resetMoodUniforms();
      return;
    }

    if (dt > 0) {
      const alpha = 1 - Math.exp(-dt * 6.5);
      const slow = 1 - Math.exp(-dt * 2.2);
      const m = this.currentMood, t = this.targetMood;
      m.sanityStress = clamp01(m.sanityStress + (t.sanityStress - m.sanityStress) * alpha);
      m.uvActive = clamp01(m.uvActive + (t.uvActive - m.uvActive) * alpha);
      m.fearPulse = clamp01(m.fearPulse + (t.fearPulse - m.fearPulse) * alpha);
      m.blackout = clamp01(m.blackout + (t.blackout - m.blackout) * alpha);
      m.tension = clamp01(m.tension + (t.tension - m.tension) * slow);
    }

    const u = this.material.uniforms;
    u.uSanityStress.value = this.currentMood.sanityStress;
    u.uUvTint.value = this.currentMood.uvActive;
    u.uFearPulse.value = this.currentMood.fearPulse;
    u.uBlackout.value = this.currentMood.blackout;
    u.uTension.value = this.currentMood.tension;
  }

  /** Distant storm: rare, soft, never a hard strobe. Disabled with reduced effects. */
  private updateLightning(dt: number): void {
    const allowed = this.postActive && !this.targetMood.reducedEffects && GRADES[this.grade].lightning;
    if (!allowed) { this.lightning = 0; this.lightningPulses = []; this.material.uniforms.uLightning.value = 0; return; }
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      const strength = 0.1 + Math.random() * 0.1;
      this.lightningPulses = [0, 0.16 + Math.random() * 0.12].map(offset => -offset);
      this.lightning = strength;
      this.lightningTimer = 38 + Math.random() * 52;
      try { this.lightningListener?.(strength); } catch { /* Thunder is optional. */ }
    }
    let value = 0;
    this.lightningPulses = this.lightningPulses.map(t => t + dt).filter(t => t < 0.9);
    for (const t of this.lightningPulses) {
      if (t < 0) continue;
      // 70 ms rise, slow ~0.6 s decay.
      value = Math.max(value, t < 0.07 ? t / 0.07 : Math.exp(-(t - 0.07) * 6.5));
    }
    this.material.uniforms.uLightning.value = value * this.lightning;
  }

  /**
   * A tiny procedural "night office" environment: near-black room, a grid of
   * fluorescent strips and one cold window. Glossy floors and metal pick up
   * believable streak reflections without any texture download.
   */
  private ensureEnvironment(): THREE.Texture | null {
    if (this.envTexture) return this.envTexture;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const env = new THREE.Scene();
      const disposables: Array<{ dispose(): void }> = [];
      const box = new THREE.BoxGeometry(14, 4.2, 14);
      const shell = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x0a0e0f), side: THREE.BackSide });
      env.add(new THREE.Mesh(box, shell)); disposables.push(box, shell);
      const strip = new THREE.PlaneGeometry(1.5, 0.16);
      const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdcefe7).multiplyScalar(6), side: THREE.DoubleSide });
      disposables.push(strip, tube);
      for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
        const m = new THREE.Mesh(strip, tube);
        m.position.set(x * 3.6, 2.0, z * 3.6); m.rotation.x = Math.PI / 2;
        env.add(m);
      }
      const windowGeo = new THREE.PlaneGeometry(6, 1.6);
      const windowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4f6f86).multiplyScalar(0.7), side: THREE.DoubleSide });
      const pane = new THREE.Mesh(windowGeo, windowMat); pane.position.set(-6.9, 0.4, 0); pane.rotation.y = Math.PI / 2;
      env.add(pane); disposables.push(windowGeo, windowMat);
      const signGeo = new THREE.PlaneGeometry(0.6, 0.22);
      const signMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a3a).multiplyScalar(2.5), side: THREE.DoubleSide });
      const sign = new THREE.Mesh(signGeo, signMat); sign.position.set(4, 1.4, -6.9);
      env.add(sign); disposables.push(signGeo, signMat);
      const target = pmrem.fromScene(env, 0.035);
      this.envTexture = target.texture;
      pmrem.dispose();
      disposables.forEach(d => d.dispose());
      return this.envTexture;
    } catch {
      return null;
    }
  }

  /** Give a chapter scene the shared reflections on Medium/High; remove them again on Low. */
  private syncEnvironment(scene: THREE.Scene): void {
    if (scene.userData.ltNoEnvironment) return;
    // Image-based reflections are a per-pixel cost on every PBR surface: phones on Standard skip them.
    if (this.postActive && !this.mobileLite) {
      if (scene.environment || this.envScenes.has(scene)) return;
      const env = this.ensureEnvironment();
      if (!env) return;
      scene.environment = env;
      scene.environmentIntensity = 0.32;
      this.envScenes.add(scene);
    } else if (this.envScenes.has(scene)) {
      if (scene.environment === this.envTexture) scene.environment = null;
      this.envScenes.delete(scene);
    }
  }

  private disposeTargets(): void {
    for (const t of [this.target, this.bloomA, this.bloomB, this.bloomC, this.bloomD]) {
      t?.depthTexture?.dispose();
      t?.dispose();
    }
    this.target = this.bloomA = this.bloomB = this.bloomC = this.bloomD = null;
  }

  dispose(): void {
    this.disposeTargets();
    for (const m of [this.material, this.brightMaterial, this.blurMaterial, this.copyMaterial, this.dustMaterial]) m.dispose();
    this.quad.geometry.dispose();
    this.dust.geometry.dispose();
    this.envTexture?.dispose();
    this.envTexture = null;
    this.batcher.clear();
  }

  resize(): void {
    if (this.quality === 'low') return;
    this.renderer.getDrawingBufferSize(this.size);
    const width = Math.max(1, Math.floor(this.size.x));
    const height = Math.max(1, Math.floor(this.size.y));
    const hdr = this.renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (!this.target) {
      const depthTexture = new THREE.DepthTexture(width, height);
      depthTexture.type = THREE.UnsignedIntType;
      this.target = new THREE.WebGLRenderTarget(width, height, {
        type: hdr,
        samples: this.quality === 'high' ? 4 : this.mobileLite ? 0 : 2,
        depthTexture,
      });
      this.target.texture.name = 'OfficeNightScene';
      const shift = this.mobileLite ? 2 : 1;
      const half = () => new THREE.WebGLRenderTarget(Math.max(1, width >> shift), Math.max(1, height >> shift), { type: hdr, depthBuffer: false });
      const quarter = () => new THREE.WebGLRenderTarget(Math.max(1, width >> 2), Math.max(1, height >> 2), { type: hdr, depthBuffer: false });
      this.bloomA = half(); this.bloomB = half();
      this.bloomC = quarter(); this.bloomD = quarter();
    } else {
      this.target.setSize(width, height);
      const shift = this.mobileLite ? 2 : 1;
      this.bloomA?.setSize(Math.max(1, width >> shift), Math.max(1, height >> shift));
      this.bloomB?.setSize(Math.max(1, width >> shift), Math.max(1, height >> shift));
      this.bloomC?.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2));
      this.bloomD?.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2));
    }
    const u = this.material.uniforms;
    u.tScene.value = this.target.texture;
    u.tDepth.value = this.target.depthTexture;
    u.tBloom.value = this.bloomA!.texture;
    u.tBloom2.value = this.bloomC!.texture;
    u.uDepthFx.value = this.target.depthTexture ? 1 : 0;
    u.texelSize.value.set(1 / width, 1 / height);
    // Point size scale for dust: pixels per metre at 1 m for the current vertical FOV (~75°).
    this.dustMaterial.uniforms.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(37.5))) * 0.0075;
  }

  beginFrame(): void {
    if (this.quality === 'low' || !this.target) return;
    this.renderer.setRenderTarget(this.target);
  }

  endFrame(): void {
    if (this.quality === 'low' || !this.target) return;
    this.renderer.setRenderTarget(null);
    this.quad.material = this.material;
    this.renderer.render(this.screen, this.camera);
  }

  private pass(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.screen, this.camera);
  }

  private renderBloom(): void {
    if (!this.target || !this.bloomA || !this.bloomB) return;
    if (!this.prefs.bloom && this.currentMood.uvActive < 0.01) return;
    const w = this.target.width, h = this.target.height;
    this.brightMaterial.uniforms.tInput.value = this.target.texture;
    // A quarter-res first level samples a wider footprint so thin tubes still contribute.
    const spread = this.mobileLite ? 2 : 1;
    this.brightMaterial.uniforms.uSourceTexel.value.set(spread / w, spread / h);
    this.pass(this.brightMaterial, this.bloomA);
    const hw = this.bloomA.width, hh = this.bloomA.height;
    this.blurMaterial.uniforms.tInput.value = this.bloomA.texture;
    this.blurMaterial.uniforms.uDirection.value.set(1.25 / hw, 0);
    this.pass(this.blurMaterial, this.bloomB);
    this.blurMaterial.uniforms.tInput.value = this.bloomB.texture;
    this.blurMaterial.uniforms.uDirection.value.set(0, 1.25 / hh);
    this.pass(this.blurMaterial, this.bloomA);
    if (this.quality === 'high' && this.bloomC && this.bloomD && this.prefs.bloom) {
      this.copyMaterial.uniforms.tInput.value = this.bloomA.texture;
      this.copyMaterial.uniforms.uSourceTexel.value.set(1 / hw, 1 / hh);
      this.pass(this.copyMaterial, this.bloomC);
      const qw = this.bloomC.width, qh = this.bloomC.height;
      this.blurMaterial.uniforms.tInput.value = this.bloomC.texture;
      this.blurMaterial.uniforms.uDirection.value.set(1.6 / qw, 0);
      this.pass(this.blurMaterial, this.bloomD);
      this.blurMaterial.uniforms.tInput.value = this.bloomD.texture;
      this.blurMaterial.uniforms.uDirection.value.set(0, 1.6 / qh);
      this.pass(this.blurMaterial, this.bloomC);
    }
  }

  /** Ambient fills and small cullable meshes, refreshed a few times per second instead of every frame. */
  private sceneCache(scene: THREE.Scene): SceneCache {
    let cache = this.caches.get(scene);
    if (cache && this.frame - cache.checkedFrame < 15) return cache;
    if (!cache) { cache = { checkedFrame: this.frame, culled: [], cullFrame: -Infinity, ambients: [], small: [], radii: [] }; this.caches.set(scene, cache); }
    cache.checkedFrame = this.frame;
    cache.ambients.length = 0; cache.small.length = 0; cache.radii.length = 0;
    const ambients = cache.ambients, small = cache.small, radii = cache.radii;
    scene.traverse(object => {
      if (object instanceof THREE.AmbientLight || object instanceof THREE.HemisphereLight) ambients.push(object);
      else if ((object as THREE.Mesh).isMesh && !(object as THREE.InstancedMesh).isInstancedMesh && !(object as THREE.SkinnedMesh).isSkinnedMesh
        && !object.userData.noCull) {
        const geometry = (object as THREE.Mesh).geometry;
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const radius = geometry.boundingSphere?.radius ?? Infinity;
        if (radius < 0.9) {
          const e = object.matrixWorld.elements;
          const scale = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
          small.push(object); radii.push(radius * (scale || 1));
        }
      }
    });
    return cache;
  }

  render(scene: THREE.Scene, camera: THREE.Camera, elapsed: number): void {
    this.frame++;
    const tStart = performance.now();
    this.updateTime(elapsed);
    if (this.quality === 'low') this.renderer.getDrawingBufferSize(this.size);
    const t0 = performance.now();
    const cache = this.sceneCache(scene);
    this.syncEnvironment(scene);
    camera.getWorldPosition(this.sortOrigin);
    const origin = this.sortOrigin;

    // World matrices are brought up to date once here; the draw below then skips its own pass.
    const autoWorld = scene.matrixWorldAutoUpdate;
    const t1 = performance.now();
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const t2 = performance.now();
    // Keep shader light counts bounded as more distant floors are authored. Lights are gathered
    // every frame (only through visible branches) so a light an anomaly adds this frame is budgeted
    // immediately; a changing light count would otherwise recompile every lit material.
    // The same walk collects meshes that can be drawn as instances of a shared proxy.
    const visibleLights: THREE.PointLight[] = this.visibleLights;
    const candidates = this.batchCandidates;
    visibleLights.length = 0; candidates.length = 0;
    const layers = camera.layers;
    scene.traverseVisible(object => {
      if (object instanceof THREE.PointLight) { if (object.intensity > 0) visibleLights.push(object); }
      else if (RenderBatcher.eligible(object, layers)) candidates.push(object);
    });
    const tTraverse = performance.now();
    const budget = this.quality === 'low' ? 6 : this.quality === 'medium' ? 8 : 12;
    let hiddenLights: THREE.PointLight[] = [];
    if (visibleLights.length > budget) {
      const scored = visibleLights.map(light => ({ light, d: light.getWorldPosition(this.tmp).distanceToSquared(origin) }));
      scored.sort((a, b) => a.d - b.d);
      hiddenLights = scored.slice(budget).map(entry => entry.light);
      for (const light of hiddenLights) light.visible = false;
    }

    const t3 = performance.now();
    // Small props beyond what the fog lets the player resolve are skipped for this draw only.
    // The choice is re-evaluated every few frames (objects that far away change size on screen
    // slowly) and re-applied in between, so the per-object test does not run every frame.
    const culled: THREE.Object3D[] = this.culledNow;
    culled.length = 0;
    const fog = scene.fog;
    const density = fog instanceof THREE.FogExp2 ? fog.density : 0;
    const perspective = camera as THREE.PerspectiveCamera;
    const cullDue = this.frame - cache.cullFrame >= (cache.culled.length > 24 ? 6 : 20) || camera !== this.lastCullCamera;
    if (perspective.isPerspectiveCamera && cache.small.length && !cullDue) {
      for (const object of cache.culled) if (object.visible && object.parent) { object.visible = false; culled.push(object); }
    } else if (perspective.isPerspectiveCamera && cache.small.length) {
      cache.cullFrame = this.frame;
      this.lastCullCamera = camera;
      cache.culled.length = 0;
      const pxPerMetre = this.size.y > 0 ? this.size.y / (2 * Math.tan(THREE.MathUtils.degToRad(perspective.fov) / 2)) : 400;
      const minPixels = this.quality === 'low' ? 3.2 : this.quality === 'medium' ? 2.4 : 1.6;
      const small = cache.small, radii = cache.radii, ox = origin.x, oy = origin.y, oz = origin.z;
      for (let i = 0; i < small.length; i++) {
        const object = small[i];
        if (!object.visible) continue;
        const e = object.matrixWorld.elements;
        const dx = e[12] - ox, dy = e[13] - oy, dz = e[14] - oz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 196) continue;
        const dist = Math.sqrt(d2);
        const transmittance = density > 0 ? Math.exp(-(density * density * d2)) : 1;
        if (radii[i] * 2 * pxPerMetre / dist * transmittance < minPixels) { object.visible = false; culled.push(object); cache.culled.push(object); }
      }
    }
    this.stats.culled = culled.length;
    const t5 = performance.now();
    this.stats.lightsHidden = hiddenLights.length;

    // Chapter grade: thin the flat ambient fill so practical lights and the flashlight shape the space.
    const ambientScale = this.postActive ? GRADES[this.grade].ambientScale : 1;
    const ambientSaved: number[] = [];
    if (ambientScale !== 1) for (const light of cache.ambients) { ambientSaved.push(light.intensity); light.intensity *= ambientScale; }

    let dustAdded = false;
    this.batcher.apply(scene, camera, candidates);
    scene.matrixWorldAutoUpdate = false;
    const tPrepared = performance.now();
    const sub = (key: 'cache' | 'matrices' | 'traverse' | 'lights' | 'cull' | 'batch', value: number) => { this.timings[key] += (value - this.timings[key]) * 0.1; };
    sub('cache', t1 - t0); sub('matrices', t2 - t1); sub('traverse', tTraverse - t2); sub('lights', t3 - tTraverse); sub('cull', t5 - t3); sub('batch', tPrepared - t5);
    let tScene = tPrepared;
    const smooth = (key: 'prepare' | 'scene' | 'post', value: number) => { this.timings[key] += (value - this.timings[key]) * 0.1; };
    try {
      if (this.quality === 'low' || !this.target) { this.renderer.render(scene, camera); tScene = performance.now(); return; }
      this.syncFlashlight(camera, scene);
      if (this.dustMaterial.uniforms.uFlashOn.value > 0.001 || this.dustMaterial.uniforms.uAmbient.value > 0) {
        scene.add(this.dust); dustAdded = true;
      }
      this.beginFrame();
      this.renderer.render(scene, camera);
      tScene = performance.now();
      if (dustAdded) { scene.remove(this.dust); dustAdded = false; }
      this.syncCameraUniforms(camera, scene);
      this.renderBloom();
      this.endFrame();
    } finally {
      const tEnd = performance.now();
      smooth('prepare', tPrepared - tStart); smooth('scene', tScene - tPrepared); smooth('post', tEnd - tScene);
      scene.matrixWorldAutoUpdate = autoWorld;
      this.batcher.restore(scene);
      if (dustAdded) scene.remove(this.dust);
      for (const light of hiddenLights) light.visible = true;
      for (const object of culled) object.visible = true;
      if (ambientScale !== 1) cache.ambients.forEach((light, i) => { light.intensity = ambientSaved[i]; });
    }
  }

  private syncFlashlight(camera: THREE.Camera, scene: THREE.Scene): void {
    const on = this.flashlight.mode !== 'off';
    flashlightRig.aim(camera, this.flashPos, this.flashDir);
    const uv = this.flashlight.mode === 'uv';
    const strength = on ? flashlightRig.intensityScale * (uv ? 0.55 : 1) : 0;
    const u = this.material.uniforms, d = this.dustMaterial.uniforms;
    u.uFlashOn.value = strength;
    u.uFlashPos.value.copy(this.flashPos);
    u.uFlashDir.value.copy(this.flashDir);
    u.uFlashColor.value.setHex(uv ? 0x9a5cf0 : (this.flashlight.color ?? 0xfff1d6));
    const outer = uv ? 0.36 : 0.42;
    u.uFlashCosOuter.value = Math.cos(outer);
    u.uFlashCosInner.value = Math.cos(outer * 0.45);
    d.uFlashOn.value = this.targetMood.reducedEffects ? strength * 0.6 : strength;
    d.uFlashPos.value.copy(this.flashPos);
    d.uFlashDir.value.copy(this.flashDir);
    d.uCosOuter.value = Math.cos(outer * 0.95);
    d.uCosInner.value = Math.cos(outer * 0.4);
    d.uColor.value.setHex(uv ? 0xb48cff : 0xfff0d6).multiplyScalar(0.85);
    d.uAmbient.value = GRADES[this.grade].haze > 0.5 ? 0.022 : 0.0;
    camera.getWorldPosition(d.uCamPos.value);
    // Mist takes the scene's own fog colour so every chapter keeps its palette.
    const fog = scene.fog as THREE.FogExp2 | THREE.Fog | null;
    const mistColor = u.uMistColor.value as THREE.Color;
    if (fog) mistColor.copy(fog.color).multiplyScalar(1.35); else mistColor.setRGB(0.05, 0.07, 0.09);
  }

  private syncCameraUniforms(camera: THREE.Camera, _scene: THREE.Scene): void {
    const u = this.material.uniforms;
    const perspective = camera as THREE.PerspectiveCamera;
    u.uDepthFx.value = this.target?.depthTexture && perspective.isPerspectiveCamera ? 1 : 0;
    u.uInvProj.value.copy(camera.projectionMatrixInverse);
    u.uCamWorld.value.copy(camera.matrixWorld);
    camera.getWorldPosition(this.tmp2);
    u.uCamPos.value.copy(this.tmp2);
    // Mist pools around the player's feet, wherever the chapter floor happens to be.
    u.uFloorY.value = this.tmp2.y - 1.62;
  }
}
