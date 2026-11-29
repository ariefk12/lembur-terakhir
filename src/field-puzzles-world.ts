import * as THREE from 'three';
import { FIELD_STATIONS, getFieldPuzzleSummary, type FieldActionId, type FieldPuzzlesState } from './field-puzzles';
import type { GraphicsQuality, Interactable } from './types';

export function buildFieldPuzzlesWorld(scene: THREE.Scene, camera: THREE.PerspectiveCamera, onAction: (action: FieldActionId) => void) {
  const root = new THREE.Group(); root.name = 'fieldPuzzleFixtures'; scene.add(root);
  const held = new THREE.Group(); held.name = 'fieldPuzzleCarriedItems'; camera.add(held);
  const props: Record<string, THREE.Object3D> = {};
  const interactables: Interactable[] = [];
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const metal = new THREE.MeshStandardMaterial({ color: 0x617c72, roughness: .72, metalness: .25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a302f, roughness: .85 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xc3c3a1, roughness: .98 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb3a16a, roughness: .76 });
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x4e6d61, roughness: .78 });
  const solid = (parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new THREE.Mesh(box, mat); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
  };
  const texture = (title: string, subtitle: string, accent = '#c4bf92') => {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 320;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#19312c'; ctx.fillRect(0, 0, 768, 320); ctx.strokeStyle = accent; ctx.lineWidth = 7; ctx.strokeRect(7, 7, 754, 306);
      ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = 'bold 65px sans-serif'; ctx.fillText(title, 384, 125, 710);
      ctx.fillStyle = '#c4ceb4'; ctx.font = '34px monospace'; ctx.fillText(subtitle, 384, 227, 710);
    }
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; return map;
  };
  const label = (parent: THREE.Object3D, title: string, subtitle: string, x: number, y: number, z: number, w: number, h: number, flat = false, accent?: string) => {
    const map = texture(title, subtitle, accent);
    const mesh = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map, roughness: .95, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z); mesh.scale.set(w, h, 1); if (flat) mesh.rotation.x = -Math.PI / 2;
    parent.add(mesh); return mesh;
  };
  const fixture = (key: string, x: number, y: number, z: number, yaw = 0) => {
    const object = new THREE.Group(); object.name = key; object.position.set(x, y, z); object.rotation.y = yaw;
    root.add(object); props[key] = object; return object;
  };
  const cassette = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const object = new THREE.Group(); object.position.set(x, y, z); parent.add(object);
    solid(object, dark, 0, 0, 0, .29, .18, .042);
    label(object, 'BACKUP', 'SERVER / SALINAN', 0, .025, .024, .25, .092);
    const spoolGeometry = new THREE.RingGeometry(.018, .032, 14);
    for (const side of [-1, 1]) {
      const spool = new THREE.Mesh(spoolGeometry, paper); spool.position.set(side * .073, -.035, .025); object.add(spool);
    }
    return object;
  };

  const server = fixture('field_server_deck', 18.4, 1.3, .45, -Math.PI / 2);
  solid(server, metal, 0, 0, -.02, .58, .62, .13);
  label(server, 'BACKUP SERVER', 'AMBIL KASET → ARSIP', 0, .19, .051, .51, .21);
  const sourceTape = cassette(server, 0, -.1, .062);
  const archive = fixture('field_archive_reader', 19.55, 1.3, -5.08);
  solid(archive, metal, 0, 0, -.015, .77, .77, .13);
  const screen = label(archive, 'PEMBACA ARSIP', '1 BALIK · 2 PUTAR · 3 SALIN', 0, .23, .054, .7, .23); screen.name = 'fieldArchiveScreen';
  solid(archive, dark, 0, -.025, .062, .4, .21, .022);
  const insertedTape = cassette(archive, 0, -.025, .082);
  const buttons: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const button = solid(archive, brass.clone(), -.23 + i * .23, -.22, .083, .17, .075, .055);
    buttons.push(button);
  }
  label(archive, '◀◀      ▶      ●', 'PUTAR BALIK  /  PUTAR  /  SALIN', 0, -.32, .06, .7, .1);
  const copiedTape = cassette(archive, .26, .04, .077); copiedTape.scale.setScalar(.54);

  const hrd = fixture('field_hrd_stamp', 13.35, .86, -18.4);
  const sourceForm = label(hrd, 'SERAH TERIMA', 'HRD / BAWA KE CREATIVE', -.06, .015, 0, .44, .3, true);
  solid(hrd, dark, .23, .045, 0, .12, .07, .09); solid(hrd, brass, .23, .115, 0, .075, .09, .055);
  const creative = fixture('field_creative_press', 22.1, .86, -20.35);
  solid(creative, metal, 0, .015, 0, .5, .08, .4);
  const pressArm = solid(creative, dark, 0, .14, -.09, .52, .11, .21);
  label(creative, 'SALIN KARBON', 'MASUKKAN FORMULIR HRD', 0, .205, -.05, .48, .17, true);
  const copySheet = label(creative, 'SALINAN SIAP', 'PILIH BAKI DIREKSI / RAPAT', 0, .065, .1, .34, .21, true);
  const director = fixture('field_director_tray', 18.9, .86, -21.4);
  const meeting = fixture('field_meeting_tray', 29.6, .86, -18.2);
  const tray = (parent: THREE.Object3D, title: string, subtitle: string) => {
    solid(parent, trayMat, 0, .035, 0, .45, .07, .35);
    label(parent, title, subtitle, 0, .09, -.14, .43, .17);
    return label(parent, 'DITERIMA', 'SALINAN / JAM NOL', 0, .076, .035, .31, .21, true);
  };
  const auditDocument = tray(director, 'AUDIT', 'PENERIMA: DIREKSI');
  const teamDocument = tray(meeting, 'LINDUNGI TIM', 'PENERIMA: TIM RAPAT');

  const heldTape = cassette(held, -.3, -.28, -.64); heldTape.rotation.set(.08, .18, -.12);
  const heldForm = label(held, 'SERAH TERIMA', 'HRD → CREATIVE → TUJUAN', .3, -.31, -.69, .25, .19);
  heldForm.rotation.set(-.28, -.16, .1);
  const stamps: Array<{ object: THREE.Object3D; position: THREE.Vector3; rotation: THREE.Euler; scale: THREE.Vector3 }> = Object.values(props).map((object) => ({ object, position: object.position.clone(), rotation: object.rotation.clone(), scale: object.scale.clone() }));
  let active = false, previousCarbon = '', pressAge = 0;
  FIELD_STATIONS.forEach((station) => {
    interactables.push({ id: `field_${station.action}`, label: station.label,
      hint: `Puzzle fisik opsional · ${station.puzzleId === 'tape' ? 'Server → Arsip' : 'HRD → Creative → Direksi / Rapat'}`,
      position: new THREE.Vector3(station.position.x, station.position.y, station.position.z), radius: station.radius,
      onInteract: () => onAction(station.action) });
  });
  const update = (dt: number, _elapsed: number, state: FieldPuzzlesState) => {
    sourceTape.visible = state.tapeStage === 'waiting';
    insertedTape.visible = state.tapeStage === 'inserted' || state.tapeStage === 'completed';
    copiedTape.visible = state.tapeStage === 'completed';
    sourceForm.visible = state.carbonStage === 'waiting';
    copySheet.visible = state.carbonStage === 'copy' || state.carbonStage === 'completed';
    auditDocument.visible = state.carbonStage === 'completed' && state.handoff === 'audit';
    teamDocument.visible = state.carbonStage === 'completed' && state.handoff === 'protect';
    heldTape.visible = active && state.tapeStage === 'carrying';
    heldForm.visible = active && (state.carbonStage === 'blank' || state.carbonStage === 'copy');
    const halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * .64;
    const carriedScale = THREE.MathUtils.clamp(halfWidth / .4, .4, 1);
    heldTape.position.x = -Math.min(.3, halfWidth * .48); heldTape.scale.setScalar(carriedScale);
    heldForm.position.x = Math.min(.3, halfWidth * .48); heldForm.scale.set(.25 * carriedScale, .19 * carriedScale, 1);
    if (previousCarbon === 'blank' && state.carbonStage === 'copy') pressAge = .7;
    previousCarbon = state.carbonStage;
    pressAge = Math.max(0, pressAge - (Number.isFinite(dt) ? Math.max(0, dt) : 0));
    pressArm.rotation.x = pressAge > 0 ? Math.sin(pressAge / .7 * Math.PI) * .35 : 0;
    buttons.forEach((button, index) => { (button.material as THREE.MeshStandardMaterial).color.setHex(state.tapeStage === 'completed' || (state.tapeStage === 'inserted' && index < state.tapeStep) ? 0x7bba92 : 0xb3a16a); });
    for (const interaction of interactables) {
      const action = interaction.id.slice(6) as FieldActionId;
      interaction.enabled = active && (['rewind', 'play', 'copy'].includes(action) ? state.tapeStage === 'inserted' : action === 'insert_tape' ? state.tapeStage !== 'inserted' : true);
      const puzzle = ['take_tape', 'insert_tape', 'rewind', 'play', 'copy'].includes(action) ? 'tape' : 'carbon';
      interaction.hint = getFieldPuzzleSummary(state, puzzle).objective;
    }
  };
  const reset = () => {
    stamps.forEach(({ object, position, rotation, scale }) => { object.position.copy(position); object.rotation.copy(rotation); object.scale.copy(scale); });
    previousCarbon = ''; pressAge = 0; pressArm.rotation.x = 0;
  };
  const setQuality = (quality: GraphicsQuality) => {
    root.traverse((object) => { const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = quality === 'high'; mesh.receiveShadow = quality === 'high'; } });
    held.traverse((object) => { const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = false; mesh.receiveShadow = false; } });
  };
  const setActive = (value: boolean) => { active = value; root.visible = value; held.visible = value; if (!value) interactables.forEach((interaction) => { interaction.enabled = false; }); };
  setQuality('medium'); setActive(false);
  return { root, props, interactables, update, reset, setQuality, setActive,
    getSnapshot: () => ({ active, carriedTape: heldTape.visible && held.visible, carriedForm: heldForm.visible && held.visible,
      sourceTape: sourceTape.visible, insertedTape: insertedTape.visible, copiedTape: copiedTape.visible,
      sourceForm: sourceForm.visible, copiedForm: copySheet.visible, auditDocument: auditDocument.visible, teamDocument: teamDocument.visible }) };
}
