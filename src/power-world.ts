import * as THREE from 'three';
import { POWER_SECTORS } from './power';
import type { PowerSectorId, PowerState } from './power';
import { getRoomAt } from './rooms';
import type { GraphicsQuality, Interactable } from './types';

interface SectorVisual {
  root: THREE.Group;
  screen: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  led: THREE.MeshBasicMaterial;
  strip: THREE.MeshStandardMaterial;
  gain: number;
  status: string;
  fixtures: THREE.MeshBasicMaterial[];
}

/** Render-scoped circuit gains never become part of anomaly/blackout snapshots. */
export function buildPowerWorld(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  lights: Record<string, THREE.Light>,
  onOpen: (id: PowerSectorId) => void
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  update(dt: number, elapsed: number, state: PowerState): void;
  applyLighting(state: PowerState): void;
  restoreLighting(): void;
  reset(): void;
  setQuality(q: GraphicsQuality): void;
  getPanelSnapshots(): Array<{ id: PowerSectorId; x: number; z: number; gain: number; status: string; fixtures: number }>;
} {
  const group = new THREE.Group(); group.name = 'powerCircuitPanels'; scene.add(group);
  const props: Record<string, THREE.Object3D> = { powerCircuitPanels: group };
  const interactables: Interactable[] = [];
  const visuals = new Map<PowerSectorId, SectorVisual>();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const shell = new THREE.MeshStandardMaterial({ color: 0x7e8b7d, roughness: 0.72, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x213937, roughness: 0.85 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xc4c8ac, roughness: 0.7 });
  const decoration = new THREE.Group(); group.add(decoration);
  const switches: THREE.Matrix4[] = [], toggles: THREE.Matrix4[] = [];
  const local = new THREE.Vector3(), world = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const body = (parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, d: number) => {
    const mesh = new THREE.Mesh(boxGeometry, mat); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    parent.add(mesh); return mesh;
  };
  POWER_SECTORS.forEach((sector) => {
    const panel = new THREE.Group(); panel.name = `power_panel_${sector.id}`;
    panel.position.set(sector.position.x, 1.44, sector.position.z);
    panel.rotation.y = sector.id === 'services' ? 0 : -Math.PI / 2;
    group.add(panel); props[panel.name] = panel;
    body(panel, shell, 0, 0, -0.04, 0.44, 0.67, 0.16);
    body(panel, dark, 0, 0.015, 0.046, 0.36, 0.56, 0.02);
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.165), new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.8, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.08,
    })); screen.position.set(0, 0.16, 0.061); panel.add(screen);
    const led = new THREE.MeshBasicMaterial({ color: 0x6c9284 });
    const indicator = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), led);
    indicator.position.set(0.137, -0.24, 0.069); panel.add(indicator);
    panel.updateMatrixWorld(true);
    panel.getWorldQuaternion(rotation);
    for (let i = 0; i < 4; i++) {
      local.set(-0.123 + i * 0.082, -0.07, 0.07); world.copy(local); panel.localToWorld(world);
      switches.push(new THREE.Matrix4().compose(world, rotation, new THREE.Vector3(0.064, 0.12, 0.036)));
      local.set(-0.123 + i * 0.082, -0.052, 0.093); world.copy(local); panel.localToWorld(world);
      toggles.push(new THREE.Matrix4().compose(world, rotation, new THREE.Vector3(0.037, 0.027, 0.025)));
    }
    const strip = new THREE.MeshStandardMaterial({
      color: 0x8d825c, emissive: 0xb59850, emissiveIntensity: 0.06, roughness: 0.88,
    });
    const floorStrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.07), strip);
    floorStrip.position.set(sector.approach.x, 0.012, sector.approach.z);
    floorStrip.rotation.y = sector.id === 'services' ? 0 : Math.PI / 2;
    group.add(floorStrip);
    // Existing fixture meshes are directly above their public circuit lights.
    // Cache only these exact ceiling anchors once, not broad scene materials.
    const fixtures = new Set<THREE.MeshBasicMaterial>();
    const anchors = sector.lightKeys.map((key) => lights[key]).filter(Boolean)
      .map((light) => light.getWorldPosition(new THREE.Vector3()));
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh; if (!mesh.isMesh) return;
      const position = mesh.getWorldPosition(new THREE.Vector3());
      if (position.y < 3.3 || position.y > 3.65
        || !anchors.some((anchor) => Math.abs(anchor.x - position.x) < 0.06 && Math.abs(anchor.z - position.z) < 0.06)) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => { if ((material as THREE.MeshBasicMaterial).isMeshBasicMaterial) fixtures.add(material as THREE.MeshBasicMaterial); });
    });
    visuals.set(sector.id, { root: panel, screen: texture, canvas, led, strip,
      gain: 1, status: '', fixtures: [...fixtures] });
    interactables.push({
      id: `power_panel_${sector.id}`, label: `Panel Listrik · ${sector.name}`,
      hint: 'Panel pemulihan sirkuit · Tantangan evakuasi opsional',
      position: new THREE.Vector3(sector.position.x, 1.44, sector.position.z), radius: 1.7,
      onInteract: () => onOpen(sector.id),
    });
  });
  const instances = (material: THREE.Material, transforms: THREE.Matrix4[]) => {
    const mesh = new THREE.InstancedMesh(boxGeometry, material, transforms.length);
    transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); decoration.add(mesh);
  };
  instances(dark, switches); instances(ivory, toggles);

  const lightRestore = new Map<THREE.Light, number>();
  const fixtureRestore = new Map<THREE.MeshBasicMaterial, THREE.Color>();
  const viewSectors: Record<string, PowerSectorId> = {
    east_hall: 'server', server: 'server', archive: 'server', vault: 'server', link: 'server', genset: 'server',
    north_hall: 'north', hrd: 'north', director: 'north', creative: 'north', meeting: 'north',
    pantry: 'services', lounge: 'services',
    nw_link: 'west', west_hall: 'west', mushola: 'west', clinic: 'west', studio: 'west', storage: 'west',
  };
  const restoreLighting = () => {
    lightRestore.forEach((intensity, light) => { light.intensity = intensity; });
    fixtureRestore.forEach((color, material) => { material.color.copy(color); });
    lightRestore.clear(); fixtureRestore.clear();
  };
  const applyLighting = (state: PowerState) => {
    // A second apply starts from the real scene, never from already-scaled values.
    restoreLighting();
    if (!state.armed || !state.tripped) return;
    for (const sector of POWER_SECTORS) {
      const visual = visuals.get(sector.id)!;
      const gain = THREE.MathUtils.clamp(visual.gain, 0.045, 1);
      if (gain >= 0.9999) continue;
      sector.lightKeys.forEach((key) => {
        const light = lights[key]; if (!light || lightRestore.has(light)) return;
        lightRestore.set(light, light.intensity); light.intensity *= gain;
      });
      visual.fixtures.forEach((material) => {
        if (fixtureRestore.has(material)) return;
        fixtureRestore.set(material, material.color.clone()); material.color.multiplyScalar(gain);
      });
    }
    // Ambient light is shared across the old procedural world. Adapt it only
    // while viewing an affected sector; the office remains a well-lit refuge.
    // This lives inside the same render-only snapshot, never simulation state.
    const viewSector = viewSectors[getRoomAt(camera.position.x, camera.position.z)];
    const viewGain = viewSector ? visuals.get(viewSector)?.gain ?? 1 : 1;
    const ambient = lights['ambient'];
    if (ambient && viewGain < 0.9999) {
      lightRestore.set(ambient, ambient.intensity);
      ambient.intensity *= THREE.MathUtils.lerp(0.22, 1, viewGain);
    }
  };
  const drawStatus = (id: PowerSectorId, visual: SectorVisual, status: string) => {
    const sector = POWER_SECTORS.find((definition) => definition.id === id)!;
    const context = visual.canvas.getContext('2d');
    if (!context) return;
    context.fillStyle = '#142b2a'; context.fillRect(0, 0, 512, 256);
    context.fillStyle = status === 'offline' ? '#d3b46c' : '#b1c4a0';
    context.fillRect(0, 0, 8, 256); context.textAlign = 'center';
    context.font = 'bold 31px sans-serif'; context.fillText(sector.name, 260, 55, 470);
    context.font = 'bold 38px monospace';
    context.fillText(status === 'offline' ? 'DAYA TERPUTUS' : status === 'restoring' ? 'MEMULIHKAN'
      : status === 'restored' ? 'DAYA PULIH' : status === 'armed' ? 'SIAGA' : 'NORMAL', 260, 132, 465);
    context.font = '22px monospace'; context.fillText('A     B     C     D', 260, 168, 465);
    context.fillStyle = '#9ab09b'; context.font = '23px monospace';
    context.fillText('PANEL K3 / INTERAKSI [E]', 260, 207, 466);
    visual.screen.needsUpdate = true;
  };
  const update = (dt: number, _elapsed: number, state: PowerState) => {
    const blend = 1 - Math.exp(-Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.1) * 5);
    for (const sector of POWER_SECTORS) {
      const visual = visuals.get(sector.id)!;
      const offline = state.armed && state.tripped && !state.restored.includes(sector.id);
      const target = offline ? 0.045 : 1;
      visual.gain += (target - visual.gain) * blend;
      if (Math.abs(visual.gain - target) < 0.0001) visual.gain = target;
      const status = offline ? 'offline' : state.restored.includes(sector.id)
        ? visual.gain < 0.97 ? 'restoring' : 'restored' : state.armed ? 'armed' : 'normal';
      if (visual.status !== status) { visual.status = status; drawStatus(sector.id, visual, status); }
      visual.led.color.setHex(offline ? 0xc8a65e : state.restored.includes(sector.id) ? 0x9abd90 : 0x6c9284);
      visual.strip.emissiveIntensity = offline ? 0.65 : 0.06;
      const interaction = interactables.find((item) => item.id === `power_panel_${sector.id}`)!;
      interaction.hint = offline ? 'Daya terputus · Ikuti urutan sakelar pada panel'
        : state.restored.includes(sector.id) ? 'Sirkuit sudah dipulihkan pada lantai ini'
        : 'Panel pemulihan sirkuit · Tantangan evakuasi opsional';
    }
  };
  const reset = () => {
    restoreLighting();
    visuals.forEach((visual, id) => {
      visual.gain = 1; visual.status = 'normal'; visual.led.color.setHex(0x6c9284);
      visual.strip.emissiveIntensity = 0.06; drawStatus(id, visual, 'normal');
    });
  };
  const setQuality = (quality: GraphicsQuality) => {
    decoration.visible = quality !== 'low';
    group.traverse((object) => {
      const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = false; mesh.receiveShadow = quality === 'high'; }
    });
  };
  reset(); setQuality('medium');
  return { props, interactables, update, applyLighting, restoreLighting, reset, setQuality,
    getPanelSnapshots: () => [...visuals.entries()].map(([id, visual]) => ({
      id, x: visual.root.position.x, z: visual.root.position.z, gain: visual.gain,
      status: visual.status, fixtures: visual.fixtures.length,
    })),
  };
}
