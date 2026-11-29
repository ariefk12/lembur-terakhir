import * as THREE from 'three';
import type { GraphicsQuality } from './types';
import type { SpatialCue } from './spatial-audio';
import { HORROR_ANCHORS, HORROR_PHONE_POSITION, type HorrorEvent } from './horror-director';

function createRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.42, midRgba);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Permanent mundane fixtures with finite, reversible local animation; never anomaly props. */
export function buildHorrorWorld(scene: THREE.Scene, camera: THREE.PerspectiveCamera, _colliders: THREE.Box3[]) {
  const group = new THREE.Group(); group.name = 'buildingAmbientFixtures'; scene.add(group);
  const box = new THREE.BoxGeometry(1, 1, 1), metal = new THREE.MeshStandardMaterial({ color: 0x394a48, roughness: .82 });
  const grille = new THREE.InstancedMesh(box, metal, Object.keys(HORROR_ANCHORS).length * 8);
  let instance = 0; const matrix = new THREE.Matrix4(), transform = new THREE.Object3D();
  const put = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    transform.position.set(x, y, z); transform.scale.set(w, h, d); transform.rotation.set(0, 0, 0);
    transform.updateMatrix(); matrix.copy(transform.matrix); grille.setMatrixAt(instance++, matrix);
  };
  Object.values(HORROR_ANCHORS).forEach((p) => {
    put(p.x, 3.555, p.z, .77, .025, .48); put(p.x, 3.535, p.z, .66, .025, .38);
    for (let i = 0; i < 6; i++) put(p.x - .27 + i * .108, 3.51, p.z, .025, .018, .34);
  });
  grille.instanceMatrix.needsUpdate = true; grille.computeBoundingSphere(); group.add(grille);
  const phone = new THREE.Group(); phone.position.set(HORROR_PHONE_POSITION.x, HORROR_PHONE_POSITION.y, HORROR_PHONE_POSITION.z);
  phone.rotation.y = Math.PI / 2; group.add(phone);
  const part = (parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new THREE.Mesh(box, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
  };
  part(phone, metal, 0, 0, 0, .24, .42, .07);
  const receiver = new THREE.Group(); receiver.position.set(-.055, .01, .065); phone.add(receiver);
  const receiverMaterial = new THREE.MeshStandardMaterial({ color: 0x7b8172, roughness: .9 });
  part(receiver, receiverMaterial, 0, 0, 0, .055, .28, .055);
  for (const y of [-.12, .12]) part(receiver, receiverMaterial, 0, y, .015, .105, .07, .07);
  const keys = new THREE.InstancedMesh(box, receiverMaterial, 9);
  for (let i = 0; i < 9; i++) {
    transform.position.set(.055 + i % 3 * .026, .045 - Math.floor(i / 3) * .035, .043);
    transform.scale.set(.018, .019, .012); transform.updateMatrix(); keys.setMatrixAt(i, transform.matrix);
  }
  phone.add(keys);
  const ledMaterial = new THREE.MeshBasicMaterial({ color: 0x7e9c7e });
  part(phone, ledMaterial, .045, .15, .04, .035, .014, .007);
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 256; labelCanvas.height = 64;
  const context = labelCanvas.getContext('2d');
  if (context) { context.fillStyle = '#6e786b'; context.fillRect(0, 0, 256, 64); context.fillStyle = '#172622'; context.font = 'bold 27px monospace'; context.textAlign = 'center'; context.fillText('TELEPON GEDUNG', 128, 43, 245); }
  const labelTexture = new THREE.CanvasTexture(labelCanvas); labelTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.32, .08), new THREE.MeshStandardMaterial({ map: labelTexture, roughness: 1 }));
  label.position.set(0, -.29, .045); phone.add(label);

  const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext('2d');
  if (shadowContext) { shadowContext.clearRect(0, 0, 128, 128); for (let i = 0; i < 6; i++) {
    shadowContext.fillStyle = 'rgba(22,40,44,.38)'; shadowContext.fillRect(12 + i * 18, 10, 8, 108);
  } }
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas); shadowTexture.colorSpace = THREE.SRGBColorSpace;
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), shadowMaterial);
  sweep.rotation.x = -Math.PI / 2; sweep.visible = false; group.add(sweep);
  const dustGeometry = new THREE.BufferGeometry(), positions = new Float32Array(24 * 3);
  for (let i = 0; i < 24; i++) { positions[i * 3] = ((i * 37 % 23) / 23 - .5) * .6; positions[i * 3 + 1] = -(i % 8) * .16; positions[i * 3 + 2] = ((i * 19 % 31) / 31 - .5) * .5; }
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMaterial = new THREE.PointsMaterial({ color: 0x99adb2, size: .025, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeometry, dustMaterial); dust.visible = false; group.add(dust);

  // Flicker beat visuals (reusable ceiling dip strip + spark billboard; zero extra lights)
  const flickerStripMat = new THREE.MeshBasicMaterial({ color: 0xbfd8cf, transparent: true, opacity: 0, depthWrite: false });
  const flickerStrip = new THREE.Mesh(box, flickerStripMat);
  flickerStrip.scale.set(1.12, 0.032, 0.22);
  flickerStrip.visible = false;
  group.add(flickerStrip);

  const sparkTexture = createRadialGlowTexture('rgba(232, 248, 255, 0.95)', 'rgba(130, 210, 200, 0.35)');
  const sparkMat = new THREE.SpriteMaterial({
    map: sparkTexture,
    color: 0xd8f3ec,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparkSprite = new THREE.Sprite(sparkMat);
  sparkSprite.scale.set(0.95, 0.65, 1);
  sparkSprite.visible = false;
  group.add(sparkSprite);

  // Whisper beat subtle vapor wisp (only visible on non-low quality)
  const whisperTexture = createRadialGlowTexture('rgba(165, 196, 210, 0.45)', 'rgba(95, 130, 155, 0.14)');
  const whisperMat = new THREE.SpriteMaterial({
    map: whisperTexture,
    color: 0xaecad6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const whisperSprite = new THREE.Sprite(whisperMat);
  whisperSprite.scale.set(0.85, 0.9, 1);
  whisperSprite.visible = false;
  group.add(whisperSprite);

  // Silhouette beat (tall shadowy tie-wearing apparition peeking at edge of doorway/corridor)
  const silhouetteRoot = new THREE.Group();
  silhouetteRoot.visible = false;
  group.add(silhouetteRoot);
  const silhouetteBody = new THREE.Group();
  silhouetteRoot.add(silhouetteBody);

  const silhouetteDarkMat = new THREE.MeshBasicMaterial({
    color: 0x070b10,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const silhouetteTieMat = new THREE.MeshBasicMaterial({
    color: 0x881337,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const silhouetteEyeMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  part(silhouetteBody, silhouetteDarkMat, 0, 0.52, 0, 0.32, 0.98, 0.14); // lower coat
  part(silhouetteBody, silhouetteDarkMat, 0, 1.24, 0, 0.44, 0.58, 0.16); // chest & shoulders
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), silhouetteDarkMat);
  headMesh.position.set(0, 1.69, 0);
  headMesh.scale.set(0.92, 1.15, 0.92);
  silhouetteBody.add(headMesh);
  part(silhouetteBody, silhouetteTieMat, 0, 1.24, 0.088, 0.065, 0.38, 0.014); // crimson necktie
  for (const sx of [-0.04, 0.04]) {
    part(silhouetteBody, silhouetteEyeMat, sx, 1.71, 0.1, 0.018, 0.012, 0.01);
  }

  let active: HorrorEvent | null = null;
  let age = 0;
  let quality: GraphicsQuality = 'medium';
  let announced = false;
  let whisperEchoSent = false;

  const reset = () => {
    active = null;
    age = 0;
    announced = false;
    whisperEchoSent = false;
    receiver.rotation.set(0, 0, 0);
    ledMaterial.color.setHex(0x7e9c7e);
    dust.visible = sweep.visible = false;
    dustMaterial.opacity = shadowMaterial.opacity = 0;
    flickerStrip.visible = sparkSprite.visible = false;
    flickerStripMat.opacity = sparkMat.opacity = 0;
    whisperSprite.visible = false;
    whisperMat.opacity = 0;
    silhouetteRoot.visible = false;
    silhouetteBody.position.set(0, 0, 0);
    silhouetteBody.rotation.set(0, 0, 0);
    silhouetteDarkMat.opacity = silhouetteTieMat.opacity = silhouetteEyeMat.opacity = 0;
  };

  const update = (
    dt: number,
    _elapsed: number,
    event?: HorrorEvent | null
  ): { sounds: SpatialCue[]; phoneRing: boolean; whisperStinger?: boolean } => {
    const sounds: SpatialCue[] = [];
    let phoneRing = false;
    let whisperStinger = false;

    if (dt > 0 && event && event.id !== active?.id) {
      reset();
      active = { ...event, position: { ...event.position } };
    }
    if (!active) return { sounds, phoneRing };

    if (Number.isFinite(dt) && dt > 0) age += Math.min(.25, dt);
    if (age >= active.duration) {
      reset();
      return { sounds, phoneRing };
    }

    const p = active.position;
    const t = age / active.duration;
    const fade = Math.sin(Math.PI * t);

    if (dt > 0 && !announced) {
      announced = true;
      if (active.kind === 'phone') {
        phoneRing = true;
      } else if (active.kind === 'flicker') {
        sounds.push({
          type: 'knock',
          position: { x: p.x, y: 3.4, z: p.z },
          intensity: 0.15,
          surface: 'metal',
          source: 'building-ambient',
        });
      } else if (active.kind === 'whisper') {
        whisperStinger = true;
        sounds.push({
          type: 'footstep',
          position: { x: p.x, y: 1.55, z: p.z },
          intensity: 0.18,
          surface: 'carpet',
          source: 'building-ambient',
        });
      } else if (active.kind === 'silhouette') {
        sounds.push({
          type: 'footstep',
          position: { x: p.x, y: 0.25, z: p.z },
          intensity: 0.14,
          surface: 'carpet',
          source: 'building-ambient',
        });
      } else {
        sounds.push({
          type: active.kind === 'draft' ? 'knock' : 'footstep',
          position: { x: p.x, y: active.kind === 'draft' ? 3.3 : .15, z: p.z },
          intensity: active.kind === 'draft' ? .18 : .14,
          source: 'building-ambient',
        });
      }
    }

    if (active.kind === 'phone') {
      receiver.rotation.z = Math.sin(age * 13) * .028 * fade;
      ledMaterial.color.setRGB(.32 + fade * .16, .39 + fade * .15, .3);
    } else if (active.kind === 'flicker') {
      const stutter = Math.sin(age * 42) * Math.cos(age * 19);
      const pulse = Math.max(0, 0.45 + 0.55 * stutter) * fade * active.strength;
      flickerStrip.visible = true;
      flickerStrip.position.set(p.x, 3.53, p.z);
      flickerStripMat.opacity = pulse * 0.72;
      sparkSprite.visible = quality !== 'low';
      sparkSprite.position.set(p.x + Math.sin(age * 24) * 0.18, 3.42, p.z);
      sparkMat.opacity = pulse * 0.65;
      sparkSprite.scale.setScalar(0.65 + pulse * 0.55);
    } else if (active.kind === 'whisper') {
      whisperSprite.visible = quality !== 'low';
      whisperSprite.position.set(p.x + Math.sin(age * 1.4) * 0.18, 1.55 + age * 0.08, p.z);
      whisperMat.opacity = fade * 0.16 * active.strength;
      if (dt > 0 && !whisperEchoSent && age >= 0.68) {
        whisperEchoSent = true;
        sounds.push({
          type: 'knock',
          position: { x: p.x + 0.45, y: 1.55, z: p.z - 0.35 },
          intensity: 0.12,
          surface: 'wood',
          source: 'building-ambient',
        });
      }
    } else if (active.kind === 'silhouette') {
      silhouetteRoot.visible = true;
      silhouetteRoot.position.set(p.x, 0, p.z);
      silhouetteRoot.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
      const peekEnvelope = Math.sin(Math.min(1, t * 1.25) * Math.PI);
      silhouetteBody.position.x = (1 - peekEnvelope) * 0.24;
      silhouetteBody.rotation.z = 0.055 * peekEnvelope;
      const alpha = fade * 0.84;
      silhouetteDarkMat.opacity = alpha;
      silhouetteTieMat.opacity = alpha * 0.92;
      silhouetteEyeMat.opacity = alpha * 0.78;
    } else {
      dust.visible = quality !== 'low' && active.kind === 'draft';
      sweep.visible = quality !== 'low';
      dust.position.set(p.x + Math.sin(age * .8) * .12, p.y - age * .12, p.z);
      dustMaterial.opacity = fade * .16 * active.strength;
      sweep.position.set(p.x + Math.sin(age * .65) * .18, .012, p.z);
      sweep.rotation.z = age * .035;
      shadowMaterial.opacity = fade * .065 * active.strength;
    }
    // Ambient fixtures are ordinary architecture; they do not become evidence targets.
    return { sounds, phoneRing, ...(whisperStinger ? { whisperStinger } : {}) };
  };

  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    if (q === 'low') {
      dust.visible = sweep.visible = sparkSprite.visible = whisperSprite.visible = false;
    }
  };

  return {
    update,
    reset,
    setQuality,
    getSnapshot: () => ({
      active: active ? { ...active } : null,
      age,
      quality,
      receiverTilt: receiver.rotation.z,
      visibleDust: dust.visible,
      visibleSweep: sweep.visible,
      visibleFlicker: flickerStrip.visible,
      visibleSilhouette: silhouetteRoot.visible,
      cameraDistance: active
        ? camera.position.distanceTo(new THREE.Vector3(active.position.x, active.position.y, active.position.z))
        : null,
    }),
  };
}
