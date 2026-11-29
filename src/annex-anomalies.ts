import * as THREE from 'three';
import type { AnomalyDef, OfficeContext } from './types';

interface AnnexAnomalyDef extends AnomalyDef { anchorKey: string; room: string; baseline: string }

function isUvActive(ctx: OfficeContext): boolean {
  const layer = ctx.props['uvSecretLayer'];
  if (layer) {
    let found = false;
    layer.traverse((obj) => {
      if (found) return;
      const mat = (obj as THREE.Mesh).material as THREE.Material | undefined;
      if (mat && !Array.isArray(mat) && mat.opacity > 0.12) found = true;
    });
    if (found) return true;
  }
  const spot = ctx.scene.children.find((c): c is THREE.SpotLight => c instanceof THREE.SpotLight);
  return Boolean(spot && spot.intensity > 0.2 && spot.color.b > spot.color.r * 0.9);
}

function createHandprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d');
  if (c) {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255, 255, 255, 0.92)';
    c.beginPath();
    c.ellipse(128, 152, 42, 52, 0, 0, Math.PI * 2);
    c.fill();
    const fingers: Array<[number, number, number, number, number]> = [
      [78, 92, 11, 34, -0.25], [104, 68, 11, 40, -0.1],
      [130, 62, 11, 42, 0.02], [156, 74, 10, 36, 0.14],
      [178, 134, 12, 30, 0.65],
    ];
    for (const [fx, fy, rx, ry, rot] of fingers) {
      c.beginPath(); c.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2); c.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBootprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 256;
  const c = canvas.getContext('2d');
  if (c) {
    c.clearRect(0, 0, 128, 256);
    c.fillStyle = 'rgba(18, 22, 26, 0.9)';
    c.beginPath(); c.ellipse(64, 78, 30, 56, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(46, 154, 36, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Each encounter uses one permanent room fixture; optional item progress is untouched. */
function encounter(
  ctx: OfficeContext,
  key: string,
  build: (tools: {
    anchor: THREE.Object3D;
    group: THREE.Group;
    origin: THREE.Vector3;
    solid(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, emissive?: number, emissiveIntensity?: number): THREE.Mesh;
    paper(title: string, subtitle: string, width: number, height: number, x: number, y: number, z: number, bg?: string, fg?: string): THREE.Mesh;
    uvDecal(title: string, subtitle: string, width: number, height: number, x: number, y: number, z: number, colorHex?: number): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial };
    track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(resource: T): T;
    animate(callback: (elapsed: number) => void): void;
  }) => void,
  focusPoint?: THREE.Vector3
): () => void {
  const registeredAnchor = ctx.props[key];
  const anchor = registeredAnchor ?? (focusPoint ? (ctx.props.anomalyContainer ?? ctx.scene) : undefined);
  if (!anchor) return () => {};
  const position = anchor.position.clone(), rotation = anchor.rotation.clone(), scale = anchor.scale.clone();
  const origin = anchor.getWorldPosition(new THREE.Vector3());
  const group = new THREE.Group(); group.name = `annexAnomaly_${key}`;
  (ctx.props.anomalyContainer ?? ctx.scene).add(group);
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  const callbacks: Array<(elapsed: number) => void> = [];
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
    emissive?: number,
    emissiveIntensity = 0.65
  ) => {
    geometries.add(geometry);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.8,
      ...(emissive !== undefined ? { emissive, emissiveIntensity } : {}),
    });
    materials.add(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const paper = (
    title: string,
    subtitle: string,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    bg = '#c5c3a8',
    fg = '#713a34'
  ) => {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 384;
    const c = canvas.getContext('2d');
    if (c) {
      c.fillStyle = bg; c.fillRect(0, 0, 768, 384); c.strokeStyle = fg; c.lineWidth = 9; c.strokeRect(10, 10, 748, 364);
      c.fillStyle = fg; c.textAlign = 'center'; c.font = 'bold 72px sans-serif'; c.fillText(title, 384, 154, 715);
      c.fillStyle = bg === '#c5c3a8' ? '#2f3930' : '#e2e8f0'; c.font = '36px monospace'; c.fillText(subtitle, 384, 272, 710);
    }
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; textures.add(map);
    const material = new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide }); materials.add(material);
    const geometry = new THREE.PlaneGeometry(width, height); geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); group.add(mesh); return mesh;
  };

  const uvDecal = (
    title: string,
    subtitle: string,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    colorHex = 0x22d3ee
  ) => {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 256;
    const c = canvas.getContext('2d');
    if (c) {
      c.clearRect(0, 0, 768, 256);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(12, 12, 744, 232);
      c.fillStyle = '#ffffff'; c.textAlign = 'center';
      c.font = 'bold 54px sans-serif'; c.fillText(title, 384, 112, 710);
      c.font = '30px monospace'; c.fillText(subtitle, 384, 186, 710);
    }
    const map = track(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    const material = track(new THREE.MeshBasicMaterial({
      color: colorHex,
      map,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }));
    const geometry = track(new THREE.PlaneGeometry(width, height));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return { mesh, material };
  };

  build({ anchor, group, origin, solid, paper, uvDecal, track, animate: (callback) => callbacks.push(callback) });
  callbacks.forEach((callback) => callback(0));
  ctx.setAnomalyFocusPoint?.(focusPoint ? focusPoint.clone() : origin.clone().add(new THREE.Vector3(0, 0.45, 0)));
  ctx.onUpdate((_dt, elapsed) => { if (!stopped) callbacks.forEach((callback) => callback(elapsed)); });
  return () => {
    if (stopped) return; stopped = true;
    if (registeredAnchor) {
      registeredAnchor.position.copy(position);
      registeredAnchor.rotation.copy(rotation);
      registeredAnchor.scale.copy(scale);
    }
    group.removeFromParent();
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
    geometries.forEach((geometry) => geometry.dispose());
  };
}

export const ANNEX_ANOMALIES: AnnexAnomalyDef[] = [
  {
    id: 'annex_server_recorder_terangkat', title: 'Recorder Server Lepas dari Dinding', category: 'visual',
    room: 'server', anchorKey: 'field_server_deck',
    baseline: 'Recorder backup terpasang tegak dan diam pada dinding timur Server. Kaset boleh hilang karena sudah kamu ambil.',
    description: 'Seluruh badan recorder terangkat dan miring di depan dudukan dinding. Perubahan kaset akibat puzzle bukan buktinya; badan recorder yang melayang adalah kejanggalannya.',
    apply: (ctx) => encounter(ctx, 'field_server_deck', ({ anchor, origin, paper, animate }) => {
      const y = anchor.position.y, z = anchor.rotation.z;
      const warning = paper('TIDAK ADA OPERATOR', 'PITA TETAP BERJALAN', .8, .31, origin.x - .19, origin.y + .78, origin.z);
      warning.rotation.y = -Math.PI / 2;
      animate((elapsed) => { anchor.position.y = y + .48 + Math.sin(elapsed * 1.8) * .07; anchor.rotation.z = z + .7 + Math.sin(elapsed * 1.1) * .08; });
    }),
  },
  {
    id: 'annex_arsip_map_mengorbit', title: 'Map Arsip Mengorbit Pembaca', category: 'horror',
    room: 'archive', anchorKey: 'field_archive_reader',
    baseline: 'Pembaca Arsip menempel diam pada dinding utara. Di depannya tidak ada map yang melayang.',
    description: 'Tiga map tertutup mengorbit slot pembaca tanpa penyangga. Kaset dan hasil salinan tetap mengikuti progres puzzle fisikmu.',
    apply: (ctx) => encounter(ctx, 'field_archive_reader', ({ origin, paper, animate }) => {
      const folders = [0, 1, 2].map((index) => paper(`ARSIP ${index + 1}`, 'BELUM PERNAH PULANG', .34, .45, 0, 0, 0));
      animate((elapsed) => folders.forEach((folder, index) => {
        const angle = elapsed * .65 + index * Math.PI * 2 / 3;
        folder.position.set(origin.x + Math.cos(angle) * .52, origin.y + .55 + Math.sin(angle * 2) * .1, origin.z + .56 + Math.sin(angle) * .23);
        folder.rotation.z = Math.sin(angle) * .2;
      }));
    }),
  },
  {
    id: 'annex_hrd_formulir_menjuntai', title: 'Formulir HRD Tercetak Sampai Plafon', category: 'satire',
    room: 'hrd', anchorKey: 'room_activity_hrd',
    baseline: 'Papan Audit Jadwal HRD pendek dan diam di meja wawancara. Tidak ada kolom formulir menjulur dari papan.',
    description: 'Deretan formulir hadir tahun 2099 menjulur tegak dari papan Audit Jadwal, seolah mesin terus menambah masa kerja tanpa pegawai.',
    apply: (ctx) => encounter(ctx, 'room_activity_hrd', ({ origin, paper, animate }) => {
      const sheets = [0, 1, 2, 3].map((index) => paper(index % 2 ? 'HADIR 2099' : 'KONTRAK DIPERPANJANG', 'TANDA TANGAN: BELUM LAHIR', .59, .39, origin.x, origin.y + .3 + index * .43, origin.z + .04));
      animate((elapsed) => sheets.forEach((sheet, index) => { sheet.rotation.z = Math.sin(elapsed * 1.4 + index * .5) * .055; }));
    }),
  },
  {
    id: 'annex_direksi_agenda_jam_mundur', title: 'Jam Agenda Direksi Berdetak Mundur', category: 'visual',
    room: 'director', anchorKey: 'room_activity_director',
    baseline: 'Agenda Direksi berada di atas meja. Tidak ada jam besar berdiri melayang di atas agenda.',
    description: 'Sebuah jam tanpa dudukan muncul di atas agenda; kedua jarumnya berputar mundur dan tulisan pulang diganti dengan kata nanti.',
    apply: (ctx) => encounter(ctx, 'room_activity_director', ({ origin, solid, paper, animate }) => {
      const face = solid(new THREE.CircleGeometry(.5, 36), 0xc5c2a4, origin.x, origin.y + .85, origin.z + .08);
      solid(new THREE.TorusGeometry(.52, .035, 6, 36), 0x735447, face.position.x, face.position.y, face.position.z + .01);
      const short = solid(new THREE.BoxGeometry(.055, .27, .022), 0x793e37, face.position.x, face.position.y, face.position.z + .04);
      const long = solid(new THREE.BoxGeometry(.032, .42, .026), 0x293e37, face.position.x, face.position.y, face.position.z + .06);
      paper('PULANG: NANTI', 'RAPAT DIMULAI KEMARIN', .92, .28, face.position.x, face.position.y - .7, face.position.z);
      animate((elapsed) => { short.rotation.z = elapsed * 1.4; long.rotation.z = elapsed * 3.8; });
    }),
  },
  {
    id: 'annex_creative_papan_bermata', title: 'Papan Creative Membuka Mata', category: 'horror',
    room: 'creative', anchorKey: 'room_activity_creative',
    baseline: 'Dinding Creative berisi studi warna dan papan alur kerja. Tidak ada bola mata pada papan atau studi warnanya.',
    description: 'Dua mata menonjol di atas papan alur Creative. Pupilnya mengikuti posisi pemain, sementara kartu brief biasa tetap dapat digunakan.',
    apply: (ctx) => encounter(ctx, 'room_activity_creative', ({ origin, solid, paper, animate }) => {
      paper('MASIH ADA REVISI', 'KAMI MELIHAT VERSI ASLI', 1.85, .42, origin.x, origin.y + 1.25, origin.z + .08);
      const pupils: Array<{ mesh: THREE.Mesh; x: number; y: number }> = [];
      for (const side of [-1, 1]) {
        const x = origin.x + side * .39, y = origin.y + .74;
        const white = solid(new THREE.SphereGeometry(1, 18, 12), 0xd0cfaf, x, y, origin.z + .13); white.scale.set(.3, .19, .075);
        const pupil = solid(new THREE.SphereGeometry(1, 14, 10), 0x152820, x, y, origin.z + .21); pupil.scale.set(.09, .115, .034);
        pupils.push({ mesh: pupil, x, y });
      }
      animate(() => pupils.forEach(({ mesh, x, y }) => {
        mesh.position.x = x + THREE.MathUtils.clamp(ctx.camera.position.x - x, -3, 3) * .025;
        mesh.position.y = y + THREE.MathUtils.clamp(ctx.camera.position.y - y, -1, 1) * .06;
      }));
    }),
  },
  {
    id: 'annex_meeting_tujuh_papan_nama', title: 'Tujuh Papan Nama untuk Enam Kursi', category: 'horror',
    room: 'meeting', anchorKey: 'room_activity_meeting',
    baseline: 'Ruang Rapat memiliki enam kursi di sisi meja; kertas biasa menempel di meja, bukan melayang di atas kursi.',
    description: 'Tujuh papan bertuliskan HADIR melayang di atas meja untuk rapat yang tidak memiliki peserta. Barisan kertas bergerak serempak tanpa disentuh.',
    apply: (ctx) => encounter(ctx, 'room_activity_meeting', ({ paper, animate }) => {
      const cards: THREE.Mesh[] = [];
      for (const x of [28.2, 29.8]) for (const z of [-18.5, -19.8, -21.1]) cards.push(paper('HADIR', 'PESERTA KOSONG', .48, .26, x, 1.31, z));
      cards.push(paper('HADIR', 'KURSI KE-7', .61, .3, 29, 1.31, -22.1));
      paper('SEMUA HADIR', 'RAPAT TIDAK PERNAH SELESAI', 1.95, .4, 29, 2.45, -20.1);
      animate((elapsed) => cards.forEach((card) => { card.position.y = 1.31 + Math.sin(elapsed * 1.8) * .09; }));
    }),
  },

  // --- 12 New Annex & Corridor Anomalies (Total: 18) ---

  {
    id: 'annex_pantry_galon_kulkas_sate', title: 'Galon Melayang & Sate Lembur Pantry', category: 'satire',
    room: 'pantry', anchorKey: 'door_room_pantry',
    baseline: 'Meja makan Pantry karyawan bersih tanpa galon terbalik ataupun tusuk sate melayang.',
    description: 'Sebuah galon air biru melayang terbalik di atas meja Pantry, dikelilingi tusuk sate gaib yang berputar pelan sambil meneteskan bumbu kacang mistis.',
    apply: (ctx) => encounter(ctx, 'door_room_pantry', ({ group, solid, paper, uvDecal, track, animate }) => {
      const gallonGroup = new THREE.Group();
      gallonGroup.position.set(25.8, 1.56, -8.3);
      group.add(gallonGroup);

      const gallonMat = track(new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, transparent: true, opacity: 0.78, roughness: 0.25,
      }));
      const bodyGeo = track(new THREE.CylinderGeometry(0.19, 0.19, 0.42, 16));
      const neckGeo = track(new THREE.CylinderGeometry(0.055, 0.09, 0.12, 12));
      const gallonMesh = new THREE.Mesh(bodyGeo, gallonMat);
      const neckMesh = new THREE.Mesh(neckGeo, gallonMat);
      neckMesh.position.y = -0.26;
      gallonGroup.add(gallonMesh, neckMesh);

      const halo = solid(new THREE.TorusGeometry(0.46, 0.015, 8, 32), 0x38bdf8, 25.8, 1.52, -8.3, 0x0ea5e9, 0.7);
      halo.rotation.x = Math.PI / 2;

      const skewers: THREE.Group[] = [];
      const stickGeo = track(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6));
      const stickMat = track(new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 }));
      const meatGeo = track(new THREE.BoxGeometry(0.045, 0.04, 0.045));
      const meatMat = track(new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x451a03, emissiveIntensity: 0.35, roughness: 0.7 }));
      for (let i = 0; i < 6; i++) {
        const sk = new THREE.Group();
        sk.add(new THREE.Mesh(stickGeo, stickMat));
        for (let m = 0; m < 4; m++) {
          const cube = new THREE.Mesh(meatGeo, meatMat);
          cube.position.y = -0.06 + m * 0.055;
          sk.add(cube);
        }
        group.add(sk);
        skewers.push(sk);
      }

      const note = paper('SATE LEMBUR ABADI', 'PORSI KHUSUS BELUM PULANG', 0.96, 0.32, 25.8, 2.08, -8.3);
      const uvNote = uvDecal('ISI GALON: KERINGAT SHIFT', 'JANGAN DIMINUM SETELAH 00:00', 1.15, 0.36, 25.8, 0.84, -8.3, 0x22d3ee);
      uvNote.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        gallonGroup.position.y = 1.58 + Math.sin(elapsed * 2.1) * 0.08;
        gallonGroup.rotation.z = Math.PI + Math.sin(elapsed * 1.3) * 0.14;
        gallonGroup.rotation.y = elapsed * 0.9;
        halo.scale.setScalar(1 + Math.sin(elapsed * 3.0) * 0.06);
        note.rotation.y = Math.sin(elapsed * 0.7) * 0.16;
        skewers.forEach((sk, idx) => {
          const ang = elapsed * 1.15 + (idx * Math.PI * 2) / 6;
          sk.position.set(25.8 + Math.cos(ang) * 0.48, 1.5 + Math.sin(elapsed * 2.5 + idx) * 0.07, -8.3 + Math.sin(ang) * 0.48);
          sk.rotation.z = 0.35 * Math.sin(ang);
          sk.rotation.y = -ang;
        });
        const uv = isUvActive(ctx);
        uvNote.material.opacity = uv ? 0.94 : 0.1;
      });
    }, new THREE.Vector3(25.8, 1.5, -8.3)),
  },

  {
    id: 'annex_lounge_tv_tengah_malam', title: 'TV Tabung Siaran Tengah Malam', category: 'horror',
    room: 'lounge', anchorKey: 'door_room_lounge',
    baseline: 'Meja kopi Ruang Istirahat tidak memiliki televisi tabung ataupun lingkaran cahaya di karpet.',
    description: 'Sebuah TV tabung kuno melayang di atas meja Ruang Istirahat, menayangkan mata menatap dengan tulisan "KARYAWAN MASIH ONLINE".',
    apply: (ctx) => encounter(ctx, 'door_room_lounge', ({ solid, paper, uvDecal, animate }) => {
      const tvBody = solid(new THREE.BoxGeometry(0.68, 0.5, 0.42), 0x262930, 29.9, 1.16, -8.0);
      tvBody.rotation.y = Math.PI * 0.92;
      const screen = paper('SIARAN 03:00 WIB', 'KAMU MASIH ONLINE', 0.56, 0.38, 29.85, 1.16, -8.21, '#111827', '#f43f5e');
      screen.rotation.y = Math.PI * 0.92;
      const eye = solid(new THREE.SphereGeometry(0.06, 12, 10), 0xf43f5e, 29.84, 1.16, -8.23, 0xe11d48, 1.1);
      const antL = solid(new THREE.CylinderGeometry(0.006, 0.008, 0.36, 6), 0x94a3b8, 29.98, 1.54, -7.95);
      antL.rotation.z = 0.42;
      const antR = solid(new THREE.CylinderGeometry(0.006, 0.008, 0.36, 6), 0x94a3b8, 29.82, 1.54, -8.03);
      antR.rotation.z = -0.42;
      const rugPulse = solid(new THREE.RingGeometry(0.62, 0.88, 28), 0x7f1d1d, 29.9, 0.025, -7.0, 0x991b1b, 0.8);
      rugPulse.rotation.x = -Math.PI / 2;
      const uv = uvDecal('ISTIRAHAT DIBATALKAN', 'TIDAK ADA PULANG MALAM INI', 0.96, 0.34, 29.9, 0.656, -8.0, 0xe879f9);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        const hover = Math.sin(elapsed * 2.2) * 0.055;
        tvBody.position.y = 1.16 + hover;
        screen.position.y = 1.16 + hover;
        eye.position.y = 1.16 + hover;
        antL.position.y = 1.54 + hover;
        antR.position.y = 1.54 + hover;
        eye.scale.setScalar(1 + Math.sin(elapsed * 6.5) * 0.14);
        rugPulse.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.12);
        uv.material.opacity = isUvActive(ctx) ? 0.95 : 0.12;
      });
    }, new THREE.Vector3(29.9, 1.12, -8.0)),
  },

  {
    id: 'annex_north_hall_bayangan_sepatu_hak', title: 'Jejak Sepatu di Plafon Koridor Divisi', category: 'horror',
    room: 'north_hall', anchorKey: 'door_room_director',
    baseline: 'Plafon Koridor Divisi polos dan bersih tanpa jejak sepatu ataupun dasi menggantung.',
    description: 'Deretan jejak sepatu hitam melangkah terbalik di plafon Koridor Divisi, disertai dasi merah melayang turun di udara.',
    apply: (ctx) => encounter(ctx, 'door_room_director', ({ group, solid, uvDecal, track, animate }) => {
      const bootTex = track(createBootprintTexture());
      const bootMat = track(new THREE.MeshBasicMaterial({
        map: bootTex, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide,
      }));
      const bootGeo = track(new THREE.PlaneGeometry(0.22, 0.42));
      const prints: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const step = new THREE.Mesh(bootGeo, bootMat);
        step.position.set(14.3 + i * 0.48, 3.575, -13.6 + (i % 2 === 0 ? -0.14 : 0.14));
        step.rotation.x = Math.PI / 2;
        step.rotation.z = -Math.PI / 2;
        if (i % 2 === 1) step.scale.x = -1;
        group.add(step);
        prints.push(step);
      }

      const tie = solid(new THREE.BoxGeometry(0.11, 0.72, 0.025), 0x881337, 16.0, 2.86, -13.6, 0x9f1239, 0.55);
      const badge = solid(new THREE.BoxGeometry(0.16, 0.22, 0.018), 0xe2e8f0, 16.0, 2.38, -13.6, 0xf87171, 0.45);
      const uv = uvDecal('JANGAN LIHAT KE PLAFON', 'DIA BERJALAN DI ATAS KEPALAMU', 1.65, 0.42, 16.0, 0.018, -13.6, 0x22d3ee);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        tie.rotation.z = Math.sin(elapsed * 2.0) * 0.11;
        badge.position.x = 16.0 + Math.sin(elapsed * 2.0) * 0.04;
        badge.rotation.y = elapsed * 1.1;
        prints.forEach((p, i) => {
          p.position.y = 3.575 - Math.max(0, Math.sin(elapsed * 2.8 - i * 0.5)) * 0.03;
        });
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.11;
      });
    }, new THREE.Vector3(16.0, 2.75, -13.6)),
  },

  {
    id: 'annex_east_hall_jam_tetes_kopi', title: 'Jam Lorong Mundur & Rembesan Kopi', category: 'visual',
    room: 'east_hall', anchorKey: 'door_room_office_annex',
    baseline: 'Dinding utara Koridor Sayap Timur polos tanpa jam dinding ataupun genangan kopi.',
    description: 'Jam dinding besar muncul menempel di dinding utara koridor, jarumnya berputar mundur sambil meneteskan kopi hitam pekat ke lantai.',
    apply: (ctx) => encounter(ctx, 'door_room_office_annex', ({ solid, paper, uvDecal, animate }) => {
      const face = solid(new THREE.CircleGeometry(0.48, 32), 0xd4d0b8, 17.2, 2.08, -8.86);
      solid(new THREE.TorusGeometry(0.5, 0.035, 8, 32), 0x3b2f2f, 17.2, 2.08, -8.84);
      const hHand = solid(new THREE.BoxGeometry(0.05, 0.25, 0.02), 0x7f1d1d, 17.2, 2.08, -8.81);
      const mHand = solid(new THREE.BoxGeometry(0.03, 0.38, 0.02), 0x1e293b, 17.2, 2.08, -8.8);
      const drips: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        drips.push(solid(new THREE.SphereGeometry(0.042, 10, 8), 0x2c1810, 17.02 + i * 0.12, 1.35 - i * 0.22, -8.83));
      }
      const puddle = solid(new THREE.CircleGeometry(0.56, 24), 0x24130c, 17.2, 0.015, -8.46);
      puddle.rotation.x = -Math.PI / 2;
      paper('JAM PULANG DIHAPUS', 'DIKONVERSI JADI KOPI', 0.96, 0.28, 17.2, 1.24, -8.84);
      const uv = uvDecal('WAKTU LEMBUR BOCOR', 'HARAP PEL LANTAI KORIDOR', 1.0, 0.34, 17.2, 0.02, -8.46, 0x22d3ee);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        hHand.rotation.z = elapsed * 1.9;
        mHand.rotation.z = elapsed * 5.2;
        face.rotation.z = Math.sin(elapsed * 1.5) * 0.03;
        drips.forEach((d, idx) => {
          const cycle = (elapsed * 0.8 + idx * 0.25) % 1;
          d.position.y = 1.62 - cycle * 1.55;
          d.scale.set(0.85, 1.25, 0.85);
        });
        puddle.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.05);
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.1;
      });
    }, new THREE.Vector3(17.2, 1.65, -8.65)),
  },

  {
    id: 'annex_link_dinding_telapak_uv', title: 'Telapak Tangan Tinta UV di Lorong Utara', category: 'horror',
    room: 'link', anchorKey: 'door_room_north_access',
    baseline: 'Kedua dinding Lorong Penghubung Utara bersih tanpa cap telapak tangan maupun papan peringatan menggantung.',
    description: 'Puluhan cap telapak tangan menempel di kiri-kanan dinding Lorong Penghubung. Saat disorot senter UV, semuanya berpendar terang seperti meminta tolong.',
    apply: (ctx) => encounter(ctx, 'door_room_north_access', ({ group, paper, track, animate }) => {
      const handTex = track(createHandprintTexture());
      const handGeo = track(new THREE.PlaneGeometry(0.32, 0.34));
      const prints: Array<{ mat: THREE.MeshBasicMaterial; basePhase: number }> = [];
      const specs: Array<[number, number, number, number, number]> = [
        [20.115, 1.15, -11.35, Math.PI / 2, 0.22],
        [20.115, 1.68, -10.75, Math.PI / 2, -0.18],
        [20.115, 0.92, -10.15, Math.PI / 2, 0.35],
        [20.115, 1.88, -9.65, Math.PI / 2, -0.08],
        [21.885, 1.42, -11.45, -Math.PI / 2, -0.25],
        [21.885, 0.88, -10.85, -Math.PI / 2, 0.16],
        [21.885, 1.92, -10.25, -Math.PI / 2, -0.3],
        [21.885, 1.24, -9.62, -Math.PI / 2, 0.12],
      ];
      specs.forEach(([x, y, z, yaw, roll], idx) => {
        const mat = track(new THREE.MeshBasicMaterial({
          color: idx % 2 === 0 ? 0x22d3ee : 0xe879f9,
          map: handTex,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        }));
        const mesh = new THREE.Mesh(handGeo, mat);
        mesh.position.set(x, y, z);
        mesh.rotation.y = yaw;
        mesh.rotation.z = roll;
        group.add(mesh);
        prints.push({ mat, basePhase: idx * 0.65 });
      });

      const banner = paper('LORONG TRANSISI', 'JANGAN MENOLEH KE BELAKANG', 1.25, 0.34, 21.0, 2.7, -10.5, '#1e1b4b', '#f43f5e');
      animate((elapsed) => {
        const uv = isUvActive(ctx);
        banner.rotation.z = Math.sin(elapsed * 2.1) * 0.045;
        prints.forEach(({ mat, basePhase }) => {
          mat.opacity = uv ? 0.86 + Math.sin(elapsed * 4.2 + basePhase) * 0.12 : 0.32 + Math.sin(elapsed * 1.5 + basePhase) * 0.04;
        });
      });
    }, new THREE.Vector3(21.0, 1.55, -10.5)),
  },

  {
    id: 'annex_vault_amplop_gaji_melayang', title: 'Brankas Berdetak & Amplop Gaji Melayang', category: 'satire',
    room: 'vault', anchorKey: 'annex_vault_gate',
    baseline: 'Pintu brankas dan meja di dalam Brankas Jam Nol tenang tanpa amplop gaji melayang atau roda kunci hantu.',
    description: 'Roda kunci gaib berputar di depan gerbang brankas sementara amplop bertuliskan "SLIP GAJI RP 0" melayang menembus ruang bukti.',
    apply: (ctx) => encounter(ctx, 'annex_vault_gate', ({ solid, paper, uvDecal, animate }) => {
      const wheel = solid(new THREE.TorusGeometry(0.32, 0.04, 8, 24), 0xb45309, 21.0, 2.18, -0.46, 0xd97706, 0.75);
      const core = solid(new THREE.OctahedronGeometry(0.11, 0), 0xef4444, 21.0, 2.18, -0.46, 0xef4444, 1.0);
      const slips: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        slips.push(paper('SLIP GAJI: RP 0', 'POTONGAN LOYALITAS', 0.44, 0.25, 21.0, 1.75, -0.48, '#fef3c7', '#991b1b'));
      }
      const innerSlips: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        innerSlips.push(paper('BONUS: JANJI', 'CAIR TAHUN DEPAN', 0.46, 0.26, 21.2, 1.55, 2.2, '#fef3c7', '#7f1d1d'));
      }
      const uv = uvDecal('BRANKAS JAM NOL', 'GAJI LEMBUR DISITA SISTEM', 1.15, 0.34, 21.0, 2.68, -0.45, 0xfbbf24);

      animate((elapsed) => {
        wheel.rotation.z = elapsed * 1.4;
        core.rotation.y = -elapsed * 2.6;
        core.scale.setScalar(1 + Math.sin(elapsed * 5.0) * 0.18);
        slips.forEach((s, idx) => {
          const ang = elapsed * 1.2 + (idx * Math.PI) / 2;
          s.position.set(21.0 + Math.cos(ang) * 0.62, 1.92 + Math.sin(elapsed * 2.2 + idx) * 0.12, -0.48 + Math.sin(ang) * 0.12);
          s.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.18;
        });
        innerSlips.forEach((s, idx) => {
          const ang = -elapsed * 1.0 + (idx * Math.PI * 2) / 3;
          s.position.set(21.2 + Math.cos(ang) * 0.5, 1.5 + Math.sin(elapsed * 2.0 + idx) * 0.14, 2.2 + Math.sin(ang) * 0.5);
          s.rotation.y = ang;
        });
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.15;
      });
    }, new THREE.Vector3(21.0, 1.9, -0.48)),
  },

  {
    id: 'annex_server_kabel_ular_hidup', title: 'Kabel Server Menggeliat Seperti Ular', category: 'horror',
    room: 'server', anchorKey: 'annex_architecture',
    baseline: 'Kabel di Ruang Server terikat rapi di baki atas dan di belakang rak tanpa menjuntai atau menggeliat.',
    description: 'Ikatan kabel hitam-merah keluar dari rak server dan menggeliat naik ke plafon layaknya tentakel hidup, memancarkan pesan galat mengerikan.',
    apply: (ctx) => encounter(ctx, 'annex_architecture', ({ solid, paper, uvDecal, animate }) => {
      const segments: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
      for (let i = 0; i < 9; i++) {
        const y = 0.8 + i * 0.28;
        const seg = solid(new THREE.SphereGeometry(0.085 - i * 0.004, 10, 8), i % 2 === 0 ? 0x1e1b4b : 0x7f1d1d, 14.95, y, -1.55, 0x991b1b, i % 3 === 0 ? 0.7 : 0.15);
        segments.push({ mesh: seg, baseY: y, phase: i * 0.55 });
      }
      const alertSign = paper('ERROR 666: JIWA', 'SEDANG DI-BACKUP OTOMATIS', 0.98, 0.34, 15.55, 2.42, -1.55, '#18181b', '#ef4444');
      alertSign.rotation.y = Math.PI / 2;
      const uv = uvDecal('NODE_LEMBUR_13', 'KONEKSI TIDAK DAPAT DIPUTUS', 0.86, 0.28, 14.88, 1.5, -2.55, 0xe879f9);
      uv.mesh.rotation.y = Math.PI / 2;

      animate((elapsed) => {
        segments.forEach(({ mesh, baseY, phase }, idx) => {
          mesh.position.x = 14.96 + Math.sin(elapsed * 3.1 + phase) * (0.12 + idx * 0.025);
          mesh.position.z = -1.55 + Math.cos(elapsed * 2.4 + phase) * 0.16;
          mesh.position.y = baseY + Math.sin(elapsed * 2.0 + phase) * 0.03;
        });
        alertSign.position.y = 2.42 + Math.sin(elapsed * 2.6) * 0.05;
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.12;
      });
    }, new THREE.Vector3(15.3, 1.75, -1.55)),
  },

  {
    id: 'annex_arsip_laci_terbang_kertas', title: 'Laci Arsip Terbuka & Pusaran Dokumen', category: 'visual',
    room: 'archive', anchorKey: 'annex_architecture',
    baseline: 'Semua laci besi di Ruang Arsip tertutup rapat dan tidak ada kertas beterbangan di tengah ruangan.',
    description: 'Laci arsip tampak tertarik keluar melayang di udara sambil memuntahkan pusaran lembaran kontrak lama.',
    apply: (ctx) => encounter(ctx, 'annex_architecture', ({ solid, paper, uvDecal, animate }) => {
      const drawers: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        drawers.push(solid(new THREE.BoxGeometry(0.45, 0.24, 0.68), 0x64748b, 22.15, 0.8 + i * 0.42, -1.49));
      }
      const sheets: THREE.Mesh[] = [];
      for (let i = 0; i < 5; i++) {
        sheets.push(paper('KONTRAK HILANG', 'DIHAPUS TANPA JEJAK', 0.34, 0.42, 21.4, 1.5, -1.75));
      }
      const uv = uvDecal('ARSIP DIMUSNAHKAN', 'JAM LEMBUR TIDAK DIAKUI', 0.9, 0.3, 22.0, 1.25, -3.0, 0x22d3ee);
      uv.mesh.rotation.y = -Math.PI / 2;

      animate((elapsed) => {
        drawers.forEach((d, idx) => {
          d.position.x = 22.18 - Math.abs(Math.sin(elapsed * 1.1 + idx)) * 0.36;
          d.rotation.z = Math.sin(elapsed * 1.6 + idx) * 0.12;
        });
        sheets.forEach((s, idx) => {
          const ang = elapsed * 0.95 + (idx * Math.PI * 2) / 5;
          s.position.set(21.4 + Math.cos(ang) * 0.52, 1.42 + Math.sin(elapsed * 2.1 + idx) * 0.22, -1.75 + Math.sin(ang) * 0.52);
          s.rotation.y = -ang;
          s.rotation.x = Math.sin(elapsed * 1.8 + idx) * 0.22;
        });
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.11;
      });
    }, new THREE.Vector3(21.8, 1.48, -1.75)),
  },

  {
    id: 'annex_hrd_kertas_cuti_berdarah', title: 'Stempel HRD Menolak Cuti Secara Gaib', category: 'satire',
    room: 'hrd', anchorKey: 'field_hrd_stamp',
    baseline: 'Partisi meja kerja HRD rapi dan tidak ada stempel raksasa melayang di atas meja.',
    description: 'Stempel merah raksasa "CUTI DITOLAK" menghantam udara berulang kali di atas meja HRD sementara sosok pengawas kertas mengintip dari balik sekat.',
    apply: (ctx) => encounter(ctx, 'field_hrd_stamp', ({ solid, paper, uvDecal, animate }) => {
      solid(new THREE.BoxGeometry(0.55, 0.95, 0.06), 0x1e293b, 12.7, 1.72, -22.12);
      const eyeL = solid(new THREE.SphereGeometry(0.035, 10, 8), 0xef4444, 12.56, 1.98, -22.08, 0xef4444, 1.1);
      const eyeR = solid(new THREE.SphereGeometry(0.035, 10, 8), 0xef4444, 12.84, 1.98, -22.08, 0xef4444, 1.1);
      const stampHead = solid(new THREE.BoxGeometry(0.38, 0.14, 0.22), 0x991b1b, 11.6, 1.45, -21.65, 0x7f1d1d, 0.45);
      const stampGrip = solid(new THREE.CylinderGeometry(0.04, 0.06, 0.28, 10), 0x451a03, 11.6, 1.65, -21.65);
      const slips = [0, 1, 2].map((i) => paper('CUTI DITOLAK', 'TETAP MASUK SHIFT MALAM', 0.46, 0.28, 11.25 + i * 0.36, 1.15, -21.35, '#fee2e2', '#991b1b'));
      const uv = uvDecal('TIDAK ADA HARI LIBUR', 'REVISI TERUS SAMPAI PENSIUN', 1.25, 0.36, 12.7, 2.38, -22.08, 0xf43f5e);

      animate((elapsed) => {
        const thump = Math.abs(Math.sin(elapsed * 3.4));
        stampHead.position.y = 1.14 + thump * 0.45;
        stampGrip.position.y = 1.34 + thump * 0.45;
        const glow = 0.8 + Math.sin(elapsed * 5.0) * 0.3;
        eyeL.scale.setScalar(glow);
        eyeR.scale.setScalar(glow);
        slips.forEach((s, i) => {
          s.position.y = 1.12 + Math.sin(elapsed * 2.1 + i * 0.9) * 0.12;
          s.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.12;
        });
        uv.material.opacity = isUvActive(ctx) ? 0.95 : 0.12;
      });
    }, new THREE.Vector3(12.3, 1.55, -21.85)),
  },

  {
    id: 'annex_direksi_kursi_kosong_berputar', title: 'Sosok Berdasi Berputar di Kursi Direktur', category: 'horror',
    room: 'director', anchorKey: 'field_director_tray',
    baseline: 'Kursi di belakang meja Direktur menghadap ke meja kerja dan tidak berputar sendiri.',
    description: 'Bayangan jas berdasi merah tanpa wajah duduk di balik meja Direktur, berputar 360 derajat tanpa henti di bawah tulisan kontrak abadi.',
    apply: (ctx) => encounter(ctx, 'field_director_tray', ({ group, solid, paper, uvDecal, animate }) => {
      const fig = new THREE.Group();
      fig.position.set(18.1, 0, -22.45);
      group.add(fig);

      const torso = solid(new THREE.BoxGeometry(0.46, 0.72, 0.22), 0x0f172a, 0, 1.05, 0);
      const tie = solid(new THREE.BoxGeometry(0.08, 0.44, 0.03), 0xbe123c, 0, 1.02, 0.12, 0x9f1239, 0.65);
      const shoulders = solid(new THREE.BoxGeometry(0.62, 0.14, 0.24), 0x090d16, 0, 1.38, 0);
      fig.add(torso, tie, shoulders);

      const holo = paper('REVISI KE-100', 'JANGAN MATIKAN LAPTOP', 1.1, 0.35, 18.1, 1.75, -21.65, '#1e1b4b', '#f43f5e');
      const uv = uvDecal('TANDA TANGAN KONTRAK', 'LEMBUR SEUMUR HIDUP', 1.0, 0.32, 18.1, 0.86, -21.35, 0xe879f9);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        fig.rotation.y = elapsed * 1.65;
        holo.position.y = 1.75 + Math.sin(elapsed * 2.4) * 0.06;
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.12;
      });
    }, new THREE.Vector3(18.1, 1.35, -22.05)),
  },

  {
    id: 'annex_creative_pantone_menetes', title: 'Palet Warna Menetes & Manekin Menoleh', category: 'satire',
    room: 'creative', anchorKey: 'field_creative_press',
    baseline: 'Meja gambar timur Studio Creative hanya berisi kertas sketsa dan gulungan sampel.',
    description: 'Kartu warna Pantone melayang dan meneteskan cat menyala di atas meja Creative sementara manekin kayu memutar kepalanya menatap ke arahmu.',
    apply: (ctx) => encounter(ctx, 'field_creative_press', ({ group, solid, paper, uvDecal, animate }) => {
      const paletteColors = [0x0f172a, 0xe11d48, 0x7c3aed, 0x06b6d4, 0xf59e0b];
      const cards: THREE.Mesh[] = [];
      paletteColors.forEach((col, i) => {
        const card = solid(new THREE.BoxGeometry(0.18, 0.42, 0.02), col, 24.55 + i * 0.15, 1.55, -20.42, col, 0.45);
        card.rotation.z = (i - 2) * 0.18;
        cards.push(card);
      });

      const mannequinBody = solid(new THREE.CylinderGeometry(0.12, 0.16, 0.46, 10), 0xc29b6f, 24.85, 1.24, -19.98);
      const headPivot = new THREE.Group();
      headPivot.position.set(24.85, 1.62, -19.98);
      group.add(headPivot);
      const head = solid(new THREE.SphereGeometry(0.13, 14, 12), 0xd4b083, 0, 0, 0);
      const eyeL = solid(new THREE.SphereGeometry(0.018, 8, 6), 0x111827, -0.045, 0.02, 0.11);
      const eyeR = solid(new THREE.SphereGeometry(0.018, 8, 6), 0x111827, 0.045, 0.02, 0.11);
      headPivot.add(head, eyeL, eyeR);

      const drops = [0, 1, 2].map((i) => solid(new THREE.SphereGeometry(0.032, 8, 8), 0xe11d48, 24.68 + i * 0.18, 1.2, -20.38, 0xe11d48, 0.8));
      paper('HEX #FF0033', 'WARNA REVISI PUKUL 03:00', 0.84, 0.26, 24.85, 2.02, -20.35, '#18181b', '#fb7185');
      const uv = uvDecal('BRIEF DIUBAH MENDADAK', 'SIMPAN FILE SEBELUM HILANG', 0.96, 0.3, 24.85, 0.845, -20.25, 0x22d3ee);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        mannequinBody.position.y = 1.24 + Math.sin(elapsed * 2.0) * 0.04;
        headPivot.position.y = 1.62 + Math.sin(elapsed * 2.0) * 0.04;
        headPivot.lookAt(ctx.camera.position.x, headPivot.position.y, ctx.camera.position.z);
        cards.forEach((c, i) => {
          c.position.y = 1.55 + Math.sin(elapsed * 2.3 + i * 0.7) * 0.06;
        });
        drops.forEach((d, i) => {
          const cycle = (elapsed * 0.9 + i * 0.33) % 1;
          d.position.y = 1.35 - cycle * 0.48;
        });
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.1;
      });
    }, new THREE.Vector3(24.85, 1.48, -20.2)),
  },

  {
    id: 'annex_meeting_proyektor_kursi_melayang', title: 'Proyektor Mata Merah & Kursi Terbalik', category: 'horror',
    room: 'meeting', anchorKey: 'field_meeting_tray',
    baseline: 'Proyektor Ruang Rapat padam dan seluruh kursi berpijak tegak di lantai.',
    description: 'Proyektor plafon memancarkan sorotan merah menyala ke layar rapat sementara dua kursi kantor melayang terbalik berputar di atas meja.',
    apply: (ctx) => encounter(ctx, 'field_meeting_tray', ({ group, solid, paper, uvDecal, track, animate }) => {
      const beamMat = track(new THREE.MeshBasicMaterial({
        color: 0xe11d48, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
      }));
      const lensPos = new THREE.Vector3(29.0, 3.16, -19.61);
      const screenPos = new THREE.Vector3(29.0, 1.88, -23.36);
      const beamVec = lensPos.clone().sub(screenPos);
      const beamGeo = track(new THREE.CylinderGeometry(0.05, 0.44, beamVec.length(), 20, 1, true));
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.copy(screenPos).addScaledVector(beamVec, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamVec.clone().normalize());
      group.add(beam);

      paper('RAPAT DARURAT', 'TIDAK ADA YANG BOLEH PULANG', 2.45, 1.08, 29.0, 1.92, -23.36, '#1f0812', '#f43f5e');
      const eye = solid(new THREE.SphereGeometry(0.16, 16, 12), 0xf43f5e, 29.0, 2.25, -23.32, 0xe11d48, 1.2);
      eye.scale.set(1.2, 0.75, 0.25);

      const upsideChairs: THREE.Group[] = [];
      for (const x of [28.25, 29.75]) {
        const ch = new THREE.Group();
        ch.position.set(x, 2.18, -21.1);
        ch.rotation.z = Math.PI;
        const seat = solid(new THREE.BoxGeometry(0.48, 0.08, 0.48), 0x334155, 0, 0, 0);
        const back = solid(new THREE.BoxGeometry(0.46, 0.52, 0.06), 0x334155, 0, 0.28, -0.21);
        const base = solid(new THREE.CylinderGeometry(0.04, 0.18, 0.36, 8), 0x64748b, 0, -0.22, 0);
        ch.add(seat, back, base);
        group.add(ch);
        upsideChairs.push(ch);
      }

      const uv = uvDecal('PESERTA TERJEBAK SELAMANYA', 'RAPAT BELUM ADA NOTULENNYA', 1.3, 0.38, 29.0, 0.835, -21.0, 0x22d3ee);
      uv.mesh.rotation.x = -Math.PI / 2;

      animate((elapsed) => {
        beamMat.opacity = 0.12 + Math.sin(elapsed * 4.5) * 0.05;
        eye.scale.y = 0.75 + Math.sin(elapsed * 5.2) * 0.12;
        upsideChairs.forEach((ch, idx) => {
          ch.position.y = 2.18 + Math.sin(elapsed * 1.9 + idx * 1.4) * 0.09;
          ch.rotation.y = elapsed * (idx === 0 ? 0.75 : -0.75);
        });
        uv.material.opacity = isUvActive(ctx) ? 0.94 : 0.11;
      });
    }, new THREE.Vector3(29.0, 1.95, -22.1)),
  },
];
