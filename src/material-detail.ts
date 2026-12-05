import * as THREE from 'three';
import type { GraphicsQuality } from './types';

/**
 * Procedural surface wear for every lit material, without UVs or new textures.
 *
 * Installed once on the MeshStandardMaterial / MeshLambertMaterial prototypes,
 * so walls, floors, props and anything an anomaly creates later all compile with
 * the same detail from their first frame. Materials keep their identity: code
 * that recolours a shared material (anomalies, power cuts) still works, because
 * the detail only multiplies the final albedo, roughness and normal.
 *
 * World-space layers:
 *  - macro stains (fbm) and damp creeping up from the floor on vertical surfaces
 *  - fine mottling, roughness breakup, glossier up-facing surfaces (worn tile/laminate)
 *  - micro bump from a noise gradient, so lamps and the flashlight catch texture
 * Opt out per material or mesh material with `userData.noDetail = true`.
 */
const detailStrength = { value: 1 };
let mode: 'off' | 'on' = 'on';
let installed = false;

const VERTEX_PARS = `
varying vec3 vLtWorldPos;
varying vec3 vLtWorldNormal;
`;

const VERTEX_MAIN = `
#include <worldpos_vertex>
{
  vec4 ltWP = vec4(transformed, 1.0);
  vec3 ltWN = objectNormal;
  #ifdef USE_BATCHING
    ltWP = batchingMatrix * ltWP; ltWN = mat3(batchingMatrix) * ltWN;
  #endif
  #ifdef USE_INSTANCING
    ltWP = instanceMatrix * ltWP; ltWN = mat3(instanceMatrix) * ltWN;
  #endif
  ltWP = modelMatrix * ltWP;
  vLtWorldPos = ltWP.xyz;
  vLtWorldNormal = normalize(mat3(modelMatrix) * ltWN);
}
`;

const FRAGMENT_PARS = `
varying vec3 vLtWorldPos;
varying vec3 vLtWorldNormal;
uniform float uLtDetail;
float ltHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float ltNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ltHash(i), ltHash(i + vec3(1.0, 0.0, 0.0)), f.x),
                 mix(ltHash(i + vec3(0.0, 1.0, 0.0)), ltHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(ltHash(i + vec3(0.0, 0.0, 1.0)), ltHash(i + vec3(1.0, 0.0, 1.0)), f.x),
                 mix(ltHash(i + vec3(0.0, 1.0, 1.0)), ltHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float ltFbm(vec3 p) {
  return 0.55 * ltNoise(p) + 0.3 * ltNoise(p * 2.07 + 3.1) + 0.15 * ltNoise(p * 4.13 + 7.7);
}
`;

const FRAGMENT_ALBEDO = `
float ltMacro = 0.5;
float ltStain = 0.0;
float ltWear = 0.0;
vec3 ltN = normalize(vLtWorldNormal);
if (uLtDetail > 0.001) {
  ltMacro = ltFbm(vLtWorldPos * 0.55);
  ltStain = smoothstep(0.47, 0.86, ltMacro);
  // Damp and scuffs creep up the lowest half-metre of walls and cabinets.
  float ltLow = exp(-max(vLtWorldPos.y, 0.0) * 2.1) * (1.0 - abs(ltN.y));
  float ltDamp = ltLow * smoothstep(0.32, 0.72, ltFbm(vLtWorldPos * vec3(1.4, 0.55, 1.4) + 11.0));
  float ltMottle = ltNoise(vLtWorldPos * 9.0) - 0.5;
  ltWear = uLtDetail * (0.12 * ltStain + 0.24 * ltDamp);
  diffuseColor.rgb *= (1.0 - ltWear) * (1.0 + uLtDetail * 0.07 * ltMottle);
}
`;

const FRAGMENT_ROUGHNESS = `
#include <roughnessmap_fragment>
if (uLtDetail > 0.001) {
  // Up-facing surfaces (floors, desks) are polished by use; stains stay matte.
  float ltUp = smoothstep(0.82, 0.97, ltN.y);
  roughnessFactor = clamp(roughnessFactor * (0.86 + 0.3 * ltMacro), 0.05, 1.0);
  roughnessFactor = mix(roughnessFactor, roughnessFactor * (0.52 + 0.5 * ltStain), ltUp * uLtDetail * 0.85);
}
`;

const FRAGMENT_NORMAL = `
#include <normal_fragment_maps>
if (uLtDetail > 0.001) {
  vec3 ltP = vLtWorldPos * 7.0;
  float ltB0 = ltNoise(ltP);
  vec3 ltGrad = vec3(ltNoise(ltP + vec3(0.12, 0.0, 0.0)) - ltB0,
                     ltNoise(ltP + vec3(0.0, 0.12, 0.0)) - ltB0,
                     ltNoise(ltP + vec3(0.0, 0.0, 0.12)) - ltB0) / 0.12;
  ltGrad -= ltN * dot(ltGrad, ltN);
  vec3 ltBump = (viewMatrix * vec4(ltGrad, 0.0)).xyz;
  normal = normalize(normal - ltBump * 0.035 * uLtDetail);
}
`;

const FRAGMENT_EMISSIVE = `
#include <emissivemap_fragment>
totalEmissiveRadiance *= 1.0 - ltWear;
`;
/** Lambert props fake their fill light with emissive; thin it so real lamps shape them. */
const FRAGMENT_EMISSIVE_LAMBERT = `
#include <emissivemap_fragment>
totalEmissiveRadiance *= (1.0 - ltWear) * mix(1.0, 0.55, uLtDetail);
`;

function wantsDetail(material: THREE.Material): boolean {
  if (mode === 'off' || material.userData?.noDetail) return false;
  if ((material as THREE.MeshStandardMaterial).wireframe) return false;
  if (material.transparent && material.opacity < 0.95) return false;
  return true;
}

function patch(shader: THREE.WebGLProgramParametersWithUniforms, pbr: boolean): void {
  shader.uniforms.uLtDetail = detailStrength;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERTEX_PARS)
    .replace('#include <worldpos_vertex>', VERTEX_MAIN);
  let fragment = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAGMENT_PARS)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAGMENT_ALBEDO)
    .replace('#include <normal_fragment_maps>', FRAGMENT_NORMAL)
    .replace('#include <emissivemap_fragment>', pbr ? FRAGMENT_EMISSIVE : FRAGMENT_EMISSIVE_LAMBERT);
  if (pbr) fragment = fragment.replace('#include <roughnessmap_fragment>', FRAGMENT_ROUGHNESS);
  shader.fragmentShader = fragment;
}

/** Patch the prototypes once. Safe to call repeatedly. */
export function installMaterialDetail(): void {
  if (installed) return;
  installed = true;
  const install = (proto: THREE.Material, pbr: boolean) => {
    const target = proto as THREE.Material & { onBeforeCompile: THREE.Material['onBeforeCompile']; customProgramCacheKey: () => string };
    target.onBeforeCompile = function (this: THREE.Material, shader) {
      if (wantsDetail(this)) patch(shader, pbr);
    };
    target.customProgramCacheKey = function (this: THREE.Material) {
      // A material with its own onBeforeCompile keeps Three's default key (its source),
      // so two different custom shaders can never share a program.
      if (Object.prototype.hasOwnProperty.call(this, 'onBeforeCompile')) return this.onBeforeCompile.toString();
      return wantsDetail(this) ? 'lt-detail-v1' : 'lt-plain';
    };
  };
  install(THREE.MeshStandardMaterial.prototype, true);
  install(THREE.MeshLambertMaterial.prototype, false);
}

/**
 * Low keeps phones on the plain shaders. Switching recompiles lit materials once,
 * exactly like a quality change already does for shadows.
 */
export function setMaterialDetailQuality(quality: GraphicsQuality, roots: Array<THREE.Object3D | null | undefined>): void {
  const next = quality === 'low' ? 'off' : 'on';
  // On touch devices Standard skips the per-pixel noise (a uniform branch, so it costs nothing).
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints ?? 0) > 0; } catch { return false; } })();
  detailStrength.value = quality === 'high' ? 1 : coarse ? 0 : 0.85;
  if (next === mode) return;
  mode = next;
  const seen = new Set<THREE.Material>();
  for (const root of roots) root?.traverse(object => {
    const material = (object as THREE.Mesh).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      if (seen.has(m)) continue;
      seen.add(m);
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial) m.needsUpdate = true;
    }
  });
}

export function getMaterialDetailMode(): 'off' | 'on' { return mode; }
