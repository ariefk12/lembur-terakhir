import * as THREE from 'three';
import { GraphicsQuality } from './types';

export interface VisualMoodState {
  sanityStress: number;
  uvActive: number;
  fearPulse: number;
  blackout: number;
  reducedEffects?: boolean;
}

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

/** One HDR scene buffer and one screen pass; Low renders directly to the canvas. */
export class OfficeVisuals {
  private target: THREE.WebGLRenderTarget | null = null;
  private quality: GraphicsQuality = 'low';
  private size = new THREE.Vector2();
  private screen = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private targetMood: Required<VisualMoodState> = {
    sanityStress: 0,
    uvActive: 0,
    fearPulse: 0,
    blackout: 0,
    reducedEffects: false,
  };
  private currentMood = {
    sanityStress: 0,
    uvActive: 0,
    fearPulse: 0,
    blackout: 0,
  };
  private lastElapsed: number | null = null;
  private material = new THREE.ShaderMaterial({
    name: 'OfficeNightFilm',
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: null },
      texelSize: { value: new THREE.Vector2(1, 1) },
      time: { value: 0 },
      glowStrength: { value: 0 },
      uSanityStress: { value: 0 },
      uUvTint: { value: 0 },
      uFearPulse: { value: 0 },
      uBlackout: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform vec2 texelSize;
      uniform float time;
      uniform float glowStrength;
      uniform float uSanityStress;
      uniform float uUvTint;
      uniform float uFearPulse;
      uniform float uBlackout;
      varying vec2 vUv;

      vec3 highlight(vec2 offset) {
        vec3 sampleColor = texture2D(tScene, clamp(vUv + offset, 0.0, 1.0)).rgb;
        float brightness = max(sampleColor.r, max(sampleColor.g, sampleColor.b));
        return sampleColor * smoothstep(0.72, 1.6, brightness);
      }

      void main() {
        vec2 edge = (vUv - 0.5) * 2.0;
        float distSq = dot(edge, edge);
        float edgeMask = smoothstep(0.32, 1.35, distSq);

        // Gentle peripheral chromatic edge on sanity stress; center remains sharp.
        vec2 caShift = edge * texelSize * (2.2 * uSanityStress * edgeMask);
        vec3 baseColor = texture2D(tScene, vUv).rgb;
        float rEdge = texture2D(tScene, clamp(vUv + caShift, 0.0, 1.0)).r;
        float bEdge = texture2D(tScene, clamp(vUv - caShift, 0.0, 1.0)).b;
        float caMix = smoothstep(0.0, 0.05, uSanityStress) * edgeMask * 0.85;
        vec3 color = mix(baseColor, vec3(rEdge, baseColor.g, bEdge), caMix);

        // A restrained halo on emissive signs and fluorescent tubes, in linear light.
        vec2 spread = texelSize * 5.0;
        vec3 halo = highlight(vec2(spread.x, 0.0))
                  + highlight(vec2(-spread.x, 0.0))
                  + highlight(vec2(0.0, spread.y))
                  + highlight(vec2(0.0, -spread.y));
        color += halo * (glowStrength * 0.25);

        float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
        // Cool shadow mids and gently warm highlights preserve colored anomaly clues.
        color *= mix(vec3(0.92, 1.01, 1.035), vec3(1.035, 1.01, 0.97),
                     smoothstep(0.06, 0.8, luminance));

        // Desaturated cold dread tint on sanity stress (never jarring).
        vec3 coldDread = mix(color, vec3(luminance) * vec3(0.86, 0.95, 1.06),
                             uSanityStress * (0.18 + 0.22 * edgeMask));
        color = coldDread;

        // Cool blacklight UV violet/cyan phosphor boost on highlights when UV is active.
        float hiMask = smoothstep(0.26, 0.92, luminance);
        vec3 uvColor = color * vec3(0.95, 0.93, 1.14)
                     + halo * (0.28 * uUvTint) * vec3(0.55, 0.82, 1.25)
                     + vec3(0.04, 0.015, 0.085) * (hiMask * uUvTint);
        color = mix(color, uvColor, uUvTint);

        // Deepen shadow contrast during breaker blackout while keeping flashlight pools legible.
        float shadowCurve = mix(0.68, 1.04, smoothstep(0.0, 0.28, luminance));
        color = mix(color, color * shadowCurve, uBlackout);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

        float vignetteBase = smoothstep(0.38, 1.5, distSq);
        float blackoutVig = uBlackout * 0.28 * smoothstep(0.22, 1.45, distSq);
        float stressVig = uSanityStress * 0.14 * edgeMask;
        gl_FragColor.rgb *= 1.0 - clamp(vignetteBase * 0.12 + blackoutVig + stressVig, 0.0, 0.65);

        // Gentle pulsing crimson edge vignette when danger / Sidak spikes.
        float pulseWave = 0.68 + 0.32 * sin(time * 4.2);
        float fearEdge = smoothstep(0.45, 1.55, distSq) * uFearPulse * pulseWave;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.52, 0.04, 0.08),
                               clamp(fearEdge * 0.55, 0.0, 0.55));

        // Fine film grain; no camera distortion or flashing exposure changes.
        float grain = fract(sin(dot(gl_FragCoord.xy + floor(time * 12.0),
                                    vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor.rgb = clamp(gl_FragColor.rgb + grain * 0.008, 0.0, 1.0);
      }
    `,
  });

  constructor(private renderer: THREE.WebGLRenderer) {
    this.screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
  }

  private resetMoodUniforms(): void {
    this.currentMood.sanityStress = 0;
    this.currentMood.uvActive = 0;
    this.currentMood.fearPulse = 0;
    this.currentMood.blackout = 0;
    this.material.uniforms.uSanityStress.value = 0;
    this.material.uniforms.uUvTint.value = 0;
    this.material.uniforms.uFearPulse.value = 0;
    this.material.uniforms.uBlackout.value = 0;
  }

  setQuality(quality: GraphicsQuality): void {
    const changed = quality !== this.quality;
    this.quality = quality;
    this.material.uniforms.glowStrength.value = quality === 'high' ? 0.16 : 0.08;
    if (changed) {
      this.target?.dispose();
      this.target = null;
    }
    if (quality === 'low' || this.targetMood.reducedEffects) {
      this.resetMoodUniforms();
    }
    this.resize();
  }

  setMoodState(mood: VisualMoodState): void {
    this.targetMood = {
      sanityStress: clamp01(mood.sanityStress),
      uvActive: clamp01(mood.uvActive),
      fearPulse: clamp01(mood.fearPulse),
      blackout: clamp01(mood.blackout),
      reducedEffects: Boolean(mood.reducedEffects),
    };
    if (this.targetMood.reducedEffects || this.quality === 'low') {
      this.resetMoodUniforms();
    }
  }

  updateTime(elapsed: number): void {
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    this.material.uniforms.time.value = safeElapsed;

    if (this.targetMood.reducedEffects || this.quality === 'low') {
      this.resetMoodUniforms();
      this.lastElapsed = safeElapsed;
      return;
    }

    let dt = 0.016;
    if (this.lastElapsed !== null) {
      const delta = safeElapsed - this.lastElapsed;
      dt = delta >= 0 ? Math.min(0.25, delta) : 0.016;
    }
    this.lastElapsed = safeElapsed;

    if (dt > 0) {
      const alpha = 1 - Math.exp(-dt * 6.5);
      this.currentMood.sanityStress = clamp01(
        this.currentMood.sanityStress + (this.targetMood.sanityStress - this.currentMood.sanityStress) * alpha
      );
      this.currentMood.uvActive = clamp01(
        this.currentMood.uvActive + (this.targetMood.uvActive - this.currentMood.uvActive) * alpha
      );
      this.currentMood.fearPulse = clamp01(
        this.currentMood.fearPulse + (this.targetMood.fearPulse - this.currentMood.fearPulse) * alpha
      );
      this.currentMood.blackout = clamp01(
        this.currentMood.blackout + (this.targetMood.blackout - this.currentMood.blackout) * alpha
      );
    }

    this.material.uniforms.uSanityStress.value = this.currentMood.sanityStress;
    this.material.uniforms.uUvTint.value = this.currentMood.uvActive;
    this.material.uniforms.uFearPulse.value = this.currentMood.fearPulse;
    this.material.uniforms.uBlackout.value = this.currentMood.blackout;
  }

  resize(): void {
    if (this.quality === 'low') return;
    this.renderer.getDrawingBufferSize(this.size);
    const width = Math.max(1, Math.floor(this.size.x));
    const height = Math.max(1, Math.floor(this.size.y));
    if (!this.target) {
      this.target = new THREE.WebGLRenderTarget(width, height, {
        type: this.renderer.extensions.has('EXT_color_buffer_float')
          ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples: this.quality === 'high' ? 4 : 2,
      });
      this.target.texture.name = 'OfficeNightScene';
      this.material.uniforms.tScene.value = this.target.texture;
    } else {
      this.target.setSize(width, height);
    }
    this.material.uniforms.texelSize.value.set(1 / width, 1 / height);
  }

  beginFrame(): void {
    if (this.quality === 'low' || !this.target) return;
    this.renderer.setRenderTarget(this.target);
  }

  endFrame(): void {
    if (this.quality === 'low' || !this.target) return;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screen, this.camera);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, elapsed: number): void {
    this.updateTime(elapsed);
    // Keep shader light counts bounded as more distant floors are authored.
    const lights:THREE.PointLight[]=[];scene.traverse(object=>{if(object instanceof THREE.PointLight&&object.visible&&object.intensity>0)lights.push(object);});
    const origin=new THREE.Vector3();camera.getWorldPosition(origin);
    lights.sort((a,b)=>a.position.distanceToSquared(origin)-b.position.distanceToSquared(origin));
    const budget=this.quality==='low'?6:this.quality==='medium'?8:12;
    const hidden=lights.slice(budget);hidden.forEach(light=>light.visible=false);
    try{
      if(this.quality==='low'||!this.target){this.renderer.render(scene,camera);return;}
      this.beginFrame();this.renderer.render(scene,camera);this.endFrame();
    }finally{hidden.forEach(light=>light.visible=true);}
  }
}
