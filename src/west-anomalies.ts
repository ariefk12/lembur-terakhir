import * as THREE from 'three';
import type { AnomalyDef, OfficeContext } from './types';

function isUvActive(ctx: OfficeContext): boolean {
  const layer = ctx.props['uvSecretLayer'];
  if (layer) {
    let found = false;
    layer.traverse((obj) => {
      if (found) return;
      const mat = (obj as THREE.Mesh).material as THREE.Material | undefined;
      if (mat && !Array.isArray(mat) && mat.opacity > 0.12) {
        found = true;
      }
    });
    if (found) return true;
  }
  const checkLight = (obj: THREE.Object3D): boolean =>
    obj instanceof THREE.SpotLight && obj.intensity > 0.2 && obj.color.b > obj.color.r * 0.9;
  return ctx.scene.children.some(checkLight) || ctx.camera.children.some(checkLight);
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const renderable = obj as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (renderable.geometry) geometries.add(renderable.geometry);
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
  root.removeFromParent();
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void
): { canvas: HTMLCanvasElement; ctx2d: CanvasRenderingContext2D | null; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx2d = canvas.getContext('2d');
  if (ctx2d) draw(ctx2d, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx2d, texture };
}

function createSajadahTexture(variant: 'crimson' | 'emerald'): THREE.CanvasTexture {
  return makeCanvasTexture(256, 512, (c, w, h) => {
    c.fillStyle = variant === 'crimson' ? '#4c0519' : '#064e3b';
    c.fillRect(0, 0, w, h);

    c.strokeStyle = '#fbbf24';
    c.lineWidth = 10;
    c.strokeRect(16, 22, w - 32, h - 44);
    c.strokeStyle = '#fde68a';
    c.lineWidth = 3;
    c.strokeRect(28, 34, w - 56, h - 68);

    // Inverted/cursed mihrab arch motif
    c.strokeStyle = variant === 'crimson' ? '#fda4af' : '#6ee7b7';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(54, h - 72);
    c.lineTo(54, 170);
    c.quadraticCurveTo(w / 2, 58, w - 54, 170);
    c.lineTo(w - 54, h - 72);
    c.stroke();

    // Central geometric medallion
    c.fillStyle = 'rgba(251, 191, 36, 0.25)';
    c.beginPath();
    c.moveTo(w / 2, 200);
    c.lineTo(w / 2 + 42, 276);
    c.lineTo(w / 2, 352);
    c.lineTo(w / 2 - 42, 276);
    c.closePath();
    c.fill();
    c.stroke();
  }).texture;
}

function createHandprintTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255, 255, 255, 0.94)';
    c.beginPath();
    c.ellipse(128, 152, 42, 52, 0, 0, Math.PI * 2);
    c.fill();
    const fingers: Array<[number, number, number, number, number]> = [
      [78, 92, 11, 34, -0.25],
      [104, 68, 11, 40, -0.1],
      [130, 62, 11, 42, 0.02],
      [156, 74, 10, 36, 0.14],
      [178, 134, 12, 30, 0.65],
    ];
    for (const [fx, fy, rx, ry, rot] of fingers) {
      c.beginPath();
      c.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2);
      c.fill();
    }
  }).texture;
}

function createShoeprintTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 256, (c) => {
    c.clearRect(0, 0, 128, 256);
    c.fillStyle = 'rgba(255, 255, 255, 0.92)';
    c.beginPath();
    c.ellipse(64, 82, 30, 58, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(45, 160, 38, 52);
    // Sole treads
    c.clearRect(34, 66, 60, 6);
    c.clearRect(34, 96, 60, 6);
    c.clearRect(44, 182, 40, 5);
  }).texture;
}

function createPhotocopyFaceTexture(variant: number): THREE.CanvasTexture {
  return makeCanvasTexture(256, 340, (c, w, h) => {
    c.fillStyle = '#e5e7eb';
    c.fillRect(0, 0, w, h);

    // Xerox toner streaks
    for (let i = 0; i < 42; i++) {
      c.fillStyle = i % 3 === 0 ? 'rgba(15, 23, 42, 0.16)' : 'rgba(15, 23, 42, 0.07)';
      c.fillRect((i * 29) % w, 0, 2 + (i % 4), h);
    }

    // Pressed face silhouette
    c.fillStyle = '#111827';
    c.beginPath();
    c.ellipse(w / 2, 145, 62, 86, variant % 2 === 0 ? -0.06 : 0.06, 0, Math.PI * 2);
    c.fill();

    // Pale hollow eye sockets & stretched mouth
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.ellipse(w / 2 - 22, 126, 13, 18, 0, 0, Math.PI * 2);
    c.ellipse(w / 2 + 22, 126, 13, 18, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#09090b';
    c.beginPath();
    c.arc(w / 2 - 22, 127, 5, 0, Math.PI * 2);
    c.arc(w / 2 + 22, 127, 5, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.ellipse(w / 2, 184, 18, variant % 2 === 0 ? 30 : 22, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#0f172a';
    c.font = 'bold 20px monospace';
    c.textAlign = 'center';
    c.fillText(`SALINAN #0${13 + variant}`, w / 2, 286);
    c.font = 'bold 16px monospace';
    c.fillText('LEMBUR TAK SELESAI', w / 2, 312);
  }).texture;
}

interface SolidOpts {
  emissive?: number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

interface SignOpts {
  width: number;
  height: number;
  x: number;
  y: number;
  z: number;
  bg?: string;
  border?: string;
  fg?: string;
  subFg?: string;
  emissive?: number;
  emissiveIntensity?: number;
}

interface UvPanelOpts {
  width: number;
  height: number;
  x: number;
  y: number;
  z: number;
  colorHex?: number;
  fg?: string;
  baseOpacity?: number;
}

interface WestTools {
  group: THREE.Group;
  track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(resource: T): T;
  solid(
    geometry: THREE.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    opts?: SolidOpts
  ): THREE.Mesh;
  sign(lines: [string, string], opts: SignOpts): { mesh: THREE.Mesh; texture: THREE.CanvasTexture };
  uvPanel(
    lines: [string, string],
    opts: UvPanelOpts
  ): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial };
  pointLight(color: number, intensity: number, distance: number, x: number, y: number, z: number): THREE.PointLight;
  animate(callback: (dt: number, elapsed: number) => void): void;
}

function createWestEncounter(
  ctx: OfficeContext,
  id: string,
  focusPoint: THREE.Vector3,
  build: (tools: WestTools) => void
): () => void {
  const container = ctx.props['anomalyContainer'] ?? ctx.scene;
  const group = new THREE.Group();
  group.name = `westAnomaly_${id}`;
  container.add(group);

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const callbacks: Array<(dt: number, elapsed: number) => void> = [];
  let stopped = false;

  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(resource: T): T => {
    if ((resource as THREE.BufferGeometry).isBufferGeometry) geometries.add(resource as THREE.BufferGeometry);
    else if ((resource as THREE.Material).isMaterial) materials.add(resource as THREE.Material);
    else if ((resource as THREE.Texture).isTexture) textures.add(resource as THREE.Texture);
    return resource;
  };

  const solid = (
    geometry: THREE.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    opts: SolidOpts = {}
  ): THREE.Mesh => {
    geometries.add(geometry);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.08,
      ...(opts.emissive !== undefined
        ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 0.65 }
        : {}),
      ...(opts.transparent ? { transparent: true, opacity: opts.opacity ?? 0.85 } : {}),
      ...(opts.side !== undefined ? { side: opts.side } : {}),
    });
    materials.add(mat);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const sign = (lines: [string, string], opts: SignOpts) => {
    const bg = opts.bg ?? '#111827';
    const border = opts.border ?? '#ef4444';
    const fg = opts.fg ?? '#fca5a5';
    const subFg = opts.subFg ?? '#e2e8f0';
    const { texture } = makeCanvasTexture(768, 320, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = border;
      c.lineWidth = 10;
      c.strokeRect(12, 12, w - 24, h - 24);
      c.textAlign = 'center';
      c.fillStyle = fg;
      c.font = 'bold 58px monospace';
      c.fillText(lines[0], w / 2, 134, w - 56);
      c.fillStyle = subFg;
      c.font = 'bold 34px monospace';
      c.fillText(lines[1], w / 2, 226, w - 56);
    });
    textures.add(texture);
    const mat = track(
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.75,
        side: THREE.DoubleSide,
        emissive: opts.emissive ?? 0xffffff,
        emissiveMap: texture,
        emissiveIntensity: opts.emissiveIntensity ?? 0.38,
      })
    );
    const geo = track(new THREE.PlaneGeometry(opts.width, opts.height));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(opts.x, opts.y, opts.z);
    group.add(mesh);
    return { mesh, texture };
  };

  const uvPanel = (lines: [string, string], opts: UvPanelOpts) => {
    const colorHex = opts.colorHex ?? 0x22d3ee;
    const { texture } = makeCanvasTexture(768, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = opts.fg ?? '#ffffff';
      c.lineWidth = 7;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = opts.fg ?? '#ffffff';
      c.textAlign = 'center';
      c.font = 'bold 50px monospace';
      c.fillText(lines[0], w / 2, 110, w - 56);
      c.font = 'bold 30px monospace';
      c.fillText(lines[1], w / 2, 184, w - 56);
    });
    textures.add(texture);
    const material = track(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        map: texture,
        transparent: true,
        opacity: opts.baseOpacity ?? 0.16,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    const geo = track(new THREE.PlaneGeometry(opts.width, opts.height));
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(opts.x, opts.y, opts.z);
    group.add(mesh);
    return { mesh, material };
  };

  const pointLight = (
    color: number,
    intensity: number,
    distance: number,
    x: number,
    y: number,
    z: number
  ): THREE.PointLight => {
    const light = new THREE.PointLight(color, intensity, distance);
    light.position.set(x, y, z);
    group.add(light);
    return light;
  };

  build({
    group,
    track,
    solid,
    sign,
    uvPanel,
    pointLight,
    animate: (cb) => callbacks.push(cb),
  });

  callbacks.forEach((cb) => cb(0, 0));
  ctx.setAnomalyFocusPoint?.(focusPoint.clone());
  ctx.onUpdate((dt, elapsed) => {
    if (!stopped) {
      callbacks.forEach((cb) => cb(dt, elapsed));
    }
  });

  return () => {
    if (stopped) return;
    stopped = true;
    disposeObjectTree(group);
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    geometries.forEach((g) => g.dispose());
    textures.clear();
    materials.clear();
    geometries.clear();
  };
}

export const WEST_ANOMALIES: AnomalyDef[] = [
  // 1. Mushola: Two floating sajadah rotating opposite Qibla + countdown red LED Jam Iqomah
  {
    id: 'west_mushola_floating_sajadah',
    title: 'Sajadah Melayang & Jam Iqomah Menghitung Mundur',
    description:
      'Dua sajadah tenun di Mushola melayang 0,38 meter di atas lantai sambil berputar melawan arah kiblat, di bawah panel LED merah Jam Iqomah yang menghitung mundur (-00:13).',
    category: 'horror',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_mushola_floating_sajadah', new THREE.Vector3(-7.05, 1.15, -19.0), ({
        group,
        track,
        solid,
        pointLight,
        animate,
      }) => {
        const sajadahMats = [
          track(
            new THREE.MeshStandardMaterial({
              map: track(createSajadahTexture('crimson')),
              roughness: 0.85,
              emissive: 0x3f0814,
              emissiveIntensity: 0.4,
            })
          ),
          track(
            new THREE.MeshStandardMaterial({
              map: track(createSajadahTexture('emerald')),
              roughness: 0.85,
              emissive: 0x063d2c,
              emissiveIntensity: 0.38,
            })
          ),
        ];
        const rugGeo = track(new THREE.BoxGeometry(0.68, 0.024, 1.14));
        const fringeMat = track(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }));
        const fringeGeo = track(new THREE.BoxGeometry(0.64, 0.015, 0.06));

        const rugs: Array<{ pivot: THREE.Group; baseX: number; baseZ: number; phase: number }> = [];
        const spots: Array<[number, number]> = [
          [-7.18, -18.2],
          [-6.92, -19.75],
        ];
        spots.forEach(([sx, sz], idx) => {
          const pivot = new THREE.Group();
          pivot.position.set(sx, 0.38, sz);
          const matMesh = new THREE.Mesh(rugGeo, sajadahMats[idx]);
          const fringeF = new THREE.Mesh(fringeGeo, fringeMat);
          fringeF.position.z = 0.59;
          const fringeB = new THREE.Mesh(fringeGeo, fringeMat);
          fringeB.position.z = -0.59;
          pivot.add(matMesh, fringeF, fringeB);
          group.add(pivot);
          rugs.push({ pivot, baseX: sx, baseZ: sz, phase: idx * 1.4 });

          // Floor distorted Qibla ring pointing opposite direction (East-Southeast)
          const ring = solid(new THREE.RingGeometry(0.36, 0.44, 24), 0xef4444, sx, 0.022, sz, {
            emissive: 0xdc2626,
            emissiveIntensity: 0.85,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
          });
          ring.rotation.x = -Math.PI / 2;
        });

        // Overhead crimson Jam Iqomah digital casing
        const ledFrame = solid(new THREE.BoxGeometry(1.42, 0.48, 0.09), 0x18181b, -7.05, 2.08, -20.8, {
          roughness: 0.5,
          metalness: 0.45,
        });
        const ledCanvas = makeCanvasTexture(768, 256, () => {});
        track(ledCanvas.texture);
        const ledMat = track(
          new THREE.MeshBasicMaterial({
            map: ledCanvas.texture,
            side: THREE.DoubleSide,
          })
        );
        const ledFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.38)), ledMat);
        ledFace.position.set(-7.05, 2.08, -20.75);
        group.add(ledFace);

        const drawIqomah = (secsBack: number, blinkOn: boolean) => {
          const c = ledCanvas.ctx2d;
          if (!c) return;
          c.fillStyle = '#09090b';
          c.fillRect(0, 0, 768, 256);
          c.strokeStyle = '#991b1b';
          c.lineWidth = 8;
          c.strokeRect(8, 8, 752, 240);
          c.textAlign = 'center';
          c.fillStyle = '#fca5a5';
          c.font = 'bold 34px monospace';
          c.fillText('IQOMAH DARURAT · ARAH BERBALIK', 384, 64);

          const total = 13 + (secsBack % 47);
          const mm = String(Math.floor(total / 60)).padStart(2, '0');
          const ss = String(total % 60).padStart(2, '0');
          const colon = blinkOn ? ':' : ' ';
          c.fillStyle = '#ff2222';
          c.font = 'bold 118px monospace';
          c.fillText(`-${mm}${colon}${ss}`, 384, 188);

          c.fillStyle = '#f87171';
          c.font = 'bold 24px monospace';
          c.fillText('LEMBUR TIDAK MENGENAL SUBUH', 384, 232);
          ledCanvas.texture.needsUpdate = true;
        };

        let lastStep = -1;
        let soundCooldown = 0;
        const glow = pointLight(0xef4444, 1.35, 5.8, -7.05, 1.45, -19.2);

        animate((dt, elapsed) => {
          rugs.forEach(({ pivot, phase }, idx) => {
            pivot.position.y = 0.38 + Math.sin(elapsed * 2.1 + phase) * 0.045;
            // Rotate slowly opposite Qibla (counter-clockwise drift around +PI/2 East)
            pivot.rotation.y = Math.PI * 0.55 - elapsed * (idx === 0 ? 0.55 : -0.48);
            pivot.rotation.x = Math.sin(elapsed * 1.7 + phase) * 0.06;
            pivot.rotation.z = Math.cos(elapsed * 1.4 + phase) * 0.05;
          });

          const step = Math.floor(elapsed * 2);
          if (step !== lastStep) {
            lastStep = step;
            drawIqomah(Math.floor(elapsed), step % 2 === 0);
          }
          ledFrame.position.y = 2.08 + Math.sin(elapsed * 1.6) * 0.025;
          ledFace.position.y = ledFrame.position.y;
          glow.intensity = 1.2 + Math.sin(elapsed * 4.5) * 0.35;

          soundCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x + 7.05, ctx.camera.position.z + 19.0);
          if (dist < 4.5 && soundCooldown <= 0) {
            ctx.playSound('weird_hum');
            soundCooldown = 6.5;
          }
        });
      }),
  },

  // 2. Mushola: Tall shrouded silhouette inside western mihrab arch whose glowing eyes track/twitch toward camera
  {
    id: 'west_mushola_mihrab_watcher',
    title: 'Penunggu Berjubah di Relung Mihrab Barat',
    description:
      'Sosok jangkung berselimut kain gelap berdiri diam di dalam relung mihrab barat Mushola; sepasang mata menyalanya berkedut mengikuti arah gerakanmu.',
    category: 'horror',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_mushola_mihrab_watcher', new THREE.Vector3(-8.75, 1.48, -19.4), ({
        group,
        track,
        solid,
        uvPanel,
        pointLight,
        animate,
      }) => {
        // Dark mihrab shadow niche frame strictly inside x >= -9.45 (away from wall)
        solid(new THREE.BoxGeometry(0.14, 2.38, 1.38), 0x1e1410, -9.28, 1.19, -19.4, { roughness: 0.92 });
        const archTop = solid(new THREE.TorusGeometry(0.64, 0.09, 8, 20, Math.PI), 0x2b1d16, -9.2, 2.35, -19.4);
        archTop.rotation.y = Math.PI / 2;

        // Tall shrouded watcher at (-8.88, 0, -19.4)
        const figure = new THREE.Group();
        figure.position.set(-8.88, 0, -19.4);
        group.add(figure);

        const shroudMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x17181f,
            roughness: 0.96,
            emissive: 0x0b0f19,
            emissiveIntensity: 0.35,
          })
        );
        const robe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.38, 1.72, 14)), shroudMat);
        robe.position.y = 0.86;
        const drape = new THREE.Mesh(track(new THREE.ConeGeometry(0.36, 1.05, 12, 1, true)), shroudMat);
        drape.position.y = 1.35;
        figure.add(robe, drape);

        // Head pivot tracking camera
        const headPivot = new THREE.Group();
        headPivot.position.set(0, 1.88, 0);
        figure.add(headPivot);

        const hood = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 14, 12)), shroudMat);
        hood.scale.set(0.92, 1.22, 0.98);
        const hollowMat = track(new THREE.MeshBasicMaterial({ color: 0x030305 }));
        const faceVoid = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 10, 10)), hollowMat);
        faceVoid.position.set(0, -0.02, 0.11);

        const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        const irisMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        const eyeGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
        const irisGeo = track(new THREE.SphereGeometry(0.015, 8, 8));
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
        eyeL.position.set(-0.062, 0.02, 0.225);
        const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
        eyeR.position.set(0.062, 0.02, 0.225);
        const irisL = new THREE.Mesh(irisGeo, irisMat);
        irisL.position.set(-0.062, 0.02, 0.248);
        const irisR = new THREE.Mesh(irisGeo, irisMat);
        irisR.position.set(0.062, 0.02, 0.248);
        headPivot.add(hood, faceVoid, eyeL, eyeR, irisL, irisR);

        const uvClue = uvPanel(['JANGAN MENOLEH KE MIHRAB', 'DIA IKUT BERDIRI DI BELAKANGMU'], {
          width: 1.35,
          height: 0.42,
          x: -7.95,
          y: 0.024,
          z: -19.4,
          colorHex: 0x22d3ee,
        });
        uvClue.mesh.rotation.order = 'YXZ';
        uvClue.mesh.rotation.x = -Math.PI / 2;
        uvClue.mesh.rotation.y = Math.PI / 2;

        const coldGlow = pointLight(0x93c5fd, 0.9, 4.4, -8.3, 1.75, -19.4);
        let heartbeatCooldown = 0;

        animate((dt, elapsed) => {
          figure.position.y = Math.sin(elapsed * 1.4) * 0.035;
          headPivot.lookAt(ctx.camera.position.x, 1.88 + figure.position.y, ctx.camera.position.z);

          // Unsettling mechanical neck twitch
          const twitchBurst = Math.sin(elapsed * 23) * Math.cos(elapsed * 7.3) > 0.86;
          headPivot.rotation.z = twitchBurst ? Math.sin(elapsed * 65) * 0.34 : Math.sin(elapsed * 1.9) * 0.06;

          const eyePulse = 0.85 + Math.sin(elapsed * 6.0) * 0.2;
          eyeL.scale.setScalar(eyePulse);
          eyeR.scale.setScalar(eyePulse);
          coldGlow.intensity = 0.75 + Math.sin(elapsed * 3.1) * 0.2;
          uvClue.material.opacity = isUvActive(ctx) ? 0.94 : 0.12;

          heartbeatCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x + 8.88, ctx.camera.position.z + 19.4);
          if (dist < 4.2 && heartbeatCooldown <= 0) {
            ctx.playSound('heartbeat');
            heartbeatCooldown = 5.2;
          }
        });
      }),
  },

  // 3. Clinic: Spectral dark nursing chair rocks fast + floating stethoscope/IV bag beside pulsing privacy curtain
  {
    id: 'west_clinic_rocking_chair',
    title: 'Kursi Laktasi Mengayun Liar & Stetoskop Melayang',
    description:
      'Kursi perawat berwarna gelap di Klinik berayun cepat tanpa penumpang sementara stetoskop dan kantong infus melayang di samping siluet tirai yang berdenyut seperti bernapas.',
    category: 'visual',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_clinic_rocking_chair', new THREE.Vector3(-2.25, 1.12, -18.85), ({
        group,
        track,
        solid,
        sign,
        pointLight,
        animate,
      }) => {
        // Spectral dark nursing rocking chair at (-2.25, 0, -18.85)
        const chairPivot = new THREE.Group();
        chairPivot.position.set(-2.25, 0.18, -18.85);
        group.add(chairPivot);

        const darkWood = track(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 }));
        const cushionMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x27272a,
            roughness: 0.92,
            emissive: 0x18181b,
            emissiveIntensity: 0.28,
          })
        );
        const runnerGeo = track(new THREE.BoxGeometry(0.06, 0.05, 0.86));
        const seatGeo = track(new THREE.BoxGeometry(0.56, 0.09, 0.54));
        const backGeo = track(new THREE.BoxGeometry(0.56, 0.72, 0.08));
        const armGeo = track(new THREE.BoxGeometry(0.07, 0.06, 0.5));
        const postGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8));

        for (const sx of [-0.26, 0.26]) {
          const runner = new THREE.Mesh(runnerGeo, darkWood);
          runner.position.set(sx, -0.05, 0);
          const legF = new THREE.Mesh(postGeo, darkWood);
          legF.position.set(sx, 0.14, 0.2);
          const legB = new THREE.Mesh(postGeo, darkWood);
          legB.position.set(sx, 0.14, -0.2);
          const armPost = new THREE.Mesh(postGeo, darkWood);
          armPost.position.set(sx, 0.44, 0.14);
          const arm = new THREE.Mesh(armGeo, darkWood);
          arm.position.set(sx, 0.61, 0.02);
          chairPivot.add(runner, legF, legB, armPost, arm);
        }
        const seat = new THREE.Mesh(seatGeo, cushionMat);
        seat.position.set(0, 0.35, 0);
        const backrest = new THREE.Mesh(backGeo, cushionMat);
        backrest.position.set(0, 0.72, -0.24);
        backrest.rotation.x = -0.14;
        chairPivot.add(seat, backrest);

        // Floating stethoscope + IV stand/bag at (-1.38, ..., -18.75)
        const ivGroup = new THREE.Group();
        ivGroup.position.set(-1.38, 0.32, -19.1);
        group.add(ivGroup);
        const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.25 }));
        const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.022, 1.55, 8)), chromeMat);
        pole.position.y = 0.78;
        const hook = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.025, 0.025)), chromeMat);
        hook.position.set(0, 1.56, 0);
        const ivBag = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 0.24, 0.05)),
          track(
            new THREE.MeshStandardMaterial({
              color: 0x4c0519,
              emissive: 0x9f1239,
              emissiveIntensity: 0.65,
              transparent: true,
              opacity: 0.88,
            })
          )
        );
        ivBag.position.set(0.11, 1.38, 0);
        ivGroup.add(pole, hook, ivBag);

        const stethGroup = new THREE.Group();
        stethGroup.position.set(-1.52, 1.24, -18.5);
        group.add(stethGroup);
        const tube = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.16, 0.015, 8, 22, Math.PI * 1.45)),
          track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }))
        );
        const bell = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.048, 0.024, 14)), chromeMat);
        bell.position.set(0.16, -0.06, 0);
        bell.rotation.x = Math.PI / 2;
        stethGroup.add(tube, bell);

        // Pulsing privacy curtain silhouette at (-3.35, 0, -19.0)
        solid(new THREE.BoxGeometry(0.06, 2.25, 1.85), 0x94a3b8, -3.35, 1.15, -19.0, {
          transparent: true,
          opacity: 0.58,
          emissive: 0x1e293b,
          emissiveIntensity: 0.35,
        });
        const shadowBehind = solid(new THREE.CylinderGeometry(0.16, 0.24, 1.72, 10), 0x020617, -3.52, 0.88, -19.0, {
          transparent: true,
          opacity: 0.82,
        });
        const curtainSilhouette = shadowBehind;

        sign(['RUANG LAKTASI · TERKUNCI', 'ADA YANG MENENANGKAN BAYI TAK KASAT'], {
          width: 1.2,
          height: 0.36,
          x: -2.25,
          y: 2.02,
          z: -19.45,
          bg: '#0f172a',
          border: '#38bdf8',
          fg: '#7dd3fc',
        });

        const eerieSpot = pointLight(0x38bdf8, 0.9, 5.2, -2.25, 2.1, -18.85);

        animate((_dt, elapsed) => {
          // Unnaturally fast rocking chair bursts
          const surge = 1 + Math.max(0, Math.sin(elapsed * 1.7)) * 0.35;
          chairPivot.rotation.x = Math.sin(elapsed * 8.4) * 0.22 * surge;

          ivGroup.position.y = 0.34 + Math.sin(elapsed * 2.2) * 0.08;
          ivGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.35;

          stethGroup.position.y = 1.25 + Math.cos(elapsed * 2.6) * 0.09;
          stethGroup.rotation.y = elapsed * 1.3;
          stethGroup.rotation.z = Math.sin(elapsed * 3.1) * 0.2;

          const breath = 1 + Math.sin(elapsed * 2.3) * 0.16;
          curtainSilhouette.scale.set(breath, 1 + Math.sin(elapsed * 2.3) * 0.04, breath);
          eerieSpot.intensity = 0.85 + Math.sin(elapsed * 5.4) * 0.22;
        });
      }),
  },

  // 4. Clinic: Exam gurney with flickering emerald lamp + UV-reactive blood-cyan handprints & clinical chart
  {
    id: 'west_clinic_uv_gurney',
    title: 'Ranjang Klinik #13: Jejak UV "PASIEN #13: LEMBUR ABADI"',
    description:
      'Ranjang pemeriksaan klinik berkedip di bawah lampu bedah hijau pucat. Sorot dengan Senter UV [U] untuk menyingkap cap tangan cyan-darah dan rekam medis "PASIEN #13: LEMBUR ABADI".',
    category: 'horror',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_clinic_uv_gurney', new THREE.Vector3(-2.15, 1.18, -20.4), ({
        group,
        track,
        solid,
        uvPanel,
        pointLight,
        animate,
      }) => {
        // Exam gurney at (-2.15, 0, -20.4) oriented cleanly along X
        solid(new THREE.BoxGeometry(1.92, 0.14, 0.86), 0xe2e8f0, -2.15, 0.72, -20.4, { roughness: 0.6 });
        solid(new THREE.BoxGeometry(1.86, 0.08, 0.82), 0x475569, -2.15, 0.61, -20.4, { metalness: 0.65, roughness: 0.35 });
        solid(new THREE.BoxGeometry(0.42, 0.1, 0.62), 0xf8fafc, -2.85, 0.84, -20.4);
        for (const lx of [-2.95, -1.35]) {
          for (const lz of [-20.74, -20.06]) {
            solid(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 8), 0x94a3b8, lx, 0.29, lz, { metalness: 0.7 });
          }
        }

        // Overhead flickering emerald surgical lamp
        solid(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 8), 0x64748b, -2.15, 2.92, -20.4, { metalness: 0.7 });
        const lampHead = solid(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 16), 0x10b981, -2.15, 2.42, -20.4, {
          emissive: 0x059669,
          emissiveIntensity: 1.1,
        });
        const emeraldLight = pointLight(0x10b981, 1.9, 6.2, -2.15, 2.25, -20.4);

        // UV-reactive blood-cyan handprints across sheet & surrounding floor
        const handTex = track(createHandprintTexture());
        const handGeo = track(new THREE.PlaneGeometry(0.28, 0.3));
        const handMats: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];
        const handCoords: Array<[number, number, number, number, number]> = [
          [-2.52, 0.805, -20.46, 0.2, 0x22d3ee],
          [-2.08, 0.805, -20.22, -0.35, 0x38bdf8],
          [-1.66, 0.805, -20.52, 0.52, 0xf43f5e],
          [-1.42, 0.805, -20.28, -0.18, 0x22d3ee],
          [-2.32, 0.022, -19.65, 0.12, 0x22d3ee],
          [-1.84, 0.022, -19.72, -0.45, 0xf43f5e],
        ];
        handCoords.forEach(([hx, hy, hz, rotZ, col], idx) => {
          const mat = track(
            new THREE.MeshBasicMaterial({
              color: col,
              map: handTex,
              transparent: true,
              opacity: 0.18,
              depthWrite: false,
              fog: false,
              side: THREE.DoubleSide,
              polygonOffset: true,
              polygonOffsetFactor: -2,
            })
          );
          const m = new THREE.Mesh(handGeo, mat);
          m.position.set(hx, hy, hz);
          m.rotation.x = -Math.PI / 2;
          m.rotation.z = rotZ;
          group.add(m);
          handMats.push({ mat, phase: idx * 0.7 });
        });

        // Floating UV Clinical Chart ("PASIEN #13: LEMBUR ABADI")
        const uvChart = uvPanel(['PASIEN #13: LEMBUR ABADI', 'DIAGNOSIS: MENOLAK PULANG · NADI 0 BPM'], {
          width: 1.48,
          height: 0.48,
          x: -2.15,
          y: 1.38,
          z: -20.4,
          colorHex: 0x22d3ee,
          baseOpacity: 0.22,
        });
        const uvFootNote = uvPanel(['TEKAN [U] SENTER UV UNTUK BUKTI FORENSIK', 'DARAH CYAN TERTINGGAL DI SPREI'], {
          width: 1.38,
          height: 0.36,
          x: -2.15,
          y: 0.024,
          z: -19.55,
          colorHex: 0x06b6d4,
          baseOpacity: 0.15,
        });
        uvFootNote.mesh.rotation.x = -Math.PI / 2;

        const uvAccentLight = pointLight(0x22d3ee, 0.0, 4.5, -2.15, 1.45, -20.2);

        animate((_dt, elapsed) => {
          // Harsh surgical emerald flicker
          const flick = Math.sin(elapsed * 29) * Math.sin(elapsed * 11.3) > 0.35 ? 0.32 : 1.95;
          emeraldLight.intensity = flick;
          (lampHead.material as THREE.MeshStandardMaterial).emissiveIntensity = flick > 1 ? 1.25 : 0.2;

          const uv = isUvActive(ctx);
          handMats.forEach(({ mat, phase }) => {
            mat.opacity = uv ? 0.88 + Math.sin(elapsed * 4.5 + phase) * 0.1 : 0.16;
          });
          uvChart.material.opacity = uv ? 0.96 : 0.22;
          uvChart.mesh.position.y = 1.38 + Math.sin(elapsed * 1.9) * 0.04;
          uvFootNote.material.opacity = uv ? 0.94 : 0.14;
          uvAccentLight.intensity = uv ? 1.55 : 0;
        });
      }),
  },

  // 5. Studio: Crimson glowing ring-light + "LIVE · 13.000 HANTU" sign + phantom viewer shadow behind broadcast chair
  {
    id: 'west_studio_cursed_live',
    title: 'Siaran Terkutuk: Ring-Light Merah & "LIVE · 13.000 HANTU"',
    description:
      'Ring-light studio menyala merah menyala menyoroti tanda "LIVE · 13.000 HANTU", sementara sesosok bayangan penonton gaib berdiri menjulang tepat di belakang kursi siaran.',
    category: 'visual',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_studio_cursed_live', new THREE.Vector3(2.65, 1.42, -19.4), ({
        group,
        track,
        solid,
        sign,
        pointLight,
        animate,
      }) => {
        // Tripod + Crimson Ring-Light at (2.65, 0, -18.2) facing North (-Z)
        solid(new THREE.CylinderGeometry(0.025, 0.03, 1.35, 8), 0x18181b, 2.65, 0.68, -18.2, { metalness: 0.6 });
        for (let i = 0; i < 3; i++) {
          const ang = (i * Math.PI * 2) / 3;
          const leg = solid(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6), 0x334155, 2.65 + Math.cos(ang) * 0.2, 0.25, -18.2 + Math.sin(ang) * 0.2);
          leg.rotation.z = Math.cos(ang) * 0.55;
          leg.rotation.x = -Math.sin(ang) * 0.55;
        }
        const ringLightMesh = solid(new THREE.TorusGeometry(0.32, 0.042, 12, 32), 0xff1e38, 2.65, 1.62, -18.2, {
          emissive: 0xef4444,
          emissiveIntensity: 1.5,
        });
        // Smartphone screen inside ring-light
        solid(new THREE.BoxGeometry(0.11, 0.2, 0.02), 0x09090b, 2.65, 1.62, -18.2);
        const crimsonLight = pointLight(0xef4444, 2.1, 6.5, 2.65, 1.62, -18.55);

        // Broadcast chair at (2.65, 0, -19.45)
        solid(new THREE.BoxGeometry(0.54, 0.09, 0.52), 0x1e293b, 2.65, 0.48, -19.45);
        solid(new THREE.BoxGeometry(0.52, 0.66, 0.08), 0x1e293b, 2.65, 0.84, -19.7);
        solid(new THREE.CylinderGeometry(0.04, 0.22, 0.45, 8), 0x475569, 2.65, 0.24, -19.45);

        // Tall Phantom Viewer Shadow looming behind broadcast chair at (2.65, 0, -20.25)
        const phantom = new THREE.Group();
        phantom.position.set(2.65, 0, -20.25);
        group.add(phantom);
        const voidMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x05050a,
            roughness: 0.95,
            emissive: 0x3b0764,
            emissiveIntensity: 0.42,
            transparent: true,
            opacity: 0.92,
          })
        );
        const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.34, 1.68, 12)), voidMat);
        body.position.y = 0.84;
        const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 12, 10)), voidMat);
        head.scale.set(0.9, 1.25, 0.9);
        head.position.y = 1.88;
        const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0xfef2f2 }));
        const eyeGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
        eyeL.position.set(-0.06, 1.9, 0.165);
        const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
        eyeR.position.set(0.06, 1.9, 0.165);
        phantom.add(body, head, eyeL, eyeR);

        // "LIVE · 13.000 HANTU" overhead sign
        const liveSign = sign(['● LIVE · 13.000 HANTU', 'KONTEN LEMBUR SAMPAI SUBUH'], {
          width: 1.54,
          height: 0.44,
          x: 2.65,
          y: 2.34,
          z: -20.6,
          bg: '#1c050a',
          border: '#ef4444',
          fg: '#ff4d6d',
          subFg: '#fecdd3',
          emissiveIntensity: 0.65,
        });

        animate((_dt, elapsed) => {
          const pulse = 1.55 + Math.sin(elapsed * 5.2) * 0.45;
          crimsonLight.intensity = pulse;
          (ringLightMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.25 + Math.sin(elapsed * 5.2) * 0.4;
          phantom.position.x = 2.65 + Math.sin(elapsed * 1.35) * 0.18;
          phantom.rotation.z = Math.sin(elapsed * 1.35) * 0.07;
          liveSign.mesh.position.y = 2.34 + Math.sin(elapsed * 2.1) * 0.03;
        });
      }),
  },

  // 6. Studio: Ring of extra wooden chairs encircling hovering trembling condenser mics + spiking red mixer VU meters
  {
    id: 'west_studio_mic_swarm',
    title: 'Ritual Kursi Kayu & Kawanan Mikrofon Gemetar',
    description:
      'Lingkaran kursi kayu ekstra mengepung kawanan mikrofon kondensor yang melayang gemetar di tengah studio, sementara meteran VU mixer melonjak merah maksimal dalam kesunyian.',
    category: 'satire',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_studio_mic_swarm', new THREE.Vector3(2.65, 1.25, -19.3), ({
        group,
        track,
        solid,
        sign,
        pointLight,
        animate,
      }) => {
        const cx = 2.65;
        const cz = -19.3;
        const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }));
        const seatGeo = track(new THREE.BoxGeometry(0.42, 0.05, 0.42));
        const backGeo = track(new THREE.BoxGeometry(0.42, 0.48, 0.05));
        const legGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6));

        const chairs: Array<{ tilt: THREE.Group; phase: number }> = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI * 2) / 6;
          const pivot = new THREE.Group();
          pivot.position.set(cx + Math.cos(ang) * 1.28, 0, cz + Math.sin(ang) * 1.28);
          pivot.lookAt(cx, 0, cz);
          const tilt = new THREE.Group();
          pivot.add(tilt);

          const seat = new THREE.Mesh(seatGeo, woodMat);
          seat.position.y = 0.44;
          const back = new THREE.Mesh(backGeo, woodMat);
          back.position.set(0, 0.7, -0.19);
          tilt.add(seat, back);
          for (const lx of [-0.17, 0.17]) {
            for (const lz of [-0.17, 0.17]) {
              const leg = new THREE.Mesh(legGeo, woodMat);
              leg.position.set(lx, 0.22, lz);
              tilt.add(leg);
            }
          }
          group.add(pivot);
          chairs.push({ tilt, phase: i * 0.9 });
        }

        // Hovering trembling condenser microphones inside circle
        const micBodyGeo = track(new THREE.CylinderGeometry(0.042, 0.036, 0.19, 10));
        const micMeshGeo = track(new THREE.SphereGeometry(0.048, 10, 8));
        const shockGeo = track(new THREE.TorusGeometry(0.072, 0.008, 6, 16));
        const micMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 }));
        const grillMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 }));
        const popMat = track(new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.75 }));

        const mics: Array<{ root: THREE.Group; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
        for (let i = 0; i < 5; i++) {
          const ang = (i * Math.PI * 2) / 5;
          const bx = cx + Math.cos(ang) * 0.56;
          const bz = cz + Math.sin(ang) * 0.56;
          const by = 1.28 + (i % 2) * 0.22;
          const mRoot = new THREE.Group();
          mRoot.position.set(bx, by, bz);

          const body = new THREE.Mesh(micBodyGeo, micMat);
          const head = new THREE.Mesh(micMeshGeo, grillMat);
          head.position.y = 0.12;
          const shock = new THREE.Mesh(shockGeo, popMat);
          shock.rotation.x = Math.PI / 2;
          mRoot.add(body, head, shock);
          group.add(mRoot);
          mics.push({ root: mRoot, baseX: bx, baseY: by, baseZ: bz, phase: i * 1.3 });
        }

        // Central Mixer VU Meter Bars spiking red in total silence
        solid(new THREE.BoxGeometry(0.76, 0.12, 0.44), 0x0f172a, cx, 0.88, cz, { roughness: 0.45, metalness: 0.4 });
        const vuBars: Array<{ mesh: THREE.Mesh; phase: number }> = [];
        for (let b = 0; b < 8; b++) {
          const col = b >= 5 ? 0xef4444 : b >= 3 ? 0xf59e0b : 0x22c55e;
          const bar = solid(new THREE.BoxGeometry(0.055, 0.36, 0.045), col, cx - 0.28 + b * 0.08, 1.12, cz, {
            emissive: col,
            emissiveIntensity: 1.15,
          });
          vuBars.push({ mesh: bar, phase: b * 0.65 });
        }

        sign(['PODCAST SUNYI · +12dB OVERLOAD', 'ENAM KURSI TANPA SATU PUN SUARA'], {
          width: 1.28,
          height: 0.36,
          x: cx,
          y: 1.88,
          z: cz,
          bg: '#09090b',
          border: '#f59e0b',
          fg: '#fbbf24',
        });
        pointLight(0xf97316, 1.15, 5.2, cx, 1.45, cz);

        let clickCooldown = 0;
        animate((dt, elapsed) => {
          chairs.forEach(({ tilt, phase }) => {
            tilt.rotation.x = Math.sin(elapsed * 3.1 + phase) * 0.07;
          });
          mics.forEach(({ root, baseX, baseY, baseZ, phase }) => {
            root.position.set(
              baseX + Math.sin(elapsed * 34 + phase) * 0.018,
              baseY + Math.sin(elapsed * 2.8 + phase) * 0.06,
              baseZ + Math.cos(elapsed * 31 + phase) * 0.018
            );
            root.lookAt(ctx.camera.position);
          });
          vuBars.forEach(({ mesh, phase }) => {
            const spike = 0.55 + Math.abs(Math.sin(elapsed * 14 + phase)) * 1.1;
            mesh.scale.y = spike;
            mesh.position.y = 0.96 + spike * 0.18;
          });

          clickCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x - cx, ctx.camera.position.z - cz);
          if (dist < 4.5 && clickCooldown <= 0) {
            ctx.playSound('click');
            clickCooldown = 6.0;
          }
        });
      }),
  },

  // 7. Storage: Towering unnatural monolith column of glowing REVISI ABADI paper cartons floating & vibrating
  {
    id: 'west_storage_paper_monolith',
    title: 'Monolit Kardus Kertas "REVISI ABADI" Melayang',
    description:
      'Kolom menara tak wajar dari tumpukan kardus kertas bertuliskan "REVISI ABADI" melayang dan bergetar kencang di lorong tengah Gudang ATK.',
    category: 'satire',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_storage_paper_monolith', new THREE.Vector3(7.35, 1.52, -19.3), ({
        group,
        track,
        solid,
        pointLight,
        animate,
      }) => {
        const cx = 7.35;
        const cz = -19.3;

        const { texture: boxLabelTex } = makeCanvasTexture(512, 256, (c, w, h) => {
          c.fillStyle = '#d6c3a5';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#991b1b';
          c.lineWidth = 12;
          c.strokeRect(10, 10, w - 20, h - 20);
          c.fillStyle = '#7f1d1d';
          c.fillRect(14, 16, w - 28, 66);
          c.textAlign = 'center';
          c.fillStyle = '#fef2f2';
          c.font = 'bold 42px monospace';
          c.fillText('REVISI ABADI · A4', w / 2, 62);
          c.fillStyle = '#1f2937';
          c.font = 'bold 34px monospace';
          c.fillText('ISI: 5.000 LEMBAR REVISI', w / 2, 148);
          c.fillStyle = '#b91c1c';
          c.font = 'bold 28px monospace';
          c.fillText('JANGAN BUKA · MASIH BERANAK', w / 2, 206);
        });
        track(boxLabelTex);

        const cartonMat = track(
          new THREE.MeshStandardMaterial({
            map: boxLabelTex,
            roughness: 0.8,
            emissive: 0xea580c,
            emissiveIntensity: 0.34,
          })
        );
        const cartonGeo = track(new THREE.BoxGeometry(0.68, 0.36, 0.56));
        const cartons: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; baseYaw: number }> = [];
        for (let i = 0; i < 7; i++) {
          const baseY = 0.42 + i * 0.4;
          const m = new THREE.Mesh(cartonGeo, cartonMat);
          m.position.set(cx, baseY, cz);
          const yaw = (i % 2 === 0 ? 1 : -1) * 0.14 * i;
          m.rotation.y = yaw;
          group.add(m);
          cartons.push({ mesh: m, baseY, phase: i * 0.85, baseYaw: yaw });
        }

        // Orbiting glowing revision paper sheets
        const { texture: sheetTex } = makeCanvasTexture(256, 320, (c, w, h) => {
          c.fillStyle = '#fffbeb';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#dc2626';
          c.lineWidth = 8;
          c.strokeRect(8, 8, w - 16, h - 16);
          c.fillStyle = '#b91c1c';
          c.textAlign = 'center';
          c.font = 'bold 34px monospace';
          c.fillText('REVISI', w / 2, 120);
          c.fillText('ABADI', w / 2, 168);
          c.fillStyle = '#334155';
          c.font = 'bold 22px monospace';
          c.fillText('V.999 FINAL', w / 2, 232);
        });
        track(sheetTex);
        const sheetMat = track(
          new THREE.MeshStandardMaterial({
            map: sheetTex,
            side: THREE.DoubleSide,
            emissive: 0xef4444,
            emissiveIntensity: 0.25,
          })
        );
        const sheetGeo = track(new THREE.PlaneGeometry(0.28, 0.36));
        const orbitingSheets: THREE.Mesh[] = [];
        for (let s = 0; s < 5; s++) {
          const sh = new THREE.Mesh(sheetGeo, sheetMat);
          group.add(sh);
          orbitingSheets.push(sh);
        }

        const baseHalo = solid(new THREE.RingGeometry(0.55, 0.72, 28), 0xf97316, cx, 0.022, cz, {
          emissive: 0xea580c,
          emissiveIntensity: 1.0,
          side: THREE.DoubleSide,
        });
        baseHalo.rotation.x = -Math.PI / 2;
        const glow = pointLight(0xf97316, 1.45, 5.5, cx, 1.65, cz);

        animate((_dt, elapsed) => {
          cartons.forEach(({ mesh, baseY, phase, baseYaw }) => {
            mesh.position.set(
              cx + Math.sin(elapsed * 29 + phase) * 0.016,
              baseY + Math.sin(elapsed * 2.2 + phase) * 0.035,
              cz + Math.cos(elapsed * 27 + phase) * 0.016
            );
            mesh.rotation.y = baseYaw + Math.sin(elapsed * 1.4 + phase) * 0.08;
          });
          orbitingSheets.forEach((sh, idx) => {
            const ang = elapsed * 1.15 + (idx * Math.PI * 2) / 5;
            sh.position.set(cx + Math.cos(ang) * 0.78, 1.35 + Math.sin(elapsed * 2.5 + idx) * 0.35, cz + Math.sin(ang) * 0.78);
            sh.rotation.y = -ang;
            sh.rotation.z = Math.sin(elapsed * 2 + idx) * 0.22;
          });
          baseHalo.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.08);
          glow.intensity = 1.3 + Math.sin(elapsed * 5.0) * 0.35;
        });
      }),
  },

  // 8. Storage: Wild cyan scanner beam sweeping + cursed B&W photocopy face sheets scattered across floor
  {
    id: 'west_storage_copier_faces',
    title: 'Pemindai Fotokopi Mengamuk & Lembaran Wajah Arwah',
    description:
      'Sinar pemindai cyan menyapu liar di ruang fotokopi ATK, menghamburkan puluhan lembar fotokopi hitam-putih bergambar wajah terdistorsi ke seluruh lantai.',
    category: 'horror',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_storage_copier_faces', new THREE.Vector3(7.15, 1.15, -18.9), ({
        group,
        track,
        solid,
        pointLight,
        animate,
      }) => {
        const sx = 6.75;
        const sz = -18.9;

        // Spectral copier unit & chattering lid
        solid(new THREE.BoxGeometry(0.84, 0.92, 0.68), 0x334155, sx, 0.46, sz, { roughness: 0.65 });
        solid(new THREE.BoxGeometry(0.74, 0.03, 0.56), 0x22d3ee, sx, 0.935, sz, {
          emissive: 0x06b6d4,
          emissiveIntensity: 1.4,
        });
        const lidPivot = new THREE.Group();
        lidPivot.position.set(sx, 0.95, sz - 0.32);
        group.add(lidPivot);
        const lidMesh = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.8, 0.06, 0.62)),
          track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }))
        );
        lidMesh.position.set(0, 0.03, 0.31);
        lidPivot.add(lidMesh);

        // Sweeping fan-shaped cyan scanner beam
        const beamPivot = new THREE.Group();
        beamPivot.position.set(sx + 0.1, 1.06, sz);
        group.add(beamPivot);
        const beamMat = track(
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        const beamCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.58, 1.85, 16, 1, true)), beamMat);
        beamCone.rotation.z = Math.PI / 2;
        beamCone.position.x = 0.92;
        beamPivot.add(beamCone);

        const scanLight = pointLight(0x22d3ee, 1.9, 6.2, sx + 0.4, 1.28, sz);

        // Scattered B&W cursed photocopy face sheets on floor + fluttering sheets
        const faceMats = [0, 1, 2].map((v) =>
          track(
            new THREE.MeshStandardMaterial({
              map: track(createPhotocopyFaceTexture(v)),
              roughness: 0.9,
              side: THREE.DoubleSide,
            })
          )
        );
        const sheetGeo = track(new THREE.PlaneGeometry(0.28, 0.38));

        const floorOffsets: Array<[number, number, number]> = [
          [6.4, -17.6, 0.3], [7.2, -17.4, -0.5], [8.1, -17.9, 1.1],
          [6.8, -18.2, -0.8], [7.7, -18.5, 0.6], [8.3, -19.2, -1.2],
          [7.4, -19.6, 0.2], [6.5, -20.1, 0.9], [7.9, -20.4, -0.4],
          [7.1, -20.8, 1.5], [8.4, -18.2, -0.3], [6.3, -19.5, 0.7],
        ];
        floorOffsets.forEach(([fx, fz, rot], idx) => {
          const sheet = new THREE.Mesh(sheetGeo, faceMats[idx % faceMats.length]);
          sheet.position.set(fx, 0.02 + idx * 0.002, fz);
          sheet.rotation.x = -Math.PI / 2;
          sheet.rotation.z = rot;
          group.add(sheet);
        });

        const airborne: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
        for (let a = 0; a < 4; a++) {
          const sh = new THREE.Mesh(sheetGeo, faceMats[a % faceMats.length]);
          const ax = 7.1 + (a - 1.5) * 0.45;
          const az = -18.7 + (a % 2) * 0.65;
          group.add(sh);
          airborne.push({ mesh: sh, baseX: ax, baseZ: az, phase: a * 1.4 });
        }

        let jamCooldown = 0;
        animate((dt, elapsed) => {
          lidPivot.rotation.x = -0.1 - Math.abs(Math.sin(elapsed * 4.4)) * 0.42;
          beamPivot.rotation.y = Math.sin(elapsed * 2.8) * 1.15;
          beamPivot.rotation.z = 0.08 + Math.sin(elapsed * 4.1) * 0.14;
          scanLight.position.x = sx + 0.5 + Math.cos(beamPivot.rotation.y) * 0.75;
          scanLight.position.z = sz - Math.sin(beamPivot.rotation.y) * 0.75;
          scanLight.intensity = 1.65 + Math.sin(elapsed * 12) * 0.45;

          airborne.forEach(({ mesh, baseX, baseZ, phase }) => {
            mesh.position.set(
              baseX + Math.sin(elapsed * 1.4 + phase) * 0.22,
              0.75 + Math.sin(elapsed * 2.1 + phase) * 0.35,
              baseZ + Math.cos(elapsed * 1.3 + phase) * 0.22
            );
            mesh.rotation.y = elapsed * 0.9 + phase;
            mesh.rotation.x = Math.sin(elapsed * 2.0 + phase) * 0.3;
          });

          jamCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x - 7.15, ctx.camera.position.z + 18.9);
          if (dist < 4.5 && jamCooldown <= 0) {
            ctx.playSound('printer_jam');
            jamCooldown = 6.2;
          }
        });
      }),
  },

  // 9. Genset: Pulsing crimson warning beacon above shaking pipes, floating hazard cones & fist-knock ripples on locked "LANTAI B2" grate
  {
    id: 'west_genset_overpressure',
    title: 'Tekanan Berlebih Genset & Ketukan Jeruji "LANTAI B2"',
    description:
      'Suar peringatan merah berdenyut liar di atas pipa uap yang gemetar hebat, kerucut bahaya melayang di udara, dan riak hantaman kepalan tangan gaib bergetar pada jeruji terkunci "LANTAI B2".',
    category: 'horror',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_genset_overpressure', new THREE.Vector3(16.9, 1.32, 6.65), ({
        group,
        track,
        solid,
        sign,
        pointLight,
        animate,
      }) => {
        // Shaking overhead & vertical industrial steam pipes at (17.35, ..., 6.6)
        const pipeCoords: Array<[number, number]> = [
          [17.15, 6.6],
          [17.55, 6.6],
        ];
        const pipes: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
        pipeCoords.forEach(([px, pz], idx) => {
          const p = solid(new THREE.CylinderGeometry(0.085, 0.085, 2.75, 10), 0x475569, px, 1.4, pz, {
            metalness: 0.72,
            roughness: 0.35,
          });
          pipes.push({ mesh: p, baseX: px, baseZ: pz, phase: idx * 1.7 });
        });
        solid(new THREE.CylinderGeometry(0.075, 0.075, 1.65, 10), 0x64748b, 17.35, 2.75, 6.6, {
          metalness: 0.75,
        }).rotation.z = Math.PI / 2;

        // Crimson Warning Beacon pulsing above pipes
        const beaconDome = solid(new THREE.CylinderGeometry(0.11, 0.14, 0.24, 14), 0xff1122, 17.35, 2.95, 6.6, {
          emissive: 0xef4444,
          emissiveIntensity: 1.6,
        });
        const beaconRotor = new THREE.Group();
        beaconRotor.position.set(17.35, 2.95, 6.6);
        group.add(beaconRotor);
        const beamGeo = track(new THREE.ConeGeometry(0.52, 1.45, 14, 1, true));
        const beamMat = track(
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.26,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        const beamRight = new THREE.Mesh(beamGeo, beamMat);
        beamRight.rotation.z = Math.PI / 2;
        beamRight.position.x = 0.72;
        const beamLeft = new THREE.Mesh(beamGeo, beamMat);
        beamLeft.rotation.z = -Math.PI / 2;
        beamLeft.position.x = -0.72;
        beaconRotor.add(beamRight, beamLeft);
        const beaconLight = pointLight(0xef4444, 2.4, 7.2, 17.35, 2.75, 6.6);

        // 3 Floating Hazard Cones
        const coneMat = track(
          new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35, roughness: 0.55 })
        );
        const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
        const baseGeo = track(new THREE.BoxGeometry(0.32, 0.04, 0.32));
        const bodyGeo = track(new THREE.ConeGeometry(0.13, 0.48, 12));
        const stripeGeo = track(new THREE.CylinderGeometry(0.078, 0.098, 0.11, 12));
        const cones: Array<{ grp: THREE.Group; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
        const coneSpecs: Array<[number, number, number]> = [
          [16.35, 0.88, 5.45],
          [17.75, 1.18, 5.65],
          [16.85, 1.05, 6.05],
        ];
        coneSpecs.forEach(([cx, cy, cz], idx) => {
          const grp = new THREE.Group();
          grp.position.set(cx, cy, cz);
          const b = new THREE.Mesh(baseGeo, coneMat);
          b.position.y = -0.22;
          const body = new THREE.Mesh(bodyGeo, coneMat);
          const band = new THREE.Mesh(stripeGeo, stripeMat);
          band.position.y = -0.04;
          grp.add(b, body, band);
          group.add(grp);
          cones.push({ grp, baseX: cx, baseY: cy, baseZ: cz, phase: idx * 1.4 });
        });

        // Locked "LANTAI B2" Emergency Stairwell Grate + spectral fist-knock ripples at (15.55, 0.03, 7.65)
        const gx = 15.55;
        const gz = 7.65;
        solid(new THREE.BoxGeometry(1.58, 0.05, 1.58), 0x1e293b, gx, 0.025, gz, { metalness: 0.8, roughness: 0.4 });
        for (let i = -3; i <= 3; i++) {
          solid(new THREE.BoxGeometry(1.42, 0.04, 0.05), 0x475569, gx, 0.055, gz + i * 0.2, { metalness: 0.8 });
        }
        const b2Sign = sign(['LANTAI B2 · TERKUNCI', 'ADA YANG MENGGEDOR DARI BAWAH'], {
          width: 1.38,
          height: 0.4,
          x: gx,
          y: 1.15,
          z: gz + 0.72,
          bg: '#1c0505',
          border: '#ef4444',
          fg: '#fca5a5',
        });
        b2Sign.mesh.rotation.y = Math.PI;

        // Spectral fist & expanding knock ripple rings
        const fist = solid(new THREE.SphereGeometry(0.11, 10, 10), 0x94a3b8, gx, 0.12, gz, {
          emissive: 0xef4444,
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.72,
        });
        fist.scale.set(1.1, 0.72, 1.1);
        const ripples: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
        for (let r = 0; r < 3; r++) {
          const rMat = track(
            new THREE.MeshBasicMaterial({
              color: 0xf87171,
              transparent: true,
              opacity: 0.75,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          const rMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.18, 0.25, 24)), rMat);
          rMesh.position.set(gx, 0.08 + r * 0.01, gz);
          rMesh.rotation.x = -Math.PI / 2;
          group.add(rMesh);
          ripples.push({ mesh: rMesh, mat: rMat, phase: r * 0.33 });
        }

        let thudCooldown = 0;
        animate((dt, elapsed) => {
          pipes.forEach(({ mesh, baseX, baseZ, phase }) => {
            mesh.position.x = baseX + Math.sin(elapsed * 42 + phase) * 0.026;
            mesh.position.z = baseZ + Math.cos(elapsed * 37 + phase) * 0.02;
          });

          beaconRotor.rotation.y = elapsed * 5.8;
          const pulse = 1.4 + Math.sin(elapsed * 7.5) * 1.1;
          beaconLight.intensity = pulse;
          (beaconDome.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 + Math.sin(elapsed * 7.5) * 0.75;

          cones.forEach(({ grp, baseY, phase }) => {
            grp.position.y = baseY + Math.sin(elapsed * 2.1 + phase) * 0.14;
            grp.rotation.y = elapsed * 0.8 + phase;
            grp.rotation.z = Math.sin(elapsed * 2.5 + phase) * 0.25;
          });

          // Fist pound rhythm every ~1.6s
          const poundCycle = (elapsed * 0.75) % 1;
          const strike = poundCycle < 0.18 ? Math.sin((poundCycle / 0.18) * Math.PI) : 0;
          fist.position.y = 0.09 + strike * 0.26;

          ripples.forEach(({ mesh, mat, phase }) => {
            const p = (elapsed * 0.75 + phase) % 1;
            const sc = 0.6 + p * 3.4;
            mesh.scale.setScalar(sc);
            mat.opacity = Math.max(0, 0.82 * (1 - p));
          });

          thudCooldown -= dt;
          const dist = Math.hypot(ctx.camera.position.x - 16.5, ctx.camera.position.z - 6.8);
          if (dist < 5.2 && thudCooldown <= 0) {
            ctx.playSound('elevator_rumble');
            thudCooldown = 5.4;
          }
        });
      }),
  },

  // 10. West Hall: Conduit pipes between clinic & studio dripping dark iridescent ink puddles onto glowing UV shoeprints
  {
    id: 'west_hall_crimson_drips',
    title: 'Pipa Koridor Barat Meneteskan Tinta ke Jejak Sepatu UV',
    description:
      'Pipa konduit plafon di antara pintu Klinik dan Studio meneteskan tinta hitam-ungu berkilau ke genangan di atas jejak sepatu menyala UV.',
    category: 'visual',
    apply: (ctx) =>
      createWestEncounter(ctx, 'west_hall_crimson_drips', new THREE.Vector3(-0.6, 1.25, -13.6), ({
        group,
        track,
        solid,
        uvPanel,
        pointLight,
        animate,
      }) => {
        // 3 Overhead leaky conduit pipes spanning between clinic & studio (x in [-1.45, 0.25], y ~ 3.26..3.38)
        for (let i = 0; i < 3; i++) {
          const pz = -13.82 + i * 0.22;
          const py = 3.24 + (i % 2) * 0.1;
          const pipe = solid(new THREE.CylinderGeometry(0.048, 0.048, 1.72, 10), 0x334155, -0.6, py, pz, {
            metalness: 0.72,
            roughness: 0.38,
          });
          pipe.rotation.z = Math.PI / 2;
          // Leaky rusted joint collar
          solid(new THREE.BoxGeometry(0.14, 0.12, 0.12), 0x4c0519, -0.92 + i * 0.32, py, pz, {
            emissive: 0x701a75,
            emissiveIntensity: 0.45,
          });
        }

        // 6 falling dark iridescent ink droplets
        const dropMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x1e0826,
            emissive: 0xbe185d,
            emissiveIntensity: 0.78,
            metalness: 0.85,
            roughness: 0.12,
          })
        );
        const dropGeo = track(new THREE.SphereGeometry(0.036, 10, 8));
        const drops: Array<{ mesh: THREE.Mesh; phase: number }> = [];
        for (let d = 0; d < 6; d++) {
          const dx = -0.98 + d * 0.15;
          const dz = -13.78 + (d % 3) * 0.18;
          const drop = new THREE.Mesh(dropGeo, dropMat);
          drop.position.set(dx, 2.5, dz);
          drop.scale.set(0.75, 1.55, 0.75);
          group.add(drop);
          drops.push({ mesh: drop, phase: d * 0.19 });
        }

        // 3 dark glossy iridescent ink puddles in [-1.0..-0.2, -13.6]
        const puddles: THREE.Mesh[] = [];
        const puddlePositions: Array<[number, number, number]> = [
          [-0.92, -13.72, 0.34],
          [-0.58, -13.56, 0.42],
          [-0.24, -13.64, 0.31],
        ];
        puddlePositions.forEach(([px, pz, rad]) => {
          const puddle = solid(new THREE.CircleGeometry(rad, 22), 0x1a051d, px, 0.016, pz, {
            emissive: 0x831843,
            emissiveIntensity: 0.52,
            metalness: 0.85,
            roughness: 0.1,
            side: THREE.DoubleSide,
          });
          puddle.rotation.x = -Math.PI / 2;
          puddles.push(puddle);
        });

        // Glowing UV Shoeprints across [-1.15..0.05, -13.6]
        const shoeTex = track(createShoeprintTexture());
        const shoeGeo = track(new THREE.PlaneGeometry(0.18, 0.34));
        const shoeMats: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];
        for (let s = 0; s < 6; s++) {
          const mat = track(
            new THREE.MeshBasicMaterial({
              color: s % 2 === 0 ? 0x22d3ee : 0xe879f9,
              map: shoeTex,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
              fog: false,
              side: THREE.DoubleSide,
              polygonOffset: true,
              polygonOffsetFactor: -3,
            })
          );
          const step = new THREE.Mesh(shoeGeo, mat);
          step.position.set(-1.12 + s * 0.23, 0.022, -13.6 + (s % 2 === 0 ? -0.14 : 0.14));
          step.rotation.x = -Math.PI / 2;
          step.rotation.z = -Math.PI / 2;
          if (s % 2 === 1) step.scale.x = -1;
          group.add(step);
          shoeMats.push({ mat, phase: s * 0.5 });
        }

        const uvNote = uvPanel(['TINTA BOCOR DARI LANTAI ATAS', 'IKUTI JEJAK KE ARAH STUDIO'], {
          width: 1.45,
          height: 0.36,
          x: -0.6,
          y: 0.024,
          z: -13.05,
          colorHex: 0xe879f9,
          baseOpacity: 0.16,
        });
        uvNote.mesh.rotation.order = 'YXZ';
        uvNote.mesh.rotation.x = -Math.PI / 2;
        uvNote.mesh.rotation.y = -Math.PI / 2;

        const inkGlow = pointLight(0xdb2777, 1.15, 4.6, -0.6, 1.65, -13.6);

        animate((_dt, elapsed) => {
          drops.forEach(({ mesh, phase }) => {
            const c = (elapsed * 0.92 + phase) % 1;
            mesh.position.y = 3.2 - c * 3.16;
          });
          puddles.forEach((p, idx) => {
            p.scale.setScalar(1 + Math.sin(elapsed * 2.8 + idx) * 0.04);
          });
          const uv = isUvActive(ctx);
          shoeMats.forEach(({ mat, phase }) => {
            mat.opacity = uv ? 0.92 + Math.sin(elapsed * 4.5 + phase) * 0.08 : 0.24;
          });
          uvNote.material.opacity = uv ? 0.94 : 0.15;
          inkGlow.intensity = uv ? 1.55 : 1.05 + Math.sin(elapsed * 3.2) * 0.2;
        });
      }),
  },
];
