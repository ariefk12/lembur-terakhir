import * as THREE from 'three';
import type { Interactable } from './types';
import { aulaAction, aulaObjective, AULA_CREW_TEXT, AULA_SHEET_TEXT, createAulaCase, type AulaAction, type AulaCaseState, type AulaEffect } from './aula-case';

export interface AulaSenses {
  enabled: boolean;
  active: boolean;
  player: { x: number; y?: number; z: number };
  difficulty?: string;
  reduced?: boolean;
  hidden?: boolean;
}
export interface AulaCallbacks {
  onAction(id: AulaAction): void;
  onWarning?(message: string): void;
  onCue?(cue: 'step' | 'appear' | 'lamp' | 'applause', position: THREE.Vector3): void;
  onCaught?(pose: { x: number; y: number; z: number; yaw: number }): void;
  onEvidence?(id: string, title: string, note: string): void;
  onModalChange?(open: boolean): void;
  onRotate?(player: { x: number; z: number }): boolean;
  onAim?(point: { x: number; y: number; z: number }): void;
}
export const AULA_CASE_STATIONS: Array<{ id: AulaAction; x: number; z: number; y?: number; radius: number; label: string }> = [
  { id: 'peek_g1325', x: -25.8, z: 37.6, radius: 1.5, label: 'Kaca Loket · Intip Kursi G-13' },
  { id: 'board_aula25', x: -24.5, z: 31.5, y: 2, radius: 1.9, label: 'Bilik Lampu · Sakelar dan Aba-aba' },
  { id: 'sheet_aula25', x: -46, z: 45, radius: 1.6, label: 'Ruang Rias · Baca Lembar Laras' },
  { id: 'crew_list25', x: -24.5, z: 41.5, radius: 1.45, label: 'Loket · Baca Daftar Kru' },
];
const ROTATE_POINT = { x: -49, z: 40.3, radius: 1.65 };
const LATCH_POINT = { x: -30, z: 46.2, radius: 1.4 };
const CHAIR = { x: -33, z: 37.5 };
const CIRCLES = [-48, -45, -42];
const CIRCLE_Z = 37;
const CIRCLE_RADIUS = 1.75;
export const inAula25 = (p: { x: number; z: number }) => p.x >= -50 && p.x <= -21.6 && p.z >= 29.6 && p.z <= 47;
export function aulaLitAt(s: AulaCaseState, x: number, z: number): boolean {
  return CIRCLES.some((cx, index) => s.lamps[index] && Math.hypot(x - cx, z - CIRCLE_Z) <= CIRCLE_RADIUS);
}
export function buildAulaWorld(root: THREE.Object3D, camera: THREE.PerspectiveCamera, sharedColliders: THREE.Box3[], callbacks: AulaCallbacks) {
  const group = new THREE.Group(); group.name = 'aula_case25'; root.add(group);
  const colliders: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const props: Record<string, THREE.Object3D> = { aula_case25: group };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .84 }));
    return materials.get(color)!;
  };
  const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(cube, material(color)); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
  };
  const sign = (text: string[], x: number, y: number, z: number, w: number, h: number, yaw = 0) => {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 400;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; group.add(mesh);
    const draw = (lines: string[]) => {
      ctx.fillStyle = '#202c2a'; ctx.fillRect(0, 0, 1024, 400); ctx.strokeStyle = '#d3b27f'; ctx.lineWidth = 9; ctx.strokeRect(9, 9, 1006, 382);
      ctx.textAlign = 'center'; lines.forEach((line, i) => { ctx.fillStyle = i ? '#e4dcc3' : '#f1cc8c'; ctx.font = `${i ? '' : 'bold '}42px monospace`; ctx.fillText(line, 512, 90 + i * 95, 980); }); texture.needsUpdate = true;
    };
    draw(text); return { mesh, draw };
  };
  sign(['KURSI G-13', 'INTIP LEWAT KACA', 'E / INTERAKSI'], -26.85, 2.5, 37.5, 2.5, .9, Math.PI / 2);
  sign(['3 SOROT · PEMAIN PENGGANTI', 'CELAH GELAP MEMUTUS LANGKAH', 'COBA DARI BILIK LAMPU'], -39.8, 2.65, 36.5, 5, 1.2, Math.PI / 2);
  sign(['RUANG RIAS', 'COCOKKAN PINTU PADA SET', 'TUAS DI SAYAP KIRI →'], -49.7, 2.45, 39, 3, .9, Math.PI / 2);
  box(0x5e5b46, -24.5, 1.35, 30.15, 2.5, 1.3, .65);
  colliders.push(new THREE.Box3(new THREE.Vector3(-25.75, 0, 29.825), new THREE.Vector3(-23.25, 2, 30.475)));
  sign(['BILIK LAMPU', '1 · 2 · 3 / ABA-ABA', 'E / INTERAKSI'], -24.5, 2.75, 30.52, 2.6, .9);
  const switchLamps = [0, 1, 2].map(index => {
    const x = -25.15 + index * .65;
    box(0x182d27, x, 2.05, 30.52, .19, .3, .1);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0x564f37 }));
    lamp.position.set(x, 2.35, 30.52); group.add(lamp); return lamp;
  });
  const list = sign(['DAFTAR KRU', 'NAMA-NAMA MEMUDAR', 'KURSI G-13'], -24.5, 1.7, 42.82, 2.6, 1.1, Math.PI);
  props.aula_crew_list25 = list.mesh;
  const sheet = sign(['ABA-ABA LARAS', 'RIAS → TIRAI → KRU', 'E / INTERAKSI · BACA'], -46, 1.6, 46.72, 2.5, .85, Math.PI);
  props.aula_sheet25 = sheet.mesh;
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), new THREE.MeshStandardMaterial({ color: 0x718d8b, metalness: .8, roughness: .25, side: THREE.DoubleSide })); mirror.position.set(-49.65, 2.25, 34); mirror.rotation.y = Math.PI / 2; group.add(mirror);
  const makeupBulbs = [-.8, .8].map(dx => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9b845a })); mesh.position.set(-49.6, 2.25, 34 + dx); group.add(mesh); return mesh; });
  const makeupLight = new THREE.PointLight(0xffd8a3, 0, 9, 1.5); makeupLight.position.set(-48.7, 2.3, 34); group.add(makeupLight);
  const seatRoot = new THREE.Group(); seatRoot.name = 'aula_chair_g1325'; seatRoot.position.set(CHAIR.x, 0, CHAIR.z); group.add(seatRoot); props.aula_chair_g1325 = seatRoot;
  box(0x7b4d45, 0, .75, .22, .82, .95, .14, seatRoot);
  const cushion = box(0x9e6a52, 0, .54, -.08, .78, .16, .72, seatRoot);
  for (const dx of [-.36, .36]) box(0x34423b, dx, .3, .1, .08, .6, .5, seatRoot);
  colliders.push(new THREE.Box3(new THREE.Vector3(CHAIR.x - .48, 0, CHAIR.z - .5), new THREE.Vector3(CHAIR.x + .48, 1.3, CHAIR.z + .45)));
  sign(['G-13'], CHAIR.x, 1.3, CHAIR.z + .32, .8, .3);
  const spirit = new THREE.Group(); spirit.name = 'aula_pemain_pengganti25'; group.add(spirit); props.aula_pemain_pengganti25 = spirit;
  const torso = box(0x8f9c88, 0, 1.1, 0, .5, .95, .3, spirit);
  torso.material = new THREE.MeshStandardMaterial({ color: 0x8f9c88, emissive: 0x64765f, emissiveIntensity: .35, roughness: .9 });
  box(0x1a2525, 0, .35, 0, .42, .65, .27, spirit);
  const head = new THREE.Group(); head.position.y = 1.78; spirit.add(head);
  const face = box(0xd9c7a0, 0, 0, 0, .28, .34, .28, head);
  face.material = new THREE.MeshStandardMaterial({ color: 0xc9d1b4, emissive: 0xc9d1b4, emissiveIntensity: .55, fog: false, roughness: 1 });
  box(0x202c2a, 0, .13, -.02, .32, .16, .3, head);
  for (const side of [-1, 1]) {
    box(0x283a31, side * .34, 1.05, 0, .16, .85, .18, spirit);
    box(0x222c27, side * .075, .015, .145, .055, .025, .012, head);
  }
  box(0xc2ac7b, .19, .92, .13, .1, .13, .06, spirit);
  spirit.userData.title = 'Danu · Pemain Pengganti'; spirit.userData.isThreatActive = false; spirit.visible = false;
  const discs = CIRCLES.map((x, index) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf1c46f, transparent: true, opacity: .33, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(CIRCLE_RADIUS, 48), mat); disc.position.set(x, .025, CIRCLE_Z); disc.rotation.x = -Math.PI / 2; group.add(disc);
    const edge = new THREE.Mesh(new THREE.RingGeometry(CIRCLE_RADIUS - .055, CIRCLE_RADIUS, 48), new THREE.MeshBasicMaterial({ color: 0xffdd95, side: THREE.DoubleSide, toneMapped: false })); edge.position.copy(disc.position).y = .03; edge.rotation.x = disc.rotation.x; group.add(edge);
    const spot = new THREE.SpotLight(0xffd78d, 0, 8, Math.atan(CIRCLE_RADIUS / 3.7), .1, 1.2); spot.position.set(x, 3.8, CIRCLE_Z); spot.target.position.set(x, 0, CIRCLE_Z); group.add(spot, spot.target);
    sign([`SOROT ${index + 1}`], x, .04, CIRCLE_Z - 1.4, .9, .3).mesh.rotation.x = -Math.PI / 2;
    return { disc, edge, spot };
  });
  const curtainA = box(0x763e42, -40.2, 1.8, 33.55, .12, 3.6, 5.7);
  const curtainB = box(0x763e42, -40.2, 1.8, 39.5, .12, 3.6, 5.7);
  props.aula_curtain25 = curtainA; props.aula_makeup25 = makeupLight;
  const crew = new THREE.Group(); crew.name = 'aula_kru25'; group.add(crew); props.aula_kru25 = crew;
  for (const [index, z] of [34, 37, 40].entries()) {
    const figure = new THREE.Group(); figure.position.set(-48.7, 0, z); crew.add(figure);
    box([0x606e65, 0x766e5a, 0x697d7c][index], 0, 1, 0, .46, 1.2, .32, figure);
    box(0xd0c09c, 0, 1.8, 0, .29, .36, .27, figure);
    box(0x26362e, 0, .28, 0, .35, .5, .24, figure);
  }
  const crewSpot = new THREE.PointLight(0xffe5b4, 0, 20, 1.3); crewSpot.position.set(-46.5, 3, 37); group.add(crewSpot);
  for (const station of AULA_CASE_STATIONS) {
    const target: Interactable = { id: station.id, label: station.label, hint: 'Kursi G-13 · E / Interaksi', position: new THREE.Vector3(station.x, station.y ?? 1.35, station.z), radius: station.radius, enabled: false, onInteract: () => callbacks.onAction(station.id) };
    interactables.push(target);
  }
  let state = createAulaCase();
  let senses: AulaSenses = { enabled: false, active: false, player: { x: 0, z: 0 } };
  let panel: HTMLDivElement | null = null, hud: HTMLElement | null = null, style: HTMLStyleElement | null = null;
  let mode: 'board' | 'note' | null = null;
  let noteTitle = 'Lembar Aba-aba Laras';
  let lastList = false, lastStep = -100, lastClap = -100, lastHUD = '';
  let targetFold = 1;
  const atBoard = () => Math.hypot(senses.player.x + 24.5, senses.player.z - 31.5) <= 2.15;
  const direction = new THREE.Vector3(), toward = new THREE.Vector3(), hit = new THREE.Vector3(), ray = new THREE.Ray();
  const clear = (from: { x: number; y?: number; z: number }, to: { x: number; y?: number; z: number }) => {
    const origin = new THREE.Vector3(from.x, from.y ?? 1.5, from.z), end = new THREE.Vector3(to.x, to.y ?? 1.5, to.z), distance = origin.distanceTo(end);
    if (distance < .05) return true;
    ray.set(origin, end.sub(origin).normalize());
    return !sharedColliders.some(b => !b.isEmpty() && b.max.y > .2 && ray.intersectBox(b, hit) && hit.distanceTo(origin) > .08 && hit.distanceTo(origin) < distance - .15);
  };
  const close = () => {
    if (!mode) return; const fromBoard = mode === 'board'; mode = null; if (panel) panel.hidden = true; callbacks.onModalChange?.(false);
    if (fromBoard) callbacks.onAim?.(state.finished ? { ...CHAIR, y: 1.5 } : { x: -45, y: 1.5, z: 37 });
  };
  const ensureUI = () => {
    if (!style?.isConnected) {
      style = document.createElement('style'); style.textContent = `body.is-aula25 #lt20-objective{display:none}#lt25-aula-modal[hidden],#lt25-aula-hud[hidden]{display:none}#lt25-aula-modal{position:fixed;inset:0;z-index:180;background:#05110fdf;display:grid;place-items:center;padding:14px;font:14px/1.65 monospace;color:#eee4c9}#lt25-aula-modal .aula-panel{width:min(660px,100%);max-height:calc(100dvh - 28px);overflow:auto;background:#142c28;border:1px solid #b8a87f;padding:20px;box-sizing:border-box}#lt25-aula-modal h2{font-size:21px;margin:0 0 10px}#lt25-aula-modal p{white-space:pre-line;margin:10px 0}#lt25-aula-modal button{font:inherit;min-height:44px;padding:9px 11px;border:1px solid #a59773;background:#2b473d;color:#f2dfaf;cursor:pointer}#lt25-aula-modal .aula-buttons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}#lt25-aula-modal button[aria-pressed=true]{background:#836d3f}#lt25-aula-modal [data-aula-message]{border-left:3px solid #d9bd79;padding:6px 12px}#lt25-aula-hud{position:fixed;bottom:124px;left:12px;z-index:42;max-width:315px;padding:9px 12px;border:1px solid #c5b17d;background:#172e2bee;color:#eee0bd;font:11px/1.65 monospace;pointer-events:none}@media(max-width:640px){#lt25-aula-hud{bottom:calc(155px + env(safe-area-inset-bottom,0px));left:8px;max-width:calc(100vw - 40px);font-size:10px;padding:7px}#lt25-aula-modal{padding:8px}#lt25-aula-modal .aula-panel{padding:14px;max-height:calc(100dvh - 16px)}#lt25-aula-modal .aula-buttons{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-height:500px){#lt25-aula-hud{left:232px;bottom:18px;max-width:min(300px,calc(100vw - 440px));font-size:9px}}`;
      document.head.append(style);
    }
    if (!hud?.isConnected) { hud = document.createElement('aside'); hud.id = 'lt25-aula-hud'; hud.hidden = true; document.body.append(hud); }
    if (!panel?.isConnected) {
      panel = document.createElement('div'); panel.id = 'lt25-aula-modal'; panel.className = 'interactive-ui'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Kursi G-13');
      panel.innerHTML = '<section class="aula-panel"><h2></h2><p data-aula-objective></p><div class="aula-buttons"></div><p data-aula-message role="status"></p><button type="button" data-aula-close>Kembali ke aula</button></section>';
      panel.addEventListener('click', event => { const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!button) return; if (button.hasAttribute('data-aula-close')) close(); else if (button.dataset.aulaAction) callbacks.onAction(button.dataset.aulaAction as AulaAction); });
      panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } });
      document.body.append(panel);
    }
  };
  const renderPanel = (message?: string) => {
    if (!mode || !panel) return;
    panel.querySelector('h2')!.textContent = mode === 'board' ? 'Bilik Lampu · Kursi G-13' : noteTitle;
    panel.querySelector('[data-aula-objective]')!.textContent = mode === 'board' ? `${aulaObjective(state)}${state.applause && !state.finished ? '\n[Tepuk tangan dari kursi G-13]' : ''}` : '';
    const buttons = panel.querySelector<HTMLElement>('.aula-buttons')!;
    if (mode === 'board') {
      buttons.innerHTML = [0, 1, 2].map(index => `<button type="button" data-aula-action="lamp_${index}25" aria-pressed="${state.lamps[index]}">Sorot ${index + 1} · ${state.lamps[index] ? 'Nyala' : 'Padam'}</button>`).join('')
        + '<button type="button" data-aula-action="demo_aula25">Contoh tiga sorot</button><button type="button" data-aula-action="makeup_aula25">Lampu meja rias</button><button type="button" data-aula-action="curtain_aula25">Buka tirai</button><button type="button" data-aula-action="crew_spot25">Sorot kru</button><button type="button" data-aula-action="hint_aula25">Baca petunjuk</button>';
    } else buttons.replaceChildren();
    if (message !== undefined) panel.querySelector('[data-aula-message]')!.textContent = message;
  };
  const open = (nextMode: 'board' | 'note', message: string) => {
    ensureUI(); const wasOpen = !!mode; mode = nextMode; renderPanel(message); panel!.hidden = false;
    if (!wasOpen) callbacks.onModalChange?.(true);
    panel!.querySelector<HTMLButtonElement>('[data-aula-close]')!.focus();
  };
  const sync = (dt = 0) => {
    const nearby = senses.enabled && inAula25(senses.player);
    group.visible = senses.enabled;
    const isSeat = state.apparition === 'seated' && !state.demo || state.finished;
    spirit.visible = senses.enabled && (isSeat || state.demo && !state.finished && state.ghost.recovery <= 0);
    if (isSeat) {
      spirit.position.set(CHAIR.x, state.finished ? 0 : -.6, CHAIR.z);
      spirit.rotation.y = -Math.PI / 2;
      torso.rotation.x = state.finished && state.ghost.bowAge < 3 ? -.2 - Math.sin(Math.min(Math.PI, state.ghost.bowAge / 3 * Math.PI)) * .55 : 0;
    } else { spirit.position.set(state.ghost.x, 0, state.ghost.z); spirit.rotation.y = Math.PI / 2; torso.rotation.x = 0; }
    spirit.userData.photoVisible = spirit.visible;
    spirit.userData.isThreatActive = state.taught && !state.finished && state.ghost.recovery <= 0;
    spirit.userData.phaseHint = state.finished ? 'Memberi hormat kepada kru' : isSeat ? 'Duduk di G-13' : aulaLitAt(state, state.ghost.x + .12, state.ghost.z) ? 'Berjalan di bawah sorot' : 'Berhenti di batas cahaya';
    targetFold = isSeat ? 0 : 1;
    cushion.rotation.x = dt > 0 ? THREE.MathUtils.damp(cushion.rotation.x, targetFold * -Math.PI / 2, 5, dt) : targetFold * -Math.PI / 2;
    switchLamps.forEach((lamp, index) => (lamp.material as THREE.MeshBasicMaterial).color.setHex(state.lamps[index] ? 0xffd586 : 0x564f37));
    discs.forEach((item, i) => { item.disc.visible = state.lamps[i]; item.edge.visible = state.lamps[i]; item.spot.intensity = state.lamps[i] ? 35 : 0; });
    makeupBulbs.forEach(mesh => (mesh.material as THREE.MeshBasicMaterial).color.setHex(state.makeup ? 0xffdc9d : 0x9b845a)); makeupLight.intensity = state.makeup ? 20 : 0;
    curtainA.scale.z = curtainB.scale.z = state.curtain ? .65 : state.demo ? 2.1 : 5.7;
    curtainA.position.z = state.curtain ? 30.55 : state.demo ? 31.6 : 33.55;
    curtainB.position.z = state.curtain ? 42.35 : state.demo ? 41.2 : 39.5;
    crew.visible = state.makeup;
    crew.children.forEach((figure, index) => figure.visible = state.curtain || index === 0);
    crewSpot.intensity = state.finished ? 90 : 0;
    if (lastList !== state.finished) { lastList = state.finished; list.draw(state.finished ? ['DAFTAR KRU', 'LARAS · SARI · SURYA · DANU', 'E / INTERAKSI · BACA KEMBALI'] : ['DAFTAR KRU', 'NAMA-NAMA MEMUDAR', 'KURSI G-13']); }
    interactables.forEach(t => { t.enabled = senses.enabled && senses.active && (t.id !== 'sheet_aula25' || state.stageRotation === 1) && (t.id !== 'peek_g1325' || !state.seen || state.apparition === 'folded'); });
    if (nearby || hud) {
      ensureUI(); const shown = nearby && senses.active && !mode; hud!.hidden = !shown; document.body.classList.toggle('is-aula25', nearby && senses.active);
      const nextText = `KURSI G-13\n${aulaObjective(state)}`;
      if (nextText !== lastHUD) { lastHUD = nextText; hud!.textContent = nextText; hud!.style.whiteSpace = 'pre-line'; }
    }
  };
  const interact = (id: AulaAction): AulaEffect => {
    if (!senses.enabled || !senses.active && !mode) return { ok: false, message: 'Aula dapat diperiksa saat perjalanan gedung sedang berjalan.' };
    const boardAction = ['board_aula25', 'demo_aula25', 'lamp_025', 'lamp_125', 'lamp_225', 'makeup_aula25', 'curtain_aula25', 'crew_spot25', 'hint_aula25'].includes(id);
    if (boardAction && !atBoard()) return { ok: false, message: 'Dekati panel pada bilik lampu di atas ramp loket.' };
    if (!boardAction) {
      const station = AULA_CASE_STATIONS.find(t => t.id === id) ?? (id === 'rotate_stage25' ? ROTATE_POINT : id === 'aula_latch25' ? LATCH_POINT : null);
      if (!station || Math.hypot(senses.player.x - station.x, senses.player.z - station.z) > station.radius + .2 || !clear({ ...station, y: 1.4 }, { ...senses.player, y: camera.position.y })) return { ok: false, message: 'Dekati benda dari jalur yang terbuka.' };
    }
    if (id === 'rotate_stage25' && !state.sheet && callbacks.onRotate && !callbacks.onRotate(senses.player)) return { ok: false, message: 'Putaran berhenti karena jalur set terhalang. Mundur ke tuas samping sebelum memutar.' };
    const effect = aulaAction(state, id);
    if (effect.evidence) callbacks.onEvidence?.(effect.evidence.id, effect.evidence.title, effect.evidence.note);
    if (effect.openBoard) open('board', effect.message);
    else if (id === 'sheet_aula25' && effect.ok || id === 'crew_list25' && effect.ok) { noteTitle = id === 'sheet_aula25' ? 'Lembar Aba-aba Laras' : 'Daftar Kru Loket'; open('note', effect.message); }
    else renderPanel(effect.message);
    if (effect.ok && id.startsWith('lamp_')) callbacks.onCue?.('lamp', new THREE.Vector3(-24.5, 2.2, 31.5));
    if (effect.ok && id === 'curtain_aula25') { callbacks.onCue?.('applause', new THREE.Vector3(CHAIR.x, 1, CHAIR.z)); lastClap = state.elapsed; }
    if (effect.ok && id === 'crew_spot25') callbacks.onCue?.('applause', new THREE.Vector3(CHAIR.x, 1, CHAIR.z));
    sync(); return effect;
  };
  const update = (rawDt: number, next: AulaSenses) => {
    senses = next; sync();
    if (!next.enabled) { close(); document.body.classList.remove('is-aula25'); return; }
    if (!next.active || !Number.isFinite(rawDt) || rawDt <= 0) return;
    const dt = Math.min(.1, rawDt); state.elapsed += dt;
    if (!state.started && Math.hypot(next.player.x + 25.8, next.player.z - 37.6) < 1.6) {
      const effect = aulaAction(state, 'peek_g1325'); callbacks.onWarning?.(effect.message);
    }
    const inside = next.player.x < -27.45 && next.player.z >= 29.6 && next.player.z < 43;
    if (state.apparition === 'seated' && !state.demo && !state.finished) {
      camera.getWorldDirection(direction); toward.set(CHAIR.x, 1.5, CHAIR.z).sub(camera.position);
      const looking = toward.length() < 20 && direction.dot(toward.normalize()) > .82 && clear({ x: camera.position.x, y: camera.position.y, z: camera.position.z }, { ...CHAIR, y: 1.5 });
      if (looking && !state.seen) {
        state.seen = true;
        callbacks.onWarning?.('G-13 · Penonton itu menatap panggung. Kursinya berada di deret tengah. Di loket ada ramp menuju bilik lampu.');
        callbacks.onEvidence?.('aula_g1325', 'Penonton Kursi G-13', 'Seseorang duduk di kursi G-13 dan menunggu lampu pertunjukan. Kursi melipat ketika aku masuk aula. Bilik lampu dapat dicapai melalui ramp loket.');
      }
      if (inside && state.seen) { state.apparition = 'folded'; callbacks.onCue?.('appear', new THREE.Vector3(CHAIR.x, 1, CHAIR.z)); callbacks.onWarning?.('Kursi G-13 melipat. Penontonnya telah pergi. Kamu dapat memancing penampakan kembali dengan mengintip lewat kaca loket.'); }
    }
    const g = state.ghost;
    if (state.finished) g.bowAge += dt;
    if (g.recovery > 0) g.recovery = Math.max(0, g.recovery - dt);
    if (state.demo && !state.finished && g.recovery <= 0) {
      // Motion is evaluated in short physical steps. An unlit gap stops the
      // actor exactly at the edge, including when a lamp is switched off midwalk.
      const nextX = state.taught ? g.x : Math.min(-42, g.x + dt * .95);
      const canMove = nextX > g.x && aulaLitAt(state, nextX, g.z);
      if (canMove && clear({ x: g.x, y: 1, z: g.z }, { x: nextX, y: 1, z: g.z })) {
        g.x = nextX; g.progress = Math.max(0, Math.min(6, g.x + 48)); g.blockedAge = 0;
        if (state.elapsed - lastStep > .8) { lastStep = state.elapsed; callbacks.onCue?.('step', new THREE.Vector3(g.x, .2, g.z)); }
      } else if (!state.lamps[1] && state.lamps[0] && g.x >= -46.5 && g.x < -45) {
        g.blockedAge += dt;
        if (g.blockedAge >= 1 && !state.blockedSeen) { state.blockedSeen = true; callbacks.onWarning?.('Danu berhenti di tepi sorot 1. Nyalakan kembali sorot 2 untuk melihat jalurnya tersambung.'); }
      }
      if (state.blockedSeen && !state.taught && g.x > -44.7) {
        state.taught = true;
        callbacks.onWarning?.('Aturan tercatat. Pemain Pengganti berjalan di bawah sorot yang tersambung. Padamkan satu sorot untuk memutus jalan sebelum turun ke panggung.');
        callbacks.onEvidence?.('aula_rule25', 'Batas Cahaya Pemain Pengganti', 'Danu berhenti di tepi lingkaran ketika sorot tengah padam, lalu menyeberang saat lampu kembali menyala. Sakelar pada bilik mengendalikan jalurnya.');
      }
      if (state.taught) {
        const playerLit = aulaLitAt(state, next.player.x, next.player.z);
        const distance = Math.hypot(next.player.x - g.x, next.player.z - g.z);
        const visible = playerLit && !next.hidden && distance < 8 && clear(g, next.player);
        if (g.x >= -42.05) g.forward = false;
        if (g.x <= -47.95) g.forward = true;
        const goal = visible ? next.player : { x: g.forward ? -42 : -48, z: CIRCLE_Z };
        const dx = goal.x - g.x, dz = goal.z - g.z, length = Math.hypot(dx, dz);
        if (length > .01 && aulaLitAt(state, g.x, g.z)) {
          const step = Math.min(length, dt * .75), x = g.x + dx / length * step, z = g.z + dz / length * step;
          if (aulaLitAt(state, x, z) && clear(g, { x, z }) && !sharedColliders.some(b => !b.isEmpty() && x + .25 > b.min.x && x - .25 < b.max.x && z + .25 > b.min.z && z - .25 < b.max.z)) {
            g.x = x; g.z = z; spirit.rotation.y = Math.atan2(dx, dz);
            if (state.elapsed - lastStep > .8) { lastStep = state.elapsed; callbacks.onCue?.('step', new THREE.Vector3(g.x, .2, g.z)); }
          }
        }
        if (visible && distance < .8 && next.difficulty !== 'explore') {
          state.caught++; g.recovery = 8; state.lamps = [false, false, false]; g.x = -48; g.z = 37; g.progress = 0;
          callbacks.onWarning?.('Sorot padam. Kamu kembali ke bilik lampu. Putuskan jalur cahaya sebelum menyeberangi panggung lagi.');
          callbacks.onCaught?.({ x: -24.5, y: 2.35, z: 32.5, yaw: Math.PI / 2 });
        }
      }
    }
    if (state.applause && !state.finished && inAula25(next.player) && state.elapsed - lastClap > 6) { lastClap = state.elapsed; callbacks.onCue?.('applause', new THREE.Vector3(CHAIR.x, 1, CHAIR.z)); }
    sync(dt);
  };
  return {
    group, colliders, interactables, props, interact, update, close, isOpen: () => !!mode,
    setState(saved: AulaCaseState) { state = saved; lastList = !state.finished; lastHUD = ''; sync(); },
    getState: () => state,
    isThreatActive: () => senses.enabled && inAula25(senses.player) && state.demo && !state.finished && state.ghost.recovery <= 0,
    dispose() { close(); group.removeFromParent(); panel?.remove(); hud?.remove(); style?.remove(); document.body.classList.remove('is-aula25'); },
  };
}
