import * as THREE from 'three';
import type { UvCluePlan } from './uv-forensics';

export interface UvForensicsWorld {
  group: THREE.Group;
  setPlan(plan: UvCluePlan): void;
  update(uvIntensity: number, elapsed: number): void;
  dispose(): void;
}

interface PaletteScheme {
  trailPrimary: number;
  trailSecondary: number;
  plaqueGlowHex: string;
  plaqueSubHex: string;
  borderHex: string;
}

const WING_PALETTES: Record<UvCluePlan['wing'], PaletteScheme> = {
  office: {
    trailPrimary: 0x22d3ee,
    trailSecondary: 0xa3e635,
    plaqueGlowHex: '#67e8f9',
    plaqueSubHex: '#d9f99d',
    borderHex: '#22d3ee',
  },
  east: {
    trailPrimary: 0x38bdf8,
    trailSecondary: 0x22d3ee,
    plaqueGlowHex: '#7dd3fc',
    plaqueSubHex: '#a5f3fc',
    borderHex: '#38bdf8',
  },
  north: {
    trailPrimary: 0xe879f9,
    trailSecondary: 0x22d3ee,
    plaqueGlowHex: '#f5d0fe',
    plaqueSubHex: '#a5f3fc',
    borderHex: '#e879f9',
  },
  west: {
    trailPrimary: 0x34d399,
    trailSecondary: 0xfbbf24,
    plaqueGlowHex: '#6ee7b7',
    plaqueSubHex: '#fde68a',
    borderHex: '#34d399',
  },
};

function createFootprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';

    // Forefoot sole
    ctx.beginPath();
    ctx.ellipse(64, 92, 29, 54, -0.07, 0, Math.PI * 2);
    ctx.fill();

    // Heel print
    ctx.beginPath();
    ctx.ellipse(67, 198, 23, 29, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Fine fluorescent splatter droplets
    const specks: Array<[number, number, number]> = [
      [28, 62, 3.8],
      [98, 126, 3.4],
      [34, 178, 3.0],
      [94, 212, 4.2],
      [52, 32, 2.8],
    ];
    for (const [sx, sy, sr] of specks) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function createPlaqueTexture(
  plan: UvCluePlan,
  palette: PaletteScheme
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle dark translucent phosphor backdrop so bright neon ink stays crisp
    ctx.fillStyle = 'rgba(6, 12, 24, 0.78)';
    ctx.beginPath();
    ctx.roundRect(14, 14, canvas.width - 28, canvas.height - 28, 18);
    ctx.fill();

    // Glowing perimeter frame
    ctx.save();
    ctx.strokeStyle = palette.borderHex;
    ctx.lineWidth = 4;
    ctx.shadowColor = palette.borderHex;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(18, 18, canvas.width - 36, canvas.height - 36, 15);
    ctx.stroke();
    ctx.restore();

    // Header badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(36, 34, canvas.width - 72, 42);
    ctx.fillStyle = palette.borderHex;
    ctx.fillRect(36, 34, 8, 42);

    ctx.textAlign = 'left';
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = palette.plaqueSubHex;
    ctx.fillText(
      `UV FORENSIK // ${plan.roomLabel.toUpperCase()}`,
      56,
      62,
      canvas.width - 120
    );

    // Title
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = palette.borderHex;
    ctx.shadowBlur = 16;
    ctx.fillStyle = palette.plaqueGlowHex;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(plan.plaque.title, canvas.width / 2, 126, canvas.width - 72);
    ctx.restore();

    // Divider line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 146);
    ctx.lineTo(canvas.width - 64, 146);
    ctx.stroke();

    // Main message body (word-wrapped)
    ctx.save();
    ctx.font = 'bold 25px monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = palette.borderHex;
    ctx.shadowBlur = 10;
    const lines = wrapTextLines(ctx, plan.plaque.line, canvas.width - 84);
    const startY = lines.length <= 2 ? 198 : 186;
    const lineHeight = 36;
    lines.forEach((line, idx) => {
      ctx.fillText(line, canvas.width / 2, startY + idx * lineHeight, canvas.width - 80);
    });
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds and manages floor-specific glowing UV footprint trails and phosphor clues
 * that appear exclusively when the player's UV mode is active.
 */
export function createUvForensicsWorld(): UvForensicsWorld {
  const group = new THREE.Group();
  group.name = 'uvForensicsLayer';
  group.visible = false;

  let footGeo: THREE.PlaneGeometry | null = new THREE.PlaneGeometry(0.24, 0.4);
  let footTex: THREE.CanvasTexture | null = createFootprintTexture();

  const planGeometries: THREE.BufferGeometry[] = [];
  const planMaterials: THREE.Material[] = [];
  const planTextures: THREE.Texture[] = [];

  const animatedFootMaterials: Array<{
    mat: THREE.MeshBasicMaterial;
    maxOpacity: number;
    phase: number;
  }> = [];

  let plaqueMesh: THREE.Mesh | null = null;
  let plaqueMat: THREE.MeshBasicMaterial | null = null;
  let plaqueBaseY = 1.65;
  let lastIntensity = 0;

  const ensureSharedFootAssets = () => {
    if (!footGeo) footGeo = new THREE.PlaneGeometry(0.24, 0.4);
    if (!footTex) footTex = createFootprintTexture();
  };

  const clearPlanResources = () => {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    for (let i = 0; i < planTextures.length; i++) {
      planTextures[i].dispose();
    }
    for (let i = 0; i < planMaterials.length; i++) {
      planMaterials[i].dispose();
    }
    for (let i = 0; i < planGeometries.length; i++) {
      planGeometries[i].dispose();
    }
    planTextures.length = 0;
    planMaterials.length = 0;
    planGeometries.length = 0;
    animatedFootMaterials.length = 0;
    plaqueMesh = null;
    plaqueMat = null;
  };

  const applyIntensity = (uvIntensity: number, elapsed: number) => {
    const clamped = Number.isFinite(uvIntensity)
      ? Math.min(1, Math.max(0, uvIntensity))
      : 0;
    lastIntensity = clamped;

    if (clamped <= 0.02) {
      for (let i = 0; i < animatedFootMaterials.length; i++) {
        animatedFootMaterials[i].mat.opacity = 0;
      }
      if (plaqueMat) plaqueMat.opacity = 0;
      group.visible = false;
      return;
    }

    group.visible = true;

    for (let i = 0; i < animatedFootMaterials.length; i++) {
      const entry = animatedFootMaterials[i];
      const pulse = 0.84 + 0.16 * Math.sin(elapsed * 3.2 + entry.phase);
      entry.mat.opacity = Math.min(1, clamped * entry.maxOpacity * pulse);
    }

    if (plaqueMat) {
      const plaquePulse = 0.9 + 0.1 * Math.sin(elapsed * 2.6);
      plaqueMat.opacity = Math.min(1, clamped * 0.94 * plaquePulse);
    }

    if (plaqueMesh) {
      plaqueMesh.position.y = plaqueBaseY + Math.sin(elapsed * 1.85) * 0.024;
    }
  };

  const setPlan = (plan: UvCluePlan) => {
    clearPlanResources();
    ensureSharedFootAssets();

    const palette = WING_PALETTES[plan.wing] ?? WING_PALETTES.office;

    const footMatEven = new THREE.MeshBasicMaterial({
      color: palette.trailPrimary,
      map: footTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const footMatOdd = new THREE.MeshBasicMaterial({
      color: palette.trailSecondary,
      map: footTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });

    planMaterials.push(footMatEven, footMatOdd);
    animatedFootMaterials.push(
      { mat: footMatEven, maxOpacity: 0.9, phase: 0 },
      { mat: footMatOdd, maxOpacity: 0.84, phase: Math.PI * 0.65 }
    );

    const pts = plan.trailPoints;
    for (let i = 0; i < pts.length; i++) {
      const [wx, wz] = pts[i];
      const next = pts[Math.min(i + 1, pts.length - 1)];
      const prev = pts[Math.max(i - 1, 0)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      // After rotation.x = -PI/2 on PlaneGeometry, local -Z faces forward along the path.
      const yaw = dx * dx + dz * dz > 1e-6 ? Math.atan2(-dx, -dz) : 0;

      const stepHolder = new THREE.Group();
      stepHolder.position.set(wx, 0.018, wz);
      stepHolder.rotation.y = yaw;

      const isOdd = i % 2 === 1;
      const footMesh = new THREE.Mesh(footGeo!, isOdd ? footMatOdd : footMatEven);
      footMesh.rotation.x = -Math.PI / 2;
      footMesh.position.x = isOdd ? 0.11 : -0.11;
      if (isOdd) {
        footMesh.scale.x = -1;
      }

      stepHolder.add(footMesh);
      group.add(stepHolder);
    }

    // Phosphor clue plaque near the end/wall of the trail
    const plaqueTex = createPlaqueTexture(plan, palette);
    planTextures.push(plaqueTex);

    const plaqueGeo = new THREE.PlaneGeometry(1.78, 0.89);
    planGeometries.push(plaqueGeo);

    plaqueMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: plaqueTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    planMaterials.push(plaqueMat);

    plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueBaseY = plan.plaque.y;
    plaqueMesh.position.set(plan.plaque.x, plaqueBaseY, plan.plaque.z);
    plaqueMesh.rotation.y = plan.plaque.ry;
    group.add(plaqueMesh);

    applyIntensity(lastIntensity, 0);
  };

  const update = (uvIntensity: number, elapsed: number) => {
    applyIntensity(uvIntensity, elapsed);
  };

  const dispose = () => {
    clearPlanResources();
    if (footGeo) {
      footGeo.dispose();
      footGeo = null;
    }
    if (footTex) {
      footTex.dispose();
      footTex = null;
    }
    group.visible = false;
  };

  return {
    group,
    setPlan,
    update,
    dispose,
  };
}
