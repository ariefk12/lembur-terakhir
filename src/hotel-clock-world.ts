import * as THREE from 'three';
import type {HotelState,HotelEffect} from './hotel-case';
import type {Interactable} from './types';
import {CLOCK_POINTS as P,CLOCK_AREAS,CLOCK_GEAR_SPECS,clockHeight,type ClockPoint} from './hotel-clock-layout';
import {tickClock,clockActionPoint,clockGhostPoint,clockGrateOpen,clockInspection,clockPendulumAngle,clockGearTrain,clockGearLocation,clockGearPoint,CLOCK_GEAR_TRAY,clockMotorOptions,clockPreferredMotorAction,clockTrialChecklist,type ClockAction,type ClockCommand,type ClockMotion} from './hotel-clock-case';
interface Tools {
 scene:THREE.Scene;camera:THREE.PerspectiveCamera;colliders:THREE.Box3[];interactables:Interactable[];props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void};
 action(command:ClockCommand):void;
}
const STEEL=0x35554f,BRASS=0xcbb16f,PAPER=0xefe2bd;
/** The clock, shutters and keeper are bound to one saved mechanical phase. */
export function buildClockWing({scene,camera,colliders,interactables,props,box,label,action}:Tools){
 const named=<T extends THREE.Object3D>(o:T,id:string):T=>{o.name='hotel_clock_'+id+'39';props[o.name]=o;return o;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.7,yaw=Math.PI)=>label(lines,x,y,z,w,h,yaw);
 const wallX=(x:number,a:number,b:number,h=4.4)=>box(0x81917f,x,h/2,(a+b)/2,.14,h,b-a,true);
 const wallZ=(z:number,a:number,b:number,h=4.4)=>box(0x81917f,(a+b)/2,h/2,z,b-a,h,.14,true);
 const glass=new THREE.MeshStandardMaterial({color:0xacc5b2,transparent:true,opacity:.1,depthWrite:false,roughness:.2});
 const moving=new Set<THREE.Box3>();
 for(const[key,r]of Object.entries(CLOCK_AREAS))box(key==='court'?0xa8b399:0x8a9c88,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 wallX(117,148,153);wallX(121,148,153);wallZ(153,112,117);wallZ(153,121,143);
 wallX(112,153,183);wallZ(183,112,128);wallX(143,153,193);wallZ(193,128,134);wallZ(193,138,143);wallX(128,178,193);
 wallX(128,153,162.2);wallX(128,165.8,174.5);wallX(128,177.5,178);
 wallZ(168,128,134.2);wallZ(168,137.8,143);wallZ(183,128,134.4);wallZ(183,137.6,143);
 for(const[x,z,w,d]of[[120,168,16,30],[135.5,160.5,15,15],[135.5,175.5,15,15]]as const)box(0x6d8069,x,5.6,z,w,.16,d);
 sign(['RUMAH JAM GERBANG','DETIK YANG TERTINGGAL · 07.30 → 07.45'],119,3.4,153.3,6.4,.9);
 sign(['BENGKEL RODA GIGI','KISI A · KENDALI DI KEDUA SISI'],128,3.7,164,4,.7,-Math.PI/2);
 sign(['GALERI MESIN','KISI B · PERINGATAN SEBELUM MENUTUP'],136,3.7,168,5.2,.7);
 sign(['PINTAS PAVILIUN','BUKA DARI GALERI'],128,3.4,176,3.2,.7,Math.PI/2);
 const grates:{root:THREE.Group;leaf:THREE.Group;block:THREE.Box3;axis:'x'|'z';x:number;z:number}[]=[];
 for(const[index,x,z,axis]of[[0,128,164,'x'],[1,136,168,'z']]as const){
  const root=group('grate_'+index,x,0,z),leaf=new THREE.Group();root.add(leaf);
  const width=3.6;for(let j=0;j<=12;j++){const u=-width/2+j*width/12;box(STEEL,axis==='z'?u:0,1.6,axis==='x'?u:0,axis==='z'?.07:.14,3.2,axis==='x'?.07:.14,false,leaf);}
  for(const y of[.12,3.08])box(BRASS,0,y,0,axis==='z'?width:.16,.12,axis==='x'?width:.16,false,leaf);
  const block=new THREE.Box3();colliders.push(block);moving.add(block);grates.push({root,leaf,block,axis,x,z});
 }
 const shortcut=group('shortcut',128,0,176),shortcutLeaf=box(STEEL,0,1.6,0,.13,3.2,3,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);moving.add(shortcutBlock);
 const exit=group('exit',136,0,183),exitLeaf=box(STEEL,0,1.6,0,3.2,3.2,.13,false,exit),exitBlock=new THREE.Box3();colliders.push(exitBlock);moving.add(exitBlock);
 // The pendulum is protected by a glass case, with a clear front from the entry.
 box(0x60765d,125,2.7,155.66,4.3,5.4,.15);box(STEEL,122.82,2.7,156.3,.12,5.4,1.4);box(STEEL,127.18,2.7,156.3,.12,5.4,1.4);
 const cabinetBlock=new THREE.Box3(new THREE.Vector3(122.75,0,155.55),new THREE.Vector3(127.25,5.5,157.05));colliders.push(cabinetBlock);
 const front=new THREE.Mesh(new THREE.BoxGeometry(4.25,5.2,.035),glass);front.position.set(125,2.65,156.98);scene.add(front);
 const pendulum=group('pendulum',125,3.35,156.3);box(BRASS,0,-1.2,0,.08,2.4,.08,false,pendulum);
 const bob=named(new THREE.Mesh(new THREE.SphereGeometry(.34,16,10),new THREE.MeshStandardMaterial({color:BRASS,roughness:.5})),'pendulum_bob');bob.position.y=-2.4;pendulum.add(bob);
 const face=group('face',125,4.45,157.0),faceMesh=new THREE.Mesh(new THREE.CylinderGeometry(.83,.83,.07,40),new THREE.MeshStandardMaterial({color:PAPER}));faceMesh.rotation.x=Math.PI/2;face.add(faceMesh);
 for(let n=0;n<12;n++){const a=n*Math.PI/6;box(STEEL,Math.sin(a)*.69,Math.cos(a)*.69,.055,.045,.09,.025,false,face);}
 const hand=box(STEEL,0,.27,.09,.055,.6,.035,false,face),handPivot=new THREE.Group();face.remove(hand);hand.position.y=.27;handPivot.add(hand);face.add(handPivot);
 const actor=group('ghost'),ghostBody=named(box(0x293d34,0,1,0,.64,1.1,.36,false,actor),'ghost_body'),ghostHead=named(box(0xc5c8ac,0,1.82,0,.43,.47,.34,false,actor),'ghost_head');
 const legs=[-.18,.18].map(x=>box(0x21382d,x,.31,0,.2,.62,.25,false,actor)),arms=[-.42,.42].map(x=>box(0x596b53,x,1.02,0,.16,.95,.2,false,actor));
 for(const x of[-.1,.1])box(0x263c2c,x,1.87,-.18,.05,.035,.015,false,actor);box(0x354c37,0,2.1,0,.5,.15,.39,false,actor);
 const ghostBlock=new THREE.Box3();colliders.push(ghostBlock);moving.add(ghostBlock);
 const gearCenters=[130.6,131.95,133.525,134.65],gearY=1.8,gearZ=156.8;
 box(STEEL,132.8,.55,156.4,6.1,1.1,1.5,true);box(0x4b6559,132.8,2.25,156.34,6.1,2.4,.12);
 const shafts=gearCenters.map((x,i)=>{const shaft=group('shaft_'+i,x,gearY,gearZ);box(BRASS,0,0,.04,.12,.12,.4,false,shaft);return shaft;});
 function gear(id:string,r:number,teeth:number,parent:THREE.Object3D){const g=named(new THREE.Group(),id);parent.add(g);const disk=new THREE.Mesh(new THREE.CylinderGeometry(r*.9,r*.9,.12,teeth*2),new THREE.MeshStandardMaterial({color:BRASS,roughness:.65}));disk.rotation.x=Math.PI/2;g.add(disk);for(let i=0;i<teeth;i++){const a=i*Math.PI*2/teeth,t=box(BRASS,Math.sin(a)*r,Math.cos(a)*r,0,.115,.15,.15,false,g);t.rotation.z=-a;}box(STEEL,0,0,.1,.14,.14,.15,false,g);return g;}
 const tray=named(box(0x786945,137.1,1.13,156.8,3.2,.12,1.2,true),'gear_tray');sign(['BAKI RODA DITEMUKAN','PILIH DI SINI · PASANG DI POROS'],137.1,3.1,156.25,3.4,.6);
 const fixedGear=gear('input_gear',.45,12,shafts[0]);
 const gearMeshes=[gear('gear_small',.45,12,scene),gear('gear_medium',.675,18,scene),gear('gear_large',.9,24,scene)];
 const output=group('output_disc',137.2,1.8,156.8),outputDisk=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,.1,40),new THREE.MeshStandardMaterial({color:0x99b69b}));outputDisk.rotation.x=Math.PI/2;output.add(outputDisk);box(PAPER,0,.62,.09,.12,.3,.08,false,output);
 sign(['TRANSMISI · 12 → ? → ? → ?','GIGI BERSINGGUNGAN · ARAH BERBALIK'],134,3.8,156.1,6.5,.7);
 const beatLamps=[0,1,2,3].map(i=>box(PAPER,129.9+i*2.6,.025,164,.45,.04,.45));
 const status=sign(['JAM DITAHAN','BACA TUGAS POS'],120,2.8,160,4.2,.85,-Math.PI/2);
 const eastStatus=sign(['JAM DITAHAN','KENDALI KISI'],131,2.9,161,3.2,.85,Math.PI/2),galleryStatus=sign(['JAM DITAHAN','KENDALI GALERI'],131,2.9,171,3.2,.85,-Math.PI/2);
 const paper=named(box(PAPER,P.token.x,1.2,P.token.z,.65,.035,.45),'handoff_sheet');
 const target=group('output_target',137.2,1.8,156.95);const triangle=new THREE.Mesh(new THREE.ConeGeometry(.14,.24,3),new THREE.MeshStandardMaterial({color:PAPER}));triangle.rotation.z=Math.PI;triangle.position.y=-1.02;target.add(triangle);
 box(STEEL,137.2,.7,156.5,.2,1.4,.3,true);
 for(const y of[gearY-.31,gearY+.31])box(0x263b31,135.93,y,156.68,2.55,.045,.075);
 const gearReading=sign(['TIGA POROS TETAP','BACA DIAGRAM SEBELUM MEMASANG'],134,3.0,157.1,6,.6);
 const motionNames:ClockAction[]=['run','hold','beat','inspect'];
 const definitions:[ClockAction,string,string][]=[
 ['briefing','Baca Tugas Rumah Jam Gerbang','Baca tugas'],['demo','Amati Penjaga Detik dari Ceruk','Amati penjaga'],['instructions','Baca Instruksi Pendulum dan Kisi','Instruksi jam'],['inspect','Periksa Fase Pendulum dan Kisi','Periksa mesin'],
 ['run','Jalankan Jam Berulang','Jalankan jam'],['hold','Tahan Fase Mesin Saat Ini','Tahan mesin'],['beat','Majukan Satu Ketukan','Satu ketukan'],
 ['small','Pilih Roda Kecil 12 Gigi','Roda kecil'],['medium','Pilih Roda Sedang 18 Gigi','Roda sedang'],['large','Pilih Roda Besar 24 Gigi','Roda besar'],
 ['slotA','Pasang Roda pada Dudukan A','Pasang A'],['slotB','Pasang Roda pada Dudukan B','Pasang B'],['slotC','Pasang Roda pada Dudukan C','Pasang C'],['removeA','Lepas Roda dari Dudukan A','Lepas A'],['removeB','Lepas Roda dari Dudukan B','Lepas B'],['removeC','Lepas Roda dari Dudukan C','Lepas C'],
 ['gears','Baca Diagram Transmisi Roda Gigi','Diagram gigi'],['clutch','Pasang atau Lepas Kopling Jam','Kopling jam'],['crank','Putar Engkol Uji 90 Derajat','Engkol uji'],['trial','Mulai Uji Tiga Ketukan dari Pos Aman','Uji tiga ketukan'],['reset','Siapkan Ulang Uji Jam','Siapkan ulang'],
 ['shortcut','Buka Pintas Galeri dari Dalam','Pintas paviliun'],['token','Ambil Lembar Pencatat Jam','Lembar pencatat'],['record','Catat Ketukan dan Kedatangan Penjaga','Catat ketukan'],['exit','Buka Gerbang Halaman Jam','Gerbang halaman'],['report','Baca Laporan Jam 07.45','Laporan 07.45']];
 const items=new Map<ClockAction,Interactable>(),rackLabels=new Map<string,ReturnType<typeof sign>>();
 for(const[op,title,shortLabel]of definitions){
  const p=P[op];
  if(!motionNames.includes(op)&&!op.startsWith('remove')){const mesh=named(box(['briefing','instructions','gears','record','report'].includes(op)?PAPER:BRASS,p.x,1.18,p.z,.32,.3,.14),op);if(op==='token')mesh.visible=false;if(!['demo','exit','shortcut','token'].includes(op)){const board=sign([title],p.x,2.45,p.z+.15,Math.min(3.0,title.length*.065),.36);if(['small','medium','large'].includes(op))rackLabels.set(op,board);}}
  const item:Interactable={id:'hotel_clock_'+op,label:title,shortLabel,hint:'Rumah Jam · E / Interaksi',radius:1.65,position:new THREE.Vector3(p.x,1.2,p.z),enabled:false,onInteract:()=>action({kind:'clock',action:op})};interactables.push(item);items.set(op,item);
 }
 for(const[id,p]of[['west',P.westControl],['east',P.eastControl],['gallery',P.galleryControl]]as const){const root=group('control_'+id,p.x,0,p.z);box(STEEL,0,.6,0,.2,1.2,.3,false,root);box(BRASS,0,1.25,0,.42,.3,.25,false,root);sign(['JALAN · TAHAN','SATU KETUKAN'],p.x,1.95,p.z+.12,2.4,.65);}
 const gearOutlines=gearMeshes.map((g,i)=>{const disk=g.children[0] as THREE.Mesh,edge=new THREE.LineSegments(new THREE.EdgesGeometry(disk.geometry),new THREE.LineBasicMaterial({color:0xffdfa2}));edge.visible=false;edge.scale.setScalar(1.05);disk.add(edge);items.get((['small','medium','large']as const)[i])!.setTargetOutline=v=>edge.visible=v;return edge;});
 let current:HotelState|null=null,player:ClockPoint=P.entry,live=false,boardKey='',rackKey='';
 const bodyHit=(b:THREE.Box3,p:ClockPoint,r=.38)=>!b.isEmpty()&&b.max.y>.05&&b.min.y<1.85&&p.x+r>b.min.x&&p.x-r<b.max.x&&p.z+r>b.min.z&&p.z-r<b.max.z;
 function grateBounds(index:number,open:number,out:THREE.Box3){const g=grates[index],y=open*3.55;out.set(new THREE.Vector3(g.x-(g.axis==='x'?.1:1.8),y,g.z-(g.axis==='z'?.1:1.8)),new THREE.Vector3(g.x+(g.axis==='x'?.1:1.8),y+3.2,g.z+(g.axis==='z'?.1:1.8)));}
 function sync(state:HotelState|null,position:ClockPoint,active:boolean){
  current=state;player=position;live=active;const v=state?.clock;
  for(let i=0;i<2;i++){const open=v?clockGrateOpen(v,i as 0|1):i===0?1:0;grates[i].root.position.y=open*3.55;grates[i].root.updateMatrixWorld(true);grateBounds(i,open,grates[i].block);}
  shortcut.position.y=v?.shortcutOpen?3.55:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);exit.position.y=v?.exitOpen?3.55:0;exit.updateMatrixWorld(true);exitBlock.setFromObject(exitLeaf);
  pendulum.rotation.z=v?clockPendulumAngle(v):.5;handPivot.rotation.z=v?-(v.machine.beat+v.machine.phase)*Math.PI/6:0;
  const gp=v?clockGhostPoint(v):{x:130.5,z:164,yaw:Math.PI/2};actor.position.set(gp.x,0,gp.z);actor.rotation.y=gp.yaw;actor.visible=!!v?.briefed;
  const phase=v?.machine.phase??0,warning=phase<.4,walking=phase>=.4&&phase<.9;ghostHead.rotation.x=warning?.14:0;
  arms.forEach((arm,i)=>arm.rotation.x=warning?-.32:walking?Math.sin((phase-.4)*Math.PI*8+i*Math.PI)*.3:0);legs.forEach((leg,i)=>leg.rotation.x=walking?-Math.sin((phase-.4)*Math.PI*8+i*Math.PI)*.3:0);
  actor.updateMatrixWorld(true);if(actor.visible){ghostBlock.setFromObject(ghostBody);ghostBlock.min.y=0;ghostBlock.max.y=2.2;}else ghostBlock.makeEmpty();
  const train=v?clockGearTrain(v):null,ids=['small','medium','large']as const;
  fixedGear.rotation.z=v?.gears.driveAngle??0;
  for(let i=0;i<3;i++){const id=ids[i],mesh=gearMeshes[i],slot=v?.gears.slots.indexOf(id)??-1;mesh.visible=!!v?.briefed;
   if(slot>=0){mesh.position.set(gearCenters[slot+1],gearY,gearZ+.12);const teeth=[12,18,24][i];mesh.rotation.z=(train?.angles[slot]??0)+(slot%2===0?Math.PI/teeth:0);mesh.scale.setScalar(1);}
   else{const found=!!v?.gears.found[id],p=found?CLOCK_GEAR_TRAY[id]:P[id];mesh.position.set(p.x,found?1.2+CLOCK_GEAR_SPECS[id].radius*.64:1.15,found?156.8:p.z-.4);mesh.rotation.z=0;mesh.scale.setScalar(.64);}
   mesh.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial)o.material.emissive.setHex(v?.gears.selected===id?0x30270e:0);});
  }
  const racks=v?ids.map(id=>v.gears.found[id]).join():'';if(racks!==rackKey){rackKey=racks;for(const id of ids)rackLabels.get(id)?.draw([({small:'RODA KECIL',medium:'RODA SEDANG',large:'RODA BESAR'}[id]),v?.gears.found[id]?'SUDAH DIPINDAH KE BAKI':'TEMUKAN DI RAK']);}
  output.rotation.z=train?.diskAngle??0;paper.visible=!!v&&v.trial.status==='passed'&&!v.tokenTaken;
  beatLamps.forEach((lamp,i)=>(lamp.material as THREE.MeshStandardMaterial).color.setHex(v&&v.machine.beat%4===i?(phase<.4?0xe8c183:0xb7d2ac):0x798b72));
  const signature=v?[v.machine.beat,Math.round(phase*50),v.machine.mode,v.machine.blocked,v.trial.status,v.trial.beats,v.gears.slots.join(),Math.round((train?.diskAngle??0)*20),v.gears.clutch].join('|'):'';
  if(v&&signature!==boardKey){boardKey=signature;const lines=clockInspection(v).split('\n');for(const b of[status,eastStatus,galleryStatus])b.draw([lines[0],lines[1],lines[2],lines[3]]);gearReading.draw(['A · '+(v.gears.slots[0]??'kosong')+' / B · '+(v.gears.slots[1]??'kosong')+' / C · '+(v.gears.slots[2]??'kosong'),train?.connected?'← '+Math.abs(train.ratio).toFixed(2)+':1 · CAKRAM '+Math.round(train.diskAngle*180/Math.PI)+'°':'PERIKSA TITIK GIGI YANG BELUM BERSINGGUNGAN']);}
  const options=v?clockMotorOptions(v):[],preferred=v?clockPreferredMotorAction(v):'run';
  for(const[op,item]of items){const option=options.find(o=>o.action===op);if(option){item.label=option.label+(option.reason?' · '+option.reason:'');item.shortLabel=option.label;item.prioritizeOverSecondary=op===preferred;item.secondaryTo=op===preferred?undefined:'hotel_clock_'+preferred;}if(v){const p=clockActionPoint(v,op,position);item.position.set(p.x,1.2,p.z);}let enabled=!!state?.active&&active&&!!v&&(v.started||op==='briefing'&&!!state.turn.recorded);
   if(v)switch(op){case'briefing':enabled&&=!v.briefed;break;case'demo':enabled&&=v.briefed&&v.demo!=='watch'&&v.trial.status!=='running'&&v.trial.status!=='passed';break;case'instructions':case'inspect':enabled&&=v.briefed;break;case'token':enabled&&=v.trial.status==='passed'&&!v.tokenTaken;break;case'record':enabled&&=v.tokenTaken&&!v.recorded;break;case'exit':enabled&&=v.recorded&&!v.exitOpen;break;case'report':enabled&&=v.exitOpen;break;case'shortcut':enabled&&=v.galleryVisited&&!v.shortcutOpen&&position.x>128;break;default:enabled&&=v.demo==='done'&&v.trial.status!=='passed';}
   if(v&&(op==='removeA'||op==='removeB'||op==='removeC'))enabled&&=!!v.gears.slots[op.charCodeAt(op.length-1)-65];
   if(v&&(op==='small'||op==='medium'||op==='large'))enabled&&=!v.gears.slots.includes(op);
   if(option&&op!=='inspect')enabled&&=option.reason===null;
   if(v&&(op==='small'||op==='medium'||op==='large')){const point=clockGearPoint(v,op),marker=props['hotel_clock_'+op+'39'];if(marker){marker.position.x=point.x;marker.position.z=point.z;}item.label=(v.gears.found[op]?'Pilih dari Baki · ':'Temukan di Rak · ')+({small:'Roda Kecil 12 Gigi',medium:'Roda Sedang 18 Gigi',large:'Roda Besar 24 Gigi'}[op]);item.shortLabel=(v.gears.found[op]?'Baki ':'Roda ')+({small:'kecil',medium:'sedang',large:'besar'}[op]);}
   if(v&&op==='trial'){const r=clockTrialChecklist(v);item.label='Mulai Uji Tiga Ketukan · '+r.rows.filter(x=>x.ok).length+'/'+r.rows.length+' siap';item.shortLabel='Uji tiga ketukan';}
   if(v&&op==='reset')enabled&&=v.trial.status==='failed';
   item.enabled=enabled;
  }
 }
 function can(op:ClockAction){const item=items.get(op),motor=!!current&&current.clock.demo==='done'&&current.clock.trial.status!=='passed'&&motionNames.includes(op);return!!(live&&current?.active&&item&&(item.enabled||motor)&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);}
 const scratch=new THREE.Box3();
 function sweep(before:ClockMotion,next:ClockMotion,p:ClockPoint):true|'player'|'ghost'|'grateA'|'grateB'{
  const distance=Math.hypot(next.ghost.x-before.ghost.x,next.ghost.z-before.ghost.z),n=Math.max(1,Math.ceil(distance/.055),Math.ceil(Math.max(Math.abs(next.grates[0]-before.grates[0]),Math.abs(next.grates[1]-before.grates[1]))/.025));
  for(let j=1;j<=n;j++){const f=j/n,q={x:before.ghost.x+(next.ghost.x-before.ghost.x)*f,z:before.ghost.z+(next.ghost.z-before.ghost.z)*f};
   for(let i=0;i<2;i++){grateBounds(i,before.grates[i]+(next.grates[i]-before.grates[i])*f,scratch);if(bodyHit(scratch,p))return i===0?'grateA':'grateB';if(bodyHit(scratch,q,.34))return'ghost';}
   if(Math.hypot(q.x-p.x,q.z-p.z)<.76)return'player';if(colliders.some(b=>!moving.has(b)&&bodyHit(b,q,.34)))return'ghost';
  }
  return true;
 }
 function tick(state:HotelState,dt:number,position:ClockPoint):HotelEffect|null{current=state;player=position;const effect=tickClock(state,dt,position,sweep);sync(state,position,live);return effect;}
 const ray=new THREE.Raycaster(),headPosition=new THREE.Vector3(),side=new THREE.Vector3(),direction=new THREE.Vector3();
 function ghostPhoto(){
  if(!live||!actor.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ghostHead.getWorldPosition(headPosition);side.setFromMatrixColumn(camera.matrixWorld,0);
  for(const offset of[-.17,0,.17]){const target=headPosition.clone().addScaledVector(side,offset),ndc=target.clone().project(camera);if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1||camera.position.distanceTo(target)>38)continue;direction.copy(target).sub(camera.position);ray.set(camera.position,direction.normalize());ray.far=camera.position.distanceTo(target)+.2;
   const hit=ray.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>{const m=h.object as THREE.Mesh;if(!m.isMesh||!m.visible)return false;const mat=m.material;return!(mat instanceof THREE.Material&&mat.transparent&&mat.opacity<.3);});let o:THREE.Object3D|null=hit?.object??null;while(o){if(o===actor)return true;o=o.parent;}
  }return false;
 }
 sync(null,P.entry,false);
 return{sync,can,tick,ghostPhoto,isWatching:()=>!!(live&&current?.clock.demo==='watch'),groundHeightAt:clockHeight};
}
