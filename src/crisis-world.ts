import * as THREE from 'three';
import { CRISIS_DEFINITIONS, CRISIS_STATIONS } from './crisis';
import type { CrisisState, CrisisStationId } from './crisis';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

/** Permanent night-shift tools. Mission markers animate children, never prop roots. */
export function buildCrisisWorld(
  root: THREE.Group,
  camera: THREE.PerspectiveCamera,
  callbacks: WorldCallbacks
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  colliders: THREE.Box3[];
  update(dt: number, elapsed: number): void;
  reset(): void;
  setState(state: CrisisState): void;
  setQuality(q: GraphicsQuality): void;
  setBossActive(active: boolean): void;
} {
  const group = new THREE.Group();
  group.name = 'crisisWorkstations';
  root.add(group);
  const props: Record<string, THREE.Object3D> = {};
  const interactables: Interactable[] = [];
  const colliders: THREE.Box3[] = [];
  const decorations = new THREE.Group();
  group.add(decorations);
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const material = (color: THREE.ColorRepresentation, roughness = 0.78, metalness = 0.12) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const steel = material(0x526562, 0.72, 0.38);
  const panel = material(0x253c3c);
  const dark = material(0x122627, 0.85);
  const handleMaterial = material(0x9caaa0, 0.42, 0.62);
  const paperMaterial = material(0xc4bba0, 0.96, 0);
  const indicatorMaterial = new THREE.MeshStandardMaterial({
    color: 0x668c85, emissive: 0x668c85, emissiveIntensity: 0.14,
  });
  const box = (
    parent: THREE.Object3D, mat: THREE.Material,
    x: number, y: number, z: number, w: number, h: number, d: number, shadow = false
  ) => {
    const item = new THREE.Mesh(boxGeometry, mat);
    item.position.set(x, y, z);
    item.scale.set(w, h, d);
    item.userData.crisisShadowCaster = shadow;
    parent.add(item);
    return item;
  };

  const makeScreen = (title: string, subtitle: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 240;
    const context = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const draw = (active: boolean, line: string) => {
      if (!context) return;
      context.fillStyle = '#102528';
      context.fillRect(0, 0, 512, 240);
      context.fillStyle = active ? '#d5b778' : '#8fae9f';
      context.fillRect(20, 22, 5, 195);
      context.font = 'bold 29px monospace';
      context.fillText(title, 42, 62, 442);
      context.fillStyle = '#e0e1cb';
      context.font = 'bold 40px sans-serif';
      context.fillText(active ? 'TUJUAN AKTIF' : 'SIAP DIGUNAKAN', 42, 122, 438);
      context.fillStyle = '#8aa79e';
      context.font = '23px sans-serif';
      context.fillText(active ? line : subtitle, 42, 170, 436);
      context.font = '20px monospace';
      context.fillText(active ? '[E] BUKA KONSOL' : 'OPERASIONAL / SHIFT MALAM', 42, 208, 438);
      texture.needsUpdate = true;
    };
    draw(false, subtitle);
    const mat = new THREE.MeshStandardMaterial({
      map: texture, emissiveMap: texture, emissive: 0xffffff,
      emissiveIntensity: 0.18, roughness: 0.65, metalness: 0,
    });
    return { mat, draw };
  };

  const archive = new THREE.Group();
  archive.name = 'crisis_archive';
  archive.position.set(CRISIS_STATIONS.archive.position.x, 0, CRISIS_STATIONS.archive.position.z);
  group.add(archive);
  props[archive.name] = archive;
  box(archive, steel, 0, 0.73, 0, 1.46, 1.46, 0.63, true);
  box(archive, dark, 0, 0.045, 0, 1.36, 0.09, 0.58);
  for (let i = 0; i < 4; i++) {
    const y = 0.27 + i * 0.31;
    box(archive, panel, 0, y, 0.327, 1.32, 0.278, 0.027);
    box(archive, handleMaterial, 0.23, y + 0.025, 0.363, 0.23, 0.022, 0.058);
    box(archive, paperMaterial, -0.34, y + 0.017, 0.345, 0.2, 0.055, 0.012);
  }
  const archiveScreen = makeScreen('ARSIP PENGGAJIAN', 'Dokumen shift & verifikasi HRD');
  box(archive, dark, 0.03, 1.57, 0.04, 0.99, 0.27, 0.15, true);
  const archiveDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.89, 0.21), archiveScreen.mat);
  archiveDisplay.position.set(0.03, 1.57, 0.119);
  archive.add(archiveDisplay);
  const archiveDetails = new THREE.Group();
  archiveDetails.position.copy(archive.position);
  decorations.add(archiveDetails);
  for (let i = 0; i < 4; i++) {
    const binder = box(archiveDetails, i % 2 ? paperMaterial : panel,
      -0.52 + i * 0.105, 1.58, -0.1, 0.08, 0.23, 0.27);
    binder.rotation.z = i === 3 ? -0.1 : 0;
  }
  box(archive, indicatorMaterial, 0.59, 1.59, 0.1, 0.036, 0.036, 0.012);

  const backup = new THREE.Group();
  backup.name = 'crisis_backup';
  backup.position.set(CRISIS_STATIONS.backup.position.x, 0, CRISIS_STATIONS.backup.position.z);
  backup.rotation.y = Math.PI / 2;
  group.add(backup);
  props[backup.name] = backup;
  box(backup, steel, 0, 0.54, 0, 0.93, 1.08, 0.58, true);
  box(backup, dark, 0, 0.57, 0.301, 0.79, 0.86, 0.027);
  for (let i = 0; i < 3; i++) {
    box(backup, panel, 0, 0.32 + i * 0.23, 0.323, 0.7, 0.16, 0.03);
    box(backup, handleMaterial, -0.26, 0.32 + i * 0.23, 0.35, 0.025, 0.065, 0.018);
    box(backup, indicatorMaterial, 0.25, 0.32 + i * 0.23, 0.346, 0.025, 0.025, 0.012);
  }
  box(backup, steel, 0, 1.095, 0.08, 1.09, 0.055, 0.79, true);
  box(backup, dark, 0, 1.19, -0.13, 0.095, 0.19, 0.09);
  box(backup, dark, 0, 1.47, -0.12, 0.96, 0.51, 0.065, true);
  const backupScreen = makeScreen('TERMINAL BACKUP', 'Salinan lokal & pemulihan daya');
  const backupDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.4), backupScreen.mat);
  backupDisplay.position.set(0, 1.47, -0.084);
  backup.add(backupDisplay);
  box(backup, dark, 0, 1.14, 0.26, 0.62, 0.033, 0.2);
  const terminalDetails = new THREE.Group();
  terminalDetails.position.copy(backup.position);
  terminalDetails.rotation.copy(backup.rotation);
  decorations.add(terminalDetails);
  const keys = new THREE.InstancedMesh(boxGeometry, handleMaterial, 21);
  const keyMatrix = new THREE.Matrix4();
  const keyRotation = new THREE.Quaternion();
  const keyScale = new THREE.Vector3(0.055, 0.005, 0.032);
  const keyPosition = new THREE.Vector3();
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 7; col++) {
      keyPosition.set(-0.24 + col * 0.08, 1.16, 0.205 + row * 0.05);
      keyMatrix.compose(keyPosition, keyRotation, keyScale);
      keys.setMatrixAt(row * 7 + col, keyMatrix);
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keys.computeBoundingSphere();
  terminalDetails.add(keys);

  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(archive.position.x - 0.77, 0, archive.position.z - 0.34),
      new THREE.Vector3(archive.position.x + 0.77, 1.8, archive.position.z + 0.38)
    ),
    new THREE.Box3(
      new THREE.Vector3(backup.position.x - 0.42, 0, backup.position.z - 0.59),
      new THREE.Vector3(backup.position.x + 0.43, 1.8, backup.position.z + 0.59)
    )
  );
  for (const id of ['archive', 'backup'] as const) {
    const station = CRISIS_STATIONS[id];
    interactables.push({
      id: `crisis_${id}`,
      label: station.label,
      hint: 'Konsol tim · Periksa saat insiden atau latihan',
      position: new THREE.Vector3(station.position.x, id === 'archive' ? 1.48 : 1.35, station.position.z),
      radius: 1.9,
      onInteract: () => callbacks.onCrisisStation?.(id),
    });
  }

  // One shared marker targets any station, including the existing team power panel.
  const markerRoot = new THREE.Group();
  markerRoot.name = 'crisis_marker';
  group.add(markerRoot);
  props[markerRoot.name] = markerRoot;
  const targetGroup = new THREE.Group();
  targetGroup.visible = false;
  markerRoot.add(targetGroup);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xd2b573, transparent: true, opacity: 0.34,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.32, 32), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.018;
  targetGroup.add(ring);
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 152;
  const labelContext = labelCanvas.getContext('2d');
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const labelMaterial = new THREE.MeshBasicMaterial({
    map: labelTexture, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, opacity: 0.9, toneMapped: false,
  });
  const targetLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.23, 0.365), labelMaterial);
  targetLabel.position.y = 1.95;
  targetGroup.add(targetLabel);
  const fixedLight = root.parent;
  const relevantLights: THREE.Light[] = [];
  fixedLight?.traverse((object) => {
    const light = object as THREE.Light;
    if (!light.isLight) return;
    if ((light as THREE.AmbientLight).isAmbientLight
      || ((light as THREE.PointLight).isPointLight && light.position.y > 3
        && Math.abs(light.position.x) < 4.5 && Math.abs(light.position.z) < 4.5)) {
      relevantLights.push(light);
    }
  });
  const baselineBrightness = relevantLights.reduce((sum, light) => sum + light.intensity, 0) || 1;
  let target: CrisisStationId | null = null;
  let bossActive = false;
  let lastScreenKey = '';
  let activeFieldwork = false;
  let quality: GraphicsQuality = 'medium';

  const drawTarget = (id: CrisisStationId, practice: boolean) => {
    if (!labelContext) return;
    labelContext.clearRect(0, 0, 512, 152);
    labelContext.fillStyle = 'rgba(19, 32, 31, 0.94)';
    labelContext.fillRect(0, 0, 512, 152);
    labelContext.fillStyle = '#cfb374';
    labelContext.fillRect(0, 0, 6, 152);
    labelContext.font = 'bold 24px monospace';
    labelContext.textAlign = 'center';
    labelContext.fillText(practice ? 'LATIHAN / TUJUAN BERIKUTNYA' : 'INSIDEN / TUJUAN BERIKUTNYA', 256, 40, 464);
    labelContext.fillStyle = '#e6e2c7';
    labelContext.font = 'bold 38px sans-serif';
    labelContext.fillText(CRISIS_STATIONS[id].label, 256, 95, 460);
    labelContext.fillStyle = '#a4b6a6';
    labelContext.font = '22px sans-serif';
    labelContext.fillText('Dekati lalu tekan [E]', 256, 130, 460);
    labelTexture.needsUpdate = true;
  };

  const setState = (state: CrisisState) => {
    const active = state.active;
    activeFieldwork = active?.stage === 'fieldwork';
    target = active && activeFieldwork
      ? CRISIS_DEFINITIONS[active.id].stations[active.stationIndex] ?? null
      : null;
    targetGroup.visible = Boolean(target) && !bossActive;
    if (target) {
      const station = CRISIS_STATIONS[target];
      targetGroup.position.set(station.position.x, 0, station.position.z);
      if (target === 'archive') targetGroup.position.z += 0.92;
      if (target === 'backup') targetGroup.position.x += 0.98;
      if (target === 'breaker') targetGroup.position.x -= 0.85;
    }
    const key = active ? `${active.id}:${active.stage}:${active.stationIndex}:${active.practice}` : 'idle';
    if (key !== lastScreenKey) {
      lastScreenKey = key;
      archiveScreen.draw(target === 'archive', active ? CRISIS_DEFINITIONS[active.id].title : '');
      backupScreen.draw(target === 'backup', active ? CRISIS_DEFINITIONS[active.id].title : '');
      if (target && active) drawTarget(target, active.practice);
    }
    interactables.forEach((item) => {
      const selected = item.id === `crisis_${target}`;
      item.hint = selected ? 'Tujuan insiden aktif · Buka konsol dan ikuti instruksi'
        : 'Konsol tim · Periksa saat insiden atau latihan';
    });
  };

  const update = (_dt: number, elapsed: number) => {
    const actualBrightness = relevantLights.reduce((sum, light) => sum + (light.visible ? light.intensity : 0), 0);
    const lightLevel = relevantLights.length
      ? THREE.MathUtils.clamp(actualBrightness / baselineBrightness, 0, 1) : 1;
    const brightness = lightLevel < 0.12 ? 0 : lightLevel;
    const active = activeFieldwork && target !== null && !bossActive;
    targetGroup.visible = active && brightness > 0;
    ringMaterial.opacity = (quality === 'high' ? 0.34 : 0.27) * brightness;
    labelMaterial.opacity = 0.9 * brightness;
    targetLabel.rotation.y = Math.atan2(camera.position.x - targetGroup.position.x,
      camera.position.z - targetGroup.position.z);
    // A slow, centimetre-scale bob adds presence without flashing or moving the target root.
    targetLabel.position.y = 1.95 + (quality === 'low' ? 0 : Math.sin(elapsed * 1.3) * 0.016);
    archiveScreen.mat.emissiveIntensity = (active && target === 'archive' ? 0.3 : 0.14) * brightness;
    backupScreen.mat.emissiveIntensity = (active && target === 'backup' ? 0.3 : 0.14) * brightness;
    indicatorMaterial.emissiveIntensity = 0.14 * brightness;
  };

  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    decorations.visible = q !== 'low';
    group.traverse((object) => {
      const part = object as THREE.Mesh;
      if (part.isMesh) {
        part.castShadow = q === 'high' && part.userData.crisisShadowCaster === true;
        part.receiveShadow = q === 'high';
      }
    });
  };
  const setBossActive = (active: boolean) => {
    bossActive = active;
    targetGroup.visible = !active && activeFieldwork && target !== null;
    if (active) {
      archiveScreen.draw(false, '');
      backupScreen.draw(false, '');
      lastScreenKey = '';
    }
  };
  const reset = () => {
    target = null;
    activeFieldwork = false;
    bossActive = false;
    lastScreenKey = '';
    targetGroup.visible = false;
    targetLabel.position.y = 1.95;
    targetLabel.rotation.set(0, 0, 0);
    archiveScreen.draw(false, '');
    backupScreen.draw(false, '');
    setQuality(quality);
  };
  setQuality(quality);
  return { props, interactables, colliders, update, reset, setState, setQuality, setBossActive };
}
