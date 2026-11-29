import * as THREE from 'three';
import type { Interactable } from './types';

export type FinaleRoute = 'handover' | 'together';
export interface FinaleContext { rescuedIds: string[]; evidence: boolean; reason: string }
export interface FinaleSnapshot {
  version: 1; route: FinaleRoute; started: boolean; handedOver: boolean; reason: string;
  actors: Array<{ id: string; x: number; z: number; safe: boolean }>;
}
export type FinaleState = FinaleSnapshot;
const names: Record<string, string> = { mira: 'Mira', anton: 'Anton', tia: 'Tia' };
export function normalizeFinale(value: unknown): FinaleSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as FinaleSnapshot;
  if (v.version !== 1 || !['handover', 'together'].includes(v.route) || typeof v.started !== 'boolean'
    || typeof v.handedOver !== 'boolean' || typeof v.reason !== 'string' || v.reason.length > 3000
    || !Array.isArray(v.actors) || v.actors.length > 3 || new Set(v.actors.map(a => a?.id)).size !== v.actors.length
    || v.actors.some(a => !a || !names[a.id] || !Number.isFinite(a.x) || !Number.isFinite(a.z)
      || Math.abs(a.x) > 2.5 || a.z < -6.8 || a.z > 4.2 || typeof a.safe !== 'boolean'
      || (a.safe && a.z > -4.8))) return null;
  if (v.route === 'together' && (!v.actors.length || v.handedOver)) return null;
  if (v.route === 'handover' && v.actors.length) return null;
  return structuredClone(v);
}

export function lobbyReady(state: FinaleSnapshot): boolean {
  return state.route === 'handover' ? state.handedOver : state.started && state.actors.every(actor => actor.safe);
}

export function lobbyObjective(state: FinaleSnapshot, evidence: boolean): string {
  if (state.route === 'handover') {
    if (state.handedOver) return 'Tanda terima tersimpan. Gunakan pintu KELUAR.';
    return evidence ? 'Bawa salinan bukti ke meja SERAH TERIMA.' : 'Kembalikan kartu akses di meja SERAH TERIMA.';
  }
  if (!state.started) return `Sapa ${state.actors.map(actor => names[actor.id]).join(', ')} di tengah lobi.`;
  const safe = state.actors.filter(actor => actor.safe).length;
  if (safe === state.actors.length) return 'Semua rekan sudah tiba. Gunakan pintu KELUAR.';
  return `Antar rekan melalui jalur hijau · ${safe}/${state.actors.length} tiba. Tetap dekat agar mereka terus berjalan.`;
}

/** One reusable lobby. Rewards and the final record are committed by the game only after exiting. */
export function buildFinale(camera: THREE.PerspectiveCamera, onAction: (id: 'greet'|'handover'|'exit') => void) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x524638);
  scene.fog = new THREE.FogExp2(0x9b8662, .012);
  scene.add(new THREE.HemisphereLight(0xffe0a8, 0x3b4945, 2.55));
  const dawn = new THREE.DirectionalLight(0xffbe63, 2.6); dawn.position.set(-6, 7.2, -9.5); scene.add(dawn);
  const warmFill = new THREE.PointLight(0xffcf82, 2.1, 18, 1.4); warmFill.position.set(0, 2.9, -5.8); scene.add(warmFill);
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = scene) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .68 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color)); mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh); return mesh;
  };
  box(0x747b69, 0,-.12,0, 15,.24,18); box(0xc9be9d,0,3.8,0,15,.2,18);
  box(0x909480,-7.4,1.8,0,.25,3.6,18); box(0x909480,7.4,1.8,0,.25,3.6,18);
  box(0x899487,0,1.8,8.9,15,3.6,.2);
  // Framed front dawn glass facade: open glass bays flank the sunlit center exit door.
  box(0xa29a7b,-4.6,.35,-8.9,5.7,.7,.2); box(0xa29a7b,4.6,.35,-8.9,5.7,.7,.2);
  box(0xa29a7b,-4.6,3.35,-8.9,5.7,.5,.2); box(0xa29a7b,4.6,3.35,-8.9,5.7,.5,.2);
  box(0x6f7363,-7.1,1.9,-8.9,.7,2.4,.22); box(0x6f7363,-2.05,1.9,-8.9,.55,2.4,.22);
  box(0x6f7363,2.05,1.9,-8.9,.55,2.4,.22); box(0x6f7363,7.1,1.9,-8.9,.7,2.4,.22);
  const dawnGlassMat = new THREE.MeshBasicMaterial({ color: 0xffd79b, transparent: true, opacity: .34, depthWrite: false });
  const frontGlassLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.4), dawnGlassMat);
  frontGlassLeft.position.set(-4.55, 1.9, -8.9); scene.add(frontGlassLeft);
  const frontGlassRight = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.4), dawnGlassMat);
  frontGlassRight.position.set(4.55, 1.9, -8.9); scene.add(frontGlassRight);
  const exitPortalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: .68 })
  );
  exitPortalGlow.position.set(0, 1.5, -8.95); scene.add(exitPortalGlow);
  box(0xbed0b9,0,.015,-5.8,3.1,.03,5.7);
  // Golden morning horizon backdrop beyond the glass
  const dawnSky = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 9),
    new THREE.MeshBasicMaterial({ color: 0xffc66e })
  );
  dawnSky.position.set(0, 3.2, -13.5); scene.add(dawnSky);
  for (let i=0;i<9;i++) box(i%2 ? 0x65796b : 0x7e8c78, -6.7+i*1.65, 1.1+((i*7)%4)*.22,-10.6, .8,2+((i*7)%4)*.44,.2);
  // Two long dawn windows and a modest reception desk; the centre is an unobstructed escort route.
  const sideDawnGlassMat = new THREE.MeshBasicMaterial({ color: 0xffd388, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false });
  const leftSideWin = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.1), sideDawnGlassMat);
  leftSideWin.position.set(-7.23, 2.1, -2); leftSideWin.rotation.y = Math.PI / 2; scene.add(leftSideWin);
  box(0x7c8b7a,7.23,2.1,-2,.04,2.1,8);
  box(0x605c45,-4.2,.6,.2,2.9,1.2,1.4); box(0xc2b99a,-4.2,1.24,.2,3.1,.12,1.6);
  box(0x47594a,4.7,.45,3.5,2.3,.9,1); box(0x354a3d,4.7,1.1,3.9,2.3,.7,.16);

  // Warm golden dawn light shafts slanting diagonally across the lobby floor
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xffd17a,
    transparent: true,
    opacity: .16,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dawnShafts: THREE.Mesh[] = [];
  for (const sx of [-4.4, -0.6, 3.4]) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 8.2), shaftMat);
    shaft.position.set(sx - 0.5, 1.65, -5.2);
    shaft.rotation.set(-0.56, 0.24, -0.22);
    scene.add(shaft);
    dawnShafts.push(shaft);
  }
  const sideShaft = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.4), shaftMat);
  sideShaft.position.set(-4.3, 1.55, -2.0);
  sideShaft.rotation.set(0.32, Math.PI / 2, -0.62);
  scene.add(sideShaft);
  dawnShafts.push(sideShaft);

  // Floating morning dust motes in the sunbeams
  const moteCount = 64;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (((i * 37) % 100) / 100 - 0.5) * 11.5;
    motePositions[i * 3 + 1] = 0.4 + (((i * 53) % 100) / 100) * 2.8;
    motePositions[i * 3 + 2] = -7.6 + (((i * 71) % 100) / 100) * 11.0;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motePoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xffe4a3, size: 0.065, transparent: true, opacity: 0.72, depthWrite: false })
  );
  scene.add(motePoints);

  const makeSign = (
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY = 0,
    doubleSided = false
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    return mesh;
  };
  const label = (text: string, x: number, y: number, z: number, w: number, h: number, rotY = 0) =>
    makeSign((ctx, cw, ch) => {
      ctx.fillStyle = '#223c31'; ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#e7e0b7'; ctx.textAlign = 'center'; ctx.font = 'bold 46px monospace';
      ctx.fillText(text, cw / 2, ch * 0.62, cw - 40);
    }, x, y, z, w, h, rotY);

  // Digital lobby clocks reading 06:00 WIB · SHIFT SELESAI
  const drawClock = (ctx: CanvasRenderingContext2D, cw: number, ch: number) => {
    ctx.fillStyle = '#121817'; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = '#fef3c7'; ctx.textAlign = 'center'; ctx.font = 'bold 58px monospace';
    ctx.fillText('06:00 WIB · SHIFT SELESAI', cw / 2, 114, cw - 52);
  };
  makeSign(drawClock, 0, 2.85, 8.73, 4.1, 0.78, Math.PI);
  makeSign(drawClock, -4.3, 2.8, -8.72, 3.6, 0.72, 0);

  // Celebratory overhead banner along the dawn exit aisle
  makeSign((ctx, cw, ch) => {
    const grad = ctx.createLinearGradient(0, 0, cw, 0);
    grad.addColorStop(0, '#78350f'); grad.addColorStop(0.5, '#b45309'); grad.addColorStop(1, '#78350f');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = '#fffbeb'; ctx.textAlign = 'center'; ctx.font = 'bold 46px sans-serif';
    ctx.fillText('🌅 BEBAS LEMBUR · RESIGN ELEGAN', cw / 2, 114, cw - 56);
  }, 0, 3.18, -4.2, 4.6, 0.72, 0, true);

  label('KELUAR  /  PAGI MENUNGGU', 0, 2.74, -8.7, 3.3, .58);
  label('SERAH TERIMA', -4.2, 1.65, -.55, 2.6, .54);

  // Comic sulking silhouette of Pak Bos behind the front-right glass bay
  const bossSulkGroup = new THREE.Group();
  bossSulkGroup.position.set(3.4, 0, -9.55);
  const sulkSuitMat = new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.85, emissive: 0x11060b, emissiveIntensity: 0.45 });
  const sulkTieMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const sulkSkinMat = new THREE.MeshStandardMaterial({ color: 0x262630, roughness: 0.9 });
  const makeBossPart = (mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = bossSulkGroup) => {
    const m = new THREE.Mesh(geometry, mat); m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m;
  };
  makeBossPart(sulkSuitMat, -0.14, 0.44, 0, 0.16, 0.88, 0.2);
  makeBossPart(sulkSuitMat, 0.14, 0.44, 0, 0.16, 0.88, 0.2);
  makeBossPart(sulkSuitMat, 0, 1.24, 0, 0.56, 0.76, 0.28);
  // Slumped crossed arms pressed against glass attitude
  const bossLeftArm = makeBossPart(sulkSuitMat, -0.31, 1.18, 0.14, 0.16, 0.46, 0.18);
  bossLeftArm.rotation.z = -0.35; bossLeftArm.rotation.x = -0.35;
  const bossRightArm = makeBossPart(sulkSuitMat, 0.31, 1.18, 0.14, 0.16, 0.46, 0.18);
  bossRightArm.rotation.z = 0.35; bossRightArm.rotation.x = -0.35;
  const bossTie = makeBossPart(sulkTieMat, 0, 1.24, 0.15, 0.09, 0.46, 0.04);
  const bossHeadPivot = new THREE.Group();
  bossHeadPivot.position.set(0, 1.66, 0);
  bossSulkGroup.add(bossHeadPivot);
  makeBossPart(sulkSkinMat, 0, 0.18, 0, 0.32, 0.36, 0.3, bossHeadPivot);
  makeBossPart(sulkSuitMat, 0, 0.37, -0.02, 0.34, 0.09, 0.32, bossHeadPivot);
  const sulkEyeMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
  makeBossPart(sulkEyeMat, -0.07, 0.19, 0.155, 0.07, 0.03, 0.02, bossHeadPivot).rotation.z = -0.25;
  makeBossPart(sulkEyeMat, 0.07, 0.19, 0.155, 0.07, 0.03, 0.02, bossHeadPivot).rotation.z = 0.25;
  const sulkCanvas = document.createElement('canvas');
  sulkCanvas.width = 512; sulkCanvas.height = 144;
  const sctx = sulkCanvas.getContext('2d')!;
  sctx.fillStyle = 'rgba(20, 14, 18, 0.88)'; sctx.fillRect(0, 0, 512, 144);
  sctx.strokeStyle = '#f87171'; sctx.lineWidth = 6; sctx.strokeRect(6, 6, 500, 132);
  sctx.fillStyle = '#fecaca'; sctx.textAlign = 'center'; sctx.font = 'bold 34px monospace';
  sctx.fillText('💢 PAK BOS NGAMBEK!', 256, 62);
  sctx.fillStyle = '#fde68a'; sctx.font = 'bold 24px monospace';
  sctx.fillText('"KOK BERANI PULANG 06:00?!"', 256, 108);
  const sulkBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.48),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sulkCanvas), transparent: true })
  );
  sulkBadge.position.set(0, 2.38, 0.08);
  bossSulkGroup.add(sulkBadge);
  scene.add(bossSulkGroup);
  const file=box(0xb79552,-4.2,1.34,.2,.55,.055,.4);file.visible=false;
  const people = new Map<string,{root:THREE.Group;legs:THREE.Mesh[];head:THREE.Mesh}>();
  for (const [i,id] of Object.keys(names).entries()) {
    const root=new THREE.Group();scene.add(root);
    const legs=[box(0x344744,-.1,.4,0,.12,.65,.16,root),box(0x344744,.1,.4,0,.12,.65,.16,root)];
    box([0x788a67,0x6c7f95,0xb39169][i],0,1.05,0,.47,.7,.24,root);
    const head=box(0xc49d7b,0,1.6,0,.29,.37,.27,root);
    box(0x35413a,0,1.8,-.02,.31,.08,.28,root);
    people.set(id,{root,legs,head});root.visible=false;
  }
  const colliders=[new THREE.Box3(new THREE.Vector3(-5.8,0,-.7),new THREE.Vector3(-2.6,2,.95)),
    new THREE.Box3(new THREE.Vector3(3.45,0,2.85),new THREE.Vector3(5.95,2,4.1))];
  let state: FinaleSnapshot|null=null;let context: FinaleContext={rescuedIds:[],evidence:false,reason:''};
  const targets: Interactable[] = [
    {id:'finale_handover',label:'Serahkan kartu akses',hint:'Resepsionis · selesaikan serah terima sebelum pulang.',position:new THREE.Vector3(-3.8,1.35,1.05),radius:2,onInteract:()=>onAction('handover')},
    {id:'finale_greet',label:'Ajak rekan menuju pintu keluar',hint:'Rekan yang berhasil dievakuasi menunggumu di lobi.',position:new THREE.Vector3(0,1.2,3.1),radius:2.7,onInteract:()=>onAction('greet')},
    {id:'finale_exit',label:'Keluar menuju pagi',hint:'Pintu keluar lobi.',position:new THREE.Vector3(0,1.2,-6.7),radius:2,onInteract:()=>onAction('exit')},
  ];
  const interactables: Interactable[] = [];
  const sync = () => {
    file.visible=Boolean(state?.handedOver);
    for (const [id,rig] of people) {
      const actor=state?.actors.find(a=>a.id===id);rig.root.visible=Boolean(actor);
      if(actor)rig.root.position.set(actor.x,0,actor.z);
    }
    targets[0].label=context.evidence?'Serahkan salinan bukti':'Serahkan kartu akses';
    targets[2].hint=ready()?'Serah terima selesai. Kamu bisa pulang.':state?.route==='together'?'Antar semua rekan melewati jalur hijau ke pintu.':'Selesaikan serah terima di meja resepsionis.';
    interactables.splice(0,interactables.length,...targets.filter((_,i)=>i===2||(i===0&&state?.route==='handover'&&!state.handedOver)||(i===1&&state?.route==='together'&&!state.started)));
  };
  const ready = () => Boolean(state && lobbyReady(state));
  return {
    scene, colliders, interactables, bounds:{minX:-7,maxX:7,minZ:-8.4,maxZ:8.4},
    begin(next:FinaleContext,saved?:unknown) {
      context={...next,rescuedIds:[...new Set(next.rescuedIds)].filter(id=>Boolean(names[id]))};
      const route:FinaleRoute=context.rescuedIds.length?'together':'handover';
      const restored=normalizeFinale(saved);
      state=restored&&restored.route===route&&restored.actors.every(a=>context.rescuedIds.includes(a.id))&&restored.actors.length===(route==='together'?context.rescuedIds.length:0)
        ? restored : {version:1,route,started:false,handedOver:false,reason:next.reason,actors:route==='together'?context.rescuedIds.map((id,i)=>({id,x:(i-1)*.7,z:3.1,safe:false})):[]};
      sync();return state;
    },
    action(id:'greet'|'handover'|'exit') {
      if(!state)return{ok:false,finished:false,message:''};
      const target=targets.find(item=>item.id===`finale_${id}`)!;
      if(Math.hypot(camera.position.x-target.position.x,camera.position.z-target.position.z)>target.radius+.2)return{ok:false,finished:false,message:'Dekati objek di lobi.'};
      if(id==='handover'&&state.route==='handover'&&!state.handedOver){state.handedOver=true;sync();return{ok:true,finished:false,message:context.evidence?'Salinan bukti diterima dan diberi tanda terima. Pintu keluar sudah siap.':'Kartu akses diterima. Shift ini selesai; pintu keluar sudah siap.'};}
      if(id==='greet'&&state.route==='together'&&!state.started){state.started=true;sync();return{ok:true,finished:false,message:'Rekan mengikuti jalur tengah. Berjalan dekat mereka sampai melewati garis hijau.'};}
      if(id==='exit')return{ok:ready(),finished:ready(),message:ready()?'Pagi menunggumu.':targets[2].hint||''};
      return{ok:false,finished:false,message:'Langkah ini sudah selesai.'};
    },
    update(dt:number,elapsed:number) {
      // Animate golden morning sunbeams, drifting dust motes, and sulking Pak Bos even before escort begins.
      shaftMat.opacity = 0.14 + Math.sin(elapsed * 1.1) * 0.03;
      motePoints.position.y = Math.sin(elapsed * 0.7) * 0.08;
      bossHeadPivot.rotation.x = 0.22 + Math.sin(elapsed * 2.1) * 0.06;
      bossHeadPivot.rotation.y = Math.sin(elapsed * 1.35) * 0.16;
      bossSulkGroup.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.015;
      bossTie.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
      sulkBadge.position.y = 2.38 + Math.sin(elapsed * 2.8) * 0.04;
      if(!state||!state.started||dt<=0)return;
      for(const [i,actor]of state.actors.entries()) {
        const rig=people.get(actor.id)!;
        if(actor.safe){rig.legs.forEach(l=>l.rotation.x=0);continue;}
        if(Math.hypot(camera.position.x-actor.x,camera.position.z-actor.z)<=4.5){
          const targetX=Math.max(-1.9,Math.min(1.9,camera.position.x+(i-1)*.6));
          // Stay in the open centre aisle, ahead only after the player has entered it.
          const targetZ=Math.max(-6.1,Math.min(3.1,camera.position.z+1.1));
          const dx=targetX-actor.x,dz=targetZ-actor.z,d=Math.hypot(dx,dz),move=Math.min(d,dt*1.9);
          if(d>.12){actor.x+=dx/d*move;actor.z+=dz/d*move;rig.root.rotation.y=Math.atan2(dx,dz);rig.legs.forEach((l,n)=>l.rotation.x=Math.sin(elapsed*9+n*Math.PI)*.28);}
          if(actor.z<=-4.8){actor.safe=true;rig.legs.forEach(l=>l.rotation.x=0);}
        }
        rig.root.position.set(actor.x,0,actor.z);
      }
      sync();
    },
    objective() {
      if(!state)return'';
      return lobbyObjective(state,context.evidence);
    },
    ready,
    capture:()=>state?structuredClone(state):null,
    close(){state=null;file.visible=false;for(const rig of people.values())rig.root.visible=false;},
  };
}
