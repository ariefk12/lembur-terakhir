import * as THREE from 'three';
import { SECURITY_CAMERAS, SECURITY_CONSOLE } from './security';
import type { SecurityCameraId } from './security';
import type { GraphicsQuality, Interactable } from './types';

/** Eight real, stable camera views; the caller renders one view on the main canvas. */
export function buildSecurityWorld(
  scene: THREE.Scene,
  _playerCamera: THREE.PerspectiveCamera,
  onOpen: () => void
): {
  props: Record<string, THREE.Object3D>;
  interactables: Interactable[];
  getCamera(id: SecurityCameraId, aspect?: number): THREE.PerspectiveCamera;
  signalBroadcast(id: SecurityCameraId): void;
  update(dt: number, elapsed: number): void;
  reset(): void;
  setQuality(q: GraphicsQuality): void;
} {
  // These devices belong to this subsystem, outside the office anomaly registry.
  const group = new THREE.Group();
  group.name = 'securityWorld';
  scene.add(group);
  const props: Record<string, THREE.Object3D> = { securityWorld: group };
  const cameras = new Map<SecurityCameraId, THREE.PerspectiveCamera>();
  const speakers = new Map<SecurityCameraId, { led: THREE.MeshBasicMaterial; remaining: number }>();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const mat = (color: THREE.ColorRepresentation, roughness = 0.75, metalness = 0.2) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const shell = mat(0x778a82), dark = mat(0x1c3033), metal = mat(0x9ba79a, 0.43, 0.52);
  const lensMaterial = mat(0x2d454c, 0.17, 0.55);
  const baseLedColor = new THREE.Color(0x6d9784), broadcastLedColor = new THREE.Color(0xd2ac63);
  const decoration = new THREE.Group();
  group.add(decoration);
  const part = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  };

  const speakerGrilles: THREE.Matrix4[] = [];
  const grillePosition = new THREE.Vector3(), grilleScale = new THREE.Vector3(0.2, 0.011, 0.012);
  const grilleQuaternion = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const sphereGeometry = new THREE.SphereGeometry(1, 8, 6);
  const lensGeometry = new THREE.CylinderGeometry(0.065, 0.072, 0.075, 12);
  SECURITY_CAMERAS.forEach((definition) => {
    const view = new THREE.PerspectiveCamera(73, 16 / 9, 0.12, 75);
    view.name = `security_view_${definition.id}`;
    view.position.set(definition.position.x, definition.position.y, definition.position.z);
    view.lookAt(definition.lookAt.x, definition.lookAt.y, definition.lookAt.z);
    view.updateMatrixWorld(true);
    scene.add(view);
    cameras.set(definition.id, view);

    const device = new THREE.Group();
    device.name = `security_camera_${definition.id}`;
    device.position.copy(view.position);
    group.add(device);
    props[device.name] = device;
    part(device, boxGeometry, metal, 0, (3.56 - view.position.y) / 2, 0,
      0.055, 3.56 - view.position.y, 0.055);
    part(device, boxGeometry, shell, 0, 3.55 - view.position.y, 0, 0.23, 0.055, 0.23);
    const housing = new THREE.Group();
    housing.quaternion.copy(view.quaternion);
    device.add(housing);
    // Camera geometry sits behind the lens plane, so its own feed stays unobstructed.
    part(housing, boxGeometry, shell, 0, 0, 0.22, 0.28, 0.18, 0.36);
    part(housing, boxGeometry, dark, 0, 0, 0.032, 0.255, 0.155, 0.025);
    const lens = new THREE.Mesh(lensGeometry, lensMaterial);
    lens.position.z = 0.012;
    lens.rotation.x = Math.PI / 2;
    housing.add(lens);
    part(housing, sphereGeometry, new THREE.MeshBasicMaterial({ color: 0x78968a }),
      0.1, 0.046, 0.012, 0.011, 0.011, 0.009);

    const speaker = new THREE.Group();
    speaker.name = `security_speaker_${definition.id}`;
    // Keep the PA enclosure overhead so nearby cameras see the room below it.
    speaker.position.set(definition.speaker.x, 3.3, definition.speaker.z);
    const yaw = Math.atan2(definition.lookAt.x - definition.speaker.x,
      definition.lookAt.z - definition.speaker.z);
    speaker.rotation.y = yaw;
    group.add(speaker);
    props[speaker.name] = speaker;
    part(speaker, boxGeometry, metal, 0, 0.13, 0, 0.04, 0.26, 0.04);
    part(speaker, boxGeometry, shell, 0, 0, 0, 0.29, 0.33, 0.15);
    part(speaker, boxGeometry, dark, 0, 0, 0.079, 0.24, 0.25, 0.012);
    const led = new THREE.MeshBasicMaterial({ color: baseLedColor });
    part(speaker, sphereGeometry, led, 0.093, -0.133, 0.083, 0.016, 0.012, 0.009);
    speakers.set(definition.id, { led, remaining: 0 });
    // All grille slats use one instanced draw, across the PA speakers.
    grilleQuaternion.setFromAxisAngle(yAxis, yaw);
    for (let i = 0; i < 6; i++) {
      grillePosition.set(0, -0.09 + i * 0.036, 0.088).applyQuaternion(grilleQuaternion).add(speaker.position);
      speakerGrilles.push(new THREE.Matrix4().compose(grillePosition, grilleQuaternion, grilleScale));
    }
  });
  const grilles = new THREE.InstancedMesh(boxGeometry, metal, speakerGrilles.length);
  speakerGrilles.forEach((matrix, index) => grilles.setMatrixAt(index, matrix));
  grilles.instanceMatrix.needsUpdate = true;
  grilles.computeBoundingSphere();
  decoration.add(grilles);

  const kiosk = new THREE.Group();
  kiosk.name = 'security_console';
  kiosk.position.set(SECURITY_CONSOLE.position.x, 0, SECURITY_CONSOLE.position.z);
  group.add(kiosk);
  props[kiosk.name] = kiosk;
  part(kiosk, boxGeometry, dark, 0, 0.045, 0, 0.68, 0.09, 0.42);
  part(kiosk, boxGeometry, shell, 0, 0.46, -0.08, 0.45, 0.88, 0.23);
  part(kiosk, boxGeometry, dark, 0, 0.93, 0, 1.04, 0.075, 0.5);
  part(kiosk, boxGeometry, shell, 0, 1.35, -0.11, 1.03, 0.59, 0.085);

  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 384;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#10292c'; context.fillRect(0, 0, 768, 384);
    context.fillStyle = '#a6c4aa'; context.font = 'bold 41px monospace';
    context.textAlign = 'center'; context.fillText('POS KENDALI K3', 384, 62);
    SECURITY_CAMERAS.forEach((definition, index) => {
      const x = 24 + (index % 4) * 182, y = 96 + Math.floor(index / 4) * 116;
      context.fillStyle = '#203d3d'; context.fillRect(x, y, 174, 98);
      context.fillStyle = '#4e7265';
      context.fillRect(x + 10, y + 12, 154, 1); context.fillRect(x + 10, y + 36, 154, 1);
      context.fillStyle = '#b7c3a8'; context.font = 'bold 15px sans-serif';
      context.fillText(definition.name, x + 87, y + 70, 160);
    });
    context.fillStyle = '#b4b58d'; context.font = '23px monospace';
    context.fillText(`${SECURITY_CAMERAS.length} KAMERA / RADIO TIM / PENGERAS SUARA`, 384, 366);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.465), new THREE.MeshStandardMaterial({
    map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.6,
  })); screen.position.set(0, 1.35, -0.063); kiosk.add(screen);
  const keyboardMatrices: THREE.Matrix4[] = [];
  const keyScale = new THREE.Vector3(0.063, 0.009, 0.035), identity = new THREE.Quaternion();
  const keyPosition = new THREE.Vector3();
  for (let row = 0; row < 3; row++) for (let col = 0; col < 9; col++) {
    keyPosition.set(SECURITY_CONSOLE.position.x - 0.32 + col * 0.08, 0.976,
      SECURITY_CONSOLE.position.z - 0.04 + row * 0.07);
    keyboardMatrices.push(new THREE.Matrix4().compose(keyPosition, identity, keyScale));
  }
  const keys = new THREE.InstancedMesh(boxGeometry, metal, keyboardMatrices.length);
  keyboardMatrices.forEach((matrix, index) => keys.setMatrixAt(index, matrix));
  keys.instanceMatrix.needsUpdate = true; keys.computeBoundingSphere(); decoration.add(keys);
  const interactables: Interactable[] = [{
    id: 'security_console', label: 'Buka Pos Kendali K3 · CCTV & Radio',
    hint: 'Pantau delapan kamera, beri aba-aba rekan, atau gunakan pengeras suara',
    position: new THREE.Vector3(SECURITY_CONSOLE.position.x, 1.3, SECURITY_CONSOLE.position.z),
    radius: SECURITY_CONSOLE.radius, onInteract: onOpen,
  }];

  const getCamera = (id: SecurityCameraId, aspect = 16 / 9) => {
    const view = cameras.get(id) ?? cameras.values().next().value!;
    if (Number.isFinite(aspect) && aspect > 0 && Math.abs(view.aspect - aspect) > 0.0001) {
      view.aspect = aspect; view.updateProjectionMatrix();
    }
    return view;
  };
  const signalBroadcast = (id: SecurityCameraId) => {
    const speaker = speakers.get(id);
    if (speaker) { speaker.remaining = 1.4; speaker.led.color.copy(broadcastLedColor); }
  };
  const update = (dt: number, _elapsed: number) => {
    if (dt <= 0) return;
    speakers.forEach((speaker) => {
      speaker.remaining = Math.max(0, speaker.remaining - Math.min(dt, 0.1));
      speaker.led.color.copy(baseLedColor).lerp(broadcastLedColor,
        speaker.remaining > 0 ? Math.min(1, speaker.remaining / 0.9) : 0);
    });
  };
  const reset = () => {
    speakers.forEach((speaker) => { speaker.remaining = 0; speaker.led.color.copy(baseLedColor); });
  };
  const setQuality = (quality: GraphicsQuality) => {
    decoration.visible = quality !== 'low';
    group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) { mesh.castShadow = false; mesh.receiveShadow = quality === 'high'; }
    });
  };
  reset(); setQuality('medium');
  return { props, interactables, getCamera, signalBroadcast, update, reset, setQuality };
}
