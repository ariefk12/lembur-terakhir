import * as THREE from 'three';
import type {HotelState, HotelEffect} from './hotel-case';
import type {Interactable} from './types';
import {TRAIL_POINTS as P, TRAIL_AREAS, TRAIL_WET_FLOOR, TRAIL_DRY_GRATES, TRAIL_GHOST_START, trailHeight, type TrailPoint} from './hotel-trail-layout';
import {tickTrail, trailActionPoint, trailInspection, trailStatus, trailWipePreview, type TrailAction, type TrailCommand} from './hotel-trail-case';

interface Tools {
 scene:THREE.Scene; camera:THREE.PerspectiveCamera; colliders:THREE.Box3[]; interactables:Interactable[]; props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void}; action(command:TrailCommand):void;
}
const STEEL=0x44594e, PAPER=0xe6dcba, TILE=0xacb5a0, WET=0x748e83, BRASS=0xc2aa74;

/** A physical floor trail, dry bypass and a keeper whose position comes only from saved simulation. */
export function buildTrailWing({scene,camera,colliders,interactables,props,box,label,action}:Tools){
 const named=<T extends THREE.Object3D>(o:T,id:string):T=>{o.name='hotel_trail_'+id+'41';props[o.name]=o;return o;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.7,yaw=Math.PI)=>label(lines,x,y,z,w,h,yaw);
 const wallX=(x:number,a:number,b:number,h=3.1)=>box(0x86957f,x,h/2,(a+b)/2,.14,h,b-a,true);
 const wallZ=(z:number,a:number,b:number,h=3.1)=>box(0x86957f,(a+b)/2,h/2,z,b-a,h,.14,true);
 const dynamic=new Set<THREE.Box3>();
 for(const[key,r]of Object.entries(TRAIL_AREAS))box(key==='porch'?0xc0baa0:TILE,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 wallX(148,238,244);wallX(152,238,244);wallZ(244,138,148);wallZ(244,152,166);wallX(138,244,276);wallX(166,244,284);wallZ(276,138,156.2);wallZ(276,159.8,166);wallX(150,276,284);wallZ(284,150,158);wallZ(284,162,166);
 // Doorways are wider than the player; the wet court itself stays free of decorative collision.
 wallZ(250,146.8,148.2);wallZ(250,152,160);wallZ(250,164,166);
 wallX(160.8,250,253.4);wallX(160.8,256.6,263);
 box(STEEL,151.2,3.55,246.8,28,.15,5.5);box(STEEL,163.2,3.55,258,5.5,.15,16);box(STEEL,158,3.55,280,16,.15,8);
 sign(['RUMAH CUCI SEPATU','JEJAK YANG MENUNGGU · 08.00 → 08.15'],150,3.1,244.2,7.4,.85);
 sign(['POS PENITIPAN','LEMBAR CAP SOL DAN CATATAN TUMIT'],141,2.7,246,4.6,.7);
 sign(['RUANG BILAS','BASAHKAN TELAPAK · BERJALAN MEMBUAT CAP'],147,2.8,249,5.2,.7);
 sign(['RAK SEPATU','COCOKKAN DUA CIRI'],163.3,2.9,254,3.6,.7,-Math.PI/2);
 sign(['BALAI KESAKSIAN','SAKSI YANG DISELA · 08.30'],160,2.9,283.8,5.3,.7);
 sign(['SERAMBI PULANG','LAPORAN 08.15'],158.5,3.15,277.5,5.8,.7);
 const wet=TRAIL_WET_FLOOR;
 box(WET,(wet.minX+wet.maxX)/2,.005,(wet.minZ+wet.maxZ)/2,wet.maxX-wet.minX,.025,wet.maxZ-wet.minZ);
 for(let x=wet.minX;x<=wet.maxX;x++)box(0x8e9f8a,x,.024,(wet.minZ+wet.maxZ)/2,.018,.012,wet.maxZ-wet.minZ);
 for(let z=wet.minZ;z<=wet.maxZ;z++)box(0x8e9f8a,(wet.minX+wet.maxX)/2,.024,z,wet.maxX-wet.minX,.012,.018);
 // Dry grates are walkable floor, never invisible full-height barriers.
 for(const[rid,r]of TRAIL_DRY_GRATES.entries()){
  box(STEEL,(r.minX+r.maxX)/2,.035,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.06,r.maxZ-r.minZ);
  for(let x=r.minX+.12;x<r.maxX;x+=.25)box(0xbcc4ad,x,.071,(r.minZ+r.maxZ)/2,.06,.025,r.maxZ-r.minZ);
  sign(['KISI KERING','TELAPAK KERING · JEJAK TERPUTUS'],(r.minX+r.maxX)/2,2.7,(r.minZ+r.maxZ)/2,3.6,.65,Math.PI/2);
 }
 // A chest-high transparent fence provides an unobstructed full-body teaching view.
 const glass=new THREE.MeshStandardMaterial({color:0xc4d0b5,transparent:true,opacity:.08,depthWrite:false,roughness:.2});
 const fence=named(new THREE.Mesh(new THREE.BoxGeometry(.055,1.18,10),glass),'observation_glass');fence.position.set(142,.59,257);scene.add(fence);
 colliders.push(new THREE.Box3(new THREE.Vector3(141.94,0,252),new THREE.Vector3(142.06,1.22,262)));
 for(const z of[252,262])box(BRASS,142,.62,z,.09,1.24,.09);
 box(BRASS,142,1.23,257,.08,.06,10);
 sign(['AMATI DARI PAGAR','CAP TERSAMBUNG DIIKUTI · CELAH KERING MENGHENTIKAN'],140.3,2.8,254,4.6,.85,-Math.PI/2);
 const shortcut=group('shortcut',162,0,250),shortcutLeaf=box(STEEL,0,1.55,0,4,3.1,.13,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);dynamic.add(shortcutBlock);
 const exit=group('exit',158,0,276),exitLeaf=box(STEEL,0,1.55,0,3.6,3.1,.13,false,exit),exitBlock=new THREE.Box3();colliders.push(exitBlock);dynamic.add(exitBlock);
 // Physical basin: the approach point is outside its low rim.
 const basin=group('basin',145,0,249);box(STEEL,0,.12,0,1.5,.24,1.1,false,basin);box(0x9cbbb0,0,.25,0,1.25,.035,.86,false,basin);
 box(PAPER,145,.26,249.8,1.5,.06,.3);sign(['BASAHKAN TELAPAK','KISI MENGERINGKAN · PEL MENGHAPUS CAP'],145,2.1,248.5,4.2,.6);
 const arrivalRing=named(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:64},(_,i)=>new THREE.Vector3(156+Math.cos(i*Math.PI/32)*.95,.05,268+Math.sin(i*Math.PI/32)*.95))),new THREE.LineBasicMaterial({color:PAPER})),'arrival_ring');scene.add(arrivalRing);
 const bench=group('bench',156,0,269.5);box(0x8d7857,0,.55,0,2.8,.12,1.1,false,bench);for(const x of[-1.05,1.05])box(STEEL,x,.26,0,.15,.52,.7,false,bench);
 colliders.push(new THREE.Box3(new THREE.Vector3(154.6,0,268.95),new THREE.Vector3(157.4,.61,270.05)));
 sign(['BANGKU PENGEMBALIAN','LETAKKAN PASANGAN · BUAT JEJAK KE DEPANNYA'],156,2.75,270.15,5.5,.7);
 box(0x8d7857,163,.55,282,2.5,.15,.8);for(const x of[162,164])box(STEEL,x,.25,282,.14,.5,.6);
 const actor=group('ghost',TRAIL_GHOST_START.x,0,TRAIL_GHOST_START.z),ghostBody=named(box(0x3f5040,0,1,0,.62,1.12,.36,false,actor),'ghost_body'),ghostHead=named(box(0xc8c6a6,0,1.83,0,.43,.48,.35,false,actor),'ghost_head');
 box(0x344535,0,1.46,-.205,.48,.15,.08,false,actor);
 const legs=[-.18,.18].map(x=>box(0x394635,x,.36,0,.2,.72,.23,false,actor)),feet=[-.18,.18].map(x=>box(0xb3b190,x,.07,-.1,.23,.13,.43,false,actor)),arms=[-.42,.42].map(x=>box(0x9b9e7e,x,1.02,0,.16,.95,.2,false,actor));
 for(const x of[-.1,.1])box(0x273a2e,x,1.89,-.185,.06,.035,.018,false,actor);
 box(0x273a2e,0,1.73,-.185,.15,.035,.018,false,actor);
 for(const x of[-.18,.18])for(let i=0;i<3;i++)box(0x777c61,x-.06+i*.06,.075,-.32,.04,.06,.07,false,actor);
 const ghostBlock=new THREE.Box3();colliders.push(ghostBlock);dynamic.add(ghostBlock);
 const footMaterial=new THREE.MeshBasicMaterial({color:0x203d35,transparent:true,opacity:.9,depthWrite:false});
 const marks=named(new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),footMaterial,2048),'footprints'),toes=named(new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),footMaterial,2048),'footprint_toes');marks.count=toes.count=0;marks.frustumCulled=toes.frustumCulled=false;scene.add(marks,toes);
 const nextArrow=named(new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),1,0xe7d6a3,.22,.15),'chosen_step');nextArrow.visible=false;scene.add(nextArrow);
 const wipePreview=group('wipe_preview42');wipePreview.visible=false;
 const wipeRing=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:64},(_,i)=>new THREE.Vector3(Math.cos(i*Math.PI/32)*.72,0,Math.sin(i*Math.PI/32)*.72))),new THREE.LineBasicMaterial({color:0xffe9a6}));wipeRing.position.y=.09;wipePreview.add(wipeRing);
 const wipeCross=box(0xffe9a6,0,.085,0,.3,.015,.035,false,wipePreview),wipeCross2=box(0xffe9a6,0,.085,0,.035,.015,.3,false,wipePreview);
 const wipeCaps=named(new THREE.InstancedMesh(new THREE.RingGeometry(.12,.16,14),new THREE.MeshBasicMaterial({color:0xffe9a6,side:THREE.DoubleSide,depthWrite:false}),64),'wipe_caps42');wipeCaps.count=0;wipeCaps.frustumCulled=false;scene.add(wipeCaps);
 let selectedTarget:string|null=null,wipeToken:{targetId:number;targetOrder:number}|null=null,wipeFrom:TrailPoint|null=null;
 const status=sign(['TELAPAK KERING','BACA TUGAS PENITIPAN'],140.4,2.3,258.5,3.4,1,-Math.PI/2);
 const shoeGroups={} as Record<string,THREE.Group>;
 function shoePair(id:string,pattern:'v'|'stripe',patch:boolean){const g=group('shoe_'+id);for(const side of[-1,1]){const s=new THREE.Group();s.position.x=side*.22;g.add(s);box(0x2e3930,0,.09,0,.32,.18,.72,false,s);box(0x998764,0,.2,-.08,.29,.2,.49,false,s);box(PAPER,0,-.018,0,.3,.035,.68,false,s);for(let j=0;j<3;j++){if(pattern==='v'){for(const a of[-1,1]){const ridge=box(0x243b32,a*.055,-.043,-.21+j*.17,.11,.025,.025,false,s);ridge.rotation.y=a*.6;}}else box(0x243b32,0,-.043,-.21+j*.17,.25,.025,.035,false,s);}if(patch)box(0xb26f49,0,-.05,.24,.25,.035,.16,false,s);}shoeGroups[id]=g;return g;}
 shoePair('a','v',false);shoePair('b','stripe',true);shoePair('c','v',true);
 const scratch=new THREE.Box3(),matrix=new THREE.Object3D();let current:HotelState|null=null,player:TrailPoint=P.entry,live=false,boardKey='';
 const definitions:[Exclude<TrailAction,'mark'>,string,string][]=[
  ['briefing','Baca Tugas Rumah Cuci Sepatu','Baca tugas'],['demo','Amati Pemungut Jejak dari Pagar','Amati jejak'],['instructions','Baca Aturan Jejak dan Kisi Kering','Aturan jejak'],['inspect','Periksa Jejak Telapak dan Pemungut','Periksa jejak'],
  ['soles','Baca Cetakan Sol pada Lembar Penitipan','Bukti pola sol'],['repair','Baca Catatan Tambalan Tumit','Bukti tambalan'],
  ['shoeA','Periksa Pasangan Sepatu A','Periksa sepatu A'],['shoeB','Periksa Pasangan Sepatu B','Periksa sepatu B'],['shoeC','Periksa Pasangan Sepatu C','Periksa sepatu C'],
  ['takeA','Ambil Pasangan Sepatu A','Ambil sepatu A'],['takeB','Ambil Pasangan Sepatu B','Ambil sepatu B'],['takeC','Ambil Pasangan Sepatu C','Ambil sepatu C'],
  ['wet','Basahkan Telapak di Bak Bilas','Basahkan telapak'],['mop','Ambil Pel Penghapus Jejak','Ambil pel'],['wipe','Pel Jejak Terdekat','Pel jejak dekat'],['bench','Letakkan Pasangan pada Bangku','Letakkan sepatu'],
  ['shortcut','Buka Pintas Penitipan dari Dalam','Pintas dinamo'],['exit','Buka Pintu Serambi Pulang','Pintu serambi'],['report','Baca Laporan Jejak 08.15','Laporan 08.15'],
 ];
 const items=new Map<TrailAction,Interactable>();
 for(const[op,title,shortLabel]of definitions){
  const p=(P as Record<string,TrailPoint>)[op]??P.inspect;
  const item:Interactable={id:'hotel_trail_'+op,label:title,shortLabel,hint:'Rumah Cuci Sepatu · E / Interaksi',radius:1.65,position:new THREE.Vector3(p.x,1.2,p.z),enabled:false,onInteract:()=>{if(op==='wipe'){const token=wipeToken??{targetId:-1,targetOrder:-1};action({kind:'trail',action:'wipe',...token});wipeToken=null;wipeFrom=null;}else action({kind:'trail',action:op});}};
  interactables.push(item);items.set(op,item);
  if(['briefing','instructions','soles','repair','report'].includes(op)){
   named(box(PAPER,p.x,1.12,p.z,.48,.035,.35),op);sign([title],p.x,2.4,p.z+.2,Math.min(3.7,title.length*.075),.4);
  }
 }
 const mop=group('mop',P.mop.x,0,P.mop.z);box(BRASS,0,.8,0,.06,1.6,.06,false,mop);box(PAPER,0,.07,0,.8,.13,.22,false,mop);
 for(const[id,key]of [['a','shoeA'],['b','shoeB'],['c','shoeC']]as const){const p=P[key];named(box(STEEL,p.x+1.2,1,p.z,1.5,.12,1.1,true),'rack_'+id);sign(['PASANGAN '+id.toUpperCase(),'PERIKSA SOL DAN TUMIT'],p.x+2,2.1,p.z+.35,2.7,.6,-Math.PI/2);}
 function sync(state:HotelState|null,position:TrailPoint,active:boolean){
  current=state;player=position;live=active;const v=state?.trail;
  shortcut.position.y=v?.shortcutOpen?3.55:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);
  exit.position.y=v?.exitOpen?3.55:0;exit.updateMatrixWorld(true);exitBlock.setFromObject(exitLeaf);
  const g=v?.ghost??{...TRAIL_GHOST_START,yaw:0,mode:'idle'};
  actor.visible=!!v?.briefed;actor.position.set(g.x,0,g.z);actor.rotation.y=g.yaw;
  const walking=g.mode==='walk'||g.mode==='depart'||v?.demo==='watch'&&v.demoStage!=='gap',wearing=g.mode==='wear',rest=g.mode==='rest';
  ghostHead.rotation.x=rest?.18:wearing?.45:g.mode==='look'?.35:walking?.22:.1;
  ghostBody.position.y=rest?.78:1;ghostHead.position.y=rest?1.55:1.83;
  legs.forEach((leg,i)=>{leg.rotation.x=rest?-Math.PI/2:walking?Math.sin((state?.elapsed??0)*6+i*Math.PI)*.25:0;leg.position.y=rest?.4:.36;});
  feet.forEach((foot,i)=>{foot.visible=!v?.accepted;foot.position.y=rest?.3:.07;foot.position.z=rest?-.38:-.1;});
  arms.forEach((arm,i)=>arm.rotation.x=wearing?-.95:rest?-.4:walking?Math.sin((state?.elapsed??0)*6+i*Math.PI)*.15:0);
  actor.updateMatrixWorld(true);if(actor.visible)bodyBounds(g,ghostBlock);else ghostBlock.makeEmpty();
  const prints=v?.prints??[];marks.count=toes.count=Math.min(prints.length,2048);
  for(let i=0;i<marks.count;i++){
   const p=prints[i];matrix.position.set(p.x,.057,p.z);matrix.rotation.set(0,p.yaw,0);matrix.scale.set(.105,.009,.19);matrix.updateMatrix();marks.setMatrixAt(i,matrix.matrix);
   matrix.position.x=p.x-Math.sin(p.yaw)*.15;matrix.position.z=p.z-Math.cos(p.yaw)*.15;matrix.scale.set(.19,.018,.1);matrix.updateMatrix();toes.setMatrixAt(i,matrix.matrix);
  }
  marks.instanceMatrix.needsUpdate=toes.instanceMatrix.needsUpdate=true;
  const target=v?.prints.find(p=>p.id===v.ghost.targetId);nextArrow.visible=!!target&&actor.visible&&!rest;
  if(target){const dx=target.x-g.x,dz=target.z-g.z,len=Math.hypot(dx,dz);nextArrow.position.set(g.x,.1,g.z);if(len>.001){nextArrow.setDirection(new THREE.Vector3(dx/len,0,dz/len));nextArrow.setLength(Math.max(.25,len),.18,.12);}else nextArrow.visible=false;}
  for(const id of ['A','B','C']as const){const shoe=shoeGroups[id.toLowerCase()],location=v?.shoes[id]??'rack',p=P[('shoe'+id)as'shoeA'|'shoeB'|'shoeC'];shoe.visible=!!v?.briefed;shoe.rotation.set(0,0,0);
   if(location==='rack'){shoe.position.set(p.x+1.2,1.3,p.z);shoe.rotation.x=-.95;}
   else if(location==='bench'){shoe.position.set(156,.73,269.5);}
   else if(location==='carried'){const forward=new THREE.Vector3();camera.getWorldDirection(forward);shoe.position.set(player.x+forward.x*.65,.83,player.z+forward.z*.65);shoe.rotation.set(-.2,camera.rotation.y,0);}
   else {shoe.position.set(g.x,rest?.3:.015,g.z-(rest?.45:.08));shoe.rotation.y=g.yaw;}
  }
  mop.visible=!v?.mopOwned;
  const signature=v?[v.wet,v.demo,v.ghost.mode,v.ghost.blocked,v.prints.length,v.ghost.targetId,trailStatus(v,canLink),v.accepted,v.shortcutOpen,v.exitOpen].join('|'):'';
  if(v&&signature!==boardKey){boardKey=signature;status.draw(trailInspection(v,canLink).split('\n').slice(0,4));}
  for(const[op,item]of items){
   if(v){const p=trailActionPoint(v,op,position);item.position.set(p.x,1.2,p.z);}
   let enabled=!!state?.active&&active&&!!v&&(v.started||op==='briefing'&&!!state.magnet.recorded);
   if(v)switch(op){
    case'briefing':enabled&&=!v.briefed;break;
    case'demo':enabled&&=v.briefed&&v.demo!=='watch'&&!v.accepted;break;
    case'instructions':case'inspect':case'soles':case'repair':case'shoeA':case'shoeB':case'shoeC':enabled&&=v.briefed;break;
    case'mop':enabled&&=v.demo==='done'&&!v.mopOwned&&!v.accepted;break;
    case'wipe':enabled&&=v.demo==='done'&&v.mopOwned&&!v.accepted&&v.prints.some(p=>Math.hypot(p.x-position.x,p.z-position.z)<=2.1);break;
    case'wet':enabled&&=v.demo==='done'&&!v.accepted;break;
    case'shortcut':enabled&&=v.insideVisited&&!v.shortcutOpen&&position.z>250;break;
    case'exit':enabled&&=v.demo==='done'&&v.shortcutOpen&&!v.exitOpen;break;
    case'bench':enabled&&=v.demo==='done'&&!v.accepted&&(['A','B','C']as const).some(id=>v.shoes[id]==='carried'||v.shoes[id]==='bench');break;
    case'report':enabled&&=v.ghost.mode==='rest';break;
    default:enabled&&=v.demo==='done'&&!v.accepted;
   }
   if(v&&(op==='takeA'||op==='takeB'||op==='takeC')){const id=op.charAt(op.length-1)as'A'|'B'|'C',location=v.shoes[id];item.label=(location==='carried'?'Kembalikan ke Rak':location==='bench'?'Ambil Kembali dari Bangku':'Ambil Pasangan Sepatu')+' '+id;item.shortLabel=(location==='carried'?'Kembalikan ':location==='bench'?'Ambil kembali ':'Ambil ')+id;enabled&&=location!=='worn';}
   item.enabled=enabled;
  }
  refreshWipePreview();
 }
 function setSelectedTarget(id:string|null){if(id!==selectedTarget){selectedTarget=id;wipeToken=null;wipeFrom=null;}refreshWipePreview();}
 function refreshWipePreview(){
  const v=current?.trail,item=items.get('wipe');
  const allowed=!!(v&&live&&selectedTarget==='hotel_trail_wipe'&&item?.enabled&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);
  if(!allowed){wipePreview.visible=false;wipeCaps.count=0;if(selectedTarget!=='hotel_trail_wipe'||!live){wipeToken=null;wipeFrom=null;}return;}
  const moved=!wipeFrom||Math.hypot(wipeFrom.x-player.x,wipeFrom.z-player.z)>.045;
  if(!wipeToken||moved){const fresh=trailWipePreview(v!,player);wipeToken=fresh?{targetId:fresh.targetId,targetOrder:fresh.targetOrder}:null;wipeFrom={...player};}
  const preview=wipeToken&&trailWipePreview(v!,player,wipeToken);
  wipePreview.visible=!!preview;wipeCaps.count=preview?Math.min(preview.ids.length,64):0;
  if(!preview)return;
  wipePreview.position.set(preview.point.x,0,preview.point.z);wipePreview.userData.targetId=preview.targetId;wipePreview.userData.targetOrder=preview.targetOrder;wipePreview.userData.affectedIds=[...preview.ids];
  const selected=new Set(preview.ids);let index=0;for(const p of v!.prints){if(!selected.has(p.id)||index>=64)continue;matrix.position.set(p.x,.09,p.z);matrix.rotation.set(-Math.PI/2,0,0);matrix.scale.set(1,1,1);matrix.updateMatrix();wipeCaps.setMatrixAt(index++,matrix.matrix);}wipeCaps.instanceMatrix.needsUpdate=true;
 }
 function can(op:TrailAction){const item=items.get(op);return!!(live&&current?.active&&item?.enabled&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);}
 function bodyBounds(p:TrailPoint,out:THREE.Box3){out.set(new THREE.Vector3(p.x-.32,0,p.z-.32),new THREE.Vector3(p.x+.32,2.2,p.z+.32));}
 function overlaps(a:THREE.Box3,b:THREE.Box3){return !a.isEmpty()&&!b.isEmpty()&&a.max.x>b.min.x+1e-5&&a.min.x<b.max.x-1e-5&&a.max.z>b.min.z+1e-5&&a.min.z<b.max.z-1e-5&&a.max.y>b.min.y+.05&&a.min.y<b.max.y-.05;}
 function canMove(before:TrailPoint,next:TrailPoint,p:TrailPoint):true|'player'|'wall'{const n=Math.max(1,Math.ceil(Math.hypot(next.x-before.x,next.z-before.z)/.035));for(let i=1;i<=n;i++){const q={x:before.x+(next.x-before.x)*i/n,z:before.z+(next.z-before.z)*i/n};if(trailHeight(q)===null)return'wall';bodyBounds(q,scratch);if(Math.abs(q.x-p.x)<.71&&Math.abs(q.z-p.z)<.71)return'player';if(colliders.some(b=>!dynamic.has(b)&&overlaps(scratch,b)))return'wall';if(overlaps(scratch,exitBlock)||overlaps(scratch,shortcutBlock))return'wall';}return true;}
 function canLink(a:TrailPoint,b:TrailPoint){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.035));for(let i=0;i<=n;i++){const q={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};bodyBounds(q,scratch);if(colliders.some(c=>!dynamic.has(c)&&overlaps(scratch,c))||overlaps(scratch,exitBlock)||overlaps(scratch,shortcutBlock))return false;}return true;}
 function tick(state:HotelState,dt:number,position:TrailPoint):HotelEffect|null {current=state;player=position;const effect=tickTrail(state,dt,position,canMove,canLink);sync(state,position,live);return effect;}
 const ray=new THREE.Raycaster(),headPosition=new THREE.Vector3(),side=new THREE.Vector3(),direction=new THREE.Vector3();
 function ghostPhoto(){if(!live||!actor.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ghostHead.getWorldPosition(headPosition);side.setFromMatrixColumn(camera.matrixWorld,0);for(const offset of[-.16,0,.16]){const target=headPosition.clone().addScaledVector(side,offset),ndc=target.clone().project(camera);if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1||camera.position.distanceTo(target)>32)continue;direction.copy(target).sub(camera.position);ray.set(camera.position,direction.normalize());ray.far=camera.position.distanceTo(target)+.2;const hit=ray.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>{const m=h.object as THREE.Mesh;if(!m.isMesh||!m.visible)return false;for(let p:THREE.Object3D|null=m;p;p=p.parent)if(!p.visible)return false;const mats=Array.isArray(m.material)?m.material:[m.material];return !mats.every(mat=>mat.transparent&&mat.opacity<.45);});if(hit){for(let p:THREE.Object3D|null=hit.object;p;p=p.parent)if(p===actor)return true;}}return false;}
 return {sync,can,tick,ghostPhoto,setSelectedTarget,statusText:()=>current?trailStatus(current.trail,canLink):'',inspectionText:()=>current?trailInspection(current.trail,canLink):'',isWatching:()=>!!(live&&current?.trail.demo==='watch'),groundHeightAt:trailHeight};
}
