import * as THREE from 'three';
import { AnomalyCategory, AnomalyDef, OfficeContext } from './types';
import { ANNEX_ANOMALIES } from './annex-anomalies';
import { CAMPUS_ANOMALIES } from './campus-anomalies';
import { GHOST_ANOMALIES } from './ghost-world';
import { WEST_ANOMALIES } from './west-anomalies';

export const ANOMALY_CATEGORY_LABELS: Record<AnomalyCategory, string> = {
  visual: 'Anomali Visual & Properti Kantor',
  horror: 'Anomali Horor Urban & Sosok Astral',
  satire: 'Anomali Satir Budak Korporat',
  audio: 'Anomali Gangguan Suara & Lingkungan',
};

interface SavedTransform {
  obj: THREE.Object3D;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: THREE.Vector3;
  visible: boolean;
}

interface SavedLight {
  light: THREE.Light;
  color: THREE.Color;
  intensity: number;
}

interface SavedTexture {
  tex: THREE.CanvasTexture;
  imageData: ImageData | null;
}

function saveTransform(obj: THREE.Object3D | undefined): SavedTransform | null {
  if (!obj) return null;
  return {
    obj,
    pos: obj.position.clone(),
    rot: obj.rotation.clone(),
    scale: obj.scale.clone(),
    visible: obj.visible,
  };
}

function restoreTransforms(list: (SavedTransform | null)[]) {
  for (const item of list) {
    if (!item) continue;
    item.obj.position.copy(item.pos);
    item.obj.rotation.copy(item.rot);
    item.obj.scale.copy(item.scale);
    item.obj.visible = item.visible;
  }
}

function saveLight(light: THREE.Light | undefined): SavedLight | null {
  if (!light) return null;
  return {
    light,
    color: light.color.clone(),
    intensity: light.intensity,
  };
}

function restoreLights(list: (SavedLight | null)[]) {
  for (const item of list) {
    if (!item) continue;
    item.light.color.copy(item.color);
    item.light.intensity = item.intensity;
  }
}

function saveTexture(tex: THREE.CanvasTexture | undefined): SavedTexture | null {
  if (!tex || !tex.image) return null;
  const canvas = tex.image as HTMLCanvasElement;
  if (typeof canvas.getContext !== 'function') return null;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return null;
  try {
    const imageData = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
    return { tex, imageData };
  } catch {
    return null;
  }
}

function restoreTexture(saved: SavedTexture | null) {
  if (!saved || !saved.imageData) return;
  const canvas = saved.tex.image as HTMLCanvasElement;
  const ctx2d = canvas.getContext('2d');
  if (ctx2d) {
    ctx2d.putImageData(saved.imageData, 0, 0);
    saved.tex.needsUpdate = true;
  }
}

interface SavedMaterialState {
  mat: THREE.Material;
  colorHex?: number;
  emissiveHex?: number;
  emissiveIntensity?: number;
  opacity: number;
  transparent: boolean;
}

function saveTreeMaterials(
  root: THREE.Object3D | undefined,
  predicate?: (mat: THREE.Material) => boolean
): SavedMaterialState[] {
  if (!root) return [];
  const seen = new Set<THREE.Material>();
  const saved: SavedMaterialState[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (seen.has(mat)) return;
      if (predicate && !predicate(mat)) return;
      seen.add(mat);
      const std = mat as THREE.MeshStandardMaterial;
      saved.push({
        mat,
        colorHex: std.color ? std.color.getHex() : undefined,
        emissiveHex: std.emissive ? std.emissive.getHex() : undefined,
        emissiveIntensity: std.emissiveIntensity,
        opacity: mat.opacity,
        transparent: mat.transparent,
      });
    });
  });
  return saved;
}

function restoreTreeMaterials(saved: SavedMaterialState[]) {
  for (const item of saved) {
    const std = item.mat as THREE.MeshStandardMaterial;
    if (item.colorHex !== undefined && std.color) {
      std.color.setHex(item.colorHex);
    }
    if (item.emissiveHex !== undefined && std.emissive) {
      std.emissive.setHex(item.emissiveHex);
    }
    if (item.emissiveIntensity !== undefined) {
      std.emissiveIntensity = item.emissiveIntensity;
    }
    item.mat.opacity = item.opacity;
    item.mat.transparent = item.transparent;
    item.mat.needsUpdate = true;
  }
}

function getContainer(ctx: OfficeContext): THREE.Group {
  const existing = ctx.props['anomalyContainer'];
  if (existing && existing instanceof THREE.Group) {
    return existing;
  }
  const group = new THREE.Group();
  group.name = 'anomalyContainerFallback';
  ctx.scene.add(group);
  ctx.props['anomalyContainer'] = group;
  return group;
}

function disposeObjectTree(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const renderable = obj as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (renderable.geometry) {
      geometries.add(renderable.geometry);
    }
    const mat = renderable.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((m) => {
    const std = m as THREE.MeshStandardMaterial;
    if (std.map) textures.add(std.map);
    if (std.emissiveMap) textures.add(std.emissiveMap);
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
  root.parent?.remove(root);
}

function disposeContainerChildren(ctx: OfficeContext) {
  const container = ctx.props['anomalyContainer'];
  if (!container) return;
  while (container.children.length > 0) {
    disposeObjectTree(container.children[0]);
  }
}

function getPropWorldPos(
  ctx: OfficeContext,
  key: string,
  fallback: THREE.Vector3
): THREE.Vector3 {
  const obj = ctx.props[key];
  if (obj) {
    const target = new THREE.Vector3();
    obj.getWorldPosition(target);
    return target;
  }
  return fallback.clone();
}

function makeTextBannerMesh(
  lines: string[],
  opts: {
    width?: number;
    height?: number;
    bgColor?: string;
    borderColor?: string;
    textColor?: string;
    subTextColor?: string;
    fontSize?: number;
    doubleSided?: boolean;
  } = {}
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;

  c.fillStyle = opts.bgColor ?? '#1a0000';
  c.fillRect(0, 0, canvas.width, canvas.height);

  c.strokeStyle = opts.borderColor ?? '#ff2222';
  c.lineWidth = 18;
  c.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  const fontSize = opts.fontSize ?? 54;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const totalHeight = lines.length * (fontSize * 1.35);
  const startY = canvas.height / 2 - totalHeight / 2 + fontSize * 0.65;

  lines.forEach((line, idx) => {
    c.font = `bold ${idx === 0 ? fontSize : Math.round(fontSize * 0.82)}px "Courier New", monospace`;
    c.fillStyle = idx === 0 ? (opts.textColor ?? '#ff3333') : (opts.subTextColor ?? '#ffeeaa');
    c.fillText(line, canvas.width / 2, startY + idx * (fontSize * 1.35), canvas.width - 80);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(opts.width ?? 2.4, opts.height ?? 1.2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: opts.doubleSided !== false ? THREE.DoubleSide : THREE.FrontSide,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds a procedural 3D Pocong with a corporate blue ID Lanyard
 */
function buildPocongMesh(lanyardText = 'STAFF LEMBUR'): THREE.Group {
  const group = new THREE.Group();

  const shroudMat = new THREE.MeshStandardMaterial({
    color: 0xeeece6,
    roughness: 0.85,
    emissive: 0x22221a,
  });

  // Lower body wrapped shroud
  const bodyGeo = new THREE.CylinderGeometry(0.28, 0.18, 1.35, 12);
  const body = new THREE.Mesh(bodyGeo, shroudMat);
  body.position.y = 0.68;
  group.add(body);

  // Head wrapped shroud
  const headGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const head = new THREE.Mesh(headGeo, shroudMat);
  head.scale.set(0.95, 1.18, 0.95);
  head.position.y = 1.52;
  group.add(head);

  // Top knot (ikatan pocong di atas kepala)
  const knotGeo = new THREE.ConeGeometry(0.12, 0.28, 8);
  const knot = new THREE.Mesh(knotGeo, shroudMat);
  knot.position.y = 1.86;
  group.add(knot);

  // Hollow dark face opening
  const faceMat = new THREE.MeshBasicMaterial({ color: 0x151215 });
  const faceGeo = new THREE.SphereGeometry(0.17, 10, 10);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.set(0, 1.51, 0.12);
  group.add(face);

  // Glowing red eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1111 });
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.065, 1.54, 0.26);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.065, 1.54, 0.26);
  group.add(leftEye, rightEye);

  // Corporate Blue Lanyard Strap around neck
  const strapMat = new THREE.MeshBasicMaterial({ color: 0x0066ff });
  const strapGeo = new THREE.TorusGeometry(0.22, 0.02, 6, 16);
  const strap = new THREE.Mesh(strapGeo, strapMat);
  strap.rotation.x = Math.PI / 2 + 0.35;
  strap.position.set(0, 1.22, 0.08);
  group.add(strap);

  // ID Card Badge hanging on chest
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = 256;
  cardCanvas.height = 384;
  const c = cardCanvas.getContext('2d')!;
  c.fillStyle = '#0055dd';
  c.fillRect(0, 0, 256, 90);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 90, 256, 294);
  c.fillStyle = '#ffffff';
  c.font = 'bold 28px sans-serif';
  c.textAlign = 'center';
  c.fillText('ID CARD', 128, 55);
  c.fillStyle = '#111111';
  c.font = 'bold 24px monospace';
  c.fillText(lanyardText, 128, 220);
  c.fillStyle = '#cc0000';
  c.font = 'bold 22px monospace';
  c.fillText('KONTRAK ABADI', 128, 270);

  const cardTex = new THREE.CanvasTexture(cardCanvas);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  const cardGeo = new THREE.PlaneGeometry(0.22, 0.32);
  const cardMat = new THREE.MeshBasicMaterial({ map: cardTex, side: THREE.DoubleSide });
  const card = new THREE.Mesh(cardGeo, cardMat);
  card.position.set(0, 0.98, 0.29);
  group.add(card);

  return group;
}

/**
 * Builds a procedural 3D Kuntilanak with long black hair and white dress
 */
function buildKuntilanakMesh(): THREE.Group {
  const group = new THREE.Group();

  const dressMat = new THREE.MeshStandardMaterial({
    color: 0xe8e8ee,
    roughness: 0.9,
    emissive: 0x1a1a24,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x09090c,
    roughness: 0.95,
  });

  // White flowing dress
  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.35, 10), dressMat);
  torso.position.y = 0.68;
  group.add(torso);

  // Pale head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xd8dfd8 })
  );
  head.position.y = 1.45;
  group.add(head);

  // Long black hair covering face & back
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.15, 0.26), hairMat);
  hairBack.position.set(0, 1.08, -0.05);
  group.add(hairBack);

  const hairFrontL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.14), hairMat);
  hairFrontL.position.set(-0.12, 1.15, 0.14);
  const hairFrontR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.14), hairMat);
  hairFrontR.position.set(0.12, 1.15, 0.14);
  group.add(hairFrontL, hairFrontR);

  // Glowing red eyes peeking between hair
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeL.position.set(-0.045, 1.46, 0.2);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeR.position.set(0.045, 1.46, 0.2);
  group.add(eyeL, eyeR);

  return group;
}

/**
 * Builds a pale skeletal hand mesh for horror anomalies reaching through vents/desks.
 */
function buildPaleHandMesh(scale = 1): THREE.Group {
  const hand = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x1e293b,
    emissiveIntensity: 0.25,
    roughness: 0.65,
  });
  const nailMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.14, 8), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.z = 0.04;
  hand.add(wrist);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.034, 0.11), skinMat);
  palm.position.set(0, 0, 0.14);
  hand.add(palm);

  const fingerSpecs = [
    { x: -0.044, len: 0.11, rz: 0.14 },
    { x: -0.016, len: 0.135, rz: 0.05 },
    { x: 0.014, len: 0.14, rz: -0.03 },
    { x: 0.042, len: 0.115, rz: -0.12 },
  ];
  fingerSpecs.forEach((f) => {
    const fingerGroup = new THREE.Group();
    fingerGroup.position.set(f.x, 0, 0.19);
    fingerGroup.rotation.z = f.rz;
    fingerGroup.rotation.x = 0.28;

    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, f.len, 6), skinMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = f.len * 0.5;
    fingerGroup.add(seg1);

    const seg2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.011, f.len * 0.65, 6),
      skinMat
    );
    seg2.rotation.x = Math.PI / 2 + 0.55;
    seg2.position.set(0, -0.018, f.len + 0.024);
    fingerGroup.add(seg2);

    const nail = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.022, 5), nailMat);
    nail.rotation.x = Math.PI / 2 + 0.55;
    nail.position.set(0, -0.036, f.len + 0.055);
    fingerGroup.add(nail);

    hand.add(fingerGroup);
  });

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.085, 6), skinMat);
  thumb.rotation.set(Math.PI / 2 + 0.3, 0, 0.65);
  thumb.position.set(-0.072, -0.01, 0.17);
  hand.add(thumb);

  hand.scale.setScalar(scale);
  return hand;
}

/**
 * Builds an iconic Indonesian red plastic monoblock chair ("Kursi Plastik Kondangan").
 */
function buildPlasticRedChairMesh(): THREE.Group {
  const chair = new THREE.Group();
  const redPlasticMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.08,
  });

  // Seat base
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.44), redPlasticMat);
  seat.position.y = 0.44;
  chair.add(seat);

  // Curved-look backrest with vertical decorative cutout slit bar
  const backTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), redPlasticMat);
  backTop.position.set(0, 0.78, -0.2);
  backTop.rotation.x = -0.08;
  chair.add(backTop);

  [-0.16, 0, 0.16].forEach((bx) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.035), redPlasticMat);
    slat.position.set(bx, 0.6, -0.19);
    slat.rotation.x = -0.08;
    chair.add(slat);
  });

  // Slightly splayed 4 plastic legs
  [
    { x: -0.19, z: -0.18, rx: -0.06, rz: 0.06 },
    { x: 0.19, z: -0.18, rx: -0.06, rz: -0.06 },
    { x: -0.19, z: 0.18, rx: 0.06, rz: 0.06 },
    { x: 0.19, z: 0.18, rx: 0.06, rz: -0.06 },
  ].forEach((legSpec) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.45, 7), redPlasticMat);
    leg.position.set(legSpec.x, 0.225, legSpec.z);
    leg.rotation.set(legSpec.rx, 0, legSpec.rz);
    chair.add(leg);
  });

  return chair;
}

/**
 * Creates a transparent blood-scrawl decal mesh that glows brightly when illuminated by Flashlight/UV.
 */
function makeFluorescentBloodPanel(
  lines: string[],
  opts: {
    width: number;
    height: number;
    fontSize?: number;
    includeHandprint?: boolean;
    includeTally?: boolean;
  }
): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;

  c.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle splatter backdrop smudges
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 173) % 920) + 50;
    const sy = ((i * 107) % 410) + 50;
    const sr = 10 + (i % 6) * 8;
    c.fillStyle = i % 3 === 0 ? 'rgba(244, 63, 94, 0.24)' : 'rgba(220, 38, 38, 0.28)';
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
  }

  // Optional bloody handprint smear
  if (opts.includeHandprint) {
    const hx = 135;
    const hy = 350;
    c.fillStyle = 'rgba(239, 68, 68, 0.72)';
    c.beginPath();
    c.ellipse(hx, hy, 34, 42, -0.2, 0, Math.PI * 2);
    c.fill();
    for (let f = -2; f <= 2; f++) {
      c.save();
      c.translate(hx + f * 16, hy - 48);
      c.rotate(f * 0.14);
      c.beginPath();
      c.ellipse(0, 0, 7, 26, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  // Optional prisoner tally marks ("||||")
  if (opts.includeTally) {
    c.strokeStyle = 'rgba(251, 113, 133, 0.85)';
    c.lineWidth = 6;
    for (let g = 0; g < 4; g++) {
      const gx = 720 + g * 68;
      const gy = 390;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(gx + k * 11, gy);
        c.lineTo(gx + k * 11 - 3, gy + 44);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(gx - 6, gy + 36);
      c.lineTo(gx + 44, gy + 8);
      c.stroke();
    }
  }

  // Jagged handwritten-style fluorescent blood lines + vertical paint drips
  const fontSize = opts.fontSize ?? 66;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const totalH = lines.length * (fontSize * 1.28);
  const startY = canvas.height / 2 - totalH / 2 + fontSize * 0.5;

  lines.forEach((line, idx) => {
    const y = startY + idx * (fontSize * 1.28);
    const fs = idx === 0 ? fontSize : Math.round(fontSize * 0.78);
    c.font = `900 ${fs}px "Courier New", monospace`;

    // Outer glow aura
    c.shadowColor = '#ff1e56';
    c.shadowBlur = 18;
    c.fillStyle = idx === 0 ? '#ff2a55' : '#fb7185';
    c.save();
    c.translate(canvas.width / 2, y);
    c.rotate((idx % 2 === 0 ? -1 : 1) * 0.025);
    c.fillText(line, 0, 0, canvas.width - 90);
    c.restore();
    c.shadowBlur = 0;

    // Blood drips underneath text
    c.fillStyle = 'rgba(225, 29, 72, 0.82)';
    for (let d = 0; d < 7; d++) {
      const dx = 180 + d * 110 + (idx * 37) % 40;
      const dripLen = 22 + ((d * 29 + idx * 17) % 44);
      c.fillRect(dx, y + fs * 0.35, 5, dripLen);
      c.beginPath();
      c.arc(dx + 2.5, y + fs * 0.35 + dripLen, 4.5, 0, Math.PI * 2);
      c.fill();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    emissive: new THREE.Color(0xff1e56),
    emissiveMap: tex,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.65,
    roughness: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(opts.width, opts.height), mat);
  return { mesh, mat };
}

/**
 * Draws a Windows-style Blue/Red Screen of Death (BSOD) onto a target canvas.
 */
function drawBsodCanvas(
  canvas: HTMLCanvasElement,
  redMode: boolean,
  playerName: string
): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  // Shared screen canvases must retain their normal text baseline after cleanup.
  c.save();
  const w = canvas.width;
  const h = canvas.height;

  c.fillStyle = redMode ? '#991b1b' : '#0044cc';
  c.fillRect(0, 0, w, h);

  // Subtle CRT glitch stripe
  c.fillStyle = redMode ? 'rgba(255, 200, 200, 0.14)' : 'rgba(180, 220, 255, 0.12)';
  c.fillRect(0, Math.round(h * 0.16), w, Math.max(2, Math.round(h * 0.03)));

  // Sad face ":("
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.fillStyle = '#ffffff';
  c.font = `bold ${Math.round(h * 0.25)}px sans-serif`;
  c.fillText(':(', Math.round(w * 0.06), Math.round(h * 0.06));

  // Main crash headline
  c.fillStyle = '#fef08a';
  c.font = `bold ${Math.round(h * 0.115)}px monospace`;
  c.fillText('KARYAWAN.EXE CRASHED!', Math.round(w * 0.22), Math.round(h * 0.12), w * 0.74);

  c.fillStyle = '#ffffff';
  c.font = `bold ${Math.round(h * 0.092)}px monospace`;
  c.fillText(
    'ERR: KURANG CUTI TAHUNAN',
    Math.round(w * 0.06),
    Math.round(h * 0.36),
    w * 0.88
  );

  c.font = `${Math.round(h * 0.072)}px monospace`;
  c.fillStyle = '#e2e8f0';
  c.fillText(
    `USER: ${playerName} | SISA CUTI: 0 HARI`,
    Math.round(w * 0.06),
    Math.round(h * 0.51),
    w * 0.88
  );
  c.fillText(
    '99% complete (Menunggu ACC Pak Bos...)',
    Math.round(w * 0.06),
    Math.round(h * 0.63),
    w * 0.88
  );

  // Mini QR square bottom-left + Stop code
  const qrSize = Math.round(h * 0.19);
  const qrX = Math.round(w * 0.06);
  const qrY = Math.round(h * 0.75);
  c.fillStyle = '#ffffff';
  c.fillRect(qrX, qrY, qrSize, qrSize);
  c.fillStyle = redMode ? '#7f1d1d' : '#002266';
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      if ((gx + gy) % 2 === 0 || (gx === 1 && gy === 2)) {
        c.fillRect(
          qrX + 3 + gx * ((qrSize - 6) / 4),
          qrY + 3 + gy * ((qrSize - 6) / 4),
          (qrSize - 8) / 4,
          (qrSize - 8) / 4
        );
      }
    }
  }

  c.fillStyle = '#fde047';
  c.font = `bold ${Math.round(h * 0.068)}px monospace`;
  c.fillText(
    'STOP CODE: LEMBUR_OVERFLOW',
    qrX + qrSize + Math.round(w * 0.03),
    qrY + Math.round(qrSize * 0.25),
    w * 0.72
  );
  c.restore();
}

const RAW_ANOMALIES: AnomalyDef[] = [
  // ============================================================================
  // 1. LUKISAN DIREKTUR MELOTOT / TERBALIK
  // ============================================================================
  {
    id: 'lukisan_direktur_melotot',
    title: 'Lukisan Pak Direktur Terbalik & Melotot Merah',
    description:
      'Lukisan foto Pak Direktur berputar terbalik 180 derajat dengan sepasang bola mata merah menyala yang terus melirik mengikuti langkah kakimu.',
    category: 'visual',
    apply: (ctx) => {
      const painting = ctx.props['directorPainting'];
      const saved = saveTransform(painting);
      const savedTex = saveTexture(ctx.textures['directorPaintingTex']);
      const container = getContainer(ctx);

      if (painting) {
        painting.rotation.z += Math.PI;
      }

      // Redraw texture if available
      const tex = ctx.textures['directorPaintingTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = 'rgba(140, 0, 0, 0.55)';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0000';
          c.font = 'bold 34px monospace';
          c.textAlign = 'center';
          c.fillText('MANA KPI KAMU?!', canvas.width / 2, canvas.height - 28);
          tex.needsUpdate = true;
        }
      }

      // Add 3D glowing red eyes that track player camera
      const basePos = getPropWorldPos(ctx, 'directorPainting', new THREE.Vector3(0, 2.2, -5.5));
      const eyeGroup = new THREE.Group();
      eyeGroup.position.copy(basePos);
      eyeGroup.position.z += 0.15;

      const scleraMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });

      const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), scleraMat);
      const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pupilMat);
      leftPupil.position.z = 0.07;
      leftEye.add(leftPupil);
      leftEye.position.set(-0.18, 0.05, 0);

      const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), scleraMat);
      const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pupilMat);
      rightPupil.position.z = 0.07;
      rightEye.add(rightPupil);
      rightEye.position.set(0.18, 0.05, 0);

      const redGlow = new THREE.PointLight(0xff0000, 2.2, 4);
      redGlow.position.set(0, 0, 0.3);
      eyeGroup.add(leftEye, rightEye, redGlow);
      container.add(eyeGroup);

      ctx.onUpdate((_, elapsed) => {
        leftEye.lookAt(ctx.camera.position);
        rightEye.lookAt(ctx.camera.position);
        redGlow.intensity = 1.8 + Math.sin(elapsed * 8) * 0.8;
      });

      return () => {
        restoreTransforms([saved]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 2. JAM DINDING JALAN MUNDUR / JAM 03:33 LEMBUR SELAMANYA
  // ============================================================================
  {
    id: 'jam_lembur_selamanya',
    title: 'Jam Dinding Jalan Mundur: "LEMBUR SELAMANYA"',
    description:
      'Jarum jam dinding kantor berputar mundur dengan kecepatan gila dan angka jam berubah menjadi tulisan merah "03:33 LEMBUR SELAMANYA".',
    category: 'visual',
    apply: (ctx) => {
      const clock = ctx.props['wallClock'];
      const hourHand = ctx.props['clockHourHand'];
      const minHand = ctx.props['clockMinuteHand'];
      const saved = [saveTransform(clock), saveTransform(hourHand), saveTransform(minHand)];
      const savedTex = saveTexture(ctx.textures['wallClockTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['wallClockTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#220000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.strokeStyle = '#ff0000';
          c.lineWidth = 10;
          c.beginPath();
          c.arc(canvas.width / 2, canvas.height / 2, canvas.width * 0.44, 0, Math.PI * 2);
          c.stroke();
          c.fillStyle = '#ff2222';
          c.font = 'bold 36px monospace';
          c.textAlign = 'center';
          c.fillText('03:33', canvas.width / 2, canvas.height * 0.38);
          c.font = 'bold 26px monospace';
          c.fillText('LEMBUR', canvas.width / 2, canvas.height * 0.58);
          c.fillText('SELAMANYA', canvas.width / 2, canvas.height * 0.72);
          tex.needsUpdate = true;
        }
      }

      const clockPos = getPropWorldPos(ctx, 'wallClock', new THREE.Vector3(-4, 2.4, -5.5));
      const badge = makeTextBannerMesh(['03:33 WIB', 'LEMBUR SELAMANYA'], {
        width: 1.1,
        height: 0.55,
        bgColor: '#2b0000',
        borderColor: '#ff0000',
        textColor: '#ff3333',
      });
      badge.position.copy(clockPos).add(new THREE.Vector3(0, -0.55, 0.12));
      container.add(badge);

      ctx.onUpdate((dt, elapsed) => {
        if (hourHand) hourHand.rotation.z += dt * 14;
        if (minHand) minHand.rotation.z += dt * 45;
        if (clock) {
          clock.scale.setScalar(1.15 + Math.sin(elapsed * 10) * 0.08);
        }
      });

      return () => {
        restoreTransforms(saved);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 3. DISPENSER GALON TERBANG / BERDARAH
  // ============================================================================
  {
    id: 'galon_terbang_berdarah',
    title: 'Galon Aqua Melayang & Air Tumbal Merah',
    description:
      'Galon dispenser di pantry lepas landas melayang berputar di udara sambil meneteskan cairan merah menyala seperti sirup darah lembur.',
    category: 'visual',
    apply: (ctx) => {
      const gallon = ctx.props['waterGallon'];
      const dispenser = ctx.props['waterDispenser'];
      const saved = [saveTransform(gallon), saveTransform(dispenser)];
      const container = getContainer(ctx);

      const basePos = getPropWorldPos(
        ctx,
        'waterGallon',
        getPropWorldPos(ctx, 'waterDispenser', new THREE.Vector3(-5, 1.2, 2))
      );

      // Create blood-red aura & floating droplets around the gallon
      const dropletGroup = new THREE.Group();
      dropletGroup.position.copy(basePos);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const drops: THREE.Mesh[] = [];
      for (let i = 0; i < 18; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dropMat);
        const angle = (i / 18) * Math.PI * 2;
        drop.position.set(Math.cos(angle) * 0.45, (i % 5) * 0.18 - 0.3, Math.sin(angle) * 0.45);
        dropletGroup.add(drop);
        drops.push(drop);
      }

      // Red water puddle below dispenser
      const puddle = new THREE.Mesh(
        new THREE.CircleGeometry(1.1, 20),
        new THREE.MeshBasicMaterial({ color: 0x990011, side: THREE.DoubleSide })
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(basePos.x, 0.02, basePos.z);

      const redLight = new THREE.PointLight(0xff0022, 2.5, 5);
      redLight.position.copy(basePos).add(new THREE.Vector3(0, 0.5, 0));

      container.add(dropletGroup, puddle, redLight);

      const initialY = gallon ? gallon.position.y : basePos.y;
      ctx.onUpdate((dt, elapsed) => {
        if (gallon) {
          gallon.position.y = initialY + 0.75 + Math.sin(elapsed * 3.5) * 0.25;
          gallon.rotation.y += dt * 3.2;
          gallon.rotation.z = Math.sin(elapsed * 2.5) * 0.4;
        }
        dropletGroup.rotation.y -= dt * 2.5;
        dropletGroup.position.y = basePos.y + 0.6 + Math.sin(elapsed * 3.5) * 0.2;
        drops.forEach((d, idx) => {
          d.position.y = ((elapsed * 0.8 + idx * 0.15) % 1.2) - 0.6;
        });
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 4. KURSI KANTOR RAPAT SENDIRI MENGHADAP PEMAIN
  // ============================================================================
  {
    id: 'kursi_rapat_sendiri',
    title: 'Semua Kursi Kantor Berputar Menghadapmu',
    description:
      'Seluruh kursi kerja kosong di kubikel dan ruang meeting berputar serentak menghadap tepat ke arahmu setiap kali kamu melangkah.',
    category: 'visual',
    apply: (ctx) => {
      const chairKeys = ['chair0', 'chair1', 'chair2', 'chair3', 'chair4', 'chair5'];
      const chairs = chairKeys.map((k) => ctx.props[k]).filter(Boolean);
      const saved = chairs.map((ch) => saveTransform(ch));
      const container = getContainer(ctx);

      // Put glowing yellow eyes on top of each chair headrest
      const markers: { chair: THREE.Object3D; badge: THREE.Object3D }[] = [];
      chairs.forEach((ch) => {
        const pos = new THREE.Vector3();
        ch.getWorldPosition(pos);
        const floatingTag = makeTextBannerMesh(['KAMI MENUNGGUMU', 'DUDUK LEMBUR...'], {
          width: 0.75,
          height: 0.32,
          bgColor: '#1a0000',
          borderColor: '#ff3300',
        });
        floatingTag.position.set(pos.x, pos.y + 1.25, pos.z);
        container.add(floatingTag);
        markers.push({ chair: ch, badge: floatingTag });
      });

      ctx.onUpdate((_, elapsed) => {
        const camPos = ctx.camera.position;
        markers.forEach(({ chair, badge }, idx) => {
          const worldPos = new THREE.Vector3();
          chair.getWorldPosition(worldPos);
          const dx = camPos.x - worldPos.x;
          const dz = camPos.z - worldPos.z;
          chair.rotation.y = Math.atan2(dx, dz);
          chair.position.y = (saved[idx]?.pos.y ?? 0) + Math.abs(Math.sin(elapsed * 4 + idx)) * 0.08;
          badge.lookAt(camPos);
        });
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 5. LAYAR MONITOR MERAH "REVISI FINAL_FIX_BANGET_V99"
  // ============================================================================
  {
    id: 'monitor_merah_revisi_v99',
    title: 'Layar Monitor Merah: "REVISI_FINAL_FIX_BANGET_V99"',
    description:
      'Semua layar PC kubikel menyala merah darah menampilkan peringatan teror revisi tanpa akhir dari atasanmu.',
    category: 'visual',
    apply: (ctx) => {
      const monitorKeys = ['monitor0', 'monitor1', 'monitor2', 'monitor3', 'playerLaptop'];
      const saved = monitorKeys.map((k) => saveTransform(ctx.props[k]));
      const savedTex = saveTexture(ctx.textures['monitorScreenTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['monitorScreenTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#aa0000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ffffff';
          c.font = 'bold 28px monospace';
          c.textAlign = 'center';
          c.fillText('REVISI_FINAL_V99.pptx', canvas.width / 2, canvas.height * 0.35);
          c.fillStyle = '#ffff00';
          c.fillText('DITOLAK PAK BOS!', canvas.width / 2, canvas.height * 0.62);
          c.fillText('KERJAKAN ULANG!', canvas.width / 2, canvas.height * 0.84);
          tex.needsUpdate = true;
        }
      }

      // Add floating red holographic screens above every monitor so it's unmistakable from afar
      const holoScreens: THREE.Mesh[] = [];
      monitorKeys.forEach((key) => {
        const mon = ctx.props[key];
        if (!mon) return;
        const pos = new THREE.Vector3();
        mon.getWorldPosition(pos);
        const holo = makeTextBannerMesh(
          ['REVISI_FINAL_FIX_BANGET_V99', `DITOLAK OLEH ${ctx.config.bossName.toUpperCase()}`],
          {
            width: 0.95,
            height: 0.5,
            bgColor: '#990000',
            borderColor: '#ffff00',
            textColor: '#ffffff',
            subTextColor: '#ffee00',
          }
        );
        holo.position.set(pos.x, pos.y + 0.52, pos.z);
        container.add(holo);
        holoScreens.push(holo);
      });

      ctx.playSound('weird_hum');

      ctx.onUpdate((_, elapsed) => {
        holoScreens.forEach((h, i) => {
          h.lookAt(ctx.camera.position);
          h.position.y += Math.sin(elapsed * 5 + i) * 0.002;
        });
      });

      return () => {
        restoreTransforms(saved);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 6. PLAFON / LAMPU KANTOR DISKO MISTIS & MERAH DARAH
  // ============================================================================
  {
    id: 'lampu_disko_merah_darah',
    title: 'Lampu Plafon Kantor Berkedip Merah Darah',
    description:
      'Seluruh pencahayaan neon kantor berubah menjadi merah pekat seperti ruang cuci foto mistis dengan suara dengung listrik mencekam.',
    category: 'visual',
    apply: (ctx) => {
      const lightKeys = [
        'ambient',
        'mainCeiling0',
        'mainCeiling1',
        'mainCeiling2',
        'mainCeiling3',
        'pantryLight',
        'meetingLight',
      ];
      const savedLights = lightKeys.map((k) => saveLight(ctx.lights[k]));
      ctx.playSound('weird_hum');

      ctx.onUpdate((_, elapsed) => {
        const pulse = Math.sin(elapsed * 12) > -0.2 ? 1.0 : 0.15;
        lightKeys.forEach((k, idx) => {
          const l = ctx.lights[k];
          if (!l) return;
          if (k === 'ambient') {
            l.color.setHex(0x550000);
            l.intensity = 0.7;
          } else {
            l.color.setHex(idx % 2 === 0 ? 0xff0011 : 0xaa0033);
            l.intensity = (1.6 + Math.sin(elapsed * 7 + idx) * 0.6) * pulse;
          }
        });
      });

      return () => {
        restoreLights(savedLights);
      };
    },
  },

  // ============================================================================
  // 7. PAPAN TULIS RUANG MEETING BERUBAH: TIDAK ADA BONUS TAHUN INI
  // ============================================================================
  {
    id: 'whiteboard_tidak_ada_bonus',
    title: 'Whiteboard Meeting: "TIDAK ADA BONUS TAHUN INI - TTD HRD"',
    description:
      'Grafik target kuartal di papan tulis ruang meeting berubah menjadi coretan merah besar "TIDAK ADA BONUS & THR TAHUN INI - TTD HRD".',
    category: 'satire',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['meetingWhiteboardTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['meetingWhiteboardTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#fff5f5';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.strokeStyle = '#cc0000';
          c.lineWidth = 12;
          c.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
          c.fillStyle = '#cc0000';
          c.font = 'bold 42px monospace';
          c.textAlign = 'center';
          c.fillText('PENGUMUMAN DIREKSI:', canvas.width / 2, canvas.height * 0.28);
          c.fillText('TIDAK ADA BONUS & THR', canvas.width / 2, canvas.height * 0.52);
          c.fillText('TAHUN INI! - TTD HRD', canvas.width / 2, canvas.height * 0.76);
          tex.needsUpdate = true;
        }
      }

      const wbPos = getPropWorldPos(ctx, 'meetingWhiteboard', new THREE.Vector3(5, 1.6, -2));
      const overlay = makeTextBannerMesh(
        ['TIDAK ADA BONUS TAHUN INI!', 'GAJI DIPOTONG IURAN KOPI - TTD HRD'],
        {
          width: 2.2,
          height: 1.1,
          bgColor: '#220000',
          borderColor: '#ff1111',
          textColor: '#ff2222',
          subTextColor: '#ffffff',
        }
      );
      overlay.position.copy(wbPos).add(new THREE.Vector3(0, 0.2, 0.15));
      container.add(overlay);

      ctx.onUpdate(() => {
        overlay.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 8. KERTAS REVISI MELAYANG (POLTERGEIST TORNADO)
  // ============================================================================
  {
    id: 'tornado_kertas_revisi',
    title: 'Poltergeist Tornado Kertas Revisi Berterbangan',
    description:
      'Puluhan lembar dokumen revisi dan kontrak kerja terangkat ke udara membentuk pusaran angin tornado di tengah ruang kantor.',
    category: 'visual',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const centerPos = getPropWorldPos(ctx, 'playerDesk', new THREE.Vector3(0, 0, 0));

      const tornadoGroup = new THREE.Group();
      tornadoGroup.position.set(centerPos.x, 0, centerPos.z);
      container.add(tornadoGroup);

      const paperGeo = new THREE.PlaneGeometry(0.32, 0.42);
      const paperMatWhite = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      });
      const paperMatRed = new THREE.MeshBasicMaterial({
        color: 0xff4444,
        side: THREE.DoubleSide,
      });

      const papers: { mesh: THREE.Mesh; radius: number; speed: number; yBase: number; phase: number }[] = [];
      for (let i = 0; i < 42; i++) {
        const mesh = new THREE.Mesh(paperGeo, i % 4 === 0 ? paperMatRed : paperMatWhite);
        const yBase = 0.4 + (i / 42) * 2.4;
        const radius = 0.45 + (i / 42) * 1.65;
        const phase = (i / 42) * Math.PI * 6;
        mesh.position.set(Math.cos(phase) * radius, yBase, Math.sin(phase) * radius);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        tornadoGroup.add(mesh);
        papers.push({ mesh, radius, speed: 2.2 + (i % 5) * 0.4, yBase, phase });
      }

      ctx.onUpdate((dt, elapsed) => {
        papers.forEach((p) => {
          const angle = p.phase + elapsed * p.speed;
          p.mesh.position.x = Math.cos(angle) * p.radius;
          p.mesh.position.z = Math.sin(angle) * p.radius;
          p.mesh.position.y = p.yBase + Math.sin(elapsed * 4 + p.phase) * 0.2;
          p.mesh.rotation.x += dt * 4;
          p.mesh.rotation.y += dt * 5;
        });
      });
    },
  },

  // ============================================================================
  // 9. UKURAN PROPERTI RAKSASA (GELAS KOPI SUSU & GALON 5X LIPAT)
  // ============================================================================
  {
    id: 'kopi_galon_raksasa',
    title: 'Gelas Es Kopi Susu & Galon Membesar 5x Lipat',
    description:
      'Gelas Es Kopi Susu Gula Aren dan galon air di pantry membengkak raksasa sebesar lemari arsip akibat overdosis kafein lembur.',
    category: 'visual',
    apply: (ctx) => {
      const mug = ctx.props['coffeeMug'];
      const gallon = ctx.props['waterGallon'];
      const plant = ctx.props['pottedPlant0'];
      const saved = [saveTransform(mug), saveTransform(gallon), saveTransform(plant)];

      if (mug) {
        mug.scale.multiplyScalar(6.5);
      }
      if (gallon) {
        gallon.scale.multiplyScalar(3.8);
      }
      if (plant) {
        plant.scale.multiplyScalar(3.2);
      }

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 10. PINTU LIFT DITEMBOK BATA / TERTEMPEL SEGEL PAJAK & KPK
  // ============================================================================
  {
    id: 'lift_tembok_segel_pajak',
    title: 'Pintu Lift Disegel KPK & Ditembok Bata Merah',
    description:
      'Pintu lift menuju lobi tertutup rapat oleh tembok bata merah dan plang segel raksasa: "DISEGEL KARENA MENUNGGAK GAJI & PAJAK".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const liftPos = getPropWorldPos(
        ctx,
        'elevatorFrame',
        getPropWorldPos(ctx, 'elevatorDoorLeft', new THREE.Vector3(0, 1.2, 6))
      );

      // Brick wall canvas texture
      const brickCanvas = document.createElement('canvas');
      brickCanvas.width = 512;
      brickCanvas.height = 512;
      const c = brickCanvas.getContext('2d')!;
      c.fillStyle = '#6b2219';
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = '#cbb8a9';
      c.lineWidth = 6;
      for (let row = 0; row < 10; row++) {
        const y = row * 52;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(512, y);
        c.stroke();
        const offset = (row % 2) * 48;
        for (let col = 0; col < 6; col++) {
          const x = col * 96 + offset;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x, y + 52);
          c.stroke();
        }
      }

      // Yellow-black police/tax seal banner across the bricks
      c.fillStyle = '#ffcc00';
      c.fillRect(20, 170, 472, 170);
      c.strokeStyle = '#111111';
      c.lineWidth = 10;
      c.strokeRect(20, 170, 472, 170);
      c.fillStyle = '#cc0000';
      c.font = 'bold 42px monospace';
      c.textAlign = 'center';
      c.fillText('BANGUNAN DISEGEL!', 256, 232);
      c.fillStyle = '#111111';
      c.font = 'bold 25px monospace';
      c.fillText('MENUNGGAK PAJAK & LEMBUR', 256, 285);
      c.fillText('DILARANG PULANG!', 256, 322);

      const brickTex = new THREE.CanvasTexture(brickCanvas);
      brickTex.colorSpace = THREE.SRGBColorSpace;
      const wallMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.5, 0.35),
        new THREE.MeshBasicMaterial({ map: brickTex })
      );
      wallMesh.position.set(liftPos.x, 1.25, liftPos.z);
      container.add(wallMesh);
    },
  },

  // ============================================================================
  // 11. POCONG PAKAI LANYARD ID CARD IKUT MEETING
  // ============================================================================
  {
    id: 'pocong_lanyard_meeting',
    title: 'Pocong Pakai Lanyard ID Card Ikut Duduk Meeting',
    description:
      'Sosok pocong berbalut kain kafan lengkap dengan kalung Lanyard ID Card biru duduk melompat-lompat kecil di ruang meeting.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const meetPos = getPropWorldPos(ctx, 'meetingTable', new THREE.Vector3(4.5, 0, -2));

      const pocong = buildPocongMesh('DIVISI GAIB');
      pocong.position.set(meetPos.x, 0, meetPos.z + 0.9);
      container.add(pocong);

      const badge = makeTextBannerMesh(
        ['POCONG SENIOR (STAFF ABADI)', '"Izin share screen laporan kubur Pak..."'],
        {
          width: 1.4,
          height: 0.45,
          bgColor: '#001a33',
          borderColor: '#0088ff',
          textColor: '#66ccff',
        }
      );
      badge.position.set(meetPos.x, 2.25, meetPos.z + 0.9);
      container.add(badge);

      const eerieLight = new THREE.PointLight(0x44ff88, 2.0, 4.5);
      eerieLight.position.set(meetPos.x, 1.8, meetPos.z + 0.9);
      container.add(eerieLight);

      ctx.onUpdate((_, elapsed) => {
        pocong.position.y = Math.abs(Math.sin(elapsed * 4.5)) * 0.32;
        pocong.lookAt(ctx.camera.position.x, pocong.position.y, ctx.camera.position.z);
        badge.lookAt(ctx.camera.position);
      });
    },
  },

  // ============================================================================
  // 12. REKAN KERJA TANPA KEPALA / LEHER PANJANG DI KUBIKEL
  // ============================================================================
  {
    id: 'karyawan_tanpa_kepala',
    title: 'Rekan Kerja Lembur dengan Kepala Melayang 360 Derajat',
    description:
      'Sosok karyawan berkemeja putih duduk mengetik di kubikel sebelah, sementara kepalanya terlepas melayang berputar di udara.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const cubPos = getPropWorldPos(
        ctx,
        'cubicleGroup0',
        getPropWorldPos(ctx, 'monitor0', new THREE.Vector3(-2.5, 0, -1.5))
      );

      const workerGroup = new THREE.Group();
      workerGroup.position.set(cubPos.x, 0, cubPos.z);
      container.add(workerGroup);

      // White office shirt torso sitting at desk
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.8 });
      const tieMat = new THREE.MeshBasicMaterial({ color: 0xcc0000 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.3), shirtMat);
      torso.position.set(0, 0.95, 0);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.32), tieMat);
      tie.position.set(0, 0.95, 0);
      workerGroup.add(torso, tie);

      // Red glowing neck stump
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.1, 0.15, 10),
        new THREE.MeshBasicMaterial({ color: 0xaa0000 })
      );
      neck.position.set(0, 1.38, 0);
      workerGroup.add(neck);

      // Floating detached head with glowing eyes
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.05, 0);
      const headMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xc8d4c8 })
      );
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
      eyeL.position.set(-0.07, 0.03, 0.2);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
      eyeR.position.set(0.07, 0.03, 0.2);
      headGroup.add(headMesh, eyeL, eyeR);
      workerGroup.add(headGroup);

      ctx.playSound('keyboard');

      ctx.onUpdate((dt, elapsed) => {
        headGroup.position.y = 1.95 + Math.sin(elapsed * 3.5) * 0.25;
        headGroup.rotation.y += dt * 4.5;
        torso.rotation.z = Math.sin(elapsed * 12) * 0.06;
      });
    },
  },

  // ============================================================================
  // 13. KUNTILANAK NANGKRING DI ATAS DISPENSER / KULKAS PANTRY
  // ============================================================================
  {
    id: 'kuntilanak_atas_dispenser',
    title: 'Kuntilanak Nangkring di Atas Kulkas & Dispenser Pantry',
    description:
      'Sosok perempuan berbaju putih panjang dengan rambut hitam menjuntai nangkring di atas area pantry sambil memiringkan kepala.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const pantryPos = getPropWorldPos(
        ctx,
        'pantryFridge',
        getPropWorldPos(ctx, 'waterDispenser', new THREE.Vector3(-5, 0, 2))
      );

      const kunti = buildKuntilanakMesh();
      kunti.position.set(pantryPos.x, 1.65, pantryPos.z);
      container.add(kunti);

      const redSpot = new THREE.PointLight(0xff0044, 2.2, 5);
      redSpot.position.set(pantryPos.x, 2.5, pantryPos.z + 0.4);
      container.add(redSpot);

      ctx.onUpdate((_, elapsed) => {
        kunti.lookAt(ctx.camera.position.x, kunti.position.y, ctx.camera.position.z);
        kunti.rotation.z = Math.sin(elapsed * 2.5) * 0.28;
      });
    },
  },

  // ============================================================================
  // 14. BAYANGAN HITAM MENGINTIP DARI BALIK PINTU MEETING (LENYAP SAAT DIDEKATI)
  // ============================================================================
  {
    id: 'bayangan_hitam_mengintip',
    title: 'Sosok Bayangan Hitam Mengintip & Lenyap Saat Didekati',
    description:
      'Bayangan hitam tinggi bermata merah menyala mengintip dari sudut ruang meeting, lalu mendesis lenyap saat kamu mendekatinya.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const meetPos = getPropWorldPos(ctx, 'meetingWhiteboard', new THREE.Vector3(4.2, 0, -2.5));

      const shadowGroup = new THREE.Group();
      shadowGroup.position.set(meetPos.x - 1.2, 0, meetPos.z + 1.0);
      container.add(shadowGroup);

      const darkMat = new THREE.MeshBasicMaterial({
        color: 0x050505,
        transparent: true,
        opacity: 0.92,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 2.3, 12), darkMat);
      body.position.y = 1.15;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), darkMat);
      head.position.y = 2.42;

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
      eyeL.position.set(-0.08, 2.44, 0.22);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
      eyeR.position.set(0.08, 2.44, 0.22);

      shadowGroup.add(body, head, eyeL, eyeR);

      let vanished = false;
      ctx.onUpdate((_, elapsed) => {
        if (vanished) return;
        shadowGroup.lookAt(ctx.camera.position.x, 0, ctx.camera.position.z);
        shadowGroup.rotation.z = Math.sin(elapsed * 3) * 0.12;

        const dist = ctx.camera.position.distanceTo(shadowGroup.position);
        if (dist < 3.6) {
          vanished = true;
          ctx.playSound('weird_hum');
          ctx.showToast('Sosok bayangan hitam itu tiba-tiba lenyap menembus tembok...');
          shadowGroup.scale.set(0.01, 2.5, 0.01);
          shadowGroup.visible = false;
        }
      });
    },
  },

  // ============================================================================
  // 15. MANEKIN / STANDEE HRD PINDAH KE BELAKANG PEMAIN
  // ============================================================================
  {
    id: 'standee_hrd_menguntit',
    title: 'Standee Maskot HRD Pindah ke Belakang Meja Kerjamu',
    description:
      'Standee karton HRD sudah berpindah berdiri tepat di belakang punggung kursi kerjamu dengan tatapan mengawasi jam pulang.',
    category: 'horror',
    apply: (ctx) => {
      const standee = ctx.props['hrdStandee'];
      const saved = saveTransform(standee);
      const container = getContainer(ctx);

      const deskPos = getPropWorldPos(ctx, 'playerDesk', new THREE.Vector3(0, 0, 0));
      const targetPos = new THREE.Vector3(deskPos.x, 0, deskPos.z + 1.35);

      if (standee) {
        standee.position.copy(targetPos);
      }

      // Also place a creepy 3D HRD sign right behind player desk
      const sign = makeTextBannerMesh(
        ['HRD MENGAWASI DARI BELAKANGMU', '"KAMU YAKIN MAU PULANG JAM SEGINI?"'],
        {
          width: 1.5,
          height: 0.75,
          bgColor: '#220011',
          borderColor: '#ff0055',
          textColor: '#ff3377',
        }
      );
      sign.position.set(targetPos.x, 1.55, targetPos.z);
      container.add(sign);

      ctx.onUpdate(() => {
        if (standee) {
          standee.lookAt(ctx.camera.position.x, standee.position.y, ctx.camera.position.z);
        }
        sign.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTransforms([saved]);
      };
    },
  },

  // ============================================================================
  // 16. TEROR CHAT WA PAK BOS JAM 23:59 (BALON TEKS 3D RAKSASA)
  // ============================================================================
  {
    id: 'teror_wa_bos_tengah_malam',
    title: 'Teror Balon Chat WA Raksasa Pak Bos Jam 23:59',
    description:
      'Muncul balon chat WhatsApp hijau raksasa melayang di tengah ruangan dari Pak Bos: "Tolong revisi deck sebelum subuh ya, kita keluarga!".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const deskPos = getPropWorldPos(ctx, 'playerDesk', new THREE.Vector3(0, 0, 0));

      ctx.playSound('wa_notif');
      ctx.showWhatsApp(
        ctx.config.bossName,
        'Tolong revisi deck presentasi sebelum subuh ya, kita kan keluarga! 🙏🔥'
      );

      const waBubble = makeTextBannerMesh(
        [
          `💬 WhatsApp - ${ctx.config.bossName} (23:59 WIB)`,
          '"Tolong revisi deck sebelum subuh ya,"',
          '"Kita di kantor ini kan KELUARGA! 🙏"',
        ],
        {
          width: 3.1,
          height: 1.45,
          bgColor: '#075e54',
          borderColor: '#25d366',
          textColor: '#25d366',
          subTextColor: '#ffffff',
          fontSize: 42,
        }
      );
      waBubble.position.set(deskPos.x, 2.15, deskPos.z - 0.5);
      container.add(waBubble);

      const greenLight = new THREE.PointLight(0x25d366, 2.0, 6);
      greenLight.position.set(deskPos.x, 2.2, deskPos.z);
      container.add(greenLight);

      let lastPing = 0;
      ctx.onUpdate((_, elapsed) => {
        waBubble.position.y = 2.15 + Math.sin(elapsed * 3) * 0.15;
        waBubble.lookAt(ctx.camera.position);
        if (elapsed - lastPing > 6.5) {
          lastPing = elapsed;
          ctx.playSound('wa_notif');
        }
      });
    },
  },

  // ============================================================================
  // 17. SPANDUK MOTIVASI JUJUR: KERJA BAGAI KUDA, CICILAN KPR 25 TAHUN
  // ============================================================================
  {
    id: 'spanduk_motivasi_jujur',
    title: 'Spanduk Motivasi Jujur: "KERJA BAGAI KUDA, CICILAN KPR 25 TAHUN"',
    description:
      'Spanduk motivasi di dinding kantor berubah tulisan menjadi pengakuan brutal: "KERJA BAGAI KUDA, GAJI UMR, CICILAN KPR 25 TAHUN".',
    category: 'satire',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['motivationBannerTex']);
      const banner = ctx.props['motivationBanner'];
      const savedBanner = saveTransform(banner);
      const container = getContainer(ctx);

      const tex = ctx.textures['motivationBannerTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#ffcc00';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.strokeStyle = '#cc0000';
          c.lineWidth = 14;
          c.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
          c.fillStyle = '#b30000';
          c.font = 'bold 44px monospace';
          c.textAlign = 'center';
          c.fillText('KERJA BAGAI KUDA,', canvas.width / 2, canvas.height * 0.38);
          c.fillStyle = '#111111';
          c.fillText('CICILAN KPR 25 TAHUN!', canvas.width / 2, canvas.height * 0.74);
          tex.needsUpdate = true;
        }
      }

      const bannerPos = getPropWorldPos(ctx, 'motivationBanner', new THREE.Vector3(0, 2.5, -5.5));
      const giantBanner = makeTextBannerMesh(
        ['KERJA BAGAI KUDA, GAJI NUMPANG LEWAT', 'CICILAN KPR 25 TAHUN & PAYLATER MENUNGGU!'],
        {
          width: 3.4,
          height: 1.1,
          bgColor: '#ffcc00',
          borderColor: '#cc0000',
          textColor: '#aa0000',
          subTextColor: '#111111',
          fontSize: 44,
        }
      );
      giantBanner.position.copy(bannerPos).add(new THREE.Vector3(0, -0.1, 0.15));
      container.add(giantBanner);

      return () => {
        restoreTransforms([savedBanner]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 18. LANTAI KANTOR BANJIR AIR GALON & KABUT ASAP VAPE TEBAL
  // ============================================================================
  {
    id: 'banjir_galon_kabut_vape',
    title: 'Lantai Kantor Banjir Air Galon & Kabut Asap Vape Tebal',
    description:
      'Seluruh lantai kantor tergenang air banjir setinggi mata kaki disertai kepulan kabut asap vape pod yang menutupi pandangan.',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const prevFog = ctx.scene.fog;

      // Dense indoor vape fog
      ctx.scene.fog = new THREE.FogExp2(0x334455, 0.14);

      // Glowing reflective flood water plane across the floor
      const waterGeo = new THREE.PlaneGeometry(24, 24, 24, 24);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x006699,
        transparent: true,
        opacity: 0.68,
        roughness: 0.15,
        metalness: 0.4,
        emissive: 0x002244,
      });
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = 0.12;
      container.add(waterMesh);

      ctx.onUpdate((_, elapsed) => {
        waterMesh.position.y = 0.11 + Math.sin(elapsed * 2.5) * 0.04;
      });

      return () => {
        ctx.scene.fog = prevFog;
      };
    },
  },

  // ============================================================================
  // 19. MESIN PRINTER MUNTAH KERTAS SLIP GAJI MINUS
  // ============================================================================
  {
    id: 'printer_muntah_slip_minus',
    title: 'Mesin Printer Ngamuk Muntah Kertas Slip Gaji Minus',
    description:
      'Mesin fotokopi/printer kantor bergetar hebat dan memuntahkan puluhan lembar slip gaji bertuliskan "GAJI BERSIH: MINUS Rp 1.250.000".',
    category: 'satire',
    apply: (ctx) => {
      const printer = ctx.props['officePrinter'];
      const saved = saveTransform(printer);
      const container = getContainer(ctx);

      const printerPos = getPropWorldPos(ctx, 'officePrinter', new THREE.Vector3(-3.5, 0.8, 1.5));
      ctx.playSound('printer_jam');

      const sheetGeo = new THREE.PlaneGeometry(0.28, 0.38);
      const sheetMat = new THREE.MeshBasicMaterial({
        color: 0xffaaaa,
        side: THREE.DoubleSide,
      });

      const sheets: { mesh: THREE.Mesh; vx: number; vz: number; vy: number; age: number }[] = [];
      for (let i = 0; i < 28; i++) {
        const mesh = new THREE.Mesh(sheetGeo, sheetMat);
        mesh.position.copy(printerPos);
        container.add(mesh);
        const angle = (i / 28) * Math.PI * 2;
        sheets.push({
          mesh,
          vx: Math.cos(angle) * (0.8 + (i % 4) * 0.35),
          vz: Math.sin(angle) * (0.8 + (i % 4) * 0.35),
          vy: 1.5 + (i % 3) * 0.6,
          age: (i / 28) * 2.0,
        });
      }

      const warningSign = makeTextBannerMesh(
        ['PRINTER ERROR: SLIP GAJI MINUS!', 'POTONGAN TELAT ABSEN 1 DETIK: Rp 2.500.000'],
        {
          width: 1.6,
          height: 0.65,
          bgColor: '#330000',
          borderColor: '#ff3333',
        }
      );
      warningSign.position.set(printerPos.x, printerPos.y + 1.15, printerPos.z);
      container.add(warningSign);

      ctx.onUpdate((dt, elapsed) => {
        if (printer) {
          printer.position.x = (saved?.pos.x ?? printer.position.x) + Math.sin(elapsed * 45) * 0.05;
          printer.position.z = (saved?.pos.z ?? printer.position.z) + Math.cos(elapsed * 40) * 0.05;
        }
        warningSign.lookAt(ctx.camera.position);

        sheets.forEach((s) => {
          s.age = (s.age + dt) % 2.2;
          const t = s.age;
          s.mesh.position.x = printerPos.x + s.vx * t;
          s.mesh.position.z = printerPos.z + s.vz * t;
          s.mesh.position.y = Math.max(0.04, printerPos.y + s.vy * t - 1.8 * t * t);
          s.mesh.rotation.x += dt * 5;
          s.mesh.rotation.z += dt * 4;
        });
      });

      return () => {
        restoreTransforms([saved]);
      };
    },
  },

  // ============================================================================
  // 20. GRAVITASI TERBALIK DI KUBIKEL SEBELAH
  // ============================================================================
  {
    id: 'gravitasi_terbalik_kubikel',
    title: 'Gravitasi Terbalik: Kubikel Sebelah Nempel di Plafon!',
    description:
      'Meja, monitor, dan kursi di kubikel rekan kerjamu terangkat melawan gravitasi dan menempel terbalik di langit-langit plafon.',
    category: 'visual',
    apply: (ctx) => {
      const keys = ['cubicleGroup1', 'cubicleGroup2', 'chair1', 'chair2', 'paperStack1'];
      const saved = keys.map((k) => saveTransform(ctx.props[k]));

      keys.forEach((k) => {
        const obj = ctx.props[k];
        if (!obj) return;
        obj.rotation.z = Math.PI;
        obj.position.y = 3.1;
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 21. TANGAN-TANGAN PUCAT MERAYAP DARI BAWAH MEJA KUBIKEL
  // ============================================================================
  {
    id: 'tangan_pucat_bawah_meja',
    title: 'Tangan-Tangan Pucat Merayap Keluar dari Kolong Meja',
    description:
      'Belasan lengan pucat karyawan yang tumbang lembur menjulur keluar dari kolong meja kubikel sambil melambai meminta tanda tangan.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const deskKeys = ['playerDesk', 'cubicleGroup0', 'cubicleGroup1', 'cubicleGroup2'];
      const handMat = new THREE.MeshStandardMaterial({
        color: 0xc2d0c2,
        roughness: 0.7,
        emissive: 0x1a261a,
      });

      const arms: THREE.Group[] = [];
      deskKeys.forEach((key, idx) => {
        const base = getPropWorldPos(ctx, key, new THREE.Vector3((idx - 1.5) * 2, 0, -1));
        for (let h = 0; h < 4; h++) {
          const armGroup = new THREE.Group();
          const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.65, 8), handMat);
          armMesh.position.y = 0.32;
          const palm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), handMat);
          palm.position.y = 0.68;
          armGroup.add(armMesh, palm);

          const angle = (h / 4) * Math.PI * 2;
          armGroup.position.set(base.x + Math.cos(angle) * 0.55, 0, base.z + Math.sin(angle) * 0.55);
          container.add(armGroup);
          arms.push(armGroup);
        }
      });

      ctx.onUpdate((_, elapsed) => {
        arms.forEach((arm, i) => {
          arm.rotation.x = Math.sin(elapsed * 4.5 + i) * 0.45;
          arm.rotation.z = Math.cos(elapsed * 3.8 + i) * 0.35;
        });
      });
    },
  },

  // ============================================================================
  // 22. ANAK MAGANG MERANGKAK TERBALIK DI PLAFON
  // ============================================================================
  {
    id: 'anak_magang_merangkak_plafon',
    title: 'Siluet Anak Magang Merangkak Terbalik di Plafon',
    description:
      'Di langit-langit plafon kantor, sesosok siluet karyawan magang merangkak mundur seperti laba-laba sambil menggendong laptop.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);

      const crawler = new THREE.Group();
      crawler.position.set(0, 3.15, -1);
      container.add(crawler);

      const darkMat = new THREE.MeshBasicMaterial({ color: 0x0e0e14 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.85), darkMat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), darkMat);
      head.position.set(0, -0.08, 0.52);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
      eyeL.position.set(-0.07, -0.12, 0.66);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
      eyeR.position.set(0.07, -0.12, 0.66);

      const limbs: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6), darkMat);
        limb.position.set(i % 2 === 0 ? -0.35 : 0.35, -0.15, i < 2 ? 0.3 : -0.3);
        limb.rotation.z = i % 2 === 0 ? 0.6 : -0.6;
        crawler.add(limb);
        limbs.push(limb);
      }

      crawler.add(torso, head, eyeL, eyeR);

      ctx.onUpdate((_, elapsed) => {
        crawler.position.x = Math.sin(elapsed * 1.8) * 2.8;
        crawler.position.z = Math.cos(elapsed * 1.4) * 2.8 - 1.0;
        crawler.rotation.y = Math.atan2(
          Math.cos(elapsed * 1.8) * 1.8,
          -Math.sin(elapsed * 1.4) * 1.4
        );
        limbs.forEach((l, idx) => {
          l.rotation.x = Math.sin(elapsed * 12 + idx * 1.5) * 0.55;
        });
      });
    },
  },

  // ============================================================================
  // 23. HELM OJOL HIJAU MELAYANG MENGANTAR KOPI GAIB
  // ============================================================================
  {
    id: 'helm_ojol_melayang',
    title: 'Helm Ojol Hijau Tanpa Kepala Melayang Mengantar Pesanan',
    description:
      'Sebuah helm ojek online warna hijau lengkap dengan plastik Es Kopi Susu melayang sendiri di koridor mencari pemesan lembur.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const pantryPos = getPropWorldPos(ctx, 'waterDispenser', new THREE.Vector3(-3, 0, 1));

      const ojolGroup = new THREE.Group();
      ojolGroup.position.set(pantryPos.x + 1.5, 1.5, pantryPos.z);
      container.add(ojolGroup);

      // Green Ojol Helmet
      const helmetMat = new THREE.MeshStandardMaterial({
        color: 0x00aa13,
        roughness: 0.3,
        metalness: 0.2,
      });
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), helmetMat);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.16, 0.15),
        new THREE.MeshBasicMaterial({ color: 0x111111 })
      );
      visor.position.set(0, 0, 0.18);
      ojolGroup.add(helmet, visor);

      // Floating plastic bag with coffee cup
      const bag = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.35, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: false })
      );
      bag.position.set(0.38, -0.35, 0.1);
      ojolGroup.add(bag);

      const label = makeTextBannerMesh(
        ['PESANAN OJOL GAIB (SESUAI APLIKASI)', '"Kak, kopi tumbalnya taruh di lobi kuburan ya?"'],
        {
          width: 1.6,
          height: 0.5,
          bgColor: '#003300',
          borderColor: '#00dd22',
          textColor: '#44ff66',
        }
      );
      label.position.set(0, 0.55, 0);
      ojolGroup.add(label);

      ctx.onUpdate((_, elapsed) => {
        ojolGroup.position.y = 1.45 + Math.sin(elapsed * 3) * 0.22;
        ojolGroup.position.x = pantryPos.x + 1.5 + Math.cos(elapsed * 1.2) * 1.2;
        ojolGroup.lookAt(ctx.camera.position);
      });
    },
  },

  // ============================================================================
  // 24. BOLA MATA CCTV RAKSASA HRD DI SUDUT PLAFON
  // ============================================================================
  {
    id: 'mata_cctv_raksasa',
    title: 'Kamera CCTV Berubah Jadi Bola Mata Raksasa HRD',
    description:
      'Di sudut plafon kantor muncul bola mata organik raksasa berurat merah yang terus berputar mengawasi apakah kamu membuka YouTube saat jam kerja.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(0, 2.75, -3.2);
      container.add(eyeGroup);

      const eyeball = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfff0f0, roughness: 0.2, emissive: 0x330000 })
      );
      const iris = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xcc0000 })
      );
      iris.position.z = 0.5;
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x050505 })
      );
      pupil.position.z = 0.65;

      eyeGroup.add(eyeball, iris, pupil);

      const spotlight = new THREE.PointLight(0xff0000, 2.5, 8);
      spotlight.position.set(0, -0.5, 0.8);
      eyeGroup.add(spotlight);

      ctx.onUpdate((_, elapsed) => {
        eyeGroup.lookAt(ctx.camera.position);
        const s = 1.0 + Math.sin(elapsed * 4) * 0.08;
        eyeGroup.scale.set(s, s, s);
      });
    },
  },

  // ============================================================================
  // 25. KURSI KANTOR KOSONG JALAN SENDIRI KELILING KORIDOR
  // ============================================================================
  {
    id: 'kursi_roda_lembur_sendiri',
    title: 'Kursi Kantor Kosong Meluncur Sendiri Keliling Ruangan',
    description:
      'Sebuah kursi kerja beroda meluncur cepat berputar-putar mengelilingi kubikel tanpa ada siapa pun yang mendudukinya.',
    category: 'horror',
    apply: (ctx) => {
      const chair = ctx.props['chair0'];
      const saved = saveTransform(chair);

      const basePos = getPropWorldPos(ctx, 'chair0', new THREE.Vector3(0, 0, -1));

      ctx.onUpdate((dt, elapsed) => {
        if (!chair) return;
        chair.position.x = basePos.x + Math.cos(elapsed * 2.6) * 2.2;
        chair.position.z = basePos.z + Math.sin(elapsed * 2.6) * 1.8;
        chair.rotation.y += dt * 9.0;
      });

      return () => {
        restoreTransforms([saved]);
      };
    },
  },

  // ============================================================================
  // 26. TANAMAN HIAS KANTOR TUMBUH JADI HUTAN BELANTARA
  // ============================================================================
  {
    id: 'tanaman_kantor_raksasa_hutan',
    title: 'Tanaman Hias Kantor Tumbuh Liar Jadi Hutan Belantara',
    description:
      'Tanaman pot sudut kantor membengkak raksasa dengan sulur-sulur hijau yang menjalar menutupi langit-langit ruang kerja.',
    category: 'visual',
    apply: (ctx) => {
      const p0 = ctx.props['pottedPlant0'];
      const p1 = ctx.props['pottedPlant1'];
      const saved = [saveTransform(p0), saveTransform(p1)];
      const container = getContainer(ctx);

      if (p0) p0.scale.set(4.5, 3.2, 4.5);
      if (p1) p1.scale.set(4.5, 3.2, 4.5);

      const vineMat = new THREE.MeshStandardMaterial({ color: 0x1e5c1e, roughness: 0.9 });
      for (let i = 0; i < 14; i++) {
        const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.2, 8), vineMat);
        vine.position.set((i - 7) * 0.85, 1.6, -2 + Math.sin(i) * 2.2);
        vine.rotation.z = Math.sin(i * 1.7) * 0.35;
        container.add(vine);
      }

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 27. HUJAN UANG KERTAS "VOUCHER UCAPAN TERIMA KASIH"
  // ============================================================================
  {
    id: 'hujan_uang_monopoli_bonus',
    title: 'Hujan Uang Kertas Palsu "Bonus Ucapan Terima Kasih"',
    description:
      'Dari plafon turun hujan ratusan lembar uang merah, namun bertuliskan "VOUCHER UCAPAN TERIMA KASIH DARI DIREKSI (TIDAK BISA DICAIRKAN)".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);

      const billGeo = new THREE.PlaneGeometry(0.34, 0.16);
      const billMat = new THREE.MeshBasicMaterial({
        color: 0xff3355,
        side: THREE.DoubleSide,
      });

      const bills: { mesh: THREE.Mesh; speed: number; x: number; z: number; phase: number }[] = [];
      for (let i = 0; i < 55; i++) {
        const mesh = new THREE.Mesh(billGeo, billMat);
        const x = ((i * 73) % 100) / 10 - 5;
        const z = ((i * 41) % 100) / 10 - 5;
        mesh.position.set(x, (i % 10) * 0.32, z);
        container.add(mesh);
        bills.push({ mesh, speed: 0.7 + (i % 5) * 0.25, x, z, phase: i });
      }

      const banner = makeTextBannerMesh(
        ['SELAMAT! BONUS LEMBUR CAIR!', 'Rp 0,- (DIBAYAR PAKAI UCAPAN TERIMA KASIH & EXPOSURE)'],
        {
          width: 2.5,
          height: 0.85,
          bgColor: '#33001a',
          borderColor: '#ff3388',
          textColor: '#ff66aa',
        }
      );
      banner.position.set(0, 2.35, -1.5);
      container.add(banner);

      ctx.onUpdate((dt, elapsed) => {
        banner.lookAt(ctx.camera.position);
        bills.forEach((b) => {
          b.mesh.position.y -= dt * b.speed;
          if (b.mesh.position.y < 0.05) b.mesh.position.y = 3.2;
          b.mesh.position.x = b.x + Math.sin(elapsed * 2 + b.phase) * 0.35;
          b.mesh.rotation.x += dt * 3;
          b.mesh.rotation.y += dt * 4;
        });
      });
    },
  },

  // ============================================================================
  // 28. TELEPON KANTOR DERING TEROR DEBT COLLECTOR PINJOL
  // ============================================================================
  {
    id: 'telepon_kantor_dering_pinjol',
    title: 'Teror Dering Telepon Kantor: Tagihan Kontak Darurat Pinjol',
    description:
      'Telepon meja kantor berdering nyaring memancarkan gelombang cincin merah 3D: rekan sekantor menjadikanmu kontak darurat Pinjol!',
    category: 'audio',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const deskPos = getPropWorldPos(ctx, 'cubicleGroup0', new THREE.Vector3(-2, 0.8, -1));

      ctx.playSound('phone_ring');

      const ringGeo = new THREE.TorusGeometry(0.35, 0.03, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xff1111 });
      const rings: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(ringGeo, ringMat);
        r.position.set(deskPos.x, 1.2, deskPos.z);
        container.add(r);
        rings.push(r);
      }

      const alertBoard = makeTextBannerMesh(
        ['☎️ PANGGILAN DARurat PINJOL KILAT!', '"TEMAN KANTORMU KABUR, KAMU JADI PENJAMIN HUTANG!"'],
        {
          width: 2.1,
          height: 0.8,
          bgColor: '#330000',
          borderColor: '#ff0000',
        }
      );
      alertBoard.position.set(deskPos.x, 1.95, deskPos.z);
      container.add(alertBoard);

      let lastRing = 0;
      ctx.onUpdate((_, elapsed) => {
        alertBoard.lookAt(ctx.camera.position);
        rings.forEach((r, idx) => {
          const s = 1 + ((elapsed * 2.2 + idx * 0.7) % 2.2);
          r.scale.setScalar(s);
          r.lookAt(ctx.camera.position);
        });
        if (elapsed - lastRing > 4.5) {
          lastRing = elapsed;
          ctx.playSound('phone_ring');
        }
      });
    },
  },

  // ============================================================================
  // 29. KULKAS PANTRY TERBUKA JADI PORTAL DIMENSI MERAH
  // ============================================================================
  {
    id: 'kulkas_pantry_portal_dimensi',
    title: 'Kulkas Pantry Berubah Jadi Portal Dimensi "Puding HRD"',
    description:
      'Kulkas pantry bergetar dan memancarkan pusaran portal kosmik merah-ungu menyilaukan dengan kutukan bagi pencuri makanan kulkas kantor.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const fridgePos = getPropWorldPos(ctx, 'pantryFridge', new THREE.Vector3(-5, 1.0, 1.5));

      const portalGroup = new THREE.Group();
      portalGroup.position.set(fridgePos.x + 0.45, 1.15, fridgePos.z);
      container.add(portalGroup);

      const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.08, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0xff00aa })
      );
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.06, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0x00ffff })
      );
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.6, 24),
        new THREE.MeshBasicMaterial({ color: 0x330044, side: THREE.DoubleSide })
      );
      portalGroup.add(ring1, ring2, core);

      const sign = makeTextBannerMesh(
        ['KUTUKAN KULKAS PANTRY', 'SIAPA YANG MAKAN PUDING MILIK HRD?!'],
        {
          width: 1.6,
          height: 0.55,
          bgColor: '#220033',
          borderColor: '#ff00cc',
          textColor: '#ff55ee',
        }
      );
      sign.position.set(0, 0.95, 0);
      portalGroup.add(sign);

      const portalLight = new THREE.PointLight(0xff00aa, 2.8, 5);
      portalGroup.add(portalLight);

      ctx.onUpdate((dt) => {
        portalGroup.lookAt(ctx.camera.position);
        ring1.rotation.z += dt * 4.5;
        ring2.rotation.z -= dt * 6.5;
      });
    },
  },

  // ============================================================================
  // 30. PANEL LED LIFT ERROR "LANTAI 666 - NERAKA KORPORAT"
  // ============================================================================
  {
    id: 'lantai_led_666_neraka_korporat',
    title: 'Indikator LED Lift Error: "LANTAI 666 - DIVISI LEMBUR ABADI"',
    description:
      'Panel indikator lantai di atas lift berkedip merah menampilkan "LANTAI 666 - TIDAK ADA JALAN PULANG" dan pintu lift bergetar kencang.',
    category: 'satire',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['floorLedTex']);
      const doorL = ctx.props['elevatorDoorLeft'];
      const doorR = ctx.props['elevatorDoorRight'];
      const savedDoors = [saveTransform(doorL), saveTransform(doorR)];
      const container = getContainer(ctx);

      const tex = ctx.textures['floorLedTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#1a0000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0000';
          c.font = 'bold 46px monospace';
          c.textAlign = 'center';
          c.fillText('LANTAI 666 - NERAKA', canvas.width / 2, canvas.height * 0.65);
          tex.needsUpdate = true;
        }
      }

      const ledPos = getPropWorldPos(
        ctx,
        'floorLedDisplay',
        getPropWorldPos(ctx, 'elevatorFrame', new THREE.Vector3(0, 2.5, 5.5))
      );
      const ledBanner = makeTextBannerMesh(
        ['⚠️ LANTAI 666 - NERAKA KORPORAT ⚠️', 'KONTRAK KERJAMU DIPERPANJANG SAMPAI KIAMAT'],
        {
          width: 2.2,
          height: 0.75,
          bgColor: '#110000',
          borderColor: '#ff0000',
          textColor: '#ff1111',
        }
      );
      ledBanner.position.set(ledPos.x, 2.35, ledPos.z - 0.25);
      container.add(ledBanner);

      ctx.onUpdate((_, elapsed) => {
        ledBanner.lookAt(ctx.camera.position);
        const shake = Math.sin(elapsed * 50) * 0.04;
        if (doorL && savedDoors[0]) doorL.position.x = savedDoors[0].pos.x + shake;
        if (doorR && savedDoors[1]) doorR.position.x = savedDoors[1].pos.x - shake;
      });

      return () => {
        restoreTransforms(savedDoors);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 31. VENDING MACHINE KANTIN KEJUJURAN JUAL TUMBAL PROYEK & KEPALA MANEKIN
  // ============================================================================
  {
    id: 'vending_machine_berisi_kepala',
    title: 'Vending Machine Kantin Kejujuran Jual Tumbal Proyek',
    description:
      'Vending machine kantin kejujuran berkedip merah dan rak dalamnya dipenuhi kepala manekin bermata menyala bertuliskan "PAKET TUMBAL DEADLINE RP 66.600".',
    category: 'horror',
    apply: (ctx) => {
      const vm = ctx.props['vendingMachine'];
      const saved = saveTransform(vm);
      const savedTex = saveTexture(ctx.textures['vendingMachineTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['vendingMachineTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#220000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0033';
          c.font = 'bold 30px monospace';
          c.textAlign = 'center';
          c.fillText('KANTIN TUMBAL 24 JAM', canvas.width / 2, 55);
          c.fillStyle = '#ffee00';
          c.fillText('JUAL JIWA: RP 66.600', canvas.width / 2, canvas.height - 40);
          tex.needsUpdate = true;
        }
      }

      const vmPos = getPropWorldPos(
        ctx,
        'vendingMachine',
        getPropWorldPos(ctx, 'pantryFridge', new THREE.Vector3(-5.2, 0, -0.5))
      );

      const headGroup = new THREE.Group();
      headGroup.position.set(vmPos.x + 0.35, 1.35, vmPos.z + 0.35);
      container.add(headGroup);

      const headMat = new THREE.MeshStandardMaterial({
        color: 0xd8c8b8,
        roughness: 0.5,
        emissive: 0x330505,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });

      const heads: THREE.Group[] = [];
      for (let i = 0; i < 3; i++) {
        const h = new THREE.Group();
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), headMat);
        const eL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
        eL.position.set(-0.055, 0.02, 0.14);
        const eR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
        eR.position.set(0.055, 0.02, 0.14);
        h.add(skull, eL, eR);
        h.position.set(0, (i - 1) * 0.38, 0);
        headGroup.add(h);
        heads.push(h);
      }

      const menuSign = makeTextBannerMesh(
        ['KANTIN KEJUJURAN GAIB 24 JAM', 'PROMO: JUAL JIWA DEMI KARTAP (RP 66.600)'],
        {
          width: 1.65,
          height: 0.65,
          bgColor: '#2b0000',
          borderColor: '#ff0044',
          textColor: '#ff3366',
        }
      );
      menuSign.position.set(vmPos.x, 2.35, vmPos.z + 0.3);
      container.add(menuSign);

      const glow = new THREE.PointLight(0xff0033, 2.5, 4.5);
      glow.position.set(vmPos.x + 0.4, 1.4, vmPos.z + 0.5);
      container.add(glow);

      ctx.onUpdate((_, elapsed) => {
        menuSign.lookAt(ctx.camera.position);
        heads.forEach((h, idx) => {
          h.lookAt(ctx.camera.position);
          h.position.y = (idx - 1) * 0.38 + Math.sin(elapsed * 4 + idx) * 0.05;
        });
        if (vm && saved) {
          vm.position.x = saved.pos.x + Math.sin(elapsed * 35) * 0.025;
        }
      });

      return () => {
        restoreTransforms([saved]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 32. MESIN ABSEN FINGERPRINT TERIAK TELAT 999 JAM & POTONG GAJI 100%
  // ============================================================================
  {
    id: 'mesin_absen_teriak_telat',
    title: 'Mesin Absen Fingerprint Ngamuk: "ANDA TELAT 999 JAM!"',
    description:
      'Mesin absen sidik jari di dekat lift menembakkan sinar laser merah dan menampilkan vonis "TERLAMBAT 999 JAM - GAJI DIPOTONG 100% + SP3!".',
    category: 'satire',
    apply: (ctx) => {
      const scanner = ctx.props['fingerprintScanner'];
      const saved = saveTransform(scanner);
      const savedTex = saveTexture(ctx.textures['fingerprintTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['fingerprintTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#440000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0000';
          c.font = 'bold 28px monospace';
          c.textAlign = 'center';
          c.fillText('TELAT 999 JAM!', canvas.width / 2, canvas.height * 0.45);
          c.fillStyle = '#ffff00';
          c.fillText('POTONG GAJI 100%', canvas.width / 2, canvas.height * 0.78);
          tex.needsUpdate = true;
        }
      }

      const scanPos = getPropWorldPos(
        ctx,
        'fingerprintScanner',
        getPropWorldPos(ctx, 'elevatorFrame', new THREE.Vector3(1.8, 1.3, 5.2))
      );

      ctx.playSound('fail');

      const alertBanner = makeTextBannerMesh(
        ['🚨 ABSENSI DITOLAK: TELAT 999 JAM! 🚨', 'GAJI DIPOTONG 100% + SURAT PERINGATAN 3 (SP3)'],
        {
          width: 2.1,
          height: 0.85,
          bgColor: '#3a0000',
          borderColor: '#ff0000',
          textColor: '#ff2222',
          subTextColor: '#ffff00',
        }
      );
      alertBanner.position.set(scanPos.x, scanPos.y + 0.75, scanPos.z - 0.3);
      container.add(alertBanner);

      // Red laser scan beam sweeping the corridor
      const beamGeo = new THREE.ConeGeometry(0.9, 3.2, 16, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(scanPos.x, 1.3, scanPos.z - 1.2);
      beam.rotation.x = Math.PI / 2;
      container.add(beam);

      ctx.onUpdate((_, elapsed) => {
        alertBanner.lookAt(ctx.camera.position);
        beam.rotation.z = Math.sin(elapsed * 3) * 0.6;
      });

      return () => {
        restoreTransforms([saved]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 33. KIPAS ANGIN BERDIRI BERPUTAR SECEPAT HELIKOPTER & TERBANG
  // ============================================================================
  {
    id: 'kipas_angin_baling_helikopter',
    title: 'Kipas Angin Kantor Putar Secepat Helikopter & Melayang!',
    description:
      'Kipas angin berdiri di pojok ruangan berputar dengan kecepatan baling-baling helikopter sampai lepas landas terbang mengelilingi plafon kantor.',
    category: 'visual',
    apply: (ctx) => {
      const fan = ctx.props['standingFan'];
      const fanBlades = ctx.props['standingFanBlades'];
      const saved = [saveTransform(fan), saveTransform(fanBlades)];
      const container = getContainer(ctx);

      const startPos = getPropWorldPos(ctx, 'standingFan', new THREE.Vector3(3.5, 0, 2.5));

      // Create flying helicopter rotor blades attached to a floating fan proxy if needed
      const heliGroup = new THREE.Group();
      heliGroup.position.set(startPos.x, 2.1, startPos.z);
      container.add(heliGroup);

      const bladeMat = new THREE.MeshBasicMaterial({ color: 0x00ddff });
      const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.14), bladeMat);
      const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.8), bladeMat);
      heliGroup.add(blade1, blade2);

      const tag = makeTextBannerMesh(['KIPAS ANGIN OVERCLOCK 9000 RPM', 'AWAS KEPALA KENA BALING-BALING!'], {
        width: 1.4,
        height: 0.48,
        bgColor: '#002233',
        borderColor: '#00ccff',
        textColor: '#44eeff',
      });
      tag.position.set(0, 0.55, 0);
      heliGroup.add(tag);

      ctx.playSound('weird_hum');

      ctx.onUpdate((dt, elapsed) => {
        const x = Math.cos(elapsed * 2.2) * 2.5;
        const z = Math.sin(elapsed * 2.2) * 2.5;
        const y = 1.9 + Math.sin(elapsed * 5) * 0.35;

        heliGroup.position.set(x, y, z);
        blade1.rotation.y += dt * 35;
        blade2.rotation.y += dt * 35;
        tag.lookAt(ctx.camera.position);

        if (fan) {
          fan.position.set(x, y - 0.8, z);
          fan.rotation.y += dt * 15;
        }
        if (fanBlades) {
          fanBlades.rotation.z += dt * 45;
        }
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 34. SOSOK KURIR JAS HUJAN KUNING NAGIH PAKET COD RP 5 JUTA
  // ============================================================================
  {
    id: 'kurir_paket_cod_hantu',
    title: 'Kurir Jas Hujan Kuning Nagih Paket COD Rp 5 Juta',
    description:
      'Sosok kurir misterius berjas hujan kuning berdiri di depan pintu sambil memegang kardus besar: "PAKET COD RP 5.000.000 TIDAK BISA CANCEL!".',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const doorPos = getPropWorldPos(ctx, 'emergencyDoor', new THREE.Vector3(-3.5, 0, 5.2));

      const kurir = new THREE.Group();
      kurir.position.set(doorPos.x + 0.9, 0, doorPos.z - 0.9);
      container.add(kurir);

      const raincoatMat = new THREE.MeshStandardMaterial({
        color: 0xffcc00,
        roughness: 0.4,
        emissive: 0x332200,
      });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.55, 10), raincoatMat);
      body.position.y = 0.78;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), raincoatMat);
      hood.position.y = 1.65;
      const voidFace = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x050505 })
      );
      voidFace.position.set(0, 1.65, 0.1);

      // Cardboard COD package box
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.42, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xa67b5b, roughness: 0.8 })
      );
      box.position.set(0, 1.1, 0.38);

      kurir.add(body, hood, voidFace, box);

      const codSign = makeTextBannerMesh(
        ['📦 PAKET COD MISTERIUS RP 5.000.000!', '"PESANAN PAK BOS, KALAU NGGAK DIBAYAR SAYA SANTET!"'],
        {
          width: 1.9,
          height: 0.7,
          bgColor: '#332200',
          borderColor: '#ffcc00',
          textColor: '#ffee00',
        }
      );
      codSign.position.set(0, 2.3, 0);
      kurir.add(codSign);

      ctx.onUpdate((_, elapsed) => {
        kurir.lookAt(ctx.camera.position.x, 0, ctx.camera.position.z);
        box.position.y = 1.1 + Math.abs(Math.sin(elapsed * 6)) * 0.1;
      });
    },
  },

  // ============================================================================
  // 35. RAPAT ZOOM HANTU SERENTAK DI SEMUA MONITOR PC
  // ============================================================================
  {
    id: 'rapat_zoom_hantu_serentak',
    title: 'Semua Monitor Menampilkan Rapat Zoom 99 Hantu Menatapmu',
    description:
      'Seluruh layar PC kubikel menyala menampilkan grid rapat video Zoom jam 2 pagi berisi wajah-wajah pucat tanpa ekspresi yang meminta kamu menyalakan kamera.',
    category: 'horror',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['monitorScreenTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['monitorScreenTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#0a192f';
          c.fillRect(0, 0, canvas.width, canvas.height);
          const cols = 3;
          const rows = 2;
          const cellW = canvas.width / cols;
          const cellH = canvas.height / rows;
          for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
              const x = col * cellW;
              const y = r * cellH;
              c.strokeStyle = '#00ff88';
              c.lineWidth = 4;
              c.strokeRect(x + 4, y + 4, cellW - 8, cellH - 8);
              // Pale ghost face
              c.fillStyle = '#d8e4dc';
              c.beginPath();
              c.arc(x + cellW / 2, y + cellH / 2, Math.min(cellW, cellH) * 0.28, 0, Math.PI * 2);
              c.fill();
              // Hollow red eyes
              c.fillStyle = '#ff0022';
              c.fillRect(x + cellW * 0.4, y + cellH * 0.42, 10, 10);
              c.fillRect(x + cellW * 0.55, y + cellH * 0.42, 10, 10);
            }
          }
          tex.needsUpdate = true;
        }
      }

      const zoomBanner = makeTextBannerMesh(
        ['📹 ZOOM MEETING DIVISI ALAM BAKA (02:15 WIB)', `"${ctx.config.playerName}, tolong ON-CAM ya jangan alasan sinyal!"`],
        {
          width: 2.6,
          height: 0.9,
          bgColor: '#001a33',
          borderColor: '#2d8cff',
          textColor: '#66b3ff',
        }
      );
      const deskPos = getPropWorldPos(ctx, 'playerDesk', new THREE.Vector3(0, 0, 0));
      zoomBanner.position.set(deskPos.x, 2.2, deskPos.z - 0.8);
      container.add(zoomBanner);

      ctx.onUpdate(() => {
        zoomBanner.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 36. KARPET POJOK ISTIRAHAT MELAYANG JADI KARPET TERBANG ALADIN
  // ============================================================================
  {
    id: 'karpet_terbang_aladin_kantor',
    title: 'Karpet Pojok Istirahat Melayang Jadi Karpet Terbang Aladin',
    description:
      'Karpet di pojok istirahat kantor terangkat melayang bergelombang di udara setinggi kepala dan berputar mengelilingi ruangan.',
    category: 'visual',
    apply: (ctx) => {
      const carpet = ctx.props['prayerCorner'];
      const saved = saveTransform(carpet);
      const container = getContainer(ctx);

      const carpetGroup = new THREE.Group();
      carpetGroup.position.set(0, 1.65, 0);
      container.add(carpetGroup);

      const rugMat = new THREE.MeshStandardMaterial({
        color: 0x008855,
        roughness: 0.7,
        emissive: 0x00331a,
        side: THREE.DoubleSide,
      });
      const rug = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.25), rugMat);
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.04, 1.4),
        new THREE.MeshBasicMaterial({ color: 0xffcc00 })
      );
      carpetGroup.add(rug, border);

      const tag = makeTextBannerMesh(['KARPET TERBANG PELARIAN LEMBUR', 'OTW PULANG TANPA MACET SUDIRMAN!'], {
        width: 1.5,
        height: 0.5,
        bgColor: '#002b1a',
        borderColor: '#ffcc00',
        textColor: '#ffee55',
      });
      tag.position.set(0, 0.65, 0);
      carpetGroup.add(tag);

      ctx.onUpdate((_, elapsed) => {
        carpetGroup.position.x = Math.sin(elapsed * 1.5) * 2.2;
        carpetGroup.position.z = Math.cos(elapsed * 1.5) * 1.8;
        carpetGroup.position.y = 1.55 + Math.sin(elapsed * 4) * 0.25;
        carpetGroup.rotation.z = Math.sin(elapsed * 3) * 0.18;
        tag.lookAt(ctx.camera.position);
        if (carpet) {
          carpet.position.y = 1.4 + Math.sin(elapsed * 4) * 0.25;
        }
      });

      return () => {
        restoreTransforms([saved]);
      };
    },
  },

  // ============================================================================
  // 37. STIKER QRIS RAKSASA DI LANTAI: TEBUS DOSA BOLOS KERJA
  // ============================================================================
  {
    id: 'stiker_qris_sedekah_lembur_raksasa',
    title: 'Barcode QRIS Raksasa HRD di Lantai: "TEBUS DOSA RESIGN"',
    description:
      'Di tengah lantai kantor muncul barcode QRIS raksasa menyala: "SCAN QRIS HRD UNTUK TEBUS DOSA PURA-PURA SAKIT TIPES SAAT SENIN".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);

      const qrCanvas = document.createElement('canvas');
      qrCanvas.width = 512;
      qrCanvas.height = 512;
      const c = qrCanvas.getContext('2d')!;
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = '#cc0000';
      c.fillRect(0, 0, 512, 86);
      c.fillStyle = '#ffffff';
      c.font = 'bold 34px monospace';
      c.textAlign = 'center';
      c.fillText('QRIS DENDA HRD NASIONAL', 256, 56);

      // Draw deterministic pseudo-QR matrix
      c.fillStyle = '#111111';
      for (let r = 0; r < 12; r++) {
        for (let col = 0; col < 12; col++) {
          if ((r * 17 + col * 31) % 2 === 0 || (r < 3 && col < 3) || (r < 3 && col > 8) || (r > 8 && col < 3)) {
            c.fillRect(64 + col * 32, 102 + r * 26, 26, 22);
          }
        }
      }
      c.fillStyle = '#cc0000';
      c.font = 'bold 28px monospace';
      c.fillText('TEBUS DOSA AJUKAN RESIGN: RP 99.999.999', 256, 468);

      const qrTex = new THREE.CanvasTexture(qrCanvas);
      qrTex.colorSpace = THREE.SRGBColorSpace;
      const qrPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 4.2),
        new THREE.MeshBasicMaterial({ map: qrTex, side: THREE.DoubleSide })
      );
      qrPlane.rotation.x = -Math.PI / 2;
      qrPlane.position.set(0, 0.04, 0.5);
      container.add(qrPlane);

      const floatingPrompt = makeTextBannerMesh(
        ['💳 WAJIB SCAN QRIS DENDA HRD!', 'DENDA IZIN SAKIT HARI SENIN & DENDA PULANG TEPAT WAKTU'],
        {
          width: 2.4,
          height: 0.8,
          bgColor: '#330000',
          borderColor: '#ffffff',
          textColor: '#ff4444',
        }
      );
      floatingPrompt.position.set(0, 1.85, 0.5);
      container.add(floatingPrompt);

      ctx.onUpdate((_, elapsed) => {
        floatingPrompt.lookAt(ctx.camera.position);
        floatingPrompt.position.y = 1.85 + Math.sin(elapsed * 3) * 0.12;
      });
    },
  },

  // ============================================================================
  // 38. KUCING OREN RAKSASA BERMATA LASER DUDUK DI MEJA MEETING
  // ============================================================================
  {
    id: 'kucing_oren_raksasa_bos',
    title: 'Kucing Oren Raksasa Bermata Laser Menguasai Meja Meeting',
    description:
      'Seekor Kucing Oren raksasa sebesar lemari arsip dengan mata laser merah menyala duduk di atas meja meeting memakai kalung "DIREKTUR UTAMA SEBENARNYA".',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const meetPos = getPropWorldPos(ctx, 'meetingTable', new THREE.Vector3(4.5, 0, -2));

      const catGroup = new THREE.Group();
      catGroup.position.set(meetPos.x, 0.85, meetPos.z);
      container.add(catGroup);

      const orangeMat = new THREE.MeshStandardMaterial({
        color: 0xff7700,
        roughness: 0.6,
        emissive: 0x331100,
      });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 14), orangeMat);
      body.scale.set(1.0, 1.25, 0.95);
      body.position.y = 0.65;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 14), orangeMat);
      head.position.set(0, 1.5, 0.2);

      // Pointed cat ears
      const earGeo = new THREE.ConeGeometry(0.18, 0.38, 6);
      const earL = new THREE.Mesh(earGeo, orangeMat);
      earL.position.set(-0.28, 1.92, 0.2);
      earL.rotation.z = 0.25;
      const earR = new THREE.Mesh(earGeo, orangeMat);
      earR.position.set(0.28, 1.92, 0.2);
      earR.rotation.z = -0.25;

      // Glowing laser eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
      eyeL.position.set(-0.16, 1.56, 0.62);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
      eyeR.position.set(0.16, 1.56, 0.62);

      catGroup.add(body, head, earL, earR, eyeL, eyeR);

      const badge = makeTextBannerMesh(
        ['🐱 KUCING OREN MAJIKAN KANTOR', '"MANA JATAH WHISKAS & LAPORAN KUARTALMU?!"'],
        {
          width: 1.85,
          height: 0.65,
          bgColor: '#331400',
          borderColor: '#ff8800',
          textColor: '#ffaa00',
        }
      );
      badge.position.set(0, 2.45, 0);
      catGroup.add(badge);

      const laserLight = new THREE.PointLight(0xff2200, 2.6, 6);
      laserLight.position.set(0, 1.6, 0.9);
      catGroup.add(laserLight);

      ctx.onUpdate((_, elapsed) => {
        catGroup.lookAt(ctx.camera.position.x, catGroup.position.y, ctx.camera.position.z);
        catGroup.position.y = 0.85 + Math.abs(Math.sin(elapsed * 3)) * 0.12;
      });
    },
  },

  // ============================================================================
  // 39. LAMPU DARURAT SIRINE MERAH BERPUTAR & PERINGATAN GEMPA REVISI
  // ============================================================================
  {
    id: 'lampu_darurat_sirine_gempa_revisi',
    title: 'Sirine Merah Darurat Berputar: "AWAS BENCANA REVISI MENDADAK!"',
    description:
      'Lampu sirine darurat menyala berputar 360 derajat menyapu ruangan dengan sorot merah terang dan peringatan evakuasi deadline maju.',
    category: 'audio',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const emLight = ctx.lights['emergencyLight'];
      const savedLight = saveLight(emLight);

      ctx.playSound('weird_hum');

      const sirenGroup = new THREE.Group();
      sirenGroup.position.set(0, 2.95, 0);
      container.add(sirenGroup);

      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 16, 1, true), beaconMat);
      cone1.rotation.z = Math.PI / 2;
      cone1.position.x = 2.75;
      const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 16, 1, true), beaconMat);
      cone2.rotation.z = -Math.PI / 2;
      cone2.position.x = -2.75;
      sirenGroup.add(cone1, cone2);

      const alertBanner = makeTextBannerMesh(
        ['🚨 SIRINE DARURAT: DEADLINE DIMAJUKAN 5 HARI! 🚨', 'SELURUH CUTI TAHUNAN DIBATALKAN SECARA SEPIHAK!'],
        {
          width: 2.7,
          height: 0.85,
          bgColor: '#330000',
          borderColor: '#ff0000',
          textColor: '#ff2222',
        }
      );
      alertBanner.position.set(0, 2.2, 2.0);
      container.add(alertBanner);

      ctx.onUpdate((dt, elapsed) => {
        sirenGroup.rotation.y += dt * 5.5;
        alertBanner.lookAt(ctx.camera.position);
        if (emLight) {
          emLight.color.setHex(0xff0000);
          emLight.intensity = 2.5 + Math.sin(elapsed * 15) * 1.5;
        }
      });

      return () => {
        restoreLights([savedLight]);
      };
    },
  },

  // ============================================================================
  // 40. PINTU LIFT TERBUKA KE JURANG LANGIT MALAM & BULAN DARAH
  // ============================================================================
  {
    id: 'pintu_lift_terbalik_ke_langit',
    title: 'Pintu Lift Tercabut Membuka Jurang Langit Bulan Darah',
    description:
      'Pintu lift terlepas miring dan di baliknya bukan kabin lift, melainkan jurang angkasa gelap dengan Bulan Darah raksasa yang menghisap udara.',
    category: 'horror',
    apply: (ctx) => {
      const doorL = ctx.props['elevatorDoorLeft'];
      const doorR = ctx.props['elevatorDoorRight'];
      const saved = [saveTransform(doorL), saveTransform(doorR)];
      const container = getContainer(ctx);

      if (doorL) {
        doorL.position.x -= 0.7;
        doorL.rotation.z = 0.35;
      }
      if (doorR) {
        doorR.position.x += 0.7;
        doorR.rotation.z = -0.35;
      }

      const liftPos = getPropWorldPos(ctx, 'elevatorFrame', new THREE.Vector3(0, 1.2, 5.8));

      const voidGroup = new THREE.Group();
      voidGroup.position.set(liftPos.x, 1.35, liftPos.z - 0.15);
      container.add(voidGroup);

      // Deep space abyss plane
      const abyss = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 2.5),
        new THREE.MeshBasicMaterial({ color: 0x05000a, side: THREE.DoubleSide })
      );
      voidGroup.add(abyss);

      // Giant glowing Blood Moon inside the elevator shaft
      const bloodMoon = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 20, 20),
        new THREE.MeshBasicMaterial({ color: 0xff1122 })
      );
      bloodMoon.position.set(0, 0.25, -0.2);
      voidGroup.add(bloodMoon);

      const warning = makeTextBannerMesh(
        ['⚠️ KABIN LIFT HILANG KE DIMENSI LAIN ⚠️', 'JANGAN MELANGKAH MASUK ATAU JATUH DARI LANTAI 13!'],
        {
          width: 2.0,
          height: 0.65,
          bgColor: '#1f0008',
          borderColor: '#ff0033',
          textColor: '#ff3355',
        }
      );
      warning.position.set(0, -0.75, -0.25);
      voidGroup.add(warning);

      ctx.onUpdate((_, elapsed) => {
        const s = 1 + Math.sin(elapsed * 3.5) * 0.12;
        bloodMoon.scale.set(s, s, s);
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 41. MAS DIKA SENIOR IT MENGETIK DENGAN KEPALA TERBALIK 180 DERAJAT & MATA BINARY
  // ============================================================================
  {
    id: 'mas_dika_kepala_berputar_coding',
    title: 'Mas Dika Senior IT Mengetik dengan Kepala Terbalik 180° & Mata Binary',
    description:
      'Mas Dika (Senior IT) terus mengetik kode tanpa henti di pojok ruangan, tetapi kepalanya terputar 180 derajat menghadap ke belakang dengan mata menyala hijau binary.',
    category: 'horror',
    apply: (ctx) => {
      const colleague = ctx.props['seniorColleague'];
      const head = ctx.props['colleagueHead'];
      const saved = [saveTransform(colleague), saveTransform(head)];
      const container = getContainer(ctx);

      const basePos = getPropWorldPos(
        ctx,
        'seniorColleague',
        new THREE.Vector3(-4.2, 0, -2.2)
      );
      const headPos = getPropWorldPos(
        ctx,
        'colleagueHead',
        new THREE.Vector3(basePos.x, 1.32, basePos.z)
      );

      if (head) {
        head.rotation.y += Math.PI;
      }

      // Glowing green binary eyes & floating matrix hologram around Mas Dika
      const eyeGroup = new THREE.Group();
      eyeGroup.position.copy(headPos);
      container.add(eyeGroup);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ff44 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
      eyeL.position.set(-0.065, 0.02, 0.19);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
      eyeR.position.set(0.065, 0.02, 0.19);
      eyeGroup.add(eyeL, eyeR);

      const greenLight = new THREE.PointLight(0x00ff44, 2.2, 4.5);
      greenLight.position.set(headPos.x, headPos.y + 0.4, headPos.z);
      container.add(greenLight);

      const codeBanner = makeTextBannerMesh(
        [
          '💻 01001000 01000101 01001100 01010000 💻',
          '"MAS DIKA SUDAH DEPLOY NYAWA KE PRODUCTION JAM 03:00"',
        ],
        {
          width: 2.1,
          height: 0.72,
          bgColor: '#001a06',
          borderColor: '#00ff44',
          textColor: '#00ff66',
          subTextColor: '#aaffcc',
        }
      );
      codeBanner.position.set(basePos.x, 2.15, basePos.z);
      container.add(codeBanner);

      ctx.playSound('keyboard');

      let lastKey = 0;
      ctx.onUpdate((dt, elapsed) => {
        if (head) {
          head.rotation.y += dt * 3.8;
          head.rotation.z = Math.sin(elapsed * 16) * 0.18;
        }
        if (colleague) {
          colleague.rotation.z = Math.sin(elapsed * 22) * 0.04;
        }
        eyeGroup.lookAt(ctx.camera.position);
        codeBanner.lookAt(ctx.camera.position);
        codeBanner.position.y = 2.15 + Math.sin(elapsed * 4) * 0.1;

        if (elapsed - lastKey > 4.5) {
          lastKey = elapsed;
          ctx.playSound('keyboard');
        }
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 42. TUBUH MAS DIKA LENYAP, TINGGAL HOODIE & KACAMATA MELAYANG MENGETIK
  // ============================================================================
  {
    id: 'mas_dika_hilang_tinggal_baju',
    title: 'Tubuh Mas Dika Lenyap, Tinggal Hoodie & Kacamata Melayang Mengetik',
    description:
      'Raga Mas Dika Senior IT menghilang entah ke mana, menyisakan jaket hoodie kosong dan kacamata bercahaya yang melayang mengetik sendiri di udara.',
    category: 'visual',
    apply: (ctx) => {
      const colleague = ctx.props['seniorColleague'];
      const head = ctx.props['colleagueHead'];
      const saved = [saveTransform(colleague), saveTransform(head)];
      const container = getContainer(ctx);

      const basePos = getPropWorldPos(
        ctx,
        'seniorColleague',
        new THREE.Vector3(-4.2, 0, -2.2)
      );

      if (head) {
        head.visible = false;
      }
      if (colleague) {
        colleague.visible = false;
      }

      // Floating hollow hoodie + glowing glasses + disembodied typing cuffs
      const ghostRig = new THREE.Group();
      ghostRig.position.set(basePos.x, 1.15, basePos.z);
      ghostRig.rotation.y = colleague ? colleague.rotation.y : -Math.PI / 2;
      container.add(ghostRig);

      const hoodieMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.7,
        emissive: 0x0b1528,
        side: THREE.DoubleSide,
      });
      const torsoShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.3, 0.68, 12, 1, true),
        hoodieMat
      );
      ghostRig.add(torsoShell);

      // Floating glowing spectacles where the head should be
      const glassesGroup = new THREE.Group();
      glassesGroup.position.set(0, 0.55, 0.18);
      const lensMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.02), lensMat);
      lensL.position.x = -0.075;
      const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.02), lensMat);
      lensR.position.x = 0.075;
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.018, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glassesGroup.add(lensL, lensR, bridge);
      ghostRig.add(glassesGroup);

      // Floating sleeves typing wildly
      const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.25, 8), hoodieMat);
      cuffL.position.set(-0.22, -0.05, 0.32);
      cuffL.rotation.x = Math.PI / 2;
      const cuffR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.25, 8), hoodieMat);
      cuffR.position.set(0.22, -0.05, 0.32);
      cuffR.rotation.x = Math.PI / 2;
      ghostRig.add(cuffL, cuffR);

      const noteBanner = makeTextBannerMesh(
        [
          '👻 RAGANYA SUDAH PULANG, HOODIE-NYA MASIH LEMBUR',
          '"Izin WFH (Work From Akhirat) dulu ya bro..."',
        ],
        {
          width: 1.95,
          height: 0.65,
          bgColor: '#0f172a',
          borderColor: '#38bdf8',
          textColor: '#7dd3fc',
        }
      );
      noteBanner.position.set(0, 1.1, 0);
      ghostRig.add(noteBanner);

      ctx.playSound('keyboard');

      ctx.onUpdate((_, elapsed) => {
        ghostRig.position.y = 1.18 + Math.sin(elapsed * 3.2) * 0.22;
        torsoShell.rotation.y = Math.sin(elapsed * 2) * 0.25;
        glassesGroup.position.y = 0.55 + Math.cos(elapsed * 5) * 0.08;
        cuffL.position.y = -0.05 + Math.sin(elapsed * 28) * 0.07;
        cuffR.position.y = -0.05 + Math.cos(elapsed * 28) * 0.07;
        noteBanner.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 43. RADIO KANTOR SIARAN KUNTILANAK & GELOMBANG MERAH TUMBAL LEMBUR
  // ============================================================================
  {
    id: 'radio_kantor_siaran_kuntilanak',
    title: 'Radio Kantor Menyiarkan Frekuensi Merah Daftar Tumbal Lembur',
    description:
      'Radio tape kantor memancarkan cincin gelombang suara merah darah sambil menyiarkan suara penyiar hantu yang membacakan namamu sebagai tumbal lembur malam ini.',
    category: 'audio',
    apply: (ctx) => {
      const radio = ctx.props['officeRadio'];
      const savedRadio = saveTransform(radio);
      const savedTex = saveTexture(ctx.textures['radioDisplayTex']);
      const container = getContainer(ctx);

      const radioPos = getPropWorldPos(
        ctx,
        'officeRadio',
        getPropWorldPos(ctx, 'waterDispenser', new THREE.Vector3(-4.5, 0.95, 1.2))
      );

      // Corrupt radio display texture if present
      const tex = ctx.textures['radioDisplayTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = '#2a0000';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0022';
          c.font = 'bold 26px monospace';
          c.textAlign = 'center';
          c.fillText('666.6 FM TUMBAL', canvas.width / 2, canvas.height * 0.62, canvas.width - 16);
          tex.needsUpdate = true;
        }
      }

      // Expanding crimson sonic rings
      const rings: THREE.Mesh[] = [];
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff0033,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 24), ringMat);
        ring.position.copy(radioPos);
        container.add(ring);
        rings.push(ring);
      }

      const broadcastBanner = makeTextBannerMesh(
        [
          '📻 SIARAN TENGAH MALAM 666.6 FM — RADIO ARWAH SCBD',
          `"Selamat kepada ${ctx.config.playerName}, terpilih jadi Tumbal Lembur Abadi!"`,
        ],
        {
          width: 2.35,
          height: 0.78,
          bgColor: '#2b0008',
          borderColor: '#ff0044',
          textColor: '#ff3366',
          subTextColor: '#ffccd5',
        }
      );
      broadcastBanner.position.set(radioPos.x, radioPos.y + 0.85, radioPos.z);
      container.add(broadcastBanner);

      const redGlow = new THREE.PointLight(0xff0033, 2.4, 5.5);
      redGlow.position.set(radioPos.x, radioPos.y + 0.35, radioPos.z);
      container.add(redGlow);

      ctx.playSound('radio_switch');
      ctx.playSound('weird_hum');

      ctx.onUpdate((_, elapsed) => {
        if (radio && savedRadio) {
          radio.position.x = savedRadio.pos.x + Math.sin(elapsed * 42) * 0.03;
          radio.rotation.z = Math.cos(elapsed * 36) * 0.08;
        }
        broadcastBanner.lookAt(ctx.camera.position);

        rings.forEach((ring, idx) => {
          const phase = ((elapsed * 1.3 + idx * 0.25) % 1.0);
          const scale = 1.0 + phase * 6.5;
          ring.scale.set(scale, scale, scale);
          ring.lookAt(ctx.camera.position);
        });
      });

      return () => {
        restoreTransforms([savedRadio]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 44. SOSOK RAKSASA SETINGGI GEDUNG SCBD MENGINTIP DARI LUAR JENDELA JAKARTA
  // ============================================================================
  {
    id: 'jendela_jakarta_raksasa_mengintip',
    title: 'Sosok Raksasa Setinggi Gedung SCBD Mengintip dari Luar Jendela',
    description:
      'Dari balik jendela kaca malam Jakarta, sesosok kepala bayangan raksasa setinggi gedung pencakar langit menempelkan dua mata merah menyala mengintip ke dalam kantor.',
    category: 'horror',
    apply: (ctx) => {
      const win = ctx.props['jakartaWindow'];
      const savedWin = saveTransform(win);
      const savedWinTex = saveTexture(ctx.textures['jakartaWindowTex']);
      const container = getContainer(ctx);

      const winTex = ctx.textures['jakartaWindowTex'];
      if (winTex && winTex.image) {
        const canvas = winTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = 'rgba(130, 0, 20, 0.55)';
          c.fillRect(0, 0, canvas.width, canvas.height);
          // Giant glowing red eyes across the night skyline
          c.fillStyle = '#ff0022';
          c.beginPath();
          c.arc(canvas.width * 0.36, canvas.height * 0.42, 26, 0, Math.PI * 2);
          c.arc(canvas.width * 0.64, canvas.height * 0.42, 26, 0, Math.PI * 2);
          c.fill();
          winTex.needsUpdate = true;
        }
      }

      const winPos = getPropWorldPos(
        ctx,
        'jakartaWindow',
        new THREE.Vector3(-9.42, 1.95, 0)
      );

      // Compute direction inward toward the center of the office (0, 1.7, 0)
      const inwardDir = new THREE.Vector3(0, 1.7, 0).sub(winPos).normalize();

      const titanGroup = new THREE.Group();
      titanGroup.position.copy(winPos).addScaledVector(inwardDir, 0.36);
      titanGroup.lookAt(0, winPos.y, 0);
      container.add(titanGroup);

      // Giant dark silhouette head pressing against the glass
      const headMat = new THREE.MeshBasicMaterial({ color: 0x070309 });
      const headSilhouette = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 18, 18),
        headMat
      );
      headSilhouette.scale.set(1.15, 1.25, 0.35);
      titanGroup.add(headSilhouette);

      // Two colossal glowing crimson eyes + slit pupils
      const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });

      const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), eyeGlowMat);
      leftEye.position.set(-0.48, 0.18, 0.38);
      const leftPupil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.12), pupilMat);
      leftPupil.position.set(-0.48, 0.18, 0.65);

      const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), eyeGlowMat);
      rightEye.position.set(0.48, 0.18, 0.38);
      const rightPupil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.12), pupilMat);
      rightPupil.position.set(0.48, 0.18, 0.65);

      // Creepy giant fingers gripping the window sill
      for (let f = -3; f <= 3; f++) {
        if (f === 0) continue;
        const finger = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 0.65, 8),
          headMat
        );
        finger.position.set(f * 0.32, -1.05, 0.35);
        finger.rotation.x = 0.4;
        titanGroup.add(finger);
      }

      titanGroup.add(leftEye, leftPupil, rightEye, rightPupil);

      const windowAlert = makeTextBannerMesh(
        [
          '👁️ RAKSASA PENUNGGU SCBD MENGINTIP DARI JENDELA! 👁️',
          '"GEDUNG INI SUDAH TUTUP JAM 6 SORE, KENAPA MASIH LEMBUR?!"',
        ],
        {
          width: 2.6,
          height: 0.78,
          bgColor: '#240005',
          borderColor: '#ff0022',
          textColor: '#ff3344',
        }
      );
      windowAlert.position.set(0, -1.42, 0.55);
      titanGroup.add(windowAlert);

      const crimsonSpot = new THREE.PointLight(0xff0022, 3.0, 9.0);
      crimsonSpot.position.set(0, 0.2, 1.1);
      titanGroup.add(crimsonSpot);

      ctx.playSound('weird_hum');

      ctx.onUpdate((_, elapsed) => {
        const pulse = 1.0 + Math.sin(elapsed * 4.5) * 0.12;
        leftEye.scale.set(pulse, pulse, pulse);
        rightEye.scale.set(pulse, pulse, pulse);
        headSilhouette.position.y = Math.sin(elapsed * 1.8) * 0.08;
      });

      return () => {
        restoreTransforms([savedWin]);
        restoreTexture(savedWinTex);
      };
    },
  },

  // ============================================================================
  // 45. GEROBAK BAKSO MALANG & MANGKOK AYAM JAGO MELAYANG MASUK KANTOR
  // ============================================================================
  {
    id: 'gerobak_bakso_malang_masuk_kantor',
    title: 'Gerobak Bakso Malang Parkir di Kantor & Mangkok Melayang Sendiri',
    description:
      'Sebuah gerobak kayu Bakso Malang biru lengkap dengan panci kuah panas tiba-tiba parkir di tengah kantor dengan mangkok-mangkok bakso melayang berputar.',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const meetPos = getPropWorldPos(ctx, 'meetingTable', new THREE.Vector3(3.2, 0, -1.2));

      const cartGroup = new THREE.Group();
      cartGroup.position.set(meetPos.x - 1.2, 0, meetPos.z + 1.0);
      container.add(cartGroup);

      // Wooden/Blue Indonesian Bakso Cart Body
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x0066cc, roughness: 0.5 });
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xd4d4d8,
        metalness: 0.7,
        roughness: 0.25,
      });

      const lowerCart = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 0.75), blueMat);
      lowerCart.position.y = 0.62;
      const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.75, 0.72), woodMat);
      upperFrame.position.y = 1.4;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.92), blueMat);
      roof.position.y = 1.82;

      // Steaming Stainless Bakso Soup Cauldron (Dandang Bakso)
      const cauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 14), metalMat);
      cauldron.position.set(0.32, 1.22, 0);

      // Cart Wheels
      const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16);
      const wheelMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
      const wheelL = new THREE.Mesh(wheelGeo, wheelMat);
      wheelL.rotation.x = Math.PI / 2;
      wheelL.position.set(0, 0.28, 0.42);
      const wheelR = new THREE.Mesh(wheelGeo, wheelMat);
      wheelR.rotation.x = Math.PI / 2;
      wheelR.position.set(0, 0.28, -0.42);

      cartGroup.add(lowerCart, upperFrame, roof, cauldron, wheelL, wheelR);

      const cartSign = makeTextBannerMesh(
        [
          '🍜 BAKSO URAT & TAHU BULAT GAIB LANTAI 13 🍜',
          '"BAYAR PAKAI SURAT KONTRAK KERJA / POTONG GAJI"',
        ],
        {
          width: 1.9,
          height: 0.62,
          bgColor: '#003380',
          borderColor: '#ffcc00',
          textColor: '#ffee00',
          subTextColor: '#ffffff',
        }
      );
      cartSign.position.set(0, 2.32, 0);
      cartGroup.add(cartSign);

      // Orbiting floating Bakso Bowls ("Mangkok Ayam Jago")
      const bowls: THREE.Group[] = [];
      const bowlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
      const meatballMat = new THREE.MeshStandardMaterial({ color: 0x6e473b, roughness: 0.7 });
      for (let i = 0; i < 5; i++) {
        const bGroup = new THREE.Group();
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.12, 12), bowlMat);
        const bakso1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), meatballMat);
        bakso1.position.set(-0.04, 0.06, 0);
        const bakso2 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), meatballMat);
        bakso2.position.set(0.04, 0.07, 0.02);
        bGroup.add(bowl, bakso1, bakso2);
        cartGroup.add(bGroup);
        bowls.push(bGroup);
      }

      ctx.onUpdate((_, elapsed) => {
        cartSign.lookAt(ctx.camera.position);
        bowls.forEach((b, idx) => {
          const angle = elapsed * 2.4 + (idx * Math.PI * 2) / bowls.length;
          b.position.set(
            Math.cos(angle) * 1.25,
            1.35 + Math.sin(elapsed * 4 + idx) * 0.25,
            Math.sin(angle) * 1.25
          );
          b.rotation.y = angle;
        });
      });
    },
  },

  // ============================================================================
  // 46. PLAFON MENURUNKAN PULUHAN MAP MERAH RAKSASA SURAT PERINGATAN 3 (PHK)
  // ============================================================================
  {
    id: 'plafon_runtuh_hujan_berkas_sp3',
    title: 'Langit-Langit Menurunkan Puluhan Map Merah Raksasa "SURAT PHK (SP-3)"',
    description:
      'Dari plafon kantor tergantung puluhan map dokumen merah menyala bertuliskan "SURAT PERINGATAN 3 (PHK SEPIHAK TANPA PESANGON)" yang berayun rendah menghalangi jalan.',
    category: 'visual',
    apply: (ctx) => {
      const container = getContainer(ctx);

      const spBanner = makeTextBannerMesh(
        [
          '📁 PERINGATAN TERAKHIR HRD: SURAT SP-3 & PHK MASSAL 📁',
          '"TOLAK LEMBUR MALAM INI = TANDA TANGAN SURAT PHK!"',
        ],
        {
          width: 2.6,
          height: 0.78,
          bgColor: '#3b0000',
          borderColor: '#ff2222',
          textColor: '#ff4444',
          subTextColor: '#ffeeaa',
        }
      );
      spBanner.position.set(0, 2.35, 1.2);
      container.add(spBanner);

      const stringMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });
      const folderMeshProto = makeTextBannerMesh(
        ['SURAT PERINGATAN 3', 'PHK TANPA PESANGON'],
        {
          width: 0.78,
          height: 0.54,
          bgColor: '#990000',
          borderColor: '#ffcc00',
          textColor: '#ffffff',
          subTextColor: '#ffee77',
          fontSize: 64,
        }
      );

      const hangingFolders: { group: THREE.Group; baseY: number; phase: number }[] = [];
      for (let i = 0; i < 18; i++) {
        const row = Math.floor(i / 6) - 1;
        const col = (i % 6) - 2.5;
        const x = col * 1.45;
        const z = row * 2.1;
        const baseY = 1.35 + (i % 3) * 0.28;

        const fGroup = new THREE.Group();
        fGroup.position.set(x, baseY, z);

        const cord = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 3.2 - baseY, 6),
          stringMat
        );
        cord.position.y = (3.2 - baseY) / 2;

        const folder = folderMeshProto.clone();
        fGroup.add(cord, folder);
        container.add(fGroup);

        hangingFolders.push({ group: fGroup, baseY, phase: i * 0.7 });
      }

      ctx.onUpdate((_, elapsed) => {
        spBanner.lookAt(ctx.camera.position);
        hangingFolders.forEach((item) => {
          item.group.position.y = item.baseY + Math.sin(elapsed * 2.8 + item.phase) * 0.18;
          item.group.rotation.y = elapsed * 1.4 + item.phase;
          item.group.rotation.z = Math.sin(elapsed * 2.0 + item.phase) * 0.15;
        });
      });
    },
  },

  // ============================================================================
  // 47. LUKISAN DIREKTUR & DINDING SELATAN MENANGIS AIR MATA DARAH KE LANTAI
  // ============================================================================
  {
    id: 'patung_garuda_lukisan_menangis_darah',
    title: 'Lukisan Direktur Menangis Darah & Mengalir Membasahi Dinding',
    description:
      'Kedua mata pada lukisan Pak Direktur mengeluarkan lelehan air mata merah darah pekat yang merembes turun membasahi dinding hingga menggenang di lantai.',
    category: 'horror',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['directorPaintingTex']);
      const painting = ctx.props['directorPainting'];
      const savedPaint = saveTransform(painting);
      const container = getContainer(ctx);

      const tex = ctx.textures['directorPaintingTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          // Blood red eyes & thick weeping blood streaks down the portrait
          c.fillStyle = '#ff0000';
          c.fillRect(w / 2 - 32, 116, 20, 14);
          c.fillRect(w / 2 + 12, 116, 20, 14);
          c.fillStyle = '#990000';
          c.fillRect(w / 2 - 28, 130, 12, h - 130);
          c.fillRect(w / 2 + 16, 130, 12, h - 130);
          c.fillStyle = '#ff2222';
          c.font = 'bold 20px monospace';
          c.textAlign = 'center';
          c.fillText('KENAPA TARGET BELUM TERCAPAI?!', w / 2, h - 18);
          tex.needsUpdate = true;
        }
      }

      const paintPos = getPropWorldPos(
        ctx,
        'directorPainting',
        new THREE.Vector3(0, 1.9, -5.8)
      );

      // 3D Blood streams flowing down the wall into a floor pool
      const bloodMat = new THREE.MeshStandardMaterial({
        color: 0xaa0000,
        roughness: 0.15,
        metalness: 0.2,
        emissive: 0x440000,
      });

      const streamGroup = new THREE.Group();
      streamGroup.position.set(paintPos.x, 0, paintPos.z);
      container.add(streamGroup);

      const streamL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.85, 0.08), bloodMat);
      streamL.position.set(-0.18, 0.92, 0.06);
      const streamR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.85, 0.08), bloodMat);
      streamR.position.set(0.18, 0.92, 0.06);

      const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), bloodMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(0, 0.03, 0.45);

      streamGroup.add(streamL, streamR, puddle);

      const redLight = new THREE.PointLight(0xff0000, 2.2, 5.0);
      redLight.position.set(paintPos.x, paintPos.y, paintPos.z + 0.6);
      container.add(redLight);

      ctx.onUpdate((_, elapsed) => {
        const s = 1.0 + Math.sin(elapsed * 3.0) * 0.15;
        puddle.scale.set(s, s, 1);
      });

      return () => {
        restoreTransforms([savedPaint]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 48. SELURUH KURSI KANTOR TERSUSUN MENJADI MENARA PIRAMIDA POLTERGEIST
  // ============================================================================
  {
    id: 'semua_kursi_numpuk_piramida',
    title: 'Seluruh Kursi Kantor Tersusun Menjadi Menara Piramida Poltergeist!',
    description:
      'Enam kursi kerja kantor berpindah sendiri ke tengah ruangan dan tersusun bertumpuk tinggi menjadi menara piramida melawan hukum fisika seperti di film Poltergeist.',
    category: 'visual',
    apply: (ctx) => {
      const chairKeys = ['chair0', 'chair1', 'chair2', 'chair3', 'chair4', 'chair5'];
      const saved = chairKeys.map((k) => saveTransform(ctx.props[k]));
      const container = getContainer(ctx);

      const center = new THREE.Vector3(0, 0, 0.6);

      // Arrange existing 6 chairs into a 3-tier pyramid stack in the middle of the room
      const layout = [
        // Base tier (3 chairs)
        { x: -0.55, y: 0.0, z: -0.32, rx: 0, rz: 0 },
        { x: 0.55, y: 0.0, z: -0.32, rx: 0, rz: 0 },
        { x: 0.0, y: 0.0, z: 0.48, rx: 0, rz: 0 },
        // Middle tier (2 chairs tilted upside-down/angled)
        { x: -0.28, y: 0.92, z: 0.0, rx: 0.35, rz: -0.25 },
        { x: 0.28, y: 0.92, z: 0.0, rx: -0.35, rz: 0.25 },
        // Top apex chair balanced upside down near the ceiling!
        { x: 0.0, y: 1.95, z: 0.0, rx: Math.PI, rz: 0.15 },
      ];

      chairKeys.forEach((key, idx) => {
        const ch = ctx.props[key];
        const cfg = layout[idx];
        if (!ch || !cfg) return;
        ch.position.set(center.x + cfg.x, cfg.y, center.z + cfg.z);
        ch.rotation.set(cfg.rx, idx * 1.1, cfg.rz);
      });

      const pyramidSign = makeTextBannerMesh(
        [
          '🪑 MENARA KURSI POLTERGEIST KANTOR 🪑',
          '"SIAPA YANG NYUSUN KURSI SAMPAI PLAFON JAM SEGINI?!"',
        ],
        {
          width: 2.1,
          height: 0.68,
          bgColor: '#1a0f2e',
          borderColor: '#a855f7',
          textColor: '#d8b4fe',
        }
      );
      pyramidSign.position.set(center.x, 2.55, center.z);
      container.add(pyramidSign);

      ctx.onUpdate((dt, elapsed) => {
        const topChair = ctx.props['chair5'];
        if (topChair) {
          topChair.rotation.y += dt * 3.2;
          topChair.position.y = 1.95 + Math.sin(elapsed * 3.5) * 0.14;
        }
        pyramidSign.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTransforms(saved);
      };
    },
  },

  // ============================================================================
  // 49. HOLOGRAM BUKTI TRANSFER M-BANKING GAJI BULAN INI: RP 1 RUPIAH
  // ============================================================================
  {
    id: 'notifikasi_gaji_masuk_rp_1_rupiah',
    title: 'Hologram Bukti Transfer M-Banking Raksasa: "GAJI BULAN INI: Rp 1,-"',
    description:
      'Muncul layar hologram bukti transfer M-Banking raksasa di tengah kantor: "GAJI BERSIH DITERIMA: Rp 1,- (Keterangan: Dipotong Denda Senyum Kurang Ikhlas)".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);

      ctx.playSound('wa_notif');
      ctx.showWhatsApp(
        'Notifikasi Payroll M-Banking',
        `Gaji bulanan Anda dari ${ctx.config.companyName} telah masuk sebesar Rp 1,00. Jangan lupa bersyukur! 🙏`
      );

      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 1024;
      const c = canvas.getContext('2d')!;

      // M-Banking receipt card styling
      c.fillStyle = '#071a3e';
      c.fillRect(0, 0, 768, 1024);
      c.strokeStyle = '#00d4ff';
      c.lineWidth = 16;
      c.strokeRect(18, 18, 732, 988);

      c.fillStyle = '#0055aa';
      c.fillRect(26, 26, 716, 150);
      c.fillStyle = '#ffffff';
      c.font = 'bold 42px monospace';
      c.textAlign = 'center';
      c.fillText('🏦 M-BANKING KORPORAT', 384, 92);
      c.fillStyle = '#80e5ff';
      c.font = 'bold 26px monospace';
      c.fillText('BUKTI TRANSFER GAJI KARYAWAN BERHASIL', 384, 142);

      // Giant Rp 1,- box
      c.fillStyle = '#041026';
      c.fillRect(54, 215, 660, 210);
      c.strokeStyle = '#ff3355';
      c.lineWidth = 6;
      c.strokeRect(54, 215, 660, 210);

      c.fillStyle = '#ffccd5';
      c.font = 'bold 28px monospace';
      c.fillText('TOTAL GAJI BERSIH MASUK REKENING:', 384, 268);
      c.fillStyle = '#00ff88';
      c.font = 'bold 88px monospace';
      c.fillText('Rp 1,00', 384, 362);
      c.fillStyle = '#ffcc00';
      c.font = 'bold 22px monospace';
      c.fillText('(TERBILANG: SATU RUPIAH SAJA)', 384, 405);

      // Hilarious deduction breakdown
      const details = [
        `Penerima       : ${ctx.config.playerName.slice(0, 24)}`,
        `Pengirim       : ${ctx.config.companyName.slice(0, 24)}`,
        '----------------------------------------',
        'Potongan Telat Kedip Mata  : -Rp 1.500.000',
        'Denda Senyum Kurang Ikhlas : -Rp 2.250.000',
        'Iuran Oksigen & AC Kantor  : -Rp 1.249.999',
        '----------------------------------------',
        'Pesan Bos: "JANGAN Dilihat Nominalnya,',
        '           Yang Penting Pengalamannya!"',
      ];
      c.textAlign = 'left';
      c.font = 'bold 25px monospace';
      details.forEach((line, idx) => {
        c.fillStyle = line.includes('-Rp') ? '#ff5566' : '#e2f1ff';
        c.fillText(line, 68, 490 + idx * 52);
      });

      const receiptTex = new THREE.CanvasTexture(canvas);
      receiptTex.colorSpace = THREE.SRGBColorSpace;
      const receiptMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 2.85),
        new THREE.MeshBasicMaterial({
          map: receiptTex,
          side: THREE.DoubleSide,
        })
      );
      receiptMesh.position.set(0, 1.65, 0.2);
      container.add(receiptMesh);

      const holoLight = new THREE.PointLight(0x00d4ff, 2.2, 6);
      holoLight.position.set(0, 1.8, 0.6);
      container.add(holoLight);

      ctx.onUpdate((_, elapsed) => {
        receiptMesh.position.y = 1.65 + Math.sin(elapsed * 2.8) * 0.12;
        receiptMesh.lookAt(ctx.camera.position.x, receiptMesh.position.y, ctx.camera.position.z);
      });
    },
  },

  // ============================================================================
  // 50. PORTAL LOBI PALSU & GAPURA KARPET MERAH "SELAMAT NAIK GAJI 500%" (JEBAKAN HRD)
  // ============================================================================
  {
    id: 'portal_lobi_palsu_jebakan_hrd',
    title: 'Gapura Karpet Merah "SELAMAT NAIK GAJI 500%" Berkedip Glitch di Depan Lift',
    description:
      'Di depan Pintu Lift muncul karpet merah VIP dan gapura neon mewah bertuliskan "SELAMAT NAIK GAJI 500% & BEBAS LEMBUR" yang berkedip glitch menjadi "JEBAKAN KONTRAK MATI HRD".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const liftPos = getPropWorldPos(
        ctx,
        'elevatorFrame',
        new THREE.Vector3(0, 1.2, 5.8)
      );

      const trapGroup = new THREE.Group();
      trapGroup.position.set(liftPos.x, 0, liftPos.z - 1.15);
      container.add(trapGroup);

      // VIP Red Carpet leading to the elevator
      const carpet = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.04, 3.4),
        new THREE.MeshStandardMaterial({
          color: 0xcc0022,
          roughness: 0.6,
          emissive: 0x330008,
        })
      );
      carpet.position.set(0, 0.02, -0.6);
      trapGroup.add(carpet);

      // Golden festive archway pillars
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffcc00,
        metalness: 0.6,
        roughness: 0.25,
        emissive: 0x443300,
      });
      const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.5, 12), goldMat);
      pillarL.position.set(-1.05, 1.25, 0);
      const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.5, 12), goldMat);
      pillarR.position.set(1.05, 1.25, 0);
      trapGroup.add(pillarL, pillarR);

      // Dual-state glitching banners: Sweet Promise vs Brutal HRD Trap
      const sweetBanner = makeTextBannerMesh(
        [
          '🎉 SELAMAT! NAIK GAJI 500% & BONUS CAIR! 🎉',
          'MASUK LIFT SEKARANG UNTUK KLAIM MOBIL DINAS!',
        ],
        {
          width: 2.45,
          height: 0.78,
          bgColor: '#003311',
          borderColor: '#ffd700',
          textColor: '#ffee00',
          subTextColor: '#88ffaa',
        }
      );
      sweetBanner.position.set(0, 2.35, 0);
      trapGroup.add(sweetBanner);

      const trapBanner = makeTextBannerMesh(
        [
          '⚠️ GLITCH: JEBAKAN HALUSINASI HRD! ⚠️',
          'JANGAN MASUK LIFT! LARI KE PINTU DARURAT SEKARANG!',
        ],
        {
          width: 2.45,
          height: 0.78,
          bgColor: '#3a0000',
          borderColor: '#ff0000',
          textColor: '#ff2222',
          subTextColor: '#ffff00',
        }
      );
      trapBanner.position.set(0, 2.35, 0.02);
      trapBanner.visible = false;
      trapGroup.add(trapBanner);

      const archLight = new THREE.PointLight(0xffd700, 2.2, 5.5);
      archLight.position.set(0, 2.1, -0.3);
      trapGroup.add(archLight);

      ctx.onUpdate((_, elapsed) => {
        // Glitch every ~1.2 seconds between golden promise and red HRD trap
        const glitchActive = Math.sin(elapsed * 7.5) > 0.25 || Math.sin(elapsed * 23) > 0.7;
        sweetBanner.visible = !glitchActive;
        trapBanner.visible = glitchActive;
        archLight.color.setHex(glitchActive ? 0xff0022 : 0xffd700);
      });
    },
  },

  // ============================================================================
  // 51. PAPAN KARYAWAN TERBAIK BULAN INI JADI FOTO TENGKORAK ("NYAWA MELAYANG")
  // ============================================================================
  {
    id: 'karyawan_terbaik_foto_tengkorak',
    title: 'Papan Karyawan Terbaik Berubah Jadi Tengkorak: "TARGET TERCAPAI, NYAWA MELAYANG"',
    description:
      'Bingkai "Karyawan Terbaik Bulan Ini" di dinding berubah menjadi foto tengkorak berkalung lanyard biru bertuliskan "TARGET TERCAPAI, NYAWA MELAYANG".',
    category: 'visual',
    apply: (ctx) => {
      const board = ctx.props['bestEmployeeBoard'];
      const savedBoard = saveTransform(board);
      const savedTex = saveTexture(ctx.textures['bestEmployeeTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['bestEmployeeTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;

          c.fillStyle = '#180507';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#991b1b';
          c.lineWidth = 10;
          c.strokeRect(5, 5, w - 10, h - 10);

          // Eerie crimson header
          c.fillStyle = '#450a0a';
          c.fillRect(14, 14, w - 28, 56);
          c.fillStyle = '#fca5a5';
          c.font = 'bold 15px sans-serif';
          c.textAlign = 'center';
          c.fillText('💀 KARYAWAN TERBAIK 💀', w / 2, 38);
          c.fillStyle = '#f87171';
          c.font = 'bold 11px sans-serif';
          c.fillText((ctx.config.companyName || 'PT MENCARI CINTA SEJATI').slice(0, 28), w / 2, 58);

          // Dark blood-lit portrait frame
          c.fillStyle = '#09090b';
          c.fillRect(68, 86, w - 136, 174);
          c.strokeStyle = '#dc2626';
          c.lineWidth = 4;
          c.strokeRect(68, 86, w - 136, 174);

          const cx = w / 2;
          // Suit + skeletal rib lines + corporate lanyard
          c.fillStyle = '#111827';
          c.fillRect(cx - 50, 206, 100, 52);
          c.fillStyle = '#1d4ed8';
          c.fillRect(cx - 8, 206, 16, 52);

          // Skull cranium & jaw
          c.fillStyle = '#e5e7eb';
          c.beginPath();
          c.arc(cx, 145, 36, 0, Math.PI * 2);
          c.fill();
          c.fillRect(cx - 21, 166, 42, 26);

          // Hollow black eye sockets with tiny glowing red dots
          c.fillStyle = '#050505';
          c.beginPath();
          c.arc(cx - 13, 145, 9, 0, Math.PI * 2);
          c.arc(cx + 13, 145, 9, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#ff1122';
          c.beginPath();
          c.arc(cx - 13, 145, 3.2, 0, Math.PI * 2);
          c.arc(cx + 13, 145, 3.2, 0, Math.PI * 2);
          c.fill();

          // Nasal hole
          c.fillStyle = '#050505';
          c.beginPath();
          c.moveTo(cx, 154);
          c.lineTo(cx - 5, 164);
          c.lineTo(cx + 5, 164);
          c.closePath();
          c.fill();

          // Grinning skeletal teeth
          c.strokeStyle = '#111827';
          c.lineWidth = 2;
          for (let tx = cx - 16; tx <= cx + 16; tx += 8) {
            c.beginPath();
            c.moveTo(tx, 173);
            c.lineTo(tx, 190);
            c.stroke();
          }
          c.beginPath();
          c.moveTo(cx - 20, 181);
          c.lineTo(cx + 20, 181);
          c.stroke();

          // Bottom warning caption
          c.fillStyle = '#ff3333';
          c.font = 'bold 17px monospace';
          c.fillText('TARGET TERCAPAI,', w / 2, 294);
          c.fillStyle = '#fde047';
          c.font = 'bold 18px monospace';
          c.fillText('NYAWA MELAYANG', w / 2, 320);
          c.fillStyle = '#fca5a5';
          c.font = 'bold 11px sans-serif';
          c.fillText('REKOR LEMBUR 999 JAM NONSTOP', w / 2, 355);

          tex.needsUpdate = true;
        }
      }

      if (board) {
        board.rotation.z = 0.08;
      }

      const fxGroup = new THREE.Group();
      const boardPos = getPropWorldPos(ctx, 'bestEmployeeBoard', new THREE.Vector3(5.4, 1.9, -9.42));
      const redLight = new THREE.PointLight(0xff1122, 1.6, 4.2);
      redLight.position.set(boardPos.x, boardPos.y, boardPos.z + 0.5);
      fxGroup.add(redLight);
      container.add(fxGroup);

      ctx.onUpdate((_, elapsed) => {
        redLight.intensity = 1.2 + Math.sin(elapsed * 7) * 0.5;
      });

      return () => {
        restoreTransforms([savedBoard]);
        restoreTexture(savedTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 52. ANOMALI SUBTLE: PANEL LED LIFT MENAMPILKAN ANGKA LANTAI SALAH ("LANTAI -99 / 13B")
  // ============================================================================
  {
    id: 'nomor_lantai_led_kembar_salah',
    title: 'Anomali Subtle: Panel LED Lift Salah Angka ("LANTAI 13B / -99")',
    description:
      'Panel indikator LED di atas pintu lift sekilas tampak normal, tetapi jika diperhatikan teliti menampilkan angka lantai mustahil ("LANTAI -99 ▲") dan jam "25:99 WIB".',
    category: 'visual',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['floorLedTex']);
      const savedDisplay = saveTransform(ctx.props['floorLedDisplay']);

      const tex = ctx.textures['floorLedTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          c.fillStyle = '#08080a';
          c.fillRect(0, 0, w, h);

          c.strokeStyle = '#333842';
          c.lineWidth = 6;
          c.strokeRect(3, 3, w - 6, h - 6);

          c.fillStyle = '#ff2a2a';
          c.font = 'bold 34px monospace';
          c.textAlign = 'center';
          c.fillText('LANTAI -99 ▲ (13B)', w / 2, 46);

          c.fillStyle = '#00e676';
          c.font = 'bold 18px monospace';
          c.fillText('25:99 WIB • LIFT NORNAL', w / 2, 78);

          tex.needsUpdate = true;
        }
      }

      return () => {
        restoreTransforms([savedDisplay]);
        restoreTexture(savedTex);
      };
    },
  },

  // ============================================================================
  // 53. ABANG GEROBAK NASI GORENG TEK-TEK LEWAT LORONG KANTOR MALAM HARI
  // ============================================================================
  {
    id: 'abang_nasi_goreng_lewat_lorong',
    title: 'Gerobak Nasi Goreng Tek-Tek Keliling Melintas di Koridor Kantor!',
    description:
      'Seorang Abang Nasi Goreng Tek-Tek mendorong gerobak lengkap dengan wajan menyala menyusuri lorong kantor tengah malam sambil mengetuk penggorengan "TEK-TEK-TEK!".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const cartGroup = new THREE.Group();
      cartGroup.position.set(0.35, 0, -5.8);
      container.add(cartGroup);

      // Cart body (classic blue & wood Indonesian Gerobak)
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });

      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 1.32), blueMat);
      lowerBody.position.set(0, 0.56, 0);
      cartGroup.add(lowerBody);

      // Glass display cabinet at front half
      const glassCase = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.52, 0.66),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.15 })
      );
      glassCase.position.set(0, 1.21, 0.3);
      cartGroup.add(glassCase);

      // Mound of fried rice & chili inside display case
      const riceMound = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
      );
      riceMound.scale.set(1.1, 0.55, 1.3);
      riceMound.position.set(0, 1.04, 0.3);
      cartGroup.add(riceMound);

      // Canopy roof + support poles
      for (const px of [-0.35, 0.35]) {
        for (const pz of [-0.62, 0.62]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 6), woodMat);
          pole.position.set(px, 1.4, pz);
          cartGroup.add(pole);
        }
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.54), blueMat);
      roof.position.set(0, 1.88, 0);
      cartGroup.add(roof);

      // Neon banner on roof side & front
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 160;
      const sc = signCanvas.getContext('2d')!;
      sc.fillStyle = '#facc15';
      sc.fillRect(0, 0, 512, 160);
      sc.strokeStyle = '#dc2626';
      sc.lineWidth = 10;
      sc.strokeRect(6, 6, 500, 148);
      sc.fillStyle = '#991b1b';
      sc.font = 'bold 34px sans-serif';
      sc.textAlign = 'center';
      sc.fillText('NASI GORENG TEK-TEK', 256, 56);
      sc.fillStyle = '#0f172a';
      sc.font = 'bold 24px monospace';
      sc.fillText('KHUSUS BUDAK LEMBUR • 15RB', 256, 102);
      sc.fillStyle = '#b91c1c';
      sc.font = 'bold 20px monospace';
      sc.fillText('BONUS KERUPUK + TELOR CEPLOK', 256, 136);

      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
      const signL = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.42), signMat);
      signL.position.set(-0.4, 1.66, 0);
      signL.rotation.y = -Math.PI / 2;
      const signR = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.42), signMat);
      signR.position.set(0.4, 1.66, 0);
      signR.rotation.y = Math.PI / 2;
      cartGroup.add(signL, signR);

      // Wajan (wok) on glowing gas burner at back half of cart
      const burnerGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12),
        new THREE.MeshBasicMaterial({ color: 0xff6600 })
      );
      burnerGlow.position.set(0, 0.96, -0.32);
      cartGroup.add(burnerGlow);

      const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.12, 12), metalMat);
      wok.position.set(0, 1.03, -0.32);
      cartGroup.add(wok);

      // Spatula (sodet) that taps the wok rim
      const sodet = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.02), metalMat);
      sodet.position.set(0.14, 1.18, -0.32);
      sodet.rotation.z = 0.45;
      cartGroup.add(sodet);

      const stoveLight = new THREE.PointLight(0xff7722, 2.0, 4.5);
      stoveLight.position.set(0, 1.35, -0.32);
      cartGroup.add(stoveLight);

      // Two spinning spoked cart wheels
      const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      const wheelL = new THREE.Mesh(wheelGeo, wheelMat);
      wheelL.rotation.z = Math.PI / 2;
      wheelL.position.set(-0.42, 0.28, 0.05);
      const wheelR = new THREE.Mesh(wheelGeo, wheelMat);
      wheelR.rotation.z = Math.PI / 2;
      wheelR.position.set(0.42, 0.28, 0.05);
      cartGroup.add(wheelL, wheelR);

      // Shadowy Abang Nasi Goreng pushing from behind
      const abang = new THREE.Group();
      abang.position.set(0, 0, -1.0);
      const abangBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.24, 1.05, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
      );
      abangBody.position.y = 0.72;
      const abangHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x9a6b4c, roughness: 0.8 })
      );
      abangHead.position.y = 1.42;
      const caping = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 })
      );
      caping.position.y = 1.56;
      abang.add(abangBody, abangHead, caping);
      cartGroup.add(abang);

      let dir = 1;
      let zPos = -5.8;
      let tapCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        zPos += dir * dt * 1.45;
        if (zPos >= 5.8) {
          zPos = 5.8;
          dir = -1;
        } else if (zPos <= -5.8) {
          zPos = -5.8;
          dir = 1;
        }
        cartGroup.position.z = zPos;
        cartGroup.rotation.y = dir === 1 ? 0 : Math.PI;

        wheelL.rotation.x += dt * 4.5 * dir;
        wheelR.rotation.x += dt * 4.5 * dir;
        stoveLight.intensity = 1.7 + Math.sin(elapsed * 14) * 0.4;

        // "TEK-TEK-TEK!" frying pan metallic tapping rhythm
        const cycle = elapsed % 2.1;
        const isTapping = cycle < 0.45;
        sodet.rotation.z = isTapping ? 0.45 + Math.sin(elapsed * 38) * 0.38 : 0.35;

        tapCooldown -= dt;
        if (isTapping && tapCooldown <= 0) {
          ctx.playSound('click');
          tapCooldown = 0.14;
        }
      });

      return () => {
        disposeObjectTree(cartGroup);
      };
    },
  },

  // ============================================================================
  // 54. KUBIKEL SEBELAH BERUBAH JADI KASUR LIPAT KOSAN ("WFH = WORK FROM HALU")
  // ============================================================================
  {
    id: 'meja_kerja_jadi_kasur_kosan',
    title: 'Kubikel Sebelah Berubah Jadi Kasur Kosan: "WFH = WORK FROM HALU"',
    description:
      'Meja kerja kubikel di sebelah meja kamu hilang digantikan kasur lipat kosan lengkap dengan bantal, guling, obat nyamuk bakar, dan selimut bertuliskan "WFH = WORK FROM HALU".',
    category: 'satire',
    apply: (ctx) => {
      const cub = ctx.props['cubicleGroup1'];
      const mon = ctx.props['monitor1'];
      const ch = ctx.props['chair1'];
      const pap = ctx.props['paperStack1'];
      const saved = [saveTransform(cub), saveTransform(mon), saveTransform(ch), saveTransform(pap)];

      if (cub) cub.visible = false;
      if (mon) mon.visible = false;
      if (ch) ch.visible = false;
      if (pap) pap.visible = false;

      const container = getContainer(ctx);
      const bedGroup = new THREE.Group();
      // Matches cubicleGroup1 center (-1.2, 0, -2.2)
      bedGroup.position.set(-1.2, 0, -2.2);
      container.add(bedGroup);

      // Folding bed metal legs & frame
      const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
      for (const lx of [-0.82, 0.82]) {
        for (const lz of [-0.42, 0.42]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), legMat);
          leg.position.set(lx, 0.14, lz);
          bedGroup.add(leg);
        }
      }

      // Mattress base
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.18, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.85 })
      );
      mattress.position.set(0, 0.35, 0);
      bedGroup.add(mattress);

      // Pillow (Bantal)
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.13, 0.56),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
      );
      pillow.position.set(-0.68, 0.5, 0);
      pillow.rotation.z = -0.08;
      bedGroup.add(pillow);

      // Bolster pillow (Guling khas Indonesia!)
      const guling = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.78, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
      );
      guling.rotation.z = Math.PI / 2;
      guling.position.set(0.05, 0.54, -0.22);
      bedGroup.add(guling);

      // Blanket with custom "WFH = WORK FROM HALU" texture
      const blanketCanvas = document.createElement('canvas');
      blanketCanvas.width = 512;
      blanketCanvas.height = 256;
      const bc = blanketCanvas.getContext('2d')!;
      bc.fillStyle = '#be123c';
      bc.fillRect(0, 0, 512, 256);
      bc.strokeStyle = '#fda4af';
      bc.lineWidth = 8;
      bc.strokeRect(10, 10, 492, 236);
      bc.fillStyle = '#fef08a';
      bc.font = 'bold 38px monospace';
      bc.textAlign = 'center';
      bc.fillText('WFH = WORK FROM HALU', 256, 106);
      bc.fillStyle = '#ffffff';
      bc.font = 'bold 22px sans-serif';
      bc.fillText('TIDUR ADALAH REVISI TERBAIK', 256, 162);
      bc.fillStyle = '#fecdd3';
      bc.font = 'bold 16px monospace';
      bc.fillText('JANGAN BANGUNKAN KECUALI GAJIAN', 256, 204);

      const blanketTex = new THREE.CanvasTexture(blanketCanvas);
      blanketTex.colorSpace = THREE.SRGBColorSpace;
      const blanket = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.06, 1.08),
        new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.9 })
      );
      blanket.position.set(0.3, 0.46, 0);
      bedGroup.add(blanket);

      // Blue Sandal Jepit on floor beside the bed
      const sandalMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 });
      const sandalL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.26), sandalMat);
      sandalL.position.set(-0.35, 0.015, 0.72);
      sandalL.rotation.y = 0.2;
      const sandalR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.26), sandalMat);
      sandalR.position.set(-0.18, 0.015, 0.76);
      sandalR.rotation.y = -0.15;
      bedGroup.add(sandalL, sandalR);

      // Green mosquito coil (Obat nyamuk bakar) with tiny red ember
      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.09, 0.02, 12),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4 })
      );
      saucer.position.set(0.65, 0.015, 0.72);
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.014, 6, 16),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0.65, 0.04, 0.72);
      const ember = new THREE.PointLight(0xff4400, 0.6, 1.4);
      ember.position.set(0.71, 0.08, 0.72);
      bedGroup.add(saucer, coil, ember);

      ctx.onUpdate((_, elapsed) => {
        ember.intensity = 0.45 + Math.sin(elapsed * 8) * 0.2;
      });

      return () => {
        restoreTransforms(saved);
        disposeObjectTree(bedGroup);
      };
    },
  },

  // ============================================================================
  // 55. SILUET BAYANGAN GANDA TANPA PEMILIK DI TENGAH LORONG DI BAWAH LAMPU NEON
  // ============================================================================
  {
    id: 'bayangan_ganda_tanpa_pemilik',
    title: 'Siluet Bayangan Hitam Ganda Berdiri Tegak di Tengah Lorong Tanpa Pemilik',
    description:
      'Di tengah lorong tepat di bawah lampu neon yang berkedip, berdiri siluet bayangan hitam pekat ganda yang memanjang di lantai tanpa ada sosok fisiknya.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const shadowGroup = new THREE.Group();
      shadowGroup.position.set(0.35, 0, -0.45);
      container.add(shadowGroup);

      const voidMat = new THREE.MeshBasicMaterial({ color: 0x020205 });

      const buildSilhouette = (opacityMat: THREE.Material) => {
        const fig = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.75, 0.12), opacityMat);
        torso.position.y = 1.18;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), opacityMat);
        head.position.y = 1.72;
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.12), opacityMat);
        legL.position.set(-0.12, 0.41, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.12), opacityMat);
        legR.position.set(0.12, 0.41, 0);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.1), opacityMat);
        armL.position.set(-0.29, 1.15, 0);
        const armR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.1), opacityMat);
        armR.position.set(0.29, 1.15, 0);
        fig.add(torso, head, legL, legR, armL, armR);
        return { fig, head };
      };

      const mainSil = buildSilhouette(voidMat);
      shadowGroup.add(mainSil.fig);

      const twinMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.58,
      });
      const twinSil = buildSilhouette(twinMat);
      twinSil.fig.position.set(0.16, 0, -0.18);
      twinSil.fig.scale.set(1.06, 1.08, 1.06);
      shadowGroup.add(twinSil.fig);

      // Double elongated cast shadows flat on the floor
      const floorShadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const floorShadow1 = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.8), floorShadowMat);
      floorShadow1.rotation.x = -Math.PI / 2;
      floorShadow1.rotation.z = 0.25;
      floorShadow1.position.set(-0.35, 0.015, 1.1);

      const floorShadow2 = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.8), floorShadowMat);
      floorShadow2.rotation.x = -Math.PI / 2;
      floorShadow2.rotation.z = -0.35;
      floorShadow2.position.set(0.45, 0.016, -1.1);
      shadowGroup.add(floorShadow1, floorShadow2);

      // Flickering neon spotlight directly overhead
      const overheadLight = new THREE.PointLight(0xe0f2fe, 2.4, 5.5);
      overheadLight.position.set(0, 3.3, 0);
      shadowGroup.add(overheadLight);

      let humCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        // Subtle twin drift & head tilt
        twinSil.fig.position.x = Math.sin(elapsed * 2.2) * 0.24;
        twinSil.fig.position.z = Math.cos(elapsed * 1.7) * 0.16 - 0.12;
        mainSil.head.rotation.z = Math.sin(elapsed * 1.5) * 0.18;
        overheadLight.intensity = Math.sin(elapsed * 29) > 0.7 ? 0.35 : 2.3;

        // Track player horizontally & play creepy hum when close
        const dx = ctx.camera.position.x - shadowGroup.position.x;
        const dz = ctx.camera.position.z - shadowGroup.position.z;
        mainSil.fig.rotation.y = Math.atan2(dx, dz);

        humCooldown -= dt;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.6 && humCooldown <= 0) {
          ctx.playSound('weird_hum');
          humCooldown = 4.5;
        }
      });

      return () => {
        disposeObjectTree(shadowGroup);
      };
    },
  },

  // ============================================================================
  // 56. SEMUA MONITOR KUBIKEL MAIN GAME ZUMA ("DEADLINE MELEDAK, MAIN ZUMA DULU")
  // ============================================================================
  {
    id: 'monitor_main_zuma_dan_slot',
    title: 'Semua Monitor Kubikel Main Zuma: "DEADLINE MELEDAK, MAIN ZUMA DULU"',
    description:
      'Seluruh layar monitor PC karyawan serentak menyala merah menampilkan game katak Zuma Deluxe dengan tulisan besar "DEADLINE MELEDAK, MAIN ZUMA DULU".',
    category: 'satire',
    apply: (ctx) => {
      const savedTex = saveTexture(ctx.textures['monitorScreenTex']);
      const container = getContainer(ctx);

      const tex = ctx.textures['monitorScreenTex'];
      if (tex && tex.image) {
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;

          c.fillStyle = '#7f1d1d';
          c.fillRect(0, 0, w, h);

          // Red deadline alert banner on top
          c.fillStyle = '#dc2626';
          c.fillRect(4, 4, w - 8, 42);
          c.strokeStyle = '#fde047';
          c.lineWidth = 3;
          c.strokeRect(4, 4, w - 8, 42);
          c.fillStyle = '#fef08a';
          c.font = 'bold 15px monospace';
          c.textAlign = 'center';
          c.fillText('DEADLINE MELEDAK,', w / 2, 22);
          c.fillStyle = '#ffffff';
          c.fillText('MAIN ZUMA DULU!', w / 2, 39);

          // Zuma stone spiral track & colorful balls
          c.fillStyle = '#1e293b';
          c.fillRect(6, 50, w - 12, h - 56);
          c.strokeStyle = '#64748b';
          c.lineWidth = 10;
          c.beginPath();
          c.arc(w / 2, 95, 36, 0, Math.PI * 1.65);
          c.stroke();

          const ballColors = ['#ef4444', '#eab308', '#22c55e', '#3b82f6', '#ef4444', '#eab308', '#a855f7'];
          for (let i = 0; i < 9; i++) {
            const angle = i * 0.55;
            const bx = w / 2 + Math.cos(angle) * 35;
            const by = 95 + Math.sin(angle) * 28;
            c.fillStyle = ballColors[i % ballColors.length];
            c.beginPath();
            c.arc(bx, by, 6, 0, Math.PI * 2);
            c.fill();
          }

          // Stone frog shooter in center
          c.fillStyle = '#16a34a';
          c.beginPath();
          c.arc(w / 2, 95, 13, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fde047';
          c.beginPath();
          c.arc(w / 2 - 5, 90, 3, 0, Math.PI * 2);
          c.arc(w / 2 + 5, 90, 3, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ef4444';
          c.beginPath();
          c.arc(w / 2, 102, 4, 0, Math.PI * 2);
          c.fill();

          tex.needsUpdate = true;
        }
      }

      const fxGroup = new THREE.Group();
      const arcadeGlow = new THREE.PointLight(0xff3333, 1.5, 6);
      arcadeGlow.position.set(-2.4, 1.5, -0.4);
      fxGroup.add(arcadeGlow);
      container.add(fxGroup);

      let popCooldown = 0;
      ctx.onUpdate((dt, elapsed) => {
        arcadeGlow.intensity = 1.2 + Math.sin(elapsed * 6) * 0.4;
        popCooldown -= dt;
        const dist = Math.hypot(ctx.camera.position.x + 2.4, ctx.camera.position.z + 0.4);
        if (dist < 4.5 && popCooldown <= 0) {
          ctx.playSound('vending_buy');
          popCooldown = 3.2;
        }
      });

      return () => {
        restoreTexture(savedTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 57. GALON CADANGAN BERMATA MERAH BERGESER MENDEKATI & MEMBENTUK LINGKARAN RITUAL
  // ============================================================================
  {
    id: 'galon_cadangan_bermata_dan_berjalan',
    title: 'Tumpukan Galon Cadangan Bermata Merah & Merayap Membentuk Lingkaran Ritual',
    description:
      'Tumpukan galon cadangan di dekat pantry menumbuhkan mata merah menyala, berputar membentuk lingkaran ritual gaib, dan diam-diam bergeser mendekat setiap kali tidak kamu lihat!',
    category: 'horror',
    apply: (ctx) => {
      const extraGallons = ctx.props['extraGallons'];
      const savedExtra = saveTransform(extraGallons);
      const container = getContainer(ctx);

      const ritualGroup = new THREE.Group();
      const startPos = getPropWorldPos(ctx, 'extraGallons', new THREE.Vector3(-2.55, 0, 8.65));
      ritualGroup.position.copy(startPos);
      container.add(ritualGroup);

      // Glowing crimson ritual ring on floor beneath the gallons
      const ringGeo = new THREE.RingGeometry(0.85, 1.02, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff0022,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const ritualRing = new THREE.Mesh(ringGeo, ringMat);
      ritualRing.rotation.x = -Math.PI / 2;
      ritualRing.position.y = 0.02;
      ritualGroup.add(ritualRing);

      // Attach glowing red eyes to the 3 original gallons
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
      const originalOffsets = [
        { x: -0.25, y: 0.34, z: 0.31 },
        { x: 0.25, y: 0.34, z: 0.31 },
        { x: 0.0, y: 0.80, z: 0.31 },
      ];
      const coreEyesGroup = new THREE.Group();
      originalOffsets.forEach((off) => {
        const eL = new THREE.Mesh(eyeGeo, eyeMat);
        eL.position.set(off.x - 0.05, off.y, off.z);
        const eR = new THREE.Mesh(eyeGeo, eyeMat);
        eR.position.set(off.x + 0.05, off.y, off.z);
        coreEyesGroup.add(eL, eR);
      });
      ritualGroup.add(coreEyesGroup);

      // Orbiting ritual ring of 4 extra eyed spare gallons
      const orbitGroup = new THREE.Group();
      const gallonMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.85,
        roughness: 0.25,
      });
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const gUnit = new THREE.Group();
        gUnit.position.set(Math.cos(angle) * 0.95, 0, Math.sin(angle) * 0.95);
        gUnit.lookAt(0, 0, 0);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 10), gallonMat);
        body.position.y = 0.21;
        const eL = new THREE.Mesh(eyeGeo, eyeMat);
        eL.position.set(-0.045, 0.3, -0.17);
        const eR = new THREE.Mesh(eyeGeo, eyeMat);
        eR.position.set(0.045, 0.3, -0.17);
        gUnit.add(body, eL, eR);
        orbitGroup.add(gUnit);
      }
      ritualGroup.add(orbitGroup);

      const redLight = new THREE.PointLight(0xff0022, 1.5, 4.5);
      redLight.position.set(0, 0.9, 0);
      ritualGroup.add(redLight);

      const camDir = new THREE.Vector3();
      const toGallon = new THREE.Vector3();
      let wasCreeping = false;

      ctx.onUpdate((dt, elapsed) => {
        orbitGroup.rotation.y = elapsed * 0.95;
        redLight.intensity = 1.2 + Math.sin(elapsed * 5) * 0.45;

        const targetPos = extraGallons ? extraGallons.position : ritualGroup.position;
        ctx.camera.getWorldDirection(camDir);
        toGallon.set(
          targetPos.x - ctx.camera.position.x,
          0,
          targetPos.z - ctx.camera.position.z
        );
        const dist = toGallon.length();

        if (dist > 0.01) {
          const dot = camDir.x * (toGallon.x / dist) + camDir.z * (toGallon.z / dist);
          // When player is NOT looking at the gallons, they creep closer!
          if (dot < 0.35 && dist > 2.2) {
            const step = Math.min(dt * 1.35, dist - 2.2);
            targetPos.x -= (toGallon.x / dist) * step;
            targetPos.z -= (toGallon.z / dist) * step;
            targetPos.x = Math.max(-8.3, Math.min(8.3, targetPos.x));
            targetPos.z = Math.max(-8.3, Math.min(8.3, targetPos.z));
            wasCreeping = true;
          } else if (wasCreeping && dot >= 0.35) {
            ctx.playSound('weird_hum');
            wasCreeping = false;
          }
        }

        if (extraGallons) {
          extraGallons.lookAt(ctx.camera.position.x, extraGallons.position.y, ctx.camera.position.z);
          ritualGroup.position.copy(extraGallons.position);
          coreEyesGroup.rotation.y = extraGallons.rotation.y;
        }
      });

      return () => {
        restoreTransforms([savedExtra]);
        disposeObjectTree(ritualGroup);
      };
    },
  },

  // ============================================================================
  // 58. ANOMALI SUBTLE-ABSURD: PINTU DARURAT HRD MENYUSUT KERDIL SETINGGI LUTUT
  // ============================================================================
  {
    id: 'pintu_darurat_mengecil_kerdil',
    title: 'Anomali Subtle-Absurd: Pintu Darurat HRD Menyusut Kerdil Setinggi Lutut!',
    description:
      'Pintu Darurat / Lapor HRD menyusut drastis menjadi pintu tuyul mungil setinggi lutut sementara tulisan "EXIT" masih menggantung tinggi di atas dinding.',
    category: 'visual',
    apply: (ctx) => {
      const door = ctx.props['emergencyDoor'];
      const savedDoor = saveTransform(door);

      if (door) {
        // Original emergencyDoor is height 2.45 centered at y = 1.225; scale y to 0.28 -> knee-height (~0.68m)
        door.scale.set(0.46, 0.28, 1.0);
        door.position.y = 1.225 * 0.28;
      }

      return () => {
        restoreTransforms([savedDoor]);
      };
    },
  },

  // ============================================================================
  // 59. HANTU MAHASISWA MAGANG MINTA TTD PERSETUJUAN MAGANG / KRS DI DEPAN MEETING
  // ============================================================================
  {
    id: 'hantu_intern_minta_ttd_krs',
    title: 'Hantu Mahasiswa Magang Membawa Map Biru: "Kak, Minta TTD Persetujuan Magang..."',
    description:
      'Sosok transparan mahasiswa magang melayang di depan ruang meeting sambil memeluk map plastik biru: "Kak, minta TTD persetujuan magang dong, saya udah 8 semester di sini...".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const internGroup = new THREE.Group();
      internGroup.position.set(4.05, 0.25, 0.5);
      internGroup.rotation.y = -Math.PI / 2;
      container.add(internGroup);

      const ghostShirtMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.58,
        roughness: 0.6,
      });
      const ghostVestMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.58,
        roughness: 0.7,
      });
      const ghostSkinMat = new THREE.MeshStandardMaterial({
        color: 0xcffafe,
        emissive: 0x67e8f9,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.6,
      });

      // Torso (white shirt + almamater jacket)
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.22), ghostVestMat);
      torso.position.y = 1.15;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.23), ghostShirtMat);
      collar.position.y = 1.42;

      // Fading misty lower robe/legs
      const lowerFade = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.85, 10),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.32,
          emissive: 0x0ea5e9,
        })
      );
      lowerFade.position.y = 0.45;
      lowerFade.rotation.x = Math.PI;

      // Pale tired intern head + messy hair + dark eye bags
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), ghostSkinMat);
      head.position.y = 1.66;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.65 })
      );
      hair.scale.set(1.0, 0.65, 1.05);
      hair.position.set(0, 1.74, -0.02);

      // Arms holding the iconic blue folder (Map Plastik Biru)
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), ghostVestMat);
      armL.position.set(-0.24, 1.12, 0.14);
      armL.rotation.x = -0.8;
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), ghostVestMat);
      armR.position.set(0.24, 1.12, 0.14);
      armR.rotation.x = -0.8;

      const blueMap = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.42, 0.045),
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        })
      );
      blueMap.position.set(0, 1.08, 0.34);
      blueMap.rotation.x = -0.35;

      const paperPeek = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.14, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      paperPeek.position.set(0, 1.24, 0.3);
      paperPeek.rotation.x = -0.35;

      internGroup.add(torso, collar, lowerFade, head, hair, armL, armR, blueMap, paperPeek);

      const signBanner = makeTextBannerMesh(
        [
          '📄 HANTU INTERN ABADI (SEMESTER 8) 📄',
          '"Kak, minta TTD persetujuan magang dong, saya udah 8 semester di sini..."',
        ],
        {
          width: 2.35,
          height: 0.72,
          bgColor: '#082f49',
          borderColor: '#38bdf8',
          textColor: '#bae6fd',
          subTextColor: '#fef08a',
          fontSize: 44,
        }
      );
      signBanner.position.set(0, 2.35, 0);
      internGroup.add(signBanner);

      const ghostLight = new THREE.PointLight(0x38bdf8, 1.8, 4.5);
      ghostLight.position.set(0, 1.4, 0.4);
      internGroup.add(ghostLight);

      let notified = false;
      ctx.onUpdate((_, elapsed) => {
        internGroup.position.y = 0.25 + Math.sin(elapsed * 2.3) * 0.14;
        const dx = ctx.camera.position.x - internGroup.position.x;
        const dz = ctx.camera.position.z - internGroup.position.z;
        internGroup.rotation.y = Math.atan2(dx, dz);
        signBanner.lookAt(ctx.camera.position);

        if (!notified && Math.hypot(dx, dz) < 4.2) {
          ctx.playSound('wa_notif');
          notified = true;
        }
      });

      return () => {
        disposeObjectTree(internGroup);
      };
    },
  },

  // ============================================================================
  // 60. RUANGAN MENYEMPIT CLAUSTROPHOBIC: DINDING MENDEKAT, KABUT MERAH & NAPAS BERAT
  // ============================================================================
  {
    id: 'ruangan_menyempit_dinding_mendekat',
    title: 'Ruangan Menyempit Claustrophobic: Poster Bergetar, Kabut Merah & Napas Berat',
    description:
      'Semua properti dinding dan poster kantor bergetar hebat, kabut merah gelap menyelimuti ruangan yang terasa semakin sempit disertai suara napas berat mencekam.',
    category: 'horror',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const prevBg =
        ctx.scene.background instanceof THREE.Color
          ? ctx.scene.background.clone()
          : ctx.scene.background;
      const prevFog = ctx.scene.fog;

      const lightKeys = [
        'ambient',
        'mainCeiling0',
        'mainCeiling1',
        'mainCeiling2',
        'mainCeiling3',
        'pantryLight',
        'meetingLight',
        'elevatorLight',
        'emergencyLight',
      ];
      const savedLights = lightKeys.map((k) => saveLight(ctx.lights[k]));

      const wallPropKeys = [
        'directorPainting',
        'wallClock',
        'motivationBanner',
        'bestEmployeeBoard',
        'meetingWhiteboard',
        'floorLedDisplay',
        'jakartaWindow',
        'hrdStandee',
      ];
      const savedProps = wallPropKeys.map((k) => saveTransform(ctx.props[k]));
      const basePositions = wallPropKeys.map((k) =>
        ctx.props[k] ? ctx.props[k].position.clone() : null
      );

      // Dark crimson claustrophobic atmosphere
      ctx.scene.background = new THREE.Color(0x180205);
      const redFog = new THREE.FogExp2(0x280308, 0.155);
      ctx.scene.fog = redFog;

      lightKeys.forEach((k) => {
        const l = ctx.lights[k];
        if (!l) return;
        l.color.setHex(k === 'ambient' ? 0x66111a : 0xff2a2a);
        l.intensity = Math.max(0.22, l.intensity * 0.52);
      });

      // Closing-in translucent crimson shadow walls along West/East sides & low ceiling veil
      const claustroGroup = new THREE.Group();
      container.add(claustroGroup);

      const wallVeilMat = new THREE.MeshBasicMaterial({
        color: 0x3b040a,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      });

      const westVeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.6), wallVeilMat);
      westVeil.rotation.y = Math.PI / 2;
      westVeil.position.set(-7.8, 1.8, 0);

      const eastVeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.6), wallVeilMat);
      eastVeil.rotation.y = -Math.PI / 2;
      eastVeil.position.set(7.8, 1.8, 0);

      const ceilingVeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), wallVeilMat);
      ceilingVeil.rotation.x = Math.PI / 2;
      ceilingVeil.position.set(0, 3.15, 0);

      claustroGroup.add(westVeil, eastVeil, ceilingVeil);

      let breathTimer = 0;
      let humTimer = 0;

      ctx.onUpdate((dt, elapsed) => {
        const breath = Math.sin(elapsed * 2.1); // Heavy breathing wave
        redFog.density = 0.145 + breath * 0.035;

        // Spectral side walls & ceiling press inward rhythmically
        const squeeze = 7.75 - Math.abs(Math.sin(elapsed * 0.9)) * 1.15;
        westVeil.position.x = -squeeze;
        eastVeil.position.x = squeeze;
        ceilingVeil.position.y = 3.1 - Math.abs(Math.sin(elapsed * 0.9)) * 0.35;

        // Tremble all wall-mounted posters, frames & displays
        wallPropKeys.forEach((k, idx) => {
          const obj = ctx.props[k];
          const base = basePositions[idx];
          if (!obj || !base) return;
          obj.position.x = base.x + Math.sin(elapsed * 32 + idx) * 0.035;
          obj.position.y = base.y + Math.cos(elapsed * 27 + idx * 1.7) * 0.03;
          obj.rotation.z = Math.sin(elapsed * 18 + idx) * 0.04;
        });

        // Heavy claustrophobic breathing & heartbeat audio pulse
        breathTimer += dt;
        humTimer += dt;
        if (breathTimer >= 1.55) {
          ctx.playSound('heartbeat');
          breathTimer = 0;
        }
        if (humTimer >= 3.1) {
          ctx.playSound('weird_hum');
          humTimer = 0;
        }
      });

      return () => {
        ctx.scene.background = prevBg;
        ctx.scene.fog = prevFog;
        restoreLights(savedLights);
        restoreTransforms(savedProps);
        disposeObjectTree(claustroGroup);
      };
    },
  },

  // ============================================================================
  // 61. MPUS OREN MEMBESAR 6X MENJADI MACAN OREN BERMATA LASER
  // ============================================================================
  {
    id: 'mpus_oren_berubah_macan_raksasa',
    title: 'Mpus Oren Membesar 6x Menjadi Macan Oren Bermata Laser',
    description:
      'Mpus Oren Penunggu Pantry tiba-tiba membesar 6x lipat menjadi kucing raksasa seukuran harimau dengan sorot mata laser merah menyala yang terus menatap lurus ke arahmu!',
    category: 'horror',
    apply: (ctx) => {
      const cat = ctx.props['officeCat'];
      const catHead = ctx.props['officeCatHead'];
      const saved = [saveTransform(cat), saveTransform(catHead)];
      const container = getContainer(ctx);

      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      if (cat) {
        cat.position.set(-2.55, 0.02, 6.75);
        cat.scale.setScalar(6.0);
      }

      const laserHeadGroup = new THREE.Group();
      laserHeadGroup.position.set(-2.55, 1.52, 6.75);
      fxGroup.add(laserHeadGroup);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xff1122,
        transparent: true,
        opacity: 0.56,
      });
      const eyeGeo = new THREE.SphereGeometry(0.115, 10, 10);
      const beamGeo = new THREE.CylinderGeometry(0.032, 0.095, 7.5, 8);

      [-0.324, 0.324].forEach((ex) => {
        const glowEye = new THREE.Mesh(eyeGeo, eyeMat);
        glowEye.position.set(ex, 0.084, 0.62);
        laserHeadGroup.add(glowEye);

        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.rotation.x = Math.PI / 2;
        beam.position.set(ex, 0.084, 4.35);
        laserHeadGroup.add(beam);
      });

      const redLight = new THREE.PointLight(0xff1100, 2.8, 7.5);
      redLight.position.set(0, 0.2, 0.95);
      laserHeadGroup.add(redLight);

      const bossBanner = makeTextBannerMesh(
        ['🐯 MPUS OREN MODE MACAN 6X', '"MANA JATAH WHISKAS?! SINI KAMU!"'],
        {
          width: 2.25,
          height: 0.72,
          bgColor: '#2a0202',
          borderColor: '#ff2222',
          textColor: '#ff7755',
          subTextColor: '#fef08a',
          fontSize: 42,
        }
      );
      bossBanner.position.set(-2.55, 2.92, 6.75);
      fxGroup.add(bossBanner);

      const headWorld = new THREE.Vector3();
      let meowCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        if (cat) {
          cat.lookAt(ctx.camera.position.x, cat.position.y, ctx.camera.position.z);
        }
        if (catHead) {
          catHead.getWorldPosition(headWorld);
          laserHeadGroup.position.copy(headWorld);
        }
        laserHeadGroup.lookAt(ctx.camera.position);
        bossBanner.lookAt(ctx.camera.position);

        beamMat.opacity = 0.44 + Math.sin(elapsed * 14) * 0.2;
        redLight.intensity = 2.4 + Math.sin(elapsed * 10) * 0.7;

        meowCooldown -= dt;
        const dist = Math.hypot(
          ctx.camera.position.x - laserHeadGroup.position.x,
          ctx.camera.position.z - laserHeadGroup.position.z
        );
        if (dist < 5.8 && meowCooldown <= 0) {
          ctx.playSound('cat_meow');
          ctx.playSound('weird_hum');
          meowCooldown = 5.5;
        }
      });

      return () => {
        restoreTransforms(saved);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 62. MPUS OREN MELAYANG DI ATAS DISPENSER MENGOMEL SOAL WHISKAS LEMBUR
  // ============================================================================
  {
    id: 'mpus_oren_melayang_ngomel',
    title: 'Mpus Oren Melayang di Atas Dispenser: "MANA JATAH WHISKAS LEMBUR SAYA?!"',
    description:
      'Mpus Oren melayang sakti di atas galon dispenser pantry dengan aura cincin emas dan balon teks komik memprotes jatah Whiskas lembur.',
    category: 'satire',
    apply: (ctx) => {
      const cat = ctx.props['officeCat'];
      const catHead = ctx.props['officeCatHead'];
      const saved = [saveTransform(cat), saveTransform(catHead)];
      const dispPos = getPropWorldPos(ctx, 'waterDispenser', new THREE.Vector3(-3.7, 0, 8.65));
      const container = getContainer(ctx);

      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      if (cat) {
        cat.position.set(dispPos.x, 1.74, dispPos.z);
        cat.scale.setScalar(1.6);
      }

      // Levitation rings below Mpus Oren
      const ringGroup = new THREE.Group();
      ringGroup.position.set(dispPos.x, 1.58, dispPos.z);
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.024, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      outerHalo.rotation.x = Math.PI / 2;
      const innerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.018, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      innerHalo.rotation.x = Math.PI / 2;
      ringGroup.add(outerHalo, innerHalo);
      fxGroup.add(ringGroup);

      // Comic speech bubble canvas
      const bubbleCanvas = document.createElement('canvas');
      bubbleCanvas.width = 768;
      bubbleCanvas.height = 384;
      const bc = bubbleCanvas.getContext('2d')!;
      bc.clearRect(0, 0, 768, 384);

      // Rounded comic bubble + downward tail
      bc.fillStyle = '#fffbeb';
      bc.strokeStyle = '#ea580c';
      bc.lineWidth = 14;
      bc.beginPath();
      if (typeof bc.roundRect === 'function') {
        bc.roundRect(24, 20, 720, 270, 44);
      } else {
        bc.rect(24, 20, 720, 270);
      }
      bc.fill();
      bc.stroke();

      bc.beginPath();
      bc.moveTo(350, 286);
      bc.lineTo(384, 366);
      bc.lineTo(426, 286);
      bc.closePath();
      bc.fillStyle = '#fffbeb';
      bc.fill();
      bc.stroke();

      // Cover inner stroke seam at tail root
      bc.fillStyle = '#fffbeb';
      bc.fillRect(354, 278, 68, 16);

      bc.textAlign = 'center';
      bc.fillStyle = '#ea580c';
      bc.font = 'bold 30px sans-serif';
      bc.fillText('🐱 MPUS OREN (STAFF KEAMANAN):', 384, 84);

      bc.fillStyle = '#b91c1c';
      bc.font = 'bold 36px sans-serif';
      bc.fillText('"MANA JATAH WHISKAS', 384, 152);
      bc.fillText('LEMBUR SAYA?!"', 384, 202);

      bc.fillStyle = '#334155';
      bc.font = 'bold 22px monospace';
      bc.fillText('(GAJI KONTRAK CUMA DIELUS DOANG!)', 384, 256);

      const bubbleTex = new THREE.CanvasTexture(bubbleCanvas);
      bubbleTex.colorSpace = THREE.SRGBColorSpace;
      const bubbleMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.05, 0.98),
        new THREE.MeshBasicMaterial({ map: bubbleTex, transparent: true, side: THREE.DoubleSide })
      );
      bubbleMesh.position.set(dispPos.x, 2.7, dispPos.z);
      fxGroup.add(bubbleMesh);

      const auraLight = new THREE.PointLight(0xfbbf24, 2.0, 5.2);
      auraLight.position.set(dispPos.x, 2.05, dispPos.z);
      fxGroup.add(auraLight);

      let meowCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        const hoverY = 1.74 + Math.sin(elapsed * 2.8) * 0.12;
        if (cat) {
          cat.position.y = hoverY;
          cat.lookAt(ctx.camera.position.x, hoverY, ctx.camera.position.z);
        }
        if (catHead) {
          catHead.rotation.z = Math.sin(elapsed * 4.2) * 0.15;
        }
        ringGroup.position.y = hoverY - 0.16;
        outerHalo.rotation.z = elapsed * 1.8;
        innerHalo.rotation.z = -elapsed * 2.4;

        bubbleMesh.position.y = hoverY + 0.96;
        bubbleMesh.lookAt(ctx.camera.position);

        meowCooldown -= dt;
        const dist = Math.hypot(
          ctx.camera.position.x - dispPos.x,
          ctx.camera.position.z - dispPos.z
        );
        if (dist < 5.2 && meowCooldown <= 0) {
          ctx.playSound('cat_meow');
          meowCooldown = 5.5;
        }
      });

      return () => {
        restoreTransforms(saved);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 63. RAK SERVER IT MERAH MEMBARA, ASAP TEBAL & KEMBANG API + HOLOGRAM DB HAPUS
  // ============================================================================
  {
    id: 'server_rack_meledak_kembang_api',
    title: 'Rak Server IT Meledak Kembang Api: "DATABASE PRODUKSI TERHAPUS TANPA BACKUP!"',
    description:
      'Rak server di dekat meja Mas Dika menyala merah membara, menyemburkan percikan kembang api dan asap hitam tebal dengan teks hologram "DATABASE PRODUKSI TERHAPUS TANPA BACKUP!".',
    category: 'visual',
    apply: (ctx) => {
      const rack = ctx.props['serverRack'];
      const savedRack = saveTransform(rack);
      const savedMats = saveTreeMaterials(
        rack,
        (m) => m instanceof THREE.MeshStandardMaterial
      );

      if (rack) {
        rack.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (m instanceof THREE.MeshStandardMaterial) {
              m.color.setHex(0x7f1d1d);
              m.emissive.setHex(0xef4444);
              m.emissiveIntensity = 1.35;
              m.needsUpdate = true;
            }
          });
        });
      }

      const rackPos = getPropWorldPos(ctx, 'serverRack', new THREE.Vector3(-8.55, 0, 2.55));
      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      fxGroup.position.copy(rackPos);
      container.add(fxGroup);

      // Firework sparks bursting from the server rack
      const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
      const sparkMats = [
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      ];
      const sparks: {
        mesh: THREE.Mesh;
        vx: number;
        vy: number;
        vz: number;
        phase: number;
        speed: number;
      }[] = [];

      for (let i = 0; i < 20; i++) {
        const mesh = new THREE.Mesh(sparkGeo, sparkMats[i % sparkMats.length]);
        const angle = (i / 20) * Math.PI * 2;
        const radial = 0.45 + (i % 4) * 0.22;
        fxGroup.add(mesh);
        sparks.push({
          mesh,
          vx: Math.cos(angle) * radial + 0.3,
          vy: 1.8 + (i % 5) * 0.35,
          vz: Math.sin(angle) * radial,
          phase: (i * 0.19) % 1,
          speed: 0.95 + (i % 3) * 0.25,
        });
      }

      // Thick dark smoke puffs rising from the rack
      const smokeGeo = new THREE.SphereGeometry(0.22, 8, 8);
      const smokeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 1,
        transparent: true,
        opacity: 0.68,
      });
      const smokes: { mesh: THREE.Mesh; offset: number; xDrift: number; zDrift: number }[] = [];
      for (let i = 0; i < 12; i++) {
        const mesh = new THREE.Mesh(smokeGeo, smokeMat);
        fxGroup.add(mesh);
        smokes.push({
          mesh,
          offset: i / 12,
          xDrift: ((i % 5) - 2) * 0.14 + 0.18,
          zDrift: (((i * 3) % 5) - 2) * 0.14,
        });
      }

      const holoBanner = makeTextBannerMesh(
        ['🔥 SERVER IT KRITIS MELEDAK! 🔥', 'DATABASE PRODUKSI TERHAPUS TANPA BACKUP!'],
        {
          width: 2.35,
          height: 0.86,
          bgColor: '#450a0a',
          borderColor: '#facc15',
          textColor: '#fde047',
          subTextColor: '#ffffff',
          fontSize: 40,
        }
      );
      holoBanner.position.set(0.65, 2.42, 0);
      fxGroup.add(holoBanner);

      const fireLight = new THREE.PointLight(0xff3b00, 3.2, 6.8);
      fireLight.position.set(0.55, 1.65, 0);
      fxGroup.add(fireLight);

      let jamCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        if (rack) {
          rack.position.x = rackPos.x + Math.sin(elapsed * 46) * 0.022;
          rack.position.z = rackPos.z + Math.cos(elapsed * 39) * 0.018;
        }
        holoBanner.lookAt(ctx.camera.position);
        fireLight.intensity = 2.4 + Math.abs(Math.sin(elapsed * 16)) * 1.6;

        sparks.forEach((sp) => {
          const t = (elapsed * sp.speed + sp.phase) % 1;
          sp.mesh.position.set(
            0.22 + sp.vx * t,
            1.6 + sp.vy * t - 2.3 * t * t,
            sp.vz * t
          );
          sp.mesh.scale.setScalar(Math.max(0.2, 1.2 - t));
          sp.mesh.rotation.y += dt * 10;
        });

        smokes.forEach((sm) => {
          const t = (elapsed * 0.42 + sm.offset) % 1;
          sm.mesh.position.set(
            0.12 + sm.xDrift * t + Math.sin(elapsed * 2 + sm.offset * 6) * 0.08,
            1.68 + t * 1.7,
            sm.zDrift * t
          );
          sm.mesh.scale.setScalar(0.65 + t * 1.6);
        });

        jamCooldown -= dt;
        const dist = Math.hypot(
          ctx.camera.position.x - rackPos.x,
          ctx.camera.position.z - rackPos.z
        );
        if (dist < 6.2 && jamCooldown <= 0) {
          ctx.playSound('printer_jam');
          jamCooldown = 4.6;
        }
      });

      return () => {
        restoreTreeMaterials(savedMats);
        restoreTransforms([savedRack]);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 64. ANOMALI SUBTLE: JALUR EVAKUASI LANTAI & LAMPU DARURAT MENUJU TEMBOK BUNTU
  // ============================================================================
  {
    id: 'jalur_evakuasi_mengarah_ke_tembok',
    title: 'Anomali Subtle: Jalur Panah Lantai & Lampu Darurat Menembus Tembok Buntu',
    description:
      'Panah evakuasi K3 di lantai dan lampu merah darurat berbalik arah menunjuk lurus ke arah dinding beton buntu tanpa pintu!',
    category: 'visual',
    apply: (ctx) => {
      const arrows = ctx.props['emergencyFloorArrows'];
      const emergencyLight = ctx.lights['emergencyLight'];
      const savedLight = saveLight(emergencyLight);
      const savedArrowMats = saveTreeMaterials(arrows);
      const savedArrowTransforms: (SavedTransform | null)[] = [saveTransform(arrows)];

      if (arrows) {
        arrows.children.forEach((holder, idx) => {
          savedArrowTransforms.push(saveTransform(holder));
          if (idx < 3) {
            // Redirect North corridor Lift arrows straight East into solid blank East wall (9.42, -6.4)
            holder.rotation.y = Math.atan2(-(9.42 - holder.position.x), -(-6.4 - holder.position.z));
          } else {
            // Flip South-East DARURAT arrows 180° opposite away from Emergency Door
            holder.rotation.y += Math.PI;
          }
        });

        // Gently boost visibility of floor stickers so the wrong direction is clearly readable
        arrows.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.emissive.setHex(0x22c55e);
            mesh.material.emissiveIntensity = 0.85;
            mesh.material.opacity = 0.96;
            mesh.material.needsUpdate = true;
          }
        });
      }

      // Move red emergency light onto the blank East wall dead-end
      if (emergencyLight) {
        emergencyLight.position.set(8.4, 2.75, -6.4);
        emergencyLight.color.setHex(0xff2a2a);
        emergencyLight.intensity = 1.85;
      }

      const container = getContainer(ctx);
      const trapGroup = new THREE.Group();
      container.add(trapGroup);

      // Extra continuation green floor stickers leading straight into the solid East wall
      const extCanvas = document.createElement('canvas');
      extCanvas.width = 192;
      extCanvas.height = 256;
      const ec = extCanvas.getContext('2d')!;
      ec.fillStyle = 'rgba(6, 44, 24, 0.9)';
      ec.fillRect(14, 14, 164, 228);
      ec.strokeStyle = '#4ade80';
      ec.lineWidth = 8;
      ec.strokeRect(18, 18, 156, 220);
      ec.fillStyle = '#86efac';
      [0, 56].forEach((offsetY) => {
        ec.beginPath();
        ec.moveTo(96, 36 + offsetY);
        ec.lineTo(148, 84 + offsetY);
        ec.lineTo(126, 84 + offsetY);
        ec.lineTo(96, 56 + offsetY);
        ec.lineTo(66, 84 + offsetY);
        ec.lineTo(44, 84 + offsetY);
        ec.closePath();
        ec.fill();
      });
      ec.fillStyle = '#dcfce7';
      ec.font = 'bold 24px sans-serif';
      ec.textAlign = 'center';
      ec.fillText('KELUAR', 96, 204);

      const extTex = new THREE.CanvasTexture(extCanvas);
      extTex.colorSpace = THREE.SRGBColorSpace;
      const extMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: extTex,
        emissive: 0x22c55e,
        emissiveMap: extTex,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const extGeo = new THREE.PlaneGeometry(0.62, 0.84);

      [3.8, 7.2].forEach((ax) => {
        const holder = new THREE.Group();
        holder.position.set(ax, 0.013, -6.4);
        holder.rotation.y = -Math.PI / 2;
        const sticker = new THREE.Mesh(extGeo, extMat);
        sticker.rotation.x = -Math.PI / 2;
        holder.add(sticker);
        trapGroup.add(holder);
      });

      // Glowing red EXIT light box mounted onto the solid blank East wall (9.40, 2.45, -6.4)
      const exitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.34, 1.05),
        new THREE.MeshBasicMaterial({ color: 0xff1e2d })
      );
      exitBox.position.set(9.42, 2.45, -6.4);
      trapGroup.add(exitBox);

      const exitSign = makeTextBannerMesh(['EXIT ➔', 'TEMBOK BUNTU'], {
        width: 1.0,
        height: 0.3,
        bgColor: '#7f1d1d',
        borderColor: '#ff4444',
        textColor: '#ffffff',
        subTextColor: '#fecaca',
        fontSize: 48,
      });
      exitSign.position.set(9.33, 2.45, -6.4);
      exitSign.rotation.y = -Math.PI / 2;
      trapGroup.add(exitSign);

      ctx.onUpdate((_, elapsed) => {
        if (emergencyLight) {
          emergencyLight.intensity = 1.45 + Math.sin(elapsed * 4.5) * 0.55;
        }
      });

      return () => {
        restoreTreeMaterials(savedArrowMats);
        restoreTransforms(savedArrowTransforms);
        restoreLights([savedLight]);
        disposeObjectTree(trapGroup);
      };
    },
  },

  // ============================================================================
  // 65. TROLI DOKUMEN PENUH REVISI MENGEJAR PEMAIN SAAT TIDAK DILIHAT
  // ============================================================================
  {
    id: 'troli_dokumen_kejar_pemain',
    title: 'Troli Dokumen Penuh Kertas Revisi Menggelinding Mengikuti Dari Belakang',
    description:
      'Troli dokumen di lorong Timur yang sarat tumpukan kertas revisi diam-diam menggelinding pelan mendekat ke posisimu setiap kali kamu tidak melihatnya!',
    category: 'horror',
    apply: (ctx) => {
      const trolley = ctx.props['documentTrolley'];
      const savedTrolley = saveTransform(trolley);
      const container = getContainer(ctx);

      const fxGroup = new THREE.Group();
      const startPos = getPropWorldPos(ctx, 'documentTrolley', new THREE.Vector3(5.3, 0, -5.8));
      fxGroup.position.copy(startPos);
      if (trolley) fxGroup.rotation.y = trolley.rotation.y;
      container.add(fxGroup);

      // Extra overflowing tall stacks of revision papers & red warning post-it
      const stackMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      const redFolderMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
      [
        { x: -0.15, y: 1.02, z: 0.04, h: 0.24 },
        { x: 0.14, y: 0.99, z: -0.02, h: 0.18 },
        { x: 0.02, y: 1.15, z: 0.0, h: 0.16 },
      ].forEach((p, idx) => {
        const sheetBlock = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, p.h, 0.22),
          idx === 2 ? redFolderMat : stackMat
        );
        sheetBlock.position.set(p.x, p.y, p.z);
        sheetBlock.rotation.y = idx * 0.25;
        fxGroup.add(sheetBlock);
      });

      const eyesGroup = new THREE.Group();
      eyesGroup.position.set(0, 1.28, 0);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eL.position.set(-0.055, 0, 0.11);
      const eR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eR.position.set(0.055, 0, 0.11);
      eyesGroup.add(eL, eR);
      fxGroup.add(eyesGroup);

      const noteSign = makeTextBannerMesh(['📄 TROLI REVISI MENGEJARMU', 'JANGAN BALIK BADAN...'], {
        width: 1.35,
        height: 0.48,
        bgColor: '#1f0404',
        borderColor: '#ef4444',
        textColor: '#fca5a5',
        subTextColor: '#fde047',
        fontSize: 42,
      });
      noteSign.position.set(0, 1.65, 0);
      fxGroup.add(noteSign);

      const camDir = new THREE.Vector3();
      const toTrolley = new THREE.Vector3();
      let wasRolling = false;
      let rollSoundCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        const targetPos = trolley ? trolley.position : fxGroup.position;
        ctx.camera.getWorldDirection(camDir);
        toTrolley.set(
          targetPos.x - ctx.camera.position.x,
          0,
          targetPos.z - ctx.camera.position.z
        );
        const dist = toTrolley.length();

        rollSoundCooldown -= dt;

        if (dist > 0.01) {
          const dot = camDir.x * (toTrolley.x / dist) + camDir.z * (toTrolley.z / dist);
          if (dot < 0.35 && dist > 1.85) {
            const step = Math.min(dt * 1.75, dist - 1.85);
            targetPos.x -= (toTrolley.x / dist) * step;
            targetPos.z -= (toTrolley.z / dist) * step;
            targetPos.x = Math.max(-8.2, Math.min(8.2, targetPos.x));
            targetPos.z = Math.max(-8.2, Math.min(8.2, targetPos.z));

            if (trolley) {
              trolley.rotation.y = Math.atan2(toTrolley.z, -toTrolley.x);
              trolley.rotation.z = Math.sin(elapsed * 18) * 0.025;
            }
            wasRolling = true;
            if (rollSoundCooldown <= 0) {
              ctx.playSound('click');
              rollSoundCooldown = 0.65;
            }
          } else if (wasRolling && dot >= 0.35) {
            if (trolley) trolley.rotation.z = 0;
            ctx.playSound('weird_hum');
            wasRolling = false;
          }
        }

        if (trolley) {
          fxGroup.position.copy(trolley.position);
          fxGroup.rotation.y = trolley.rotation.y;
        }
        eyesGroup.lookAt(ctx.camera.position);
        noteSign.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTransforms([savedTrolley]);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 66. TONG SAMPAH MEMBESAR JADI LUBANG HITAM MENYEDOT KERTAS & SPIDOL
  // ============================================================================
  {
    id: 'tong_sampah_makan_ruangan',
    title: 'Tong Sampah Kantor Membesar Jadi Lubang Hitam Penyedot Kertas & Spidol',
    description:
      'Tong sampah di samping meja kerjamu membesar 3x lipat dan berubah menjadi lubang hitam mini berpusaran ungu yang menyedot kertas revisi serta spidol kantor di sekitarnya.',
    category: 'visual',
    apply: (ctx) => {
      const bin = ctx.props['officeTrashBin'];
      const savedBin = saveTransform(bin);
      const binPos = getPropWorldPos(ctx, 'officeTrashBin', new THREE.Vector3(3.22, 0, -2.25));
      const container = getContainer(ctx);

      if (bin) {
        bin.scale.setScalar(3.1);
      }

      const blackHoleGroup = new THREE.Group();
      blackHoleGroup.position.set(binPos.x, 1.42, binPos.z);
      container.add(blackHoleGroup);

      // Pitch-black event horizon core + swirling violet accretion rings
      const voidCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.038, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 })
      );
      ring1.rotation.x = Math.PI / 2 - 0.25;
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.025, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xec4899 })
      );
      ring2.rotation.x = Math.PI / 2 + 0.28;
      blackHoleGroup.add(voidCore, ring1, ring2);

      // Spiraling sucked papers, paper balls & whiteboard markers
      const paperGeo = new THREE.PlaneGeometry(0.22, 0.3);
      const paperMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        side: THREE.DoubleSide,
        roughness: 0.75,
      });
      const markerGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8);
      const markerMats = [
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }),
      ];

      const debris: {
        mesh: THREE.Mesh;
        angle0: number;
        phase: number;
        speed: number;
        heightAmp: number;
      }[] = [];

      for (let i = 0; i < 26; i++) {
        const isMarker = i % 3 === 0;
        const mesh = new THREE.Mesh(
          isMarker ? markerGeo : paperGeo,
          isMarker ? markerMats[i % markerMats.length] : paperMat
        );
        blackHoleGroup.add(mesh);
        debris.push({
          mesh,
          angle0: (i / 26) * Math.PI * 2,
          phase: (i * 0.13) % 1,
          speed: 0.35 + (i % 4) * 0.09,
          heightAmp: ((i % 5) - 2) * 0.32,
        });
      }

      const voidLight = new THREE.PointLight(0xa855f7, 2.6, 6.5);
      voidLight.position.set(0, 0.4, 0);
      blackHoleGroup.add(voidLight);

      const sign = makeTextBannerMesh(
        ['🕳️ TONG SAMPAH LUBANG HITAM', 'MENYEDOT KERTAS & SPIDOL KANTOR!'],
        {
          width: 1.9,
          height: 0.62,
          bgColor: '#1e0536',
          borderColor: '#c084fc',
          textColor: '#e9d5ff',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      sign.position.set(0, 1.32, 0);
      blackHoleGroup.add(sign);

      let humCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        if (bin) {
          bin.rotation.y += dt * 1.1;
        }
        ring1.rotation.z = elapsed * 2.4;
        ring2.rotation.z = -elapsed * 3.1;
        voidCore.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.08);
        sign.lookAt(ctx.camera.position);

        debris.forEach((d) => {
          const t = (elapsed * d.speed + d.phase) % 1;
          const radius = (1 - t) * 2.55 + 0.12;
          const theta = d.angle0 + elapsed * (2.2 + t * 4.5);
          d.mesh.position.set(
            Math.cos(theta) * radius,
            d.heightAmp * (1 - t),
            Math.sin(theta) * radius
          );
          d.mesh.rotation.x += dt * 4.5;
          d.mesh.rotation.y += dt * 5.2;
          d.mesh.scale.setScalar(Math.max(0.15, 1.0 - t * 0.85));
        });

        humCooldown -= dt;
        const dist = Math.hypot(
          ctx.camera.position.x - binPos.x,
          ctx.camera.position.z - binPos.z
        );
        if (dist < 4.8 && humCooldown <= 0) {
          ctx.playSound('weird_hum');
          humCooldown = 4.2;
        }
      });

      return () => {
        restoreTransforms([savedBin]);
        disposeObjectTree(blackHoleGroup);
      };
    },
  },

  // ============================================================================
  // 67. HUJAN KOIN PERAK RP 500 & SPANDUK TUKANG PARKIR GAIB
  // ============================================================================
  {
    id: 'hujan_uang_koin_receh_parkir',
    title: 'Hujan Koin Perak Rp 500 & Spanduk Tukang Parkir Gaib: "MUNDUR TERUS BANG, STOP! Rp 2.000!"',
    description:
      'Dari plafon kantor berjatuhan ratusan koin perak Rp 500 yang berisik disertai spanduk Tukang Parkir Gaib melayang: "MUNDUR TERUS BANG, STOP! Rp 2.000!".',
    category: 'satire',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const parkirGroup = new THREE.Group();
      container.add(parkirGroup);

      const coinCount = 100;
      const coinGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.022, 12);
      const coinMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x475569,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.22,
      });

      const coinsMesh = new THREE.InstancedMesh(coinGeo, coinMat, coinCount);
      parkirGroup.add(coinsMesh);

      const coinSpecs = Array.from({ length: coinCount }, (_, i) => ({
        x: ((i * 73) % 140) / 10 - 7.0,
        z: ((i * 47) % 140) / 10 - 7.0,
        yOffset: (i % 14) * 0.26,
        speed: 1.55 + (i % 6) * 0.32,
        spinSpeed: 3.5 + (i % 5) * 1.4,
        phase: i * 0.7,
      }));

      // Scattered static silver Rp 500 coins already piled on floor
      const floorPileGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12);
      for (let i = 0; i < 16; i++) {
        const fc = new THREE.Mesh(floorPileGeo, coinMat);
        fc.position.set(((i * 59) % 90) / 10 - 4.5, 0.015, ((i * 83) % 90) / 10 - 4.5);
        parkirGroup.add(fc);
      }

      const banner = makeTextBannerMesh(
        ['🅿️ TUKANG PARKIR GAIB KANTOR 🅿️', '"MUNDUR TERUS BANG, STOP! Rp 2.000!"'],
        {
          width: 2.75,
          height: 0.98,
          bgColor: '#0c4a6e',
          borderColor: '#f97316',
          textColor: '#fde047',
          subTextColor: '#ffffff',
          fontSize: 42,
        }
      );
      banner.position.set(0, 2.3, -0.8);
      parkirGroup.add(banner);

      // Hovering glowing orange parking attendant vest + whistle under the banner
      const vestGroup = new THREE.Group();
      vestGroup.position.set(0, 1.48, -0.8);
      const vestMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      });
      const vestBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.2), vestMat);
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.21), stripeMat);
      stripe.position.y = -0.05;
      const whistle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), coinMat);
      whistle.rotation.z = Math.PI / 2;
      whistle.position.set(0, 0.34, 0.12);
      vestGroup.add(vestBody, stripe, whistle);
      parkirGroup.add(vestGroup);

      const dummy = new THREE.Object3D();
      let clinkTimer = 0;

      ctx.onUpdate((dt, elapsed) => {
        banner.lookAt(ctx.camera.position);
        vestGroup.position.y = 1.48 + Math.sin(elapsed * 2.8) * 0.1;
        vestGroup.rotation.y = elapsed * 1.4;

        for (let i = 0; i < coinCount; i++) {
          const spec = coinSpecs[i];
          const y = 3.5 - ((elapsed * spec.speed + spec.yOffset) % 3.45);
          dummy.position.set(
            spec.x + Math.sin(elapsed * 2.2 + spec.phase) * 0.14,
            y,
            spec.z
          );
          dummy.rotation.set(
            elapsed * spec.spinSpeed + spec.phase,
            elapsed * spec.spinSpeed * 0.7,
            spec.phase
          );
          dummy.updateMatrix();
          coinsMesh.setMatrixAt(i, dummy.matrix);
        }
        coinsMesh.instanceMatrix.needsUpdate = true;

        clinkTimer += dt;
        if (clinkTimer >= 0.75) {
          ctx.playSound('click');
          clinkTimer = 0;
        }
      });

      return () => {
        disposeObjectTree(parkirGroup);
      };
    },
  },

  // ============================================================================
  // 68. KURSI MEETING TERBANG BERPUTAR DENGAN AURA UNGU & TAWA BERAT
  // ============================================================================
  {
    id: 'kursi_bos_terbang_berputar',
    title: 'Kursi Meeting Terbang Mengelilingi Meja Rapat dengan Aura Ungu & Tawa Berat',
    description:
      'Salah satu kursi di ruang meeting melayang tinggi di udara diselimuti aura ungu mistis dan berputar cepat mengelilingi meja rapat sambil mengeluarkan suara tawa berat.',
    category: 'horror',
    apply: (ctx) => {
      const chair = ctx.props['chair4'];
      const savedChair = saveTransform(chair);
      const meetPos = getPropWorldPos(ctx, 'meetingTable', new THREE.Vector3(7.0, 0, 0.5));
      const container = getContainer(ctx);

      const auraGroup = new THREE.Group();
      container.add(auraGroup);

      const auraShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 12, 12),
        new THREE.MeshBasicMaterial({
          color: 0x9333ea,
          transparent: true,
          opacity: 0.34,
          wireframe: true,
        })
      );
      const auraRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.032, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xc084fc })
      );
      auraRing1.rotation.x = Math.PI / 2;
      const auraRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.82, 0.022, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 })
      );
      auraRing2.rotation.y = Math.PI / 3;

      const wispGeo = new THREE.SphereGeometry(0.065, 8, 8);
      const wispMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const wisps: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const wisp = new THREE.Mesh(wispGeo, wispMat);
        auraGroup.add(wisp);
        wisps.push(wisp);
      }

      const auraLight = new THREE.PointLight(0xa855f7, 2.8, 7.2);
      auraGroup.add(auraShell, auraRing1, auraRing2, auraLight);

      const bossTag = makeTextBannerMesh(
        ['😈 KURSI BOS KESURUPAN', '"HAHAHA... MEETING SAMPAI SUBUH!"'],
        {
          width: 1.85,
          height: 0.62,
          bgColor: '#2e1065',
          borderColor: '#c084fc',
          textColor: '#f3e8ff',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      bossTag.position.set(0, 1.15, 0);
      auraGroup.add(bossTag);

      let laughCooldown = 0.5;

      ctx.onUpdate((dt, elapsed) => {
        const angle = elapsed * 1.35;
        const ox = meetPos.x + Math.cos(angle) * 1.65;
        const oz = meetPos.z + Math.sin(angle) * 2.45;
        const oy = 1.45 + Math.sin(elapsed * 3.1) * 0.24;

        if (chair) {
          chair.position.set(ox, oy, oz);
          chair.rotation.y += dt * 4.6;
          chair.rotation.z = Math.sin(elapsed * 2.8) * 0.22;
        }

        auraGroup.position.set(ox, oy + 0.48, oz);
        auraShell.rotation.y -= dt * 2.0;
        auraRing1.rotation.z += dt * 3.2;
        auraRing2.rotation.x += dt * 2.6;
        bossTag.lookAt(ctx.camera.position);

        wisps.forEach((w, idx) => {
          const wa = elapsed * 3.8 + (idx / wisps.length) * Math.PI * 2;
          w.position.set(Math.cos(wa) * 0.72, Math.sin(wa * 1.5) * 0.35, Math.sin(wa) * 0.72);
        });

        laughCooldown -= dt;
        if (laughCooldown <= 0) {
          ctx.playSound('weird_hum');
          laughCooldown = 2.65;
        }
      });

      return () => {
        restoreTransforms([savedChair]);
        disposeObjectTree(auraGroup);
      };
    },
  },

  // ============================================================================
  // 69. POSTER & SPANDUK KANTOR MENGANCAM KUTUKAN LEMBUR SAMPAI PENSIUN
  // ============================================================================
  {
    id: 'poster_pantry_mengancam',
    title: 'Poster & Spanduk Mengancam: "YANG TIDAK CUCI GELAS AKAN DIKUTUK LEMBUR SAMPAI PENSIUN"',
    description:
      'Poster aturan pantry dan spanduk motivasi di dinding kantor berubah gelap menyeramkan dengan ancaman kutukan: "YANG TIDAK CUCI GELAS AKAN DIKUTUK LEMBUR SAMPAI PENSIUN!".',
    category: 'satire',
    apply: (ctx) => {
      const savedPantryTex = saveTexture(ctx.textures['pantryPosterTex']);
      const savedBannerTex = saveTexture(ctx.textures['motivationBannerTex']);
      const savedProps = [
        saveTransform(ctx.props['pantryPoster']),
        saveTransform(ctx.props['motivationBanner']),
      ];

      // Redraw Pantry Rules Poster (384 x 240)
      const pantryTex = ctx.textures['pantryPosterTex'];
      if (pantryTex && pantryTex.image) {
        const canvas = pantryTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          c.fillStyle = '#1c0204';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ef4444';
          c.lineWidth = 10;
          c.strokeRect(6, 6, w - 12, h - 12);

          c.fillStyle = '#991b1b';
          c.fillRect(12, 12, w - 24, 46);
          c.textAlign = 'center';
          c.fillStyle = '#fde047';
          c.font = 'bold 20px sans-serif';
          c.fillText('☠️ KUTUKAN KERAMAT PANTRY ☠️', w / 2, 42);

          c.fillStyle = '#ffffff';
          c.font = 'bold 22px sans-serif';
          c.fillText('YANG TIDAK CUCI GELAS', w / 2, 98);
          c.fillStyle = '#ff4444';
          c.font = 'bold 23px sans-serif';
          c.fillText('AKAN DIKUTUK LEMBUR', w / 2, 134);
          c.fillStyle = '#fde047';
          c.font = 'bold 25px sans-serif';
          c.fillText('SAMPAI PENSIUN!!', w / 2, 172);

          c.fillStyle = '#fca5a5';
          c.font = 'bold 13px monospace';
          c.fillText('TTD: ARWAH OB & KOMITE HRD ABADI', w / 2, 212);
          pantryTex.needsUpdate = true;
        }
      }

      // Redraw North Wall Motivation Banner (768 x 140)
      const bannerTex = ctx.textures['motivationBannerTex'];
      if (bannerTex && bannerTex.image) {
        const canvas = bannerTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          c.fillStyle = '#220204';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#facc15';
          c.lineWidth = 8;
          c.strokeRect(6, 6, w - 12, h - 12);

          c.textAlign = 'center';
          c.fillStyle = '#ff3b3b';
          c.font = 'bold 29px sans-serif';
          c.fillText('☠️ YANG TIDAK CUCI GELAS AKAN DIKUTUK ☠️', w / 2, 54);
          c.fillStyle = '#fde047';
          c.font = 'bold 34px sans-serif';
          c.fillText('LEMBUR SAMPAI PENSIUN!!', w / 2, 108);
          bannerTex.needsUpdate = true;
        }
      }

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      const pantryLight = new THREE.PointLight(0xff1122, 2.2, 5.5);
      pantryLight.position.set(-5.95, 2.0, 8.65);
      const bannerLight = new THREE.PointLight(0xff2200, 1.8, 5.5);
      bannerLight.position.set(-5.2, 2.45, -8.65);

      // Haunted unwashed mug hovering menacingly in front of the pantry poster
      const cursedMug = new THREE.Group();
      cursedMug.position.set(-5.95, 1.38, 8.75);
      const mugBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.09, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0x7f1d1d, emissiveIntensity: 0.4 })
      );
      const grimeRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.015, 6, 14),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      grimeRim.rotation.x = Math.PI / 2;
      grimeRim.position.y = 0.12;
      cursedMug.add(mugBody, grimeRim);

      fxGroup.add(pantryLight, bannerLight, cursedMug);

      ctx.onUpdate((dt, elapsed) => {
        pantryLight.intensity = 1.8 + Math.sin(elapsed * 5.2) * 0.65;
        bannerLight.intensity = 1.5 + Math.cos(elapsed * 4.8) * 0.55;
        cursedMug.position.y = 1.38 + Math.sin(elapsed * 2.6) * 0.09;
        cursedMug.rotation.y += dt * 1.4;
      });

      return () => {
        restoreTexture(savedPantryTex);
        restoreTexture(savedBannerTex);
        restoreTransforms(savedProps);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 70. CERMIN LAYAR MONITOR REAL-TIME MENYAPA NAMA PEMAIN DARI BELAKANG
  // ============================================================================
  {
    id: 'cermin_layar_monitor_wajah_sendiri',
    title: 'Semua Layar Monitor Mengetik Real-Time: "KAMI MELIHATMU DARI BELAKANG..."',
    description:
      'Semua layar monitor PC di ruangan memantulkan bayangan wajah misterius dan mengetik pesan secara real-time menyebut namamu tepat di depan matamu.',
    category: 'horror',
    apply: (ctx) => {
      const savedMonTex = saveTexture(ctx.textures['monitorScreenTex']);
      const savedLapTex = saveTexture(ctx.textures['playerLaptopTex']);
      const monitorKeys = ['monitor0', 'monitor1', 'monitor2', 'monitor3', 'playerLaptop'];
      const savedMats: SavedMaterialState[] = [];
      monitorKeys.forEach((k) => {
        savedMats.push(
          ...saveTreeMaterials(
            ctx.props[k],
            (m) => m instanceof THREE.MeshStandardMaterial && Boolean(m.emissiveMap)
          )
        );
      });

      // Boost monitor emissive color so the dark face reflection & red text shine clearly
      savedMats.forEach((item) => {
        const std = item.mat as THREE.MeshStandardMaterial;
        std.emissive.setHex(0xffffff);
        std.emissiveIntensity = 1.1;
        std.needsUpdate = true;
      });

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      const eerieLight = new THREE.PointLight(0xff1133, 1.5, 6.5);
      eerieLight.position.set(-2.4, 1.65, -0.4);
      fxGroup.add(eerieLight);
      container.add(fxGroup);

      const playerName = (ctx.config.playerName || 'KARYAWAN').trim().toUpperCase() || 'KARYAWAN';
      const fullText = `KAMI MELIHATMU DARI BELAKANG, ${playerName}...`;
      const lineBreakTarget = 'BELAKANG,';
      const splitIdx = fullText.indexOf(lineBreakTarget) + lineBreakTarget.length;

      const drawMonitorScreen = (
        tex: THREE.CanvasTexture | undefined,
        typedCount: number,
        cursorOn: boolean,
        showWarning: boolean
      ) => {
        if (!tex || !tex.image) return;
        const canvas = tex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (!c) return;
        const w = canvas.width;
        const h = canvas.height;

        // Dark reflective glass background
        c.fillStyle = '#04060c';
        c.fillRect(0, 0, w, h);

        // Ghostly staring face silhouette reflected in the dark monitor
        c.fillStyle = 'rgba(186, 230, 253, 0.14)';
        c.beginPath();
        c.ellipse(w / 2, h * 0.52, w * 0.16, h * 0.34, 0, 0, Math.PI * 2);
        c.fill();

        // Pale staring reflection eyes behind the text
        c.fillStyle = 'rgba(255, 45, 70, 0.72)';
        c.beginPath();
        c.arc(w * 0.44, h * 0.43, Math.max(3, w * 0.018), 0, Math.PI * 2);
        c.arc(w * 0.56, h * 0.43, Math.max(3, w * 0.018), 0, Math.PI * 2);
        c.fill();

        // Subtle CRT scanlines
        c.fillStyle = 'rgba(255, 255, 255, 0.04)';
        for (let y = 0; y < h; y += 6) {
          c.fillRect(0, y, w, 1);
        }

        // Typed text split cleanly across 2 lines
        const visibleStr = fullText.slice(0, typedCount);
        const line1 = visibleStr.slice(0, Math.min(visibleStr.length, splitIdx));
        const line2 =
          visibleStr.length > splitIdx ? visibleStr.slice(splitIdx).trimStart() : '';
        const cursor = cursorOn ? '█' : '';

        c.textAlign = 'center';
        c.fillStyle = '#ff3344';
        c.font = `bold ${Math.round(h * 0.125)}px monospace`;
        c.fillText(line2.length === 0 ? `${line1}${cursor}` : line1, w / 2, h * 0.36, w - 16);

        if (line2.length > 0) {
          c.fillStyle = '#fde047';
          c.fillText(`${line2}${cursor}`, w / 2, h * 0.58, w - 16);
        }

        if (showWarning) {
          c.fillStyle = '#ef4444';
          c.font = `bold ${Math.round(h * 0.11)}px monospace`;
          c.fillText('[ JANGAN MENOLEH. ]', w / 2, h * 0.84, w - 16);
        }

        tex.needsUpdate = true;
      };

      const monTex = ctx.textures['monitorScreenTex'];
      const lapTex = ctx.textures['playerLaptopTex'];
      drawMonitorScreen(monTex, 1, true, false);
      if (ctx.props['laptopBeacon']?.visible !== false) {
        drawMonitorScreen(lapTex, 1, true, false);
      }

      let localElapsed = 0;
      let lastDrawnChars = -1;
      let lastCursor = true;
      let lastWarn = false;
      let keySoundCooldown = 0;
      let humTriggeredCycle = -1;

      ctx.onUpdate((dt) => {
        localElapsed += dt;
        eerieLight.intensity = 1.25 + Math.sin(localElapsed * 4.5) * 0.45;

        const typingDuration = fullText.length * 0.11;
        const cycleDuration = typingDuration + 2.4;
        const cycleIndex = Math.floor(localElapsed / cycleDuration);
        const cyclePos = localElapsed % cycleDuration;

        const typedCount = Math.min(fullText.length, Math.floor(cyclePos / 0.11) + 1);
        const cursorOn = Math.floor(localElapsed * 3.0) % 2 === 0;
        const showWarning =
          typedCount >= fullText.length && Math.floor(localElapsed * 4.0) % 2 === 0;

        if (
          typedCount !== lastDrawnChars ||
          cursorOn !== lastCursor ||
          showWarning !== lastWarn
        ) {
          const isNewChar = typedCount > lastDrawnChars;
          lastDrawnChars = typedCount;
          lastCursor = cursorOn;
          lastWarn = showWarning;

          drawMonitorScreen(monTex, typedCount, cursorOn, showWarning);
          if (ctx.props['laptopBeacon']?.visible !== false) {
            drawMonitorScreen(lapTex, typedCount, cursorOn, showWarning);
          }

          keySoundCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x + 2.2, ctx.camera.position.z + 0.4);
          if (isNewChar && dist < 5.5 && keySoundCooldown <= 0) {
            ctx.playSound('keyboard');
            keySoundCooldown = 0.42;
          }
          if (typedCount >= fullText.length && humTriggeredCycle !== cycleIndex) {
            humTriggeredCycle = cycleIndex;
            if (dist < 7.0) {
              ctx.playSound('weird_hum');
            }
          }
        } else {
          keySoundCooldown -= dt;
        }
      });

      return () => {
        restoreTreeMaterials(savedMats);
        restoreTexture(savedMonTex);
        restoreTexture(savedLapTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 71. TELEPON MEJA BERDARAH, LENDUR HITAM & BERDERING TANPA KABEL (v6.0)
  // ============================================================================
  {
    id: 'telepon_meja_berdarah_dan_berbisik',
    title: 'Telepon Meja Membesar, Berlendir Hitam & Berdering Tanpa Kabel',
    description:
      'Telepon meja kantor di samping laptopmu membesar lebih dari 2x lipat, mengeluarkan lendir hitam pekat menetes ke lantai, dan terus berdering dengan bisikan menyeramkan meski kabel spiralnya hilang.',
    category: 'audio',
    apply: (ctx) => {
      const phone = ctx.props['officePhone'];
      const savedTransforms: (SavedTransform | null)[] = [saveTransform(phone)];
      const savedMats = saveTreeMaterials(
        phone,
        (m) => m instanceof THREE.MeshStandardMaterial
      );

      // Hide coiled cable loops so the phone visibly rings without any cable
      if (phone) {
        phone.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh && mesh.geometry instanceof THREE.TorusGeometry) {
            savedTransforms.push(saveTransform(mesh));
            mesh.visible = false;
          }
        });
        phone.position.set(2.86, 0.8, -2.12);
        phone.scale.setScalar(2.35);
      }

      // Darken phone body materials into sinister blood-stained obsidian
      savedMats.forEach((item) => {
        const std = item.mat as THREE.MeshStandardMaterial;
        std.color.setHex(0x1f070a);
        std.emissive.setHex(0x450a0a);
        std.emissiveIntensity = 0.45;
        std.needsUpdate = true;
      });

      const phonePos = getPropWorldPos(
        ctx,
        'officePhone',
        new THREE.Vector3(2.86, 0.8, -2.12)
      );
      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(phonePos.x, 1.08, phonePos.z));

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      // Glossy black-crimson slime ("Lendir Hitam") pooling over desk & dripping down to floor
      const slimeMat = new THREE.MeshStandardMaterial({
        color: 0x09050a,
        emissive: 0x450a0a,
        emissiveIntensity: 0.42,
        roughness: 0.12,
        metalness: 0.35,
      });

      const deskSlimePool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.52, 0.024, 18),
        slimeMat
      );
      deskSlimePool.position.set(phonePos.x, 0.808, phonePos.z);
      deskSlimePool.scale.set(1.15, 1, 0.92);
      fxGroup.add(deskSlimePool);

      const slimeBlobs: THREE.Mesh[] = [];
      [
        { x: -0.22, y: 0.84, z: 0.18, r: 0.085 },
        { x: 0.24, y: 0.83, z: -0.14, r: 0.075 },
        { x: -0.05, y: 0.85, z: 0.28, r: 0.095 },
        { x: 0.16, y: 0.84, z: 0.24, r: 0.068 },
      ].forEach((b) => {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(b.r, 1), slimeMat);
        blob.position.set(phonePos.x + b.x, b.y, phonePos.z + b.z);
        fxGroup.add(blob);
        slimeBlobs.push(blob);
      });

      // Dripping black slime tendrils hanging over front edge of playerDesk (Z = -1.62) down to floor
      const drips: { mesh: THREE.Mesh; baseScaleY: number; phase: number }[] = [];
      [-0.22, -0.06, 0.12, 0.28].forEach((dx, idx) => {
        const strand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.042, 0.78, 8),
          slimeMat
        );
        strand.position.set(phonePos.x + dx, 0.41, -1.61);
        fxGroup.add(strand);
        drips.push({ mesh: strand, baseScaleY: 0.88 + (idx % 2) * 0.24, phase: idx * 1.4 });
      });

      const floorSlimePool = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 18),
        slimeMat
      );
      floorSlimePool.rotation.x = -Math.PI / 2;
      floorSlimePool.position.set(phonePos.x, 0.016, -1.52);
      fxGroup.add(floorSlimePool);

      // Expanding crimson acoustic ring waves
      const waveMat = new THREE.MeshBasicMaterial({
        color: 0xff1e38,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      });
      const ringGeo = new THREE.TorusGeometry(0.28, 0.02, 8, 22);
      const waves: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(ringGeo, waveMat);
        ring.position.set(phonePos.x, 1.06, phonePos.z);
        fxGroup.add(ring);
        waves.push(ring);
      }

      const eerieLight = new THREE.PointLight(0xff1133, 2.2, 5.5);
      eerieLight.position.set(phonePos.x, 1.45, phonePos.z);
      fxGroup.add(eerieLight);

      const whisperSign = makeTextBannerMesh(
        ['☎️ TELEPON TANPA KABEL BERBISIK', '"JANGAN ANGKAT... DIA SUDAH DI BELAKANGMU"'],
        {
          width: 1.75,
          height: 0.6,
          bgColor: '#1a0206',
          borderColor: '#ef4444',
          textColor: '#fca5a5',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      whisperSign.position.set(phonePos.x, 1.65, phonePos.z);
      fxGroup.add(whisperSign);

      ctx.playSound('phone_ring');
      let ringCooldown = 3.2;
      let whisperCooldown = 2.0;

      ctx.onUpdate((dt, elapsed) => {
        if (phone) {
          phone.rotation.y = -0.32 + Math.sin(elapsed * 14) * 0.045;
          phone.rotation.z = Math.sin(elapsed * 28) * 0.025;
        }
        slimeBlobs.forEach((b, idx) => {
          const s = 1 + Math.sin(elapsed * 3.4 + idx * 1.5) * 0.16;
          b.scale.set(s, 0.72 + Math.cos(elapsed * 2.8 + idx) * 0.18, s);
        });
        drips.forEach((d) => {
          d.mesh.scale.y = d.baseScaleY + Math.sin(elapsed * 2.2 + d.phase) * 0.12;
        });
        waves.forEach((w, idx) => {
          const t = (elapsed * 1.6 + idx * 0.33) % 1;
          w.scale.setScalar(0.65 + t * 2.4);
          w.lookAt(ctx.camera.position);
        });
        eerieLight.intensity = 1.8 + Math.sin(elapsed * 9.5) * 0.65;
        whisperSign.lookAt(ctx.camera.position);

        const dist = Math.hypot(
          ctx.camera.position.x - phonePos.x,
          ctx.camera.position.z - phonePos.z
        );
        ringCooldown -= dt;
        whisperCooldown -= dt;
        if (ringCooldown <= 0 && dist < 11) {
          ctx.playSound('phone_ring');
          ringCooldown = 3.4;
        }
        if (whisperCooldown <= 0 && dist < 6.5) {
          ctx.playSound('weird_hum');
          whisperCooldown = 4.6;
        }
      });

      return () => {
        restoreTreeMaterials(savedMats);
        restoreTransforms(savedTransforms);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 72. LOKER KARYAWAN BERGUNCANG HEBAT & TANGAN PUCAT MENJULUR DARI VENTILASI (v6.0)
  // ============================================================================
  {
    id: 'loker_karyawan_berisi_tangan_mengetuk',
    title: 'Loker Karyawan Berguncang Hebat & Tangan Pucat Menjulur Lewat Ventilasi',
    description:
      'Pintu loker besi karyawan di koridor utara-timur bergetar hebat seperti digedor dari dalam, sementara empat tangan pucat menjulur keluar mencakar dari kisi-kisi ventilasi loker.',
    category: 'horror',
    apply: (ctx) => {
      const locker = ctx.props['officeLocker'];
      const savedLocker = saveTransform(locker);
      const basePos = getPropWorldPos(
        ctx,
        'officeLocker',
        new THREE.Vector3(7.8, 0, -9.05)
      );
      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(basePos.x, 1.25, basePos.z + 0.35));

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      fxGroup.position.copy(basePos);
      container.add(fxGroup);

      // 4 Pale skeletal hands reaching out through top & bottom locker vents
      const handSlots = [
        { x: -0.31, y: 1.69, z: 0.25, ry: 0.14, rx: -0.08, phase: 0 },
        { x: 0.31, y: 1.69, z: 0.25, ry: -0.16, rx: 0.08, phase: 1.7 },
        { x: -0.31, y: 0.29, z: 0.25, ry: 0.22, rx: -0.15, phase: 3.1 },
        { x: 0.31, y: 0.29, z: 0.25, ry: -0.18, rx: -0.12, phase: 4.4 },
      ];
      const paleHands: { group: THREE.Group; baseZ: number; baseY: number; phase: number }[] = [];
      handSlots.forEach((slot) => {
        const h = buildPaleHandMesh(1.08);
        h.position.set(slot.x, slot.y, slot.z);
        h.rotation.set(slot.rx, slot.ry, 0);
        fxGroup.add(h);
        paleHands.push({ group: h, baseZ: slot.z, baseY: slot.y, phase: slot.phase });
      });

      // Glowing red eyes peering between the two locker doors
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eyeL.position.set(-0.028, 1.46, 0.268);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eyeR.position.set(0.028, 1.46, 0.268);
      fxGroup.add(eyeL, eyeR);

      // Knocking shockwave halo on the locker doors
      const knockRing = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.25, 20),
        new THREE.MeshBasicMaterial({
          color: 0xff2233,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      knockRing.position.set(0, 1.1, 0.285);
      fxGroup.add(knockRing);

      const lockerLight = new THREE.PointLight(0xff1e2d, 2.2, 6.0);
      lockerLight.position.set(0, 1.35, 0.85);
      fxGroup.add(lockerLight);

      const sign = makeTextBannerMesh(
        ['🚪 LOKER KARYAWAN DIGEDOR!', '"TOLONG BUKA... SUDAH 3 BULAN TERKURUNG!"'],
        {
          width: 1.85,
          height: 0.62,
          bgColor: '#220308',
          borderColor: '#ef4444',
          textColor: '#fecaca',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      sign.position.set(0, 2.35, 0.45);
      fxGroup.add(sign);

      let lastKnockStep = -1;
      let humCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        const cycle = elapsed % 1.75;
        const isKnocking = cycle < 0.54;
        const shakeAmp = isKnocking ? 1.0 - cycle / 0.54 : 0.08;

        const sx = Math.sin(elapsed * 64) * 0.048 * shakeAmp;
        const rz = Math.sin(elapsed * 52) * 0.032 * shakeAmp;
        const ry = Math.cos(elapsed * 47) * 0.035 * shakeAmp;

        if (locker) {
          locker.position.set(basePos.x + sx, basePos.y, basePos.z);
          locker.rotation.set(0, ry, rz);
        }
        fxGroup.position.set(basePos.x + sx, basePos.y, basePos.z);
        fxGroup.rotation.set(0, ry, rz);

        paleHands.forEach((h) => {
          h.group.position.z = h.baseZ + Math.sin(elapsed * 4.8 + h.phase) * 0.065;
          h.group.position.y = h.baseY + Math.cos(elapsed * 3.6 + h.phase) * 0.025;
          h.group.rotation.z = Math.sin(elapsed * 5.2 + h.phase) * 0.16;
        });

        const ringProgress = isKnocking ? (cycle % 0.18) / 0.18 : 0.99;
        knockRing.visible = isKnocking;
        knockRing.scale.setScalar(0.4 + ringProgress * 2.4);

        lockerLight.intensity = isKnocking ? 2.8 : 1.3 + Math.sin(elapsed * 4) * 0.35;
        sign.lookAt(ctx.camera.position);

        const dist = Math.hypot(
          ctx.camera.position.x - basePos.x,
          ctx.camera.position.z - basePos.z
        );
        if (isKnocking && dist < 11.5) {
          const step = Math.floor(elapsed / 0.18);
          if (step !== lastKnockStep) {
            lastKnockStep = step;
            ctx.playSound('click');
          }
        }
        humCooldown -= dt;
        if (dist < 7.5 && humCooldown <= 0) {
          ctx.playSound('weird_hum');
          humCooldown = 4.2;
        }
      });

      return () => {
        restoreTransforms([savedLocker]);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 73. KAMERA CCTV MEMBESAR 6X MENYERUPAI LABA-LABA MEKANIK DI TENGAH RUANGAN (v6.0)
  // ============================================================================
  {
    id: 'cctv_raksasa_turun_dari_plafon',
    title: 'Kamera CCTV Membesar 6x Lipat Menyerupai Laba-Laba Mekanik Bermata Merah',
    description:
      'Kamera CCTV kubah plafon merayap ke tengah ruangan dan membesar 6x lipat dengan delapan kaki mekanik serta deretan lensa merah menyala yang terus mengawasi gerak-gerikmu.',
    category: 'horror',
    apply: (ctx) => {
      const cctv = ctx.props['officeCctv'];
      const cctvLed = ctx.props['cctvLed'];
      const saved = [saveTransform(cctv), saveTransform(cctvLed)];

      const centerPos = new THREE.Vector3(0, 3.24, -0.35);
      if (cctv) {
        cctv.position.copy(centerPos);
        cctv.scale.setScalar(6.0);
      }
      if (cctvLed) {
        cctvLed.scale.setScalar(1.8);
      }

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(0, 2.0, -0.35));

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      fxGroup.position.copy(centerPos);
      container.add(fxGroup);

      const metalMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.78,
        roughness: 0.28,
      });
      const redEyeMat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
      const jointMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0xef4444,
        emissiveIntensity: 0.7,
        roughness: 0.3,
      });

      // 8 Articulated Mechanical Spider Legs extending out from the giant 6x CCTV dome
      const legs: { group: THREE.Group; lowerPivot: THREE.Group; baseAngle: number }[] = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + 0.22;
        const legGroup = new THREE.Group();
        legGroup.rotation.y = angle;

        // Upper femur extending outward & slightly up
        const femur = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.08, 1.55, 8),
          metalMat
        );
        femur.rotation.z = -Math.PI / 2 + 0.28;
        femur.position.set(1.25, -0.15, 0);
        legGroup.add(femur);

        // Glowing crimson knee joint
        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), jointMat);
        knee.position.set(1.98, 0.08, 0);
        legGroup.add(knee);

        // Lower tibia claw pointing down toward the floor
        const lowerPivot = new THREE.Group();
        lowerPivot.position.set(1.98, 0.08, 0);
        const tibia = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.022, 2.45, 8),
          metalMat
        );
        tibia.rotation.z = 0.28;
        tibia.position.set(0.34, -1.18, 0);
        lowerPivot.add(tibia);

        const clawTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 6), jointMat);
        clawTip.rotation.z = Math.PI + 0.28;
        clawTip.position.set(0.68, -2.42, 0);
        lowerPivot.add(clawTip);

        legGroup.add(lowerPivot);
        fxGroup.add(legGroup);
        legs.push({ group: legGroup, lowerPivot, baseAngle: angle });
      }

      // 6 Glowing Red Spider Camera Eyes around the lower dome rim
      for (let e = 0; e < 6; e++) {
        const ea = (e / 6) * Math.PI * 2;
        const eyeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(e % 2 === 0 ? 0.14 : 0.09, 10, 10),
          redEyeMat
        );
        eyeMesh.position.set(Math.cos(ea) * 0.96, -0.68, Math.sin(ea) * 0.96);
        fxGroup.add(eyeMesh);
      }

      // Red sweeping surveillance scan cone beneath the spider CCTV
      const scanCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.85, 3.1, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff1e2a,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      scanCone.position.set(0, -1.75, 0);
      fxGroup.add(scanCone);

      const spiderLight = new THREE.PointLight(0xff1122, 2.8, 9.5);
      spiderLight.position.set(0, -1.1, 0);
      fxGroup.add(spiderLight);

      const alertTag = makeTextBannerMesh(
        ['🕷️ CCTV LABA-LABA MEKANIK 6X', '"TERDETEKSI: NIAT PULANG TEPAT WAKTU!"'],
        {
          width: 2.2,
          height: 0.72,
          bgColor: '#220206',
          borderColor: '#ff1e2a',
          textColor: '#fca5a5',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      alertTag.position.set(0, -1.65, 0);
      fxGroup.add(alertTag);

      let humCooldown = 1.2;

      ctx.onUpdate((dt, elapsed) => {
        const hoverY = 3.22 + Math.sin(elapsed * 2.1) * 0.14;
        if (cctv) {
          cctv.position.y = hoverY;
          cctv.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
        }
        fxGroup.position.y = hoverY;
        fxGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.25;

        legs.forEach((leg, idx) => {
          leg.lowerPivot.rotation.z = Math.sin(elapsed * 3.4 + idx * 0.9) * 0.12;
          leg.group.rotation.y = leg.baseAngle + Math.sin(elapsed * 2.2 + idx) * 0.06;
        });

        scanCone.rotation.x = Math.sin(elapsed * 1.9) * 0.18;
        scanCone.rotation.z = Math.cos(elapsed * 1.5) * 0.18;
        spiderLight.intensity = 2.4 + Math.sin(elapsed * 7.5) * 0.75;
        alertTag.lookAt(ctx.camera.position);

        humCooldown -= dt;
        const dist = Math.hypot(ctx.camera.position.x, ctx.camera.position.z + 0.35);
        if (dist < 9.5 && humCooldown <= 0) {
          ctx.playSound('weird_hum');
          humCooldown = 4.5;
        }
      });

      return () => {
        restoreTransforms(saved);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 74. PESAN DARAH FLUORESEN UV DI LANTAI & DINDING (v6.0)
  // ============================================================================
  {
    id: 'pesan_uv_darah_di_lantai_dan_dinding',
    title: 'Tulisan Merah Fluoresen: "TOLONG SAYA TERJEBAK SEJAK 2019" Bersinar Saat Disorot Senter/UV',
    description:
      'Dinding kantor, sekat kaca ruang meeting, dan lantai koridor dipenuhi tulisan merah darah "TOLONG SAYA TERJEBAK SEJAK 2019" beserta cap tangan dan guratan kuku yang menyala terang saat disorot Senter Putih atau Senter UV!',
    category: 'visual',
    apply: (ctx) => {
      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(0, 0.5, -4.4));

      const decalConfigs: Array<{
        lines: string[];
        pos: [number, number, number];
        rot: [number, number, number];
        width: number;
        height: number;
        fontSize?: number;
        includeHandprint?: boolean;
        includeTally?: boolean;
      }> = [
        // Central floor right in front of lift arrival
        {
          lines: ['TOLONG SAYA', 'TERJEBAK SEJAK 2019', 'SOROT SENTER / UV [U]!'],
          pos: [0.0, 0.02, -4.45],
          rot: [-Math.PI / 2, 0, 0],
          width: 2.9,
          height: 1.55,
          fontSize: 64,
          includeHandprint: true,
        },
        // Central floor near cubicles & meeting aisle
        {
          lines: ['TOLONG SAYA TERJEBAK SEJAK 2019', 'KONTRAK LEMBUR TANPA BATAS'],
          pos: [0.25, 0.02, 1.95],
          rot: [-Math.PI / 2, 0, -0.18],
          width: 2.75,
          height: 1.45,
          fontSize: 54,
          includeTally: true,
        },
        // Meeting room glass partition facing center office
        {
          lines: ['TOLONG SAYA', 'TERJEBAK SEJAK 2019', 'JANGAN TANDA TANGANI SP3'],
          pos: [4.54, 1.56, 0.5],
          rot: [0, -Math.PI / 2, 0],
          width: 2.8,
          height: 1.38,
          fontSize: 58,
          includeHandprint: true,
        },
        // North wall below motivation banner
        {
          lines: ['TOLONG SAYA TERJEBAK SEJAK 2019', 'SUDAH 2.500 HARI TIDAK PULANG'],
          pos: [-5.2, 1.32, -9.41],
          rot: [0, 0, 0],
          width: 2.85,
          height: 1.25,
          fontSize: 54,
          includeTally: true,
        },
        // South wall between director painting and emergency door (clear of uvWallSouthPlane)
        {
          lines: ['TOLONG SAYA TERJEBAK SEJAK 2019', 'PAK BOS MENYEMBUNYIKAN TANGGA'],
          pos: [3.6, 1.42, 9.41],
          rot: [0, Math.PI, 0],
          width: 2.55,
          height: 1.22,
          fontSize: 50,
          includeHandprint: true,
        },
        // East wall north of meeting whiteboard
        {
          lines: ['TOLONG SAYA', 'TERJEBAK SEJAK 2019'],
          pos: [9.41, 1.68, -5.2],
          rot: [0, -Math.PI / 2, 0],
          width: 2.45,
          height: 1.15,
          fontSize: 60,
          includeTally: true,
        },
      ];

      const decals: Array<{
        mesh: THREE.Mesh;
        mat: THREE.MeshStandardMaterial;
        worldPos: THREE.Vector3;
      }> = [];

      decalConfigs.forEach((cfg) => {
        const { mesh, mat } = makeFluorescentBloodPanel(cfg.lines, {
          width: cfg.width,
          height: cfg.height,
          fontSize: cfg.fontSize,
          includeHandprint: cfg.includeHandprint,
          includeTally: cfg.includeTally,
        });
        mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        mesh.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
        fxGroup.add(mesh);
        decals.push({
          mesh,
          mat,
          worldPos: new THREE.Vector3(cfg.pos[0], cfg.pos[1], cfg.pos[2]),
        });
      });

      const uvBeamLight = new THREE.PointLight(0xff1e56, 0, 6.5);
      uvBeamLight.position.set(0, 1.2, -4.45);
      fxGroup.add(uvBeamLight);

      const spotLight = ctx.scene.children.find(
        (c): c is THREE.SpotLight => c instanceof THREE.SpotLight
      );
      const isUvLayerRevealed = (): boolean => {
        const layer = ctx.props['uvSecretLayer'];
        if (!layer) return false;
        let active = false;
        layer.traverse((obj) => {
          if (active) return;
          const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
          if (m && !Array.isArray(m) && m.opacity > 0.12) {
            active = true;
          }
        });
        return active;
      };

      const camDir = new THREE.Vector3();
      const toDecal = new THREE.Vector3();
      let wasUvSpotted = false;

      ctx.onUpdate((_, elapsed) => {
        ctx.camera.getWorldDirection(camDir);
        const flashOn = spotLight !== undefined && spotLight.intensity > 0.2;
        const uvActive =
          isUvLayerRevealed() ||
          (flashOn && spotLight !== undefined && spotLight.color.b > spotLight.color.r * 0.9);

        let strongestDecal: THREE.Vector3 | null = null;
        let strongestDot = -1;

        decals.forEach((d) => {
          toDecal.subVectors(d.worldPos, ctx.camera.position);
          const dist = toDecal.length();
          const dot = dist > 0.01 ? camDir.dot(toDecal.divideScalar(dist)) : 1;
          const inCone = (flashOn || uvActive) && dist < 15 && dot > 0.68;

          if (uvActive) {
            if (inCone) {
              const pulse = 2.9 + Math.sin(elapsed * 7.5) * 0.55;
              d.mat.emissive.setHex(0xff1e56);
              d.mat.emissiveIntensity = pulse;
              d.mat.opacity = 0.98;
              if (dot > strongestDot) {
                strongestDot = dot;
                strongestDecal = d.worldPos;
              }
            } else {
              d.mat.emissive.setHex(0xe11d48);
              d.mat.emissiveIntensity = 1.75 + Math.sin(elapsed * 3.5) * 0.25;
              d.mat.opacity = 0.92;
            }
          } else if (inCone) {
            d.mat.emissive.setHex(0xff2233);
            d.mat.emissiveIntensity = 1.35;
            d.mat.opacity = 0.88;
            if (dot > strongestDot) {
              strongestDot = dot;
              strongestDecal = d.worldPos;
            }
          } else {
            d.mat.emissive.setHex(0x991b1b);
            d.mat.emissiveIntensity = 0.35;
            d.mat.opacity = 0.62;
          }
        });

        if (strongestDecal) {
          uvBeamLight.position.copy(strongestDecal).add(new THREE.Vector3(0, 0.75, 0));
          uvBeamLight.color.setHex(uvActive ? 0xff1e56 : 0xff3344);
          uvBeamLight.intensity = uvActive ? 2.4 : 1.1;
          if (uvActive && !wasUvSpotted) {
            wasUvSpotted = true;
            ctx.playSound('weird_hum');
          }
        } else {
          uvBeamLight.intensity = 0;
        }
      });

      return () => {
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 75. JAM DINDING & LUKISAN DIREKTUR MELENGKUNG MELELEH ALA SALVADOR DALI (v6.0)
  // ============================================================================
  {
    id: 'jam_dinding_meleleh_dali',
    title: 'Jam Dinding & Lukisan Direktur Melengkung Meleleh Seperti Lukisan Salvador Dali',
    description:
      'Jam dinding dan lukisan foto Pak Direktur di dinding selatan tiba-tiba melunak, melengkung memanjang ke bawah, dan menetes meleleh ke lantai bagaikan lukisan surealis Salvador Dali.',
    category: 'visual',
    apply: (ctx) => {
      const clock = ctx.props['wallClock'];
      const hourHand = ctx.props['clockHourHand'];
      const minHand = ctx.props['clockMinuteHand'];
      const painting = ctx.props['directorPainting'];

      const savedTransforms = [
        saveTransform(clock),
        saveTransform(hourHand),
        saveTransform(minHand),
        saveTransform(painting),
      ];
      const savedClockTex = saveTexture(ctx.textures['wallClockTex']);
      const savedPaintingTex = saveTexture(ctx.textures['directorPaintingTex']);

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(1.15, 1.7, 9.15));

      // Warp Wall Clock texture into dripping surreal Dali dial
      const clockTex = ctx.textures['wallClockTex'];
      if (clockTex && clockTex.image) {
        const canvas = clockTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          c.fillStyle = '#fef3c7';
          c.fillRect(0, 0, w, h);

          // Melted amber-gold wavy wash & drips
          const grad = c.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, '#fffbeb');
          grad.addColorStop(0.55, '#fde68a');
          grad.addColorStop(1, '#d97706');
          c.fillStyle = grad;
          c.fillRect(0, 0, w, h);

          // Warped numerals sliding downward
          c.fillStyle = '#451a03';
          c.textAlign = 'center';
          c.font = 'bold 34px Georgia, serif';
          c.fillText('12', w * 0.5, h * 0.28);
          c.fillText('3', w * 0.8, h * 0.62);
          c.fillText('9', w * 0.2, h * 0.58);
          c.font = 'bold 42px Georgia, serif';
          c.fillStyle = '#991b1b';
          c.fillText('6?', w * 0.52, h * 0.88);

          // Vertical melting oil streaks
          c.fillStyle = 'rgba(146, 64, 14, 0.45)';
          for (let i = 0; i < 8; i++) {
            const dx = 30 + i * 28;
            c.fillRect(dx, h * 0.52 + (i % 3) * 14, 7, h * 0.48);
          }
          clockTex.needsUpdate = true;
        }
      }

      // Warp Director Painting texture vertically in surreal sinusoidal melt slices
      const paintTex = ctx.textures['directorPaintingTex'];
      if (paintTex && paintTex.image && savedPaintingTex?.imageData) {
        const canvas = paintTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          const w = canvas.width;
          const h = canvas.height;
          const tmp = document.createElement('canvas');
          tmp.width = w;
          tmp.height = h;
          const tc = tmp.getContext('2d');
          if (tc) {
            tc.putImageData(savedPaintingTex.imageData, 0, 0);
            c.fillStyle = '#29170b';
            c.fillRect(0, 0, w, h);
            const sliceW = 2;
            for (let sx = 0; sx < w; sx += sliceW) {
              const normX = (sx / w) * 2 - 1;
              const sag =
                Math.sin(normX * Math.PI * 1.5) * 22 +
                (1 - normX * normX) * 34;
              c.drawImage(tmp, sx, 0, sliceW, h, sx, sag, sliceW, h);
            }
            // Dripping crimson-gold paint streaks along bottom
            c.fillStyle = 'rgba(180, 83, 9, 0.55)';
            for (let d = 0; d < 10; d++) {
              c.fillRect(18 + d * 24, h * 0.72, 6, h * 0.28);
            }
            paintTex.needsUpdate = true;
          }
        }
      }

      if (clock) {
        clock.position.set(2.3, 2.18, 9.42);
        clock.scale.set(0.84, 1.95, 1.35);
        clock.rotation.z = 0.14;
      }
      if (hourHand) {
        hourHand.rotation.z = Math.PI - 0.18;
        hourHand.scale.set(0.85, 1.45, 1);
      }
      if (minHand) {
        minHand.rotation.z = Math.PI + 0.12;
        minHand.scale.set(0.85, 1.6, 1);
      }
      if (painting) {
        painting.position.set(0, 1.62, 9.42);
        painting.scale.set(0.9, 1.6, 1.15);
        painting.rotation.z = -0.07;
      }

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      const bronzeMeltMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0x78350f,
        emissiveIntensity: 0.3,
        roughness: 0.22,
        metalness: 0.55,
      });
      const paintMeltMat = new THREE.MeshStandardMaterial({
        color: 0x451a03,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      });

      // 3D melting stalactites hanging from wallClock & directorPainting + floor puddles
      const drips: { mesh: THREE.Mesh; baseY: number; speed: number; phase: number }[] = [];

      // Clock melt tendrils & floor puddle at X=2.3, Z=9.22
      for (let i = 0; i < 5; i++) {
        const tendril = new THREE.Mesh(
          new THREE.ConeGeometry(0.055 - i * 0.005, 0.75 + (i % 3) * 0.28, 10),
          bronzeMeltMat
        );
        tendril.rotation.x = Math.PI;
        tendril.position.set(2.12 + i * 0.09, 1.15 - (i % 2) * 0.16, 9.33);
        fxGroup.add(tendril);
      }
      const clockPuddle = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 20),
        bronzeMeltMat
      );
      clockPuddle.rotation.x = -Math.PI / 2;
      clockPuddle.position.set(2.3, 0.018, 9.15);
      fxGroup.add(clockPuddle);

      // Painting melt tendrils & floor puddle at X=0, Z=9.2
      for (let i = 0; i < 7; i++) {
        const tendril = new THREE.Mesh(
          new THREE.ConeGeometry(0.065, 0.52 + (i % 3) * 0.24, 10),
          paintMeltMat
        );
        tendril.rotation.x = Math.PI;
        tendril.position.set(-0.48 + i * 0.16, 0.24, 9.33);
        fxGroup.add(tendril);
      }
      const paintPuddle = new THREE.Mesh(
        new THREE.CircleGeometry(0.72, 20),
        paintMeltMat
      );
      paintPuddle.rotation.x = -Math.PI / 2;
      paintPuddle.position.set(0, 0.018, 9.15);
      fxGroup.add(paintPuddle);

      // Falling viscous droplets
      for (let d = 0; d < 6; d++) {
        const isClock = d < 3;
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 8, 8),
          isClock ? bronzeMeltMat : paintMeltMat
        );
        drop.scale.set(0.8, 1.5, 0.8);
        drop.position.set(
          isClock ? 2.15 + d * 0.14 : -0.3 + (d - 3) * 0.28,
          1.1,
          9.25
        );
        fxGroup.add(drop);
        drips.push({
          mesh: drop,
          baseY: isClock ? 1.15 : 0.42,
          speed: 0.45 + (d % 3) * 0.15,
          phase: d * 0.65,
        });
      }

      const galleryLight = new THREE.PointLight(0xf59e0b, 1.85, 6.5);
      galleryLight.position.set(1.15, 2.2, 8.3);
      fxGroup.add(galleryLight);

      ctx.onUpdate((_, elapsed) => {
        if (clock) {
          clock.rotation.z = 0.14 + Math.sin(elapsed * 1.4) * 0.04;
        }
        if (hourHand) {
          hourHand.rotation.z = Math.PI - 0.18 + Math.sin(elapsed * 1.8) * 0.12;
        }
        if (minHand) {
          minHand.rotation.z = Math.PI + 0.12 + Math.cos(elapsed * 1.5) * 0.14;
        }
        if (painting) {
          painting.rotation.z = -0.07 + Math.sin(elapsed * 1.1) * 0.025;
        }
        drips.forEach((d) => {
          const t = (elapsed * d.speed + d.phase) % 1;
          d.mesh.position.y = d.baseY * (1 - t) + 0.03 * t;
        });
      });

      return () => {
        restoreTransforms(savedTransforms);
        restoreTexture(savedClockTex);
        restoreTexture(savedPaintingTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 76. GALON DISPENSER PANTRY BERUBAH ORANYE BERISI KUAH & MI GORENG MENGAMBANG (v6.0)
  // ============================================================================
  {
    id: 'dispenser_galon_isi_mie_instan',
    title: 'Galon Dispenser Berubah Oranye Berisi Kuah & Mi Goreng Mengambang dengan Uap Panas',
    description:
      'Galon air biru di dispenser pantry berubah menjadi warna oranye transparan penuh kuah pedas dan helaian mi instan keriting mengambang bersama telur ceplok serta kepulan uap panas.',
    category: 'satire',
    apply: (ctx) => {
      const gallon = ctx.props['waterGallon'];
      const savedGallon = saveTransform(gallon);
      const savedMats = saveTreeMaterials(
        gallon,
        (m) => m instanceof THREE.MeshStandardMaterial
      );

      if (gallon) {
        gallon.scale.set(1.24, 1.2, 1.24);
      }
      savedMats.forEach((item) => {
        const std = item.mat as THREE.MeshStandardMaterial;
        std.color.setHex(0xf97316);
        std.emissive.setHex(0x9a3412);
        std.emissiveIntensity = 0.25;
        std.transparent = true;
        std.opacity = 0.48;
        std.needsUpdate = true;
      });

      const galPos = getPropWorldPos(
        ctx,
        'waterGallon',
        new THREE.Vector3(-3.7, 1.06, 8.65)
      );
      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(galPos.x, galPos.y + 0.3, galPos.z));

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      fxGroup.position.copy(galPos);
      container.add(fxGroup);

      // Spicy orange instant-noodle soup broth inside the gallon
      const brothMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.215, 0.215, 0.4, 16),
        new THREE.MeshStandardMaterial({
          color: 0xea580c,
          emissive: 0xc2410c,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.82,
          roughness: 0.25,
        })
      );
      brothMesh.position.y = 0.24;
      fxGroup.add(brothMesh);

      // Curly golden-yellow floating noodle coils inside the gallon
      const noodleMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.3,
        roughness: 0.45,
      });
      const noodles: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
      for (let i = 0; i < 6; i++) {
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.075, 0.014, 28, 6, 2, 3),
          noodleMat
        );
        const angle = (i / 6) * Math.PI * 2;
        const baseY = 0.16 + (i % 3) * 0.1;
        knot.position.set(Math.cos(angle) * 0.085, baseY, Math.sin(angle) * 0.085);
        knot.rotation.set(i * 0.7, i * 1.1, 0);
        fxGroup.add(knot);
        noodles.push({ mesh: knot, baseY, phase: i * 1.15 });
      }

      // Floating red chili slices & green scallion garnish + fried egg
      const chiliMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const scallionMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      for (let g = 0; g < 6; g++) {
        const garnish = new THREE.Mesh(
          new THREE.TorusGeometry(0.022, 0.008, 6, 10),
          g % 2 === 0 ? chiliMat : scallionMat
        );
        garnish.position.set(
          Math.cos(g * 1.2) * 0.11,
          0.36 + (g % 2) * 0.05,
          Math.sin(g * 1.2) * 0.11
        );
        garnish.rotation.x = Math.PI / 2;
        fxGroup.add(garnish);
      }

      // Rising hot steam puffs above the noodle gallon
      const steamMat = new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.42,
      });
      const steams: { mesh: THREE.Mesh; x: number; z: number; phase: number }[] = [];
      for (let s = 0; s < 9; s++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), steamMat);
        const x = ((s % 3) - 1) * 0.09;
        const z = (Math.floor(s / 3) - 1) * 0.09;
        puff.position.set(x, 0.65, z);
        fxGroup.add(puff);
        steams.push({ mesh: puff, x, z, phase: s * 0.14 });
      }

      const soupLight = new THREE.PointLight(0xf97316, 2.3, 5.5);
      soupLight.position.set(0, 0.65, -0.35);
      fxGroup.add(soupLight);

      const sign = makeTextBannerMesh(
        ['🍜 DISPENSER KUAH MI GORENG', 'PANAS: KUAH KARI | DINGIN: KUAH SOTO'],
        {
          width: 1.75,
          height: 0.56,
          bgColor: '#431407',
          borderColor: '#f97316',
          textColor: '#fde047',
          subTextColor: '#fed7aa',
          fontSize: 40,
        }
      );
      sign.position.set(0, 1.05, 0);
      fxGroup.add(sign);

      let slurpCooldown = 1.5;

      ctx.onUpdate((dt, elapsed) => {
        noodles.forEach((n) => {
          n.mesh.position.y = n.baseY + Math.sin(elapsed * 2.6 + n.phase) * 0.035;
          n.mesh.rotation.y += dt * 0.85;
          n.mesh.rotation.x += dt * 0.45;
        });
        steams.forEach((st) => {
          const t = (elapsed * 0.52 + st.phase) % 1;
          st.mesh.position.set(
            st.x + Math.sin(elapsed * 2.5 + st.phase * 6) * 0.05,
            0.55 + t * 0.85,
            st.z + Math.cos(elapsed * 2.0 + st.phase * 4) * 0.05
          );
          st.mesh.scale.setScalar(0.65 + t * 1.45);
        });
        soupLight.intensity = 2.0 + Math.sin(elapsed * 4.5) * 0.4;
        sign.lookAt(ctx.camera.position);

        slurpCooldown -= dt;
        const dist = Math.hypot(
          ctx.camera.position.x - galPos.x,
          ctx.camera.position.z - galPos.z
        );
        if (dist < 4.5 && slurpCooldown <= 0) {
          ctx.playSound('coffee_slurp');
          slurpCooldown = 5.0;
        }
      });

      return () => {
        restoreTreeMaterials(savedMats);
        restoreTransforms([savedGallon]);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 77. KARANGAN BUNGA DUKA CITA LEMBUR DI RUANG MEETING (v6.0)
  // ============================================================================
  {
    id: 'karangan_bunga_duka_cita_lembur',
    title: 'Karangan Bunga Duka Cita di Ruang Meeting: "ATAS MENINGGALNYA WAKTU TIDUR"',
    description:
      'Sebuah papan karangan bunga ucapan duka cita ukuran raksasa berdiri megah di ruang meeting bertuliskan: "TURUT BERDUKA CITA ATAS MENINGGALNYA WAKTU TIDUR" lengkap dengan nama lengkapmu.',
    category: 'satire',
    apply: (ctx) => {
      const playerName = (ctx.config.playerName || 'KARYAWAN').trim().toUpperCase() || 'KARYAWAN';
      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      fxGroup.position.set(8.55, 0, 0.5);
      fxGroup.rotation.y = -Math.PI / 2;
      container.add(fxGroup);

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(8.5, 1.35, 0.5));

      // Wooden A-frame bamboo/timber easel stand legs
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
      [
        { x: -1.05, z: 0.14, rx: -0.14 },
        { x: 1.05, z: 0.14, rx: -0.14 },
        { x: -1.05, z: -0.38, rx: 0.26 },
        { x: 1.05, z: -0.38, rx: 0.26 },
      ].forEach((leg) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 2.25, 8), woodMat);
        strut.position.set(leg.x, 1.08, leg.z);
        strut.rotation.x = leg.rx;
        fxGroup.add(strut);
      });

      // Ornate Velvet Signboard Canvas (2.75m x 1.65m)
      const boardCanvas = document.createElement('canvas');
      boardCanvas.width = 1024;
      boardCanvas.height = 640;
      const c = boardCanvas.getContext('2d')!;

      // Classic Indonesian karangan bunga dark navy/black velvet & yellow/red frame
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, 1024, 640);
      c.strokeStyle = '#facc15';
      c.lineWidth = 28;
      c.strokeRect(18, 18, 988, 604);
      c.strokeStyle = '#ef4444';
      c.lineWidth = 10;
      c.strokeRect(44, 44, 936, 552);

      // Top & bottom floral strip accents
      c.fillStyle = '#7f1d1d';
      c.fillRect(48, 48, 928, 104);
      c.fillStyle = '#1e293b';
      c.fillRect(48, 494, 928, 98);

      c.textAlign = 'center';
      c.fillStyle = '#fde047';
      c.font = 'bold 50px sans-serif';
      c.fillText('💐 TURUT BERDUKA CITA 💐', 512, 118);

      c.fillStyle = '#ffffff';
      c.font = 'bold 42px sans-serif';
      c.fillText('ATAS MENINGGALNYA', 512, 224);
      c.fillStyle = '#fca5a5';
      c.font = 'bold 50px sans-serif';
      c.fillText('WAKTU TIDUR', 512, 294);

      c.fillStyle = '#facc15';
      c.font = 'bold 62px monospace';
      c.fillText(playerName, 512, 386, 860);

      c.fillStyle = '#cbd5e1';
      c.font = 'bold 28px sans-serif';
      c.fillText('SEMOGA ARWAH JAM ISTIRAHAT TENANG DI SISI DEADLINE', 512, 456, 880);

      c.fillStyle = '#fde047';
      c.font = 'bold 30px sans-serif';
      c.fillText('DARI: KELUARGA BESAR HRD & REVISI ABADI', 512, 554, 880);

      const boardTex = new THREE.CanvasTexture(boardCanvas);
      boardTex.colorSpace = THREE.SRGBColorSpace;
      const boardGroup = new THREE.Group();
      boardGroup.position.set(0, 1.38, 0.04);
      boardGroup.rotation.x = -0.09;

      const boardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 1.68, 0.08),
        new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 })
      );
      boardGroup.add(boardMesh);

      // Colorful 3D floral foam rosettes lining the outer border
      const flowerColors = [0xfacc15, 0xef4444, 0xf8fafc, 0xec4899, 0xa855f7];
      const flowerMats = flowerColors.map(
        (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
      );
      const flowerGeo = new THREE.DodecahedronGeometry(0.085, 0);
      for (let i = 0; i < 14; i++) {
        const fx = -1.3 + i * 0.2;
        const topFlower = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
        topFlower.position.set(fx, 0.86, 0.055);
        const botFlower = new THREE.Mesh(flowerGeo, flowerMats[(i + 2) % flowerMats.length]);
        botFlower.position.set(fx, -0.86, 0.055);
        boardGroup.add(topFlower, botFlower);
      }
      for (let j = 0; j < 7; j++) {
        const fy = -0.66 + j * 0.22;
        const leftFlower = new THREE.Mesh(flowerGeo, flowerMats[(j + 1) % flowerMats.length]);
        leftFlower.position.set(-1.4, fy, 0.055);
        const rightFlower = new THREE.Mesh(flowerGeo, flowerMats[(j + 3) % flowerMats.length]);
        rightFlower.position.set(1.4, fy, 0.055);
        boardGroup.add(leftFlower, rightFlower);
      }

      // Black mourning ribbon across top-left corner
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.09, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x09090b })
      );
      ribbon.position.set(-1.05, 0.66, 0.065);
      ribbon.rotation.z = Math.PI / 4;
      boardGroup.add(ribbon);

      fxGroup.add(boardGroup);

      // Flickering memorial candles placed on the meeting table nearby
      const candleBodyMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.5 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const flames: THREE.Mesh[] = [];
      [-0.45, 0.45].forEach((cz) => {
        const candle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.05, 0.18, 10),
          candleBodyMat
        );
        // Place relative to fxGroup (world X=8.55, Z=0.5 -> table X=7.0 -> local z = 1.55)
        candle.position.set(cz, 0.9, 1.55);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 8), flameMat);
        flame.position.set(cz, 1.03, 1.55);
        fxGroup.add(candle, flame);
        flames.push(flame);
      });

      const warmSpot = new THREE.PointLight(0xfef08a, 2.1, 6.5);
      warmSpot.position.set(0, 2.2, 1.1);
      fxGroup.add(warmSpot);

      ctx.onUpdate((_, elapsed) => {
        flames.forEach((f, idx) => {
          const flick = 0.85 + Math.sin(elapsed * 13 + idx * 2.1) * 0.25;
          f.scale.set(1, flick, 1);
        });
        warmSpot.intensity = 1.85 + Math.sin(elapsed * 5.2) * 0.35;
      });

      return () => {
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 78. SEMUA LAYAR PC & LAPTOP BSOD BIRU/MERAH: "KARYAWAN.EXE CRASHED" (v6.0)
  // ============================================================================
  {
    id: 'layar_laptop_bsod_merah_kematian',
    title: 'Layar PC & Laptop BSOD Raksasa: "KARYAWAN.EXE CRASHED: KURANG CUTI TAHUNAN"',
    description:
      'Semua monitor PC kubikel dan laptop kerjamu mengalami crash Blue/Red Screen of Death raksasa bertuliskan: "KARYAWAN.EXE CRASHED: ERR KURANG CUTI TAHUNAN".',
    category: 'visual',
    apply: (ctx) => {
      const savedMonTex = saveTexture(ctx.textures['monitorScreenTex']);
      const savedLapTex = saveTexture(ctx.textures['playerLaptopTex']);
      const monitorKeys = ['monitor0', 'monitor1', 'monitor2', 'monitor3', 'playerLaptop'];
      const savedMats: SavedMaterialState[] = [];
      monitorKeys.forEach((k) => {
        savedMats.push(
          ...saveTreeMaterials(
            ctx.props[k],
            (m) => m instanceof THREE.MeshStandardMaterial && Boolean(m.emissiveMap)
          )
        );
      });

      savedMats.forEach((item) => {
        const std = item.mat as THREE.MeshStandardMaterial;
        std.emissive.setHex(0xffffff);
        std.emissiveIntensity = 1.25;
        std.needsUpdate = true;
      });

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(-0.6, 1.35, -0.4));

      const playerName = (ctx.config.playerName || 'KARYAWAN').trim().toUpperCase() || 'KARYAWAN';
      const monTex = ctx.textures['monitorScreenTex'];
      const lapTex = ctx.textures['playerLaptopTex'];

      const syncScreens = (redMode: boolean) => {
        if (monTex && monTex.image) {
          drawBsodCanvas(monTex.image as HTMLCanvasElement, redMode, playerName);
          monTex.needsUpdate = true;
        }
        if (lapTex && lapTex.image) {
          drawBsodCanvas(lapTex.image as HTMLCanvasElement, !redMode, playerName);
          lapTex.needsUpdate = true;
        }
      };
      syncScreens(false);

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      // Create giant floating BSOD crash holograms above every cubicle PC & player laptop
      const holoList: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
      monitorKeys.forEach((key, idx) => {
        const obj = ctx.props[key];
        if (!obj) return;
        const pos = new THREE.Vector3();
        obj.getWorldPosition(pos);

        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 300;
        drawBsodCanvas(c, idx % 2 === 1, playerName);
        const hTex = new THREE.CanvasTexture(c);
        hTex.colorSpace = THREE.SRGBColorSpace;

        const isPlayerLaptop = key === 'playerLaptop';
        const holo = new THREE.Mesh(
          new THREE.PlaneGeometry(isPlayerLaptop ? 1.55 : 1.18, isPlayerLaptop ? 0.9 : 0.68),
          new THREE.MeshBasicMaterial({ map: hTex, side: THREE.DoubleSide })
        );
        const baseY = pos.y + (isPlayerLaptop ? 0.92 : 0.66);
        holo.position.set(pos.x, baseY, pos.z);
        fxGroup.add(holo);
        holoList.push({ mesh: holo, baseY, phase: idx * 1.1 });
      });

      const bsodLight = new THREE.PointLight(0x2563eb, 2.2, 8.5);
      bsodLight.position.set(-0.5, 1.8, -0.5);
      fxGroup.add(bsodLight);

      let lastRedState = false;
      let glitchCooldown = 0;

      ctx.onUpdate((dt, elapsed) => {
        const redPhase = Math.floor(elapsed / 0.95) % 2 === 1;
        if (redPhase !== lastRedState) {
          lastRedState = redPhase;
          syncScreens(redPhase);
          bsodLight.color.setHex(redPhase ? 0xef4444 : 0x2563eb);
        }

        holoList.forEach((h) => {
          h.mesh.lookAt(ctx.camera.position);
          h.mesh.position.y = h.baseY + Math.sin(elapsed * 3.4 + h.phase) * 0.045;
          h.mesh.rotation.z += Math.sin(elapsed * 22 + h.phase) * 0.012;
        });

        glitchCooldown -= dt;
        const dist = Math.hypot(ctx.camera.position.x + 1.0, ctx.camera.position.z + 0.4);
        if (dist < 6.0 && glitchCooldown <= 0) {
          ctx.playSound('fail');
          glitchCooldown = 5.5;
        }
      });

      return () => {
        restoreTreeMaterials(savedMats);
        restoreTexture(savedMonTex);
        restoreTexture(savedLapTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 79. STANDEE HRD BERUBAH JADI 3 KEMBAR MENGELILINGI MEJA PEMAIN (v6.0)
  // ============================================================================
  {
    id: 'standee_hrd_berubah_jadi_tiga_kembar',
    title: 'Standee HRD Menggandakan Diri Menjadi 3 Kembar Mengelilingi Meja Kerjamu',
    description:
      'Standee maskot HRD membelah diri menjadi tiga sosok kembar yang mengepung membentuk lingkaran di sekeliling meja kerjamu sambil berputar perlahan menatapmu.',
    category: 'horror',
    apply: (ctx) => {
      const standee = ctx.props['hrdStandee'];
      const savedStandee = saveTransform(standee);
      const savedTex = saveTexture(ctx.textures['hrdStandeeTex']);

      const deskPos = getPropWorldPos(
        ctx,
        'playerDesk',
        new THREE.Vector3(2.0, 0, -2.2)
      );
      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(deskPos.x, 1.1, deskPos.z));

      // Draw eerie wide-eyed grin onto the shared HRD standee texture (restored cleanly on cleanup)
      const hrdTex = ctx.textures['hrdStandeeTex'];
      if (hrdTex && hrdTex.image) {
        const canvas = hrdTex.image as HTMLCanvasElement;
        const c = canvas.getContext('2d');
        if (c) {
          c.fillStyle = 'rgba(127, 29, 29, 0.25)';
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.fillStyle = '#ff0022';
          c.font = 'bold 26px sans-serif';
          c.textAlign = 'center';
          c.fillText('KAMI BERTIGA', canvas.width / 2, 34);
          c.fillText('MENGAWASIMU', canvas.width / 2, canvas.height - 18);
          hrdTex.needsUpdate = true;
        }
      }

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      // Build 2 dedicated clone standees with their own CanvasTexture (never sharing world's hrdStandeeTex)
      const makeCloneStandee = (): THREE.Group => {
        const g = new THREE.Group();
        const cloneCanvas = document.createElement('canvas');
        cloneCanvas.width = 256;
        cloneCanvas.height = 350;
        const cc = cloneCanvas.getContext('2d')!;
        if (hrdTex && hrdTex.image) {
          cc.drawImage(hrdTex.image as HTMLCanvasElement, 0, 0, 256, 350);
        } else {
          cc.fillStyle = '#1e293b';
          cc.fillRect(0, 0, 256, 350);
          cc.fillStyle = '#fca5a5';
          cc.font = 'bold 26px sans-serif';
          cc.textAlign = 'center';
          cc.fillText('HRD KEMBAR', 128, 175);
        }
        const ownTex = new THREE.CanvasTexture(cloneCanvas);
        ownTex.colorSpace = THREE.SRGBColorSpace;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, 1.75, 0.06),
          new THREE.MeshStandardMaterial({ map: ownTex, roughness: 0.45 })
        );
        board.position.y = 0.92;
        g.add(board);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.08, 0.4),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
        );
        base.position.y = 0.04;
        g.add(base);

        // Glowing red eyes on front face
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
        eyeL.position.set(-0.075, 1.36, 0.038);
        const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
        eyeR.position.set(0.075, 1.36, 0.038);
        g.add(eyeL, eyeR);

        return g;
      };

      const clone1 = makeCloneStandee();
      const clone2 = makeCloneStandee();
      fxGroup.add(clone1, clone2);

      // Glowing ritual circle ring on the floor around playerDesk
      const ritualRing = new THREE.Mesh(
        new THREE.RingGeometry(1.66, 1.78, 36),
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      ritualRing.rotation.x = -Math.PI / 2;
      ritualRing.position.set(deskPos.x, 0.016, deskPos.z);
      fxGroup.add(ritualRing);

      const eerieLight = new THREE.PointLight(0xf43f5e, 2.1, 6.5);
      eerieLight.position.set(deskPos.x, 2.2, deskPos.z);
      fxGroup.add(eerieLight);

      const trioSign = makeTextBannerMesh(
        ['👥 TRIO STANDEE HRD KEMBAR TIGA', '"SENYUM... JANGAN KABUR SEBELUM SUBUH!"'],
        {
          width: 1.95,
          height: 0.64,
          bgColor: '#260314',
          borderColor: '#f43f5e',
          textColor: '#fda4af',
          subTextColor: '#fde047',
          fontSize: 40,
        }
      );
      trioSign.position.set(deskPos.x, 2.38, deskPos.z);
      fxGroup.add(trioSign);

      const orbitRadius = 1.72;
      const members: Array<THREE.Object3D | undefined> = [standee, clone1, clone2];

      ctx.onUpdate((_, elapsed) => {
        const baseTheta = elapsed * 0.52;
        members.forEach((m, idx) => {
          if (!m) return;
          const angle = baseTheta + (idx * Math.PI * 2) / 3;
          const mx = deskPos.x + Math.cos(angle) * orbitRadius;
          const mz = deskPos.z + Math.sin(angle) * orbitRadius;
          const my = Math.abs(Math.sin(elapsed * 2.4 + idx * 1.1)) * 0.045;
          m.position.set(mx, my, mz);
          m.lookAt(deskPos.x, my, deskPos.z);
        });
        ritualRing.rotation.z = elapsed * 0.35;
        eerieLight.intensity = 1.75 + Math.sin(elapsed * 4.2) * 0.45;
        trioSign.lookAt(ctx.camera.position);
      });

      return () => {
        restoreTransforms([savedStandee]);
        restoreTexture(savedTex);
        disposeObjectTree(fxGroup);
      };
    },
  },

  // ============================================================================
  // 80. RUANG MEETING DISULAP JADI TENDA HAJATAN / KONDANGAN HIJAU-PUTIH (v6.0)
  // ============================================================================
  {
    id: 'tenda_hajatan_dan_kursi_plastik_meeting',
    title: 'Ruang Meeting Disulap Jadi Tenda Hajatan Hijau Putih, Kursi Plastik Merah & Kotak Amplop',
    description:
      'Ruang meeting tiba-tiba disulap menjadi tenda hajatan/kondangan dengan plafon rumbai hijau-putih, tumpukan kursi plastik merah, prasmanan, dan kotak amplop bertuliskan "MINIMAL Rp 100.000".',
    category: 'satire',
    apply: (ctx) => {
      const table = ctx.props['meetingTable'];
      const c4 = ctx.props['chair4'];
      const c5 = ctx.props['chair5'];
      const savedProps = [saveTransform(table), saveTransform(c4), saveTransform(c5)];

      if (c4) c4.visible = false;
      if (c5) c5.visible = false;

      ctx.setAnomalyFocusPoint?.(new THREE.Vector3(7.0, 1.35, 0.5));

      const container = getContainer(ctx);
      const fxGroup = new THREE.Group();
      container.add(fxGroup);

      const greenFabricMat = new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.72,
        side: THREE.DoubleSide,
      });
      const whiteFabricMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.65,
        side: THREE.DoubleSide,
      });
      const poleMetalMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.78,
        roughness: 0.25,
      });

      // 1. Metal tent poles at the 4 corners of the Meeting Room
      [
        [5.05, -1.95],
        [8.95, -1.95],
        [5.05, 2.95],
        [8.95, 2.95],
      ].forEach(([px, pz]) => {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 3.25, 10),
          poleMetalMat
        );
        pole.position.set(px, 1.625, pz);
        fxGroup.add(pole);
      });

      // 2. Alternating Emerald-Green & White pleated ceiling canopy panels
      const stripCount = 8;
      const zStart = -2.0;
      const zLen = 5.0;
      const stripWidth = zLen / stripCount;
      for (let i = 0; i < stripCount; i++) {
        const isGreen = i % 2 === 0;
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(4.0, 0.06, stripWidth - 0.02),
          isGreen ? greenFabricMat : whiteFabricMat
        );
        panel.position.set(7.0, 3.18 - (i % 2) * 0.04, zStart + stripWidth * (i + 0.5));
        fxGroup.add(panel);
      }

      // 3. Scalloped Green-White Tent Valance Drapes ("Rumbai Tenda Hajatan")
      for (let i = 0; i < 10; i++) {
        const isGreen = i % 2 === 0;
        const mat = isGreen ? greenFabricMat : whiteFabricMat;
        // West edge facing glass partition
        const swagW = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 8), mat);
        swagW.position.set(5.04, 2.86, -1.75 + i * 0.5);
        fxGroup.add(swagW);
        // East edge along whiteboard wall
        const swagE = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 8), mat);
        swagE.position.set(8.96, 2.86, -1.75 + i * 0.5);
        fxGroup.add(swagE);
      }
      for (let i = 0; i < 8; i++) {
        const isGreen = i % 2 === 0;
        const mat = isGreen ? greenFabricMat : whiteFabricMat;
        // North & South entrance borders
        const swagN = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 8), mat);
        swagN.position.set(5.25 + i * 0.5, 2.86, -1.96);
        const swagS = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 8), mat);
        swagS.position.set(5.25 + i * 0.5, 2.86, 2.96);
        fxGroup.add(swagN, swagS);
      }

      // 4. Festive Green & White Tablecloth Skirt over Meeting Table (7.0, 0, 0.5)
      const tableClothTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.06, 3.92),
        whiteFabricMat
      );
      tableClothTop.position.set(7.0, 0.81, 0.5);
      fxGroup.add(tableClothTop);

      const tableSkirt = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.72, 3.88),
        greenFabricMat
      );
      tableSkirt.position.set(7.0, 0.42, 0.5);
      fxGroup.add(tableSkirt);

      // 5. Kotak Amplop Kondangan ("KOTAK AMPLOP LEMBUR") + Envelopes on South end of table
      const boxGroup = new THREE.Group();
      boxGroup.position.set(7.0, 0.84, -0.75);

      const amplopBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.42, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 })
      );
      amplopBox.position.y = 0.21;
      boxGroup.add(amplopBox);

      const goldRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.045, 0.39),
        new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.7, roughness: 0.25 })
      );
      goldRim.position.y = 0.42;
      boxGroup.add(goldRim);

      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.015, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      slot.position.y = 0.445;
      boxGroup.add(slot);

      // White envelopes poking halfway into the slot
      const envMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      [-0.04, 0.05].forEach((ex, idx) => {
        const env = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.015), envMat);
        env.position.set(ex, 0.48, 0);
        env.rotation.z = idx === 0 ? 0.12 : -0.15;
        boxGroup.add(env);
      });

      const amplopSign = makeTextBannerMesh(
        ['✉️ KOTAK AMPLOP LEMBUR', 'MINIMAL Rp 100.000 (NO UTANG!)'],
        {
          width: 0.95,
          height: 0.4,
          bgColor: '#14532d',
          borderColor: '#facc15',
          textColor: '#fde047',
          subTextColor: '#ffffff',
          fontSize: 44,
        }
      );
      amplopSign.position.set(0, 0.72, 0);
      boxGroup.add(amplopSign);
      fxGroup.add(boxGroup);

      // 6. Stainless Prasmanan Catering Chafing Dishes on the table
      [0.45, 1.55].forEach((pz) => {
        const tray = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.16, 0.46),
          poleMetalMat
        );
        tray.position.set(7.0, 0.92, pz);
        const lid = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.08, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
        );
        lid.position.set(7.0, 1.03, pz);
        fxGroup.add(tray, lid);
      });

      // 7. Stacked Red Plastic Monoblock Chairs ("Tumpukan Kursi Plastik Merah")
      const stackSpots = [
        { x: 5.5, z: 2.35, rot: 0.25 },
        { x: 8.5, z: -1.45, rot: -0.35 },
      ];
      stackSpots.forEach((spot) => {
        for (let k = 0; k < 5; k++) {
          const rc = buildPlasticRedChairMesh();
          rc.position.set(spot.x, k * 0.135, spot.z);
          rc.rotation.y = spot.rot + (k % 2 === 0 ? 0.02 : -0.02);
          fxGroup.add(rc);
        }
      });

      // Single guest red plastic chairs arranged beside the table
      [
        { x: 5.75, z: -0.4, ry: Math.PI / 2 },
        { x: 5.75, z: 0.5, ry: Math.PI / 2 + 0.15 },
        { x: 5.75, z: 1.35, ry: Math.PI / 2 - 0.12 },
        { x: 8.35, z: 1.75, ry: -Math.PI / 2 },
      ].forEach((ch) => {
        const rc = buildPlasticRedChairMesh();
        rc.position.set(ch.x, 0, ch.z);
        rc.rotation.y = ch.ry;
        fxGroup.add(rc);
      });

      // 8. Festive Wedding/Kondangan Banner
      const tentBanner = makeTextBannerMesh(
        ['⛺ TENDA HAJATAN RUANG MEETING ⛺', 'RESEPSI LEMBUR ABADI — AMBIL RENDANG & ISI AMPLOP!'],
        {
          width: 2.55,
          height: 0.72,
          bgColor: '#064e3b',
          borderColor: '#fde047',
          textColor: '#fde047',
          subTextColor: '#ffffff',
          fontSize: 40,
        }
      );
      tentBanner.position.set(7.0, 2.38, -1.88);
      fxGroup.add(tentBanner);

      const tentLight = new THREE.PointLight(0xfef08a, 2.2, 8.0);
      tentLight.position.set(7.0, 2.55, 0.5);
      fxGroup.add(tentLight);

      ctx.onUpdate((_, elapsed) => {
        amplopSign.lookAt(ctx.camera.position);
        tentLight.intensity = 2.0 + Math.sin(elapsed * 3.8) * 0.25;
      });

      return () => {
        restoreTransforms(savedProps);
        disposeObjectTree(fxGroup);
      };
    },
  },
];

export const ANOMALIES: AnomalyDef[] = [...RAW_ANOMALIES, ...ANNEX_ANOMALIES, ...WEST_ANOMALIES, ...CAMPUS_ANOMALIES, ...GHOST_ANOMALIES].map((def) => ({
  ...def,
  apply: (ctx) => {
    const cleanup = def.apply(ctx);
    return () => {
      if (typeof cleanup === 'function') {
        cleanup();
      }
      disposeContainerChildren(ctx);
    };
  },
}));

/**
 * Picks a random anomaly, prioritizing anomalies not yet seen in `seenIds`.
 * Accepts an optional `rng` function (defaults to `Math.random`) for deterministic seeded challenges.
 */
export function getRandomAnomaly(
  seenIds: string[],
  rng: () => number = Math.random
): AnomalyDef {
  const unseen = ANOMALIES.filter((a) => !seenIds.includes(a.id));
  const pool = unseen.length > 0 ? unseen : ANOMALIES;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx];
}

/**
 * Helper to look up a specific anomaly by ID for the HRD Dossier (Kamus Anomali).
 */
export function getAnomalyById(id: string): AnomalyDef | undefined {
  return ANOMALIES.find((a) => a.id === id);
}

/**
 * Helper to group anomalies by category for the HRD Dossier UI.
 */
export function getAnomaliesByCategory(category: AnomalyCategory): AnomalyDef[] {
  return ANOMALIES.filter((a) => a.category === category);
}
