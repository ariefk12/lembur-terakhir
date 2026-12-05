import * as THREE from 'three';
import type { GraphicsQuality } from './types';
import { ROOM_DOORS } from './rooms';

type BoxDetail = [number, number, number, number, number, number];

/** Environmental dressing only: no colliders, gameplay props, or extra lights. */
export function createOfficeAtmosphere(
  root: THREE.Group,
  lights: Record<string, THREE.Light>,
  props: Record<string, THREE.Object3D>
): { update(dt: number, elapsed: number): void; setQuality(q: GraphicsQuality): void; setReducedEffects(reduced: boolean): void } {
  const details = new THREE.Group();
  details.name = 'officeAtmosphereDetails';
  root.add(details);

  // Batch small architectural pieces so the extra detail stays inexpensive.
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x535d5b,
    roughness: 0.86,
    metalness: 0.32,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b292b,
    roughness: 0.95,
    metalness: 0.12,
  });

  const addBoxes = (name: string, boxes: BoxDetail[], material: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(boxGeometry, material, boxes.length);
    mesh.name = name;
    const matrix = new THREE.Matrix4();
    const orientation = new THREE.Quaternion();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    boxes.forEach(([x, y, z, w, h, d], i) => {
      position.set(x, y, z);
      scale.set(w, h, d);
      matrix.compose(position, orientation, scale);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    details.add(mesh);
  };

  const ventFrames: BoxDetail[] = [];
  const ventSlats: BoxDetail[] = [];
  for (const [x, z] of [[-6.9, -2.2], [5.8, 5.8]]) {
    ventFrames.push([x, 3.568, z, 1.04, 0.045, 0.56]);
    for (let i = 0; i < 9; i++) {
      ventSlats.push([x - 0.42 + i * 0.105, 3.539, z, 0.042, 0.012, 0.43]);
    }
  }
  for (const z of [-6.1, 5.9]) {
    ventFrames.push([9.414, 2.98, z, 0.052, 0.48, 0.96]);
    for (let i = 0; i < 7; i++) {
      ventSlats.push([9.38, 2.81 + i * 0.055, z, 0.014, 0.024, 0.83]);
    }
  }
  addBoxes('ventFrames', ventFrames, frameMaterial);
  addBoxes('ventSlats', ventSlats, darkMaterial);
  addBoxes('surfaceConduit', [
    [9.407, 3.32, 0, 0.042, 0.045, 18.2],
    [9.407, 2.62, 7.3, 0.042, 1.4, 0.045],
    [9.388, 1.94, 7.3, 0.074, 0.15, 0.14],
    [-8.92, 3.558, 0, 0.05, 0.045, 18.3],
  ], frameMaterial);

  // Fixed seed keeps the wear identical across floors, so it never resembles an anomaly.
  const wearCanvas = document.createElement('canvas');
  wearCanvas.width = wearCanvas.height = 256;
  const ctx = wearCanvas.getContext('2d');
  let noiseSeed = 837291;
  const random = () => {
    noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
    return noiseSeed / 4294967296;
  };
  if (ctx) {
    for (let i = 0; i < 52; i++) {
      const x = 38 + random() * 180;
      const y = 38 + random() * 180;
      const r = 12 + random() * 40;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, 'rgba(72, 70, 52, 0.12)');
      gradient.addColorStop(0.6, 'rgba(64, 66, 51, 0.045)');
      gradient.addColorStop(1, 'rgba(64, 66, 51, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = `rgba(56, 63, 53, ${0.015 + random() * 0.045})`;
      ctx.fillRect(40 + random() * 176, 40 + random() * 176, 1, 1 + random() * 3);
    }
  }
  const wearTexture = new THREE.CanvasTexture(wearCanvas);
  wearTexture.colorSpace = THREE.SRGBColorSpace;
  const wearMaterial = new THREE.MeshStandardMaterial({
    map: wearTexture,
    transparent: true,
    opacity: 0.5,
    roughness: 1,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const patchGeometry = new THREE.PlaneGeometry(1, 1);
  const addWear = (x: number, y: number, z: number, w: number, h: number, ceiling: boolean) => {
    const patch = new THREE.Mesh(patchGeometry, wearMaterial);
    patch.position.set(x, y, z);
    patch.scale.set(w, h, 1);
    if (ceiling) patch.rotation.x = Math.PI / 2;
    else patch.rotation.y = -Math.PI / 2;
    patch.renderOrder = 1;
    details.add(patch);
  };
  addWear(-7.2, 3.592, -2.35, 2.4, 1.35, true);
  addWear(5.7, 3.592, 5.9, 1.6, 1.35, true);
  addWear(1.2, 3.592, -7.2, 1.8, 1.2, true);
  addWear(9.438, 2.8, -6.05, 1.25, 1.1, false);
  addWear(9.438, 3.1, 5.95, 1.5, 0.8, false);

  const planeVertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const rainUniforms = {
    uTime: { value: 0 },
    uLight: { value: 1 },
    uOpacity: { value: 0.29 },
    uTint: { value: new THREE.Color(0x92bcc4) },
  };
  const rainMaterial = new THREE.ShaderMaterial({
    uniforms: rainUniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: true,
    vertexShader: planeVertexShader,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uLight;
      uniform float uOpacity;
      uniform vec3 uTint;
      float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      void main() {
        // Soft, slow rivulets; no flashing or full-screen brightness modulation.
        float column = floor(vUv.x * 63.0);
        float seed = hash(column + 3.0);
        float lane = fract(vUv.x * 63.0) - (0.25 + seed * 0.5);
        float trail = 1.0 - smoothstep(0.014, 0.055, abs(lane));
        float drop = fract(vUv.y * (2.2 + seed * 2.5) + uTime * (0.17 + seed * 0.22) + seed * 8.0);
        float tail = smoothstep(0.02, 0.22, drop) * (1.0 - smoothstep(0.23, 0.65, drop));
        float bead = 1.0 - smoothstep(0.0, 0.026, abs(drop - 0.24));
        float edges = smoothstep(0.0, 0.035, vUv.x) * smoothstep(0.0, 0.035, 1.0 - vUv.x)
          * smoothstep(0.0, 0.035, vUv.y) * smoothstep(0.0, 0.035, 1.0 - vUv.y);
        float alpha = trail * (tail * 0.34 + bead * 0.46) * edges * uOpacity * uLight;
        gl_FragColor = vec4(uTint, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const rainGroup = new THREE.Group();
  rainGroup.name = 'windowRain';
  rainGroup.matrixAutoUpdate = false;
  const windows = props['jakartaWindow'];
  const defaultWindowPosition = new THREE.Vector3(-9.42, 1.95, 0);
  const defaultWindowOrientation = new THREE.Quaternion();
  const defaultWindowScale = new THREE.Vector3(1, 1, 1);
  const syncWindowTransform = () => {
    rainGroup.matrix.compose(
      windows?.position ?? defaultWindowPosition,
      windows?.quaternion ?? defaultWindowOrientation,
      windows?.scale ?? defaultWindowScale
    );
  };
  syncWindowTransform();
  const rainGeometry = new THREE.PlaneGeometry(4.6, 1.95);
  for (const z of [-5.4, 0, 5.4]) {
    const pane = new THREE.Mesh(rainGeometry, rainMaterial);
    pane.position.set(0.027, 0, z);
    pane.rotation.y = Math.PI / 2;
    pane.renderOrder = 2;
    rainGroup.add(pane);
  }
  details.add(rainGroup);

  const projectionUniforms = {
    uLight: { value: 1 },
    uOpacity: { value: 0.12 },
    uTint: { value: new THREE.Color(0x739ba8) },
  };
  const projectionMaterial = new THREE.ShaderMaterial({
    uniforms: projectionUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: true,
    vertexShader: planeVertexShader,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uLight;
      uniform float uOpacity;
      uniform vec3 uTint;
      void main() {
        vec2 uv = vUv;
        float falloff = (1.0 - smoothstep(0.22, 1.0, uv.x)) * smoothstep(0.0, 0.09, uv.x);
        float frame = smoothstep(0.0, 0.08, uv.y) * smoothstep(0.0, 0.08, 1.0 - uv.y);
        // Window divisions extend softly across the tile floor.
        float slat = smoothstep(0.045, 0.085, abs(fract(uv.y * 4.0 + uv.x * 0.15) - 0.5));
        float grain = 0.94 + 0.06 * sin(uv.x * 94.0 + uv.y * 137.0);
        gl_FragColor = vec4(uTint, falloff * frame * slat * grain * uLight * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const projectionGroup = new THREE.Group();
  projectionGroup.name = 'windowLightOnTiles';
  const projectionGeometry = new THREE.PlaneGeometry(3.9, 4.65);
  for (const z of [-5.4, 0, 5.4]) {
    const pool = new THREE.Mesh(projectionGeometry, projectionMaterial);
    pool.position.set(-7.42, 0.014, z);
    pool.rotation.x = -Math.PI / 2;
    pool.renderOrder = 1;
    projectionGroup.add(pool);
  }
  details.add(projectionGroup);

  // Warm metal junction boxes give the cool window side a quiet amber counterpoint.
  const amberMaterial = new THREE.MeshStandardMaterial({
    color: 0x79634b,
    roughness: 0.78,
    metalness: 0.35,
  });
  addBoxes('agedJunctionBoxes', [
    [-8.92, 3.526, -7.8, 0.24, 0.085, 0.22],
    [-8.92, 3.526, 7.8, 0.24, 0.085, 0.22],
    [9.38, 3.31, -8.4, 0.09, 0.23, 0.24],
  ], amberMaterial);

  // A failing fluorescent tube over the south passage to the atrium: the first thing
  // the player walks toward. Emissive only (no extra light), so it costs one draw call
  // and reads through bloom. Reduced effects keep it steady and dim.
  const brokenTube = new THREE.MeshBasicMaterial({ color: 0xd7e8e2, toneMapped: false });
  const brokenFixture = new THREE.Group();
  brokenFixture.name = 'brokenCorridorTube';
  const brokenBack = new THREE.Mesh(boxGeometry, frameMaterial);
  brokenBack.scale.set(0.3, 0.06, 1.3);
  const brokenGlow = new THREE.Mesh(boxGeometry, brokenTube);
  brokenGlow.scale.set(0.07, 0.03, 1.1);
  brokenGlow.position.y = -0.045;
  brokenFixture.add(brokenBack, brokenGlow);
  brokenFixture.position.set(3.3, 3.5, 11.6);
  details.add(brokenFixture);
  let reducedEffects = false;
  let stutterIn = 4;
  let stutterLeft = 0;
  let deadLeft = 0;
  let tubeLevel = 0.9;
  let tubeSeed = 0x6b43a9;
  const tubeRandom = () => { tubeSeed ^= tubeSeed << 13; tubeSeed ^= tubeSeed >>> 17; tubeSeed ^= tubeSeed << 5; return (tubeSeed >>> 0) / 4294967296; };

  // A ticking second hand on the existing wall clock (hour/minute hands stay owned by gameplay).
  const clock = props['wallClock'];
  const secondHand = new THREE.Group();
  const secondBar = new THREE.Mesh(boxGeometry, new THREE.MeshBasicMaterial({ color: 0xc2410c }));
  secondBar.scale.set(0.008, 0.33, 0.006);
  secondBar.position.y = 0.12;
  secondHand.add(secondBar);
  secondHand.position.set(0, 0, 0.05);
  clock?.add(secondHand);

  // Paper ribbons tied to the ceiling AC grilles, a familiar Indonesian office habit for
  // showing the airflow. One instanced draw; each strip hinges at the top and flutters.
  const ribbonGeometry = new THREE.PlaneGeometry(1, 1);
  ribbonGeometry.translate(0, -0.5, 0);
  const ribbonMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d2bd, roughness: 0.9, side: THREE.DoubleSide });
  const ribbons: Array<{ x: number; y: number; z: number; length: number; phase: number; speed: number }> = [];
  for (const [vx, vz] of [[-6.9, -2.2], [5.8, 5.8]]) {
    for (let i = 0; i < 7; i++) {
      ribbons.push({ x: vx - 0.39 + i * 0.13, y: 3.535, z: vz + 0.27, length: 0.26 + ((i * 37) % 11) / 100,
        phase: i * 1.7 + vx, speed: 7.5 + ((i * 53) % 9) * 0.6 });
    }
  }
  const ribbonMesh = new THREE.InstancedMesh(ribbonGeometry, ribbonMaterial, ribbons.length);
  ribbonMesh.name = 'acPaperRibbons';
  ribbonMesh.frustumCulled = false;
  ribbonMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  details.add(ribbonMesh);
  const ribbonEuler = new THREE.Euler();
  const ribbonQuat = new THREE.Quaternion();
  const ribbonPos = new THREE.Vector3();
  const ribbonScale = new THREE.Vector3();
  const ribbonMatrix = new THREE.Matrix4();

  // Curtains at both edges of each window pane, swaying in the same air. They follow the
  // window prop like the rain layer, so an anomaly that moves or hides the windows takes them along.
  const curtainGroup = new THREE.Group();
  curtainGroup.name = 'windowCurtains';
  curtainGroup.matrixAutoUpdate = false;
  const curtainMaterial = new THREE.MeshStandardMaterial({ color: 0x6d6a58, roughness: 0.96, side: THREE.DoubleSide });
  const curtains: Array<{ geometry: THREE.PlaneGeometry; base: Float32Array; phase: number }> = [];
  // Doorways cut into the west wall (e.g. the glass veranda) must stay clear: skip any curtain
  // whose width would overlap a door opening plus its frame.
  const westDoors = ROOM_DOORS.filter(door => door.axis === 'x' && Math.abs(door.position.x - defaultWindowPosition.x) < 0.8);
  const blocksDoor = (z: number) => westDoors.some(door => Math.abs(z - door.position.z) < door.width / 2 + 0.31 + 0.35);
  for (const paneZ of [-5.4, 0, 5.4]) {
    for (const side of [-1, 1]) {
      if (blocksDoor(defaultWindowPosition.z + paneZ + side * 2.12)) continue;
      const geometry = new THREE.PlaneGeometry(0.62, 2.35, 6, 10);
      const mesh = new THREE.Mesh(geometry, curtainMaterial);
      mesh.position.set(0.13, 0.12, paneZ + side * 2.12);
      mesh.rotation.y = Math.PI / 2;
      curtainGroup.add(mesh);
      curtains.push({ geometry, base: Float32Array.from(geometry.attributes.position.array as Float32Array), phase: paneZ * 0.7 + side });
    }
  }
  details.add(curtainGroup);

  let quality: GraphicsQuality = 'medium';
  let currentLight = 1;
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    rainGroup.visible = q !== 'low';
    projectionGroup.visible = q !== 'low';
    rainUniforms.uOpacity.value = q === 'high' ? 0.4 : 0.29;
    projectionUniforms.uOpacity.value = q === 'high' ? 0.18 : 0.12;
  };

  const update = (dt: number, elapsed: number) => {
    // Observe the existing lights, including their visibility; never overwrite their state.
    const strength = (key: string) => {
      const light = lights[key];
      return light && light.visible ? light.intensity : 0;
    };
    const ceilingStrength = (strength('mainCeiling0') + strength('mainCeiling1')
      + strength('mainCeiling2') + strength('mainCeiling3')) / 4;
    const targetLight = THREE.MathUtils.clamp(
      strength('ambient') / 0.55 * 0.45 + ceilingStrength / 1.15 * 0.55,
      0, 1
    );
    // Fade gently with real lighting changes; a blackout immediately suppresses false glow.
    currentLight = targetLight < 0.12
      ? targetLight
      : THREE.MathUtils.lerp(currentLight, targetLight, 1 - Math.exp(-Math.max(0, dt) * 5));
    rainUniforms.uTime.value = elapsed;
    rainUniforms.uLight.value = currentLight;
    projectionUniforms.uLight.value = currentLight;

    syncWindowTransform();
    const windowsVisible = windows?.visible !== false;
    const windowsInPlace = !windows || (
      windows.position.distanceToSquared(defaultWindowPosition) < 0.04
      && windows.quaternion.angleTo(defaultWindowOrientation) < 0.05
      && windows.scale.distanceToSquared(defaultWindowScale) < 0.02
    );
    rainGroup.visible = quality !== 'low' && windowsVisible;
    projectionGroup.visible = quality !== 'low' && windowsVisible && windowsInPlace;

    // AC ribbons: a fast flutter riding on slow gusts. Reduced effects: hang still, slightly lifted.
    const gust = reducedEffects ? 0 : 0.55 + 0.45 * Math.sin(elapsed * 0.6) * Math.sin(elapsed * 0.23 + 1.3);
    ribbons.forEach((r, i) => {
      const flutter = reducedEffects ? 0 : Math.sin(elapsed * r.speed + r.phase) * 0.22 + Math.sin(elapsed * r.speed * 2.3 + r.phase * 1.7) * 0.08;
      ribbonEuler.set(0.35 + gust * 0.55 + flutter * gust, 0, reducedEffects ? 0 : Math.sin(elapsed * 3.1 + r.phase) * 0.12 * gust);
      ribbonQuat.setFromEuler(ribbonEuler);
      ribbonPos.set(r.x, r.y, r.z);
      ribbonScale.set(0.045, r.length, 1);
      ribbonMesh.setMatrixAt(i, ribbonMatrix.compose(ribbonPos, ribbonQuat, ribbonScale));
    });
    ribbonMesh.instanceMatrix.needsUpdate = true;

    // Curtains: the free bottom edge breathes with the same gusts; the rail at the top stays put.
    curtainGroup.matrix.copy(rainGroup.matrix);
    curtainGroup.matrixWorldNeedsUpdate = true;
    curtainGroup.visible = windowsVisible;
    if (!reducedEffects && windowsVisible) {
      for (const c of curtains) {
        const position = c.geometry.attributes.position as THREE.BufferAttribute;
        const array = position.array as Float32Array;
        for (let v = 0; v < array.length; v += 3) {
          const x = c.base[v], y = c.base[v + 1];
          const hang = Math.max(0, (1.175 - y) / 2.35); // 0 at the rail, 1 at the hem
          array[v + 2] = c.base[v + 2] + hang * hang * (0.06 * gust * Math.sin(elapsed * 1.3 + c.phase + x * 4)
            + 0.025 * Math.sin(elapsed * 2.9 + c.phase * 2 + y * 3));
        }
        position.needsUpdate = true;
      }
    }

    // Broken ballast: steady hum, then an irregular stutter or a short dead spell.
    const step = Math.max(0, Math.min(0.1, dt));
    let target = 0.92;
    if (reducedEffects) target = 0.7;
    else if (deadLeft > 0) { deadLeft -= step; target = 0.05; }
    else if (stutterLeft > 0) {
      stutterLeft -= step;
      target = tubeRandom() < 0.45 ? 0.12 + tubeRandom() * 0.25 : 0.95;
    } else {
      stutterIn -= step;
      if (stutterIn <= 0) {
        stutterIn = 3 + tubeRandom() * 7;
        if (tubeRandom() < 0.18) deadLeft = 0.6 + tubeRandom() * 0.9;
        else stutterLeft = 0.25 + tubeRandom() * 0.5;
      }
    }
    // Ballasts never snap fully: a fast but finite response keeps it from strobing.
    tubeLevel += (target - tubeLevel) * (1 - Math.exp(-step * (reducedEffects ? 4 : 32)));
    const power = currentLight < 0.12 ? 0 : tubeLevel;
    brokenTube.color.setRGB(1.55 * power, 1.7 * power, 1.62 * power);

    // Second hand: one tick per second with a tiny overshoot, like a cheap quartz movement.
    const whole = Math.floor(elapsed), frac = elapsed - whole;
    const settle = reducedEffects ? 1 : Math.min(1, frac / 0.08) + Math.sin(Math.min(1, frac / 0.16) * Math.PI) * 0.06;
    secondHand.rotation.z = -((whole % 60) + Math.min(1.06, settle)) * (Math.PI * 2 / 60);
  };
  const setReducedEffects = (reduced: boolean) => { reducedEffects = reduced; };

  setQuality('medium');
  return { update, setQuality, setReducedEffects };
}
