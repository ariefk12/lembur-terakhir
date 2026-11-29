import * as THREE from 'three';
import type {HotelState,HotelEffect} from './hotel-case';
import type {Interactable} from './types';
import {TURN_POINTS as P,TURN_AREAS,TURN_CENTER as C,TURN_RADIUS,TURN_SECTOR_LABELS,turnHeight,type TurnPoint} from './hotel-turn-layout';
import {tickTurn,turnActionPoint,turnPlayerDelta,turnGhostPoint,turnPaperPoint,turnTrayPoint,turnDeparted,turnInspection,turnMotorOptions,turnPreferredMotorAction,turnPressDepth,type TurnAction,type TurnCommand} from './hotel-turn-case';
interface Tools {
 scene:THREE.Scene;camera:THREE.PerspectiveCamera;colliders:THREE.Box3[];interactables:Interactable[];props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void};
 action(command:TurnCommand):void;onCarry?(delta:TurnPoint):TurnPoint|void;
}
const STEEL=0x36524a,BRASS=0xd0b574,PAPER=0xefe1bb,WOOD=0x92754e;
const quarter=Math.PI/2;
/** Revolving partitions use short AABBs rather than the enclosing box of an entire quadrant. */
export function buildTurnWing({scene,camera,colliders,interactables,props,box,label,action,onCarry}:Tools){
 const named=<T extends THREE.Object3D>(o:T,id:string):T=>{o.name='hotel_turn_'+id+'38';props[o.name]=o;return o;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.7,yaw=Math.PI)=>label(lines,x,y,z,w,h,yaw);
 const wallX=(x:number,a:number,b:number,h=3.8)=>box(0x79877a,x,h/2,(a+b)/2,.14,h,b-a,true);
 const wallZ=(z:number,a:number,b:number,h=3.8)=>box(0x79877a,(a+b)/2,h/2,z,b-a,h,.14,true);
 const local=(a:number,r:number,angle=0)=>({x:C.x+Math.cos(a+angle)*r,z:C.z+Math.sin(a+angle)*r});
 const empty=new Set<THREE.Box3>();
 for(const[key,r]of Object.entries(TURN_AREAS))if(key!=='rotor')box(key==='court'?0xa4af96:0x879a87,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 // The split wall leaves exactly one crossing until the inside north latch is opened.
 wallX(88,121,140);wallX(124,118,148);wallZ(148,113.4,117);wallZ(148,121,124);wallX(113.4,140,148);
 wallZ(118,92,92.0+.02);wallZ(118,97,108);wallZ(118,108,124);
 wallZ(140,88,108);wallZ(141.2,113.4,117.4);wallZ(141.2,120.6,124);
 wallX(108,121,124.6);wallX(108,135.4,140);
 wallX(108,118,118.05);wallX(108,120.95,121);
 // Raised roofs sit above the camera and never conceal the initial warning.
 box(0x667b64,95.3,4.3,130.5,14.6,.16,19);
 box(0x667b64,118.7,4.3,129.5,10.6,.16,21);
 box(0x667b64,108,4.5,130,11.6,.16,11.6);
 const rotor=group('rotor',C.x,0,C.z);
 const disk=named(new THREE.Mesh(new THREE.CylinderGeometry(TURN_RADIUS,TURN_RADIUS,.14,64),new THREE.MeshStandardMaterial({color:0x8c9b82,roughness:.9})),'floor');disk.position.y=-.07;rotor.add(disk);
 const frameMaterial=new THREE.MeshStandardMaterial({color:0x98b9a7,transparent:true,opacity:.12,depthWrite:false,roughness:.2});
 // Sector floor wedges and numbers remain fixed relative to their partition frame.
 for(let i=0;i<4;i++){
   const a=Math.PI+i*quarter;
   const wedge=new THREE.Mesh(new THREE.CircleGeometry(TURN_RADIUS-.07,24,a-quarter/2,quarter),new THREE.MeshBasicMaterial({color:i===2?0x758374:i%2?0x9ba78e:0xaeb89b,side:THREE.DoubleSide}));
   wedge.rotation.x=Math.PI/2;wedge.position.y=.009;rotor.add(wedge);
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d')!;
   ctx.fillStyle=i===2?'#f0c082':'#f5e7b8';ctx.textAlign='center';ctx.font='bold 145px monospace';ctx.fillText(TURN_SECTOR_LABELS[i].split(' · ')[0],128,165);
   ctx.font='bold 24px monospace';ctx.fillText(TURN_SECTOR_LABELS[i].split(' · ')[1],128,220);
   const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
   const number=named(new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false})),'sector_'+i);
   number.rotation.x=-Math.PI/2;number.position.set(Math.cos(a)*2.8,.028,Math.sin(a)*2.8);rotor.add(number);
   const eye=named(new THREE.Mesh(new THREE.PlaneGeometry(.85,.85),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false})),'sector_eye_'+i);const frameAngle=a+quarter/2;eye.position.set(Math.cos(frameAngle)*4.82,1.92,Math.sin(frameAngle)*4.82);eye.rotation.y=-frameAngle-Math.PI/2;rotor.add(eye);
 }
 const panelBoxes:THREE.Box3[]=[],panelSegments:{box:THREE.Box3;a:number;r:number}[]=[];
 const step=.18;
 for(let i=0;i<4;i++){
   const a=Math.PI/4+i*quarter;
   const pane=new THREE.Mesh(new THREE.BoxGeometry(TURN_RADIUS-.22,2.65,.065),frameMaterial);pane.position.set(Math.cos(a)*(TURN_RADIUS/2+.11),1.55,Math.sin(a)*(TURN_RADIUS/2+.11));pane.rotation.y=-a;rotor.add(pane);
   for(const r of[.32,TURN_RADIUS-.08])box(STEEL,Math.cos(a)*r,1.6,Math.sin(a)*r,.09,3.2,.09,false,rotor);
   for(const y of[.18,2.95]){const rail=box(BRASS,Math.cos(a)*(TURN_RADIUS/2+.1),y,Math.sin(a)*(TURN_RADIUS/2+.1),TURN_RADIUS-.2,.08,.09,false,rotor);rail.rotation.y=-a;}
   for(let r=.24;r<TURN_RADIUS;r+=step){const b=new THREE.Box3();colliders.push(b);empty.add(b);panelBoxes.push(b);panelSegments.push({box:b,a,r:Math.min(TURN_RADIUS-.08,r)});}
 }
 const hub=box(STEEL,C.x,1.55,C.z,.12,3.1,.12);
 const hubBlock=new THREE.Box3(new THREE.Vector3(C.x-.2,0,C.z-.2),new THREE.Vector3(C.x+.2,3.1,C.z+.2));colliders.push(hubBlock);
 // The fixed cylinder is glazed; its only body openings face west and east.
 for(let i=0;i<144;i++){
   const a=(i+.5)*Math.PI*2/144;
   if(Math.abs(Math.sin(a))<.40)continue;
   const r=TURN_RADIUS+.06,p=local(a,r),b=new THREE.Box3(new THREE.Vector3(p.x-.14,0,p.z-.14),new THREE.Vector3(p.x+.14,3.3,p.z+.14));colliders.push(b);
   const pane=new THREE.Mesh(new THREE.BoxGeometry(.26,3.0,.055),frameMaterial);pane.position.set(p.x,1.6,p.z);pane.rotation.y=-a-Math.PI/2;scene.add(pane);
   
 }
 const gates={}as Record<'west'|'east',{root:THREE.Group;leaf:THREE.Mesh;block:THREE.Box3}>;
 for(const key of['west','east']as const){
   const x=C.x+(key==='west'?-1:1)*(TURN_RADIUS+.04),g=group('gate_'+key,x,0,C.z),leaf=box(STEEL,0,1.4,0,.11,2.8,4.15,false,g),b=new THREE.Box3();colliders.push(b);empty.add(b);gates[key]={root:g,leaf,block:b};
   for(const z of[-2.22,2.22])box(STEEL,x,1.75,C.z+z,.14,3.5,.14,true);
   sign([key==='west'?'MASUK BARAT':'KELUAR TIMUR','TUNGGU GERBANG TERBUKA'],x,3.45,C.z,3.8,.65,key==='west'?-Math.PI/2:Math.PI/2);
 }
 named(sign(['BARAT','BANGUNAN TETAP'],100.4,2.45,130,2.1,.55,-Math.PI/2).mesh,'fixed_west');
 named(sign(['TIMUR','BANGUNAN TETAP'],115.6,2.45,130,2.1,.55,Math.PI/2).mesh,'fixed_east');
 for(let n=0;n<4;n++){const a=Math.PI+n*quarter,p=local(a,TURN_RADIUS+.25);sign(['TAKIK '+['I','II','III','IV'][n],'TETAP'],p.x,3.65,p.z,1.45,.45,-a-Math.PI/2);}
 const portalSigns={west:sign(['TUNGGU GERBANG'],101.8,2.7,130,2.3,.45,-Math.PI/2),east:sign(['TUNGGU GERBANG'],114.2,2.7,130,2.3,.45,Math.PI/2)};
 const shortcut=group('shortcut',108,0,119.5),shortcutLeaf=box(STEEL,0,1.4,0,.13,2.8,2.9,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);
 const exit=group('exit',119,0,141.2),exitLeaf=box(STEEL,0,1.4,0,3.2,2.8,.13,false,exit),exitBlock=new THREE.Box3();colliders.push(exitBlock);
 const actor=group('ghost',C.x,0,C.z),ghostBody=named(box(0x253a2f,0,1.0,0,.64,1.1,.36,false,actor),'ghost_body'),ghostHead=named(box(0xc4ccad,0,1.82,0,.43,.47,.34,false,actor),'ghost_head');
 const legs=[-.18,.18].map(x=>box(0x20372b,x,.31,0,.2,.62,.25,false,actor));
 const arms=[-.42,.42].map(x=>box(0x53664e,x,.97,0,.16,.97,.2,false,actor));
 for(const x of[-.1,.1])box(0x26382a,x,1.87,-.18,.05,.035,.015,false,actor);
 box(0x354934,0,2.1,0,.5,.15,.39,false,actor);
 const ghostBlock=new THREE.Box3();colliders.push(ghostBlock);empty.add(ghostBlock);
 const tray=group('tray'),trayBody=named(box(WOOD,0,.76,0,1.0,.12,.85,false,tray),'tray_body');
 const paper=named(box(PAPER,0,.85,0,.65,.035,.55,false,tray),'document');
 const stampMark=named(box(0x735641,-.1,.875,-.06,.24,.01,.16,false,tray),'stamp_mark');
 for(const x of[-.085,.085])box(PAPER,x,.008,0,.025,.008,.1,false,stampMark);
 const embossMark=named(box(0xe2d4a7,.14,.88,.12,.17,.03,.17,false,tray),'emboss_mark');
 const wrongMark=named(box(0xb57e59,0,.885,0,.42,.012,.08,false,tray),'wrong_mark');wrongMark.rotation.y=.55;
 const trayBlock=new THREE.Box3();colliders.push(trayBlock);empty.add(trayBlock);
 const pressHeads:THREE.Mesh[]=[];
 const stampArm=group('stamp_arm',101.7,0,130),embossArm=group('emboss_arm',114.3,0,130);
 for(const[g,col]of[[stampArm,0xc1a262],[embossArm,0x96b9a4]]as const){box(STEEL,.6,1.5,-1.2,.22,3,.5,false,g);box(STEEL,.6,2.9,-.6,.22,.2,1.2,false,g);box(col,1.6,2.9,0,3.5,.17,.7,false,g);const head=box(col,3.1,3.1,0,.42,.6,.45,false,g);pressHeads.push(head);}
 embossArm.rotation.y=Math.PI;
 for(const g of[stampArm,embossArm]){g.updateMatrixWorld(true);colliders.push(new THREE.Box3().setFromObject(g.children[0]));}
 const safeMarker=box(0xcbbd7f,P.demo.x,.02,P.demo.z,1.3,.03,1.3);
 sign(['PAVILIUN GERBANG','PUTARAN TERAKHIR · 07.15 → 07.30'],95,3.2,120.1,6.2,.85);
 sign(['EMPAT KOMPARTEMEN','PENUNGGU TETAP DI NOMOR 2'],108,3.85,124.3,6.1,.75);
 const rotorBoard=sign(['POROS DIAM','TUNGGU PENGUNCI SEJAJAR'],99.8,2.85,126.5,3.2,.75,-Math.PI/2);
 // The operation meshes, state binding and continuous-sweep callback are attached below.
 const motionNames:TurnAction[]=['cw','ccw','stop','resume','lock','inspect'];
 const definitions:[TurnAction,string,string][]=[
 ['briefing','Baca Tugas Paviliun Gerbang','Baca tugas'],['demo','Amati Kompartemen Dua','Amati petugas'],['instructions','Baca Instruksi Cap dan Embos','Instruksi berkas'],['blank','Ambil Lembar Kosong','Lembar kosong'],
 ['load','Muat Berkas ke Laci Baki III','Muat berkas'],['take','Ambil Berkas dari Baki III','Ambil berkas'],['stamp','Tekan Cap Barat','Cap barat'],['emboss','Tekan Embos Timur','Embos timur'],['check','Periksa Berkas di Penerimaan Barat','Periksa berkas'],
 ['cw','Putar Searah Jarum Jam','Putar searah'],['ccw','Putar Lawan Jarum Jam','Putar lawan'],['stop','Hentikan Putaran Poros','Henti poros'],['resume','Lanjutkan Putaran Poros','Lanjut poros'],['lock','Pasang atau Lepas Pengunci Poros','Pengunci poros'],['inspect','Periksa Kedudukan Poros','Periksa poros'],
 ['release','Buka Gerendel Pelepasan Petugas','Lepas petugas'],['token','Ambil Tanda Serah Terima Petugas','Ambil tanda'],['record','Catat Tanda dan Berkas Sah','Catat serah terima'],['exit','Buka Gerbang Pulang','Gerbang pulang'],['shortcut','Buka Pintas dari Timur','Pintas utara'],['report','Baca Laporan 07.30','Laporan 07.30']];
 const actionMeshes=new Map<TurnAction,THREE.Mesh>();
 for(const[op,title]of definitions){
   if(motionNames.includes(op))continue;
   const p=P[op];
   const mesh=named(box(['briefing','instructions','blank','token','record','report'].includes(op)?PAPER:BRASS,p.x,1.17,p.z,.42,.32,.14),op);actionMeshes.set(op,mesh);
   if(!['demo','exit','shortcut','token'].includes(op))sign([title],p.x,['check','release'].includes(op)?2.75:1.85,p.z+.22,Math.min(2.8,title.length*.07),.38);
 }
 const controlKnobs:THREE.Mesh[]=[];
 for(const [id,p]of[['west',P.cw],['east',P.eastControl]]as const){const knob=named(box(BRASS,p.x,1.15,p.z,.24,.4,.22),'control_'+id);controlKnobs.push(knob);box(STEEL,p.x,.5,p.z,.15,1,.3);}
 for(const sector of[0,1,3]){const a=Math.PI+sector*quarter,knob=named(box(BRASS,Math.cos(a)*3.55,1.0,Math.sin(a)*3.55,.24,.4,.22,false,rotor),'control_inside_'+sector);controlKnobs.push(knob);}
 const items=new Map<TurnAction,Interactable>();
 for(const[op,title,shortLabel]of definitions){
   const p=P[op],item:Interactable={id:'hotel_turn_'+op,label:title,shortLabel,hint:'Putaran Terakhir · E / Interaksi',radius:1.65,position:new THREE.Vector3(p.x,1.2,p.z),enabled:false,onInteract:()=>action({kind:'turn',action:op})};
   const mesh=actionMeshes.get(op);if(mesh){const edge=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color:0xffdfa2}));edge.visible=false;edge.scale.setScalar(1.12);mesh.add(edge);item.setTargetOutline=v=>edge.visible=v;}
   items.set(op,item);interactables.push(item);
 }
 let current:HotelState|null=null,player:TurnPoint=P.entry,live=false,boardKey='',portalKey='';
 const bodyHit=(b:THREE.Box3,p:TurnPoint,r=.38)=>!b.isEmpty()&&b.max.y>.05&&b.min.y<1.85&&p.x+r>b.min.x&&p.x-r<b.max.x&&p.z+r>b.min.z&&p.z-r<b.max.z;
 function panelBounds(a:number,r:number,angle:number,out:THREE.Box3){
   const theta=a+angle,p=local(a,r,angle),hx=Math.abs(Math.cos(theta))*.095+Math.abs(Math.sin(theta))*.045,hz=Math.abs(Math.sin(theta))*.095+Math.abs(Math.cos(theta))*.045;
   out.set(new THREE.Vector3(p.x-hx,0,p.z-hz),new THREE.Vector3(p.x+hx,3.1,p.z+hz));
 }
 const scratch=new THREE.Box3();
 function panelHit(angle:number,p:TurnPoint){return panelSegments.some(piece=>{panelBounds(piece.a,piece.r,angle,scratch);return bodyHit(scratch,p);});}
 function sync(state:HotelState|null,position:TurnPoint,active:boolean){
   current=state;player=position;live=active;const v=state?.turn,angle=v?.rotor.angle??0;
   rotor.rotation.y=-angle;rotor.updateMatrixWorld(true);
   for(const piece of panelSegments)panelBounds(piece.a,piece.r,angle,piece.box);
   for(const key of['west','east']as const){const g=gates[key];g.root.position.y=(v?.released||v?.rotor.gates===1?1:v?.rotor.gates??1)*3.05;g.root.updateMatrixWorld(true);g.block.setFromObject(g.leaf);}
   shortcut.position.y=v?.shortcutOpen?3.05:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);
   exit.position.y=v?.exitOpen?3.05:0;exit.updateMatrixWorld(true);exitBlock.setFromObject(exitLeaf);
   const gp=v?turnGhostPoint(v):{x:111.15,z:130,yaw:-Math.PI/2};actor.position.set(gp.x,0,gp.z);actor.rotation.y=gp.yaw;actor.visible=!!v?.briefed&&!turnDeparted(v!);
   const walking=!!v?.released&&!turnDeparted(v),warning=v?.rotor.phase==='windup';
   arms.forEach((arm,i)=>arm.rotation.x=warning?-.45:walking?Math.sin((state?.elapsed??0)*7+i*Math.PI)*.22:0);legs.forEach((leg,i)=>leg.rotation.x=walking?-Math.sin((state?.elapsed??0)*7+i*Math.PI)*.24:0);ghostHead.rotation.x=warning?.17:0;
   actor.updateMatrixWorld(true);if(actor.visible){ghostBlock.setFromObject(ghostBody);ghostBlock.min.y=0;ghostBlock.max.y=2.2;}else ghostBlock.makeEmpty();
   const tp=v?turnTrayPoint(v):{x:108,z:126.8};tray.position.set(tp.x,0,tp.z);tray.rotation.y=0;trayBody.rotation.y=-angle;
   paper.visible=!!v&&v.paper.location!=='none';stampMark.visible=!!v?.paper.marks.includes('stamp');embossMark.visible=!!v?.paper.marks.includes('emboss');wrongMark.visible=!!v?.paper.damaged;
   if(v){const pp=v.paper.location==='hand'?{x:position.x+.42,z:position.z-.28}:turnPaperPoint(v),height=v.paper.location==='hand'?1.05:.85;paper.position.set(pp.x-tp.x,height,pp.z-tp.z);paper.rotation.y=-angle;stampMark.position.set(pp.x-tp.x-.1,height+.025,pp.z-tp.z-.06);embossMark.position.set(pp.x-tp.x+.14,height+.03,pp.z-tp.z+.12);wrongMark.position.set(pp.x-tp.x,height+.035,pp.z-tp.z);stampMark.rotation.y=embossMark.rotation.y=Math.PI/4-angle;wrongMark.rotation.y=.55-angle;}
   for(const[i,head]of pressHeads.entries())head.position.y=3.1-(v?.press.kind===(i===0?'stamp':'emboss')?turnPressDepth(v)*1.94:0);
   tray.updateMatrixWorld(true);trayBlock.setFromObject(trayBody);trayBlock.min.y=0;trayBlock.max.y=.9;
   const signature=v?[Math.round(angle*100),v.rotor.target,v.rotor.phase,v.rotor.locked,v.rotor.blocked,Math.round(v.rotor.gates*100),v.press.phase,v.press.kind].join('|'):'';
   if(v&&signature!==boardKey){boardKey=signature;const lines=turnInspection(v).split('\n');rotorBoard.draw([lines[0],lines[1],lines[2]]);}
   const options=v?turnMotorOptions(v):[],preferred=v?turnPreferredMotorAction(v):'cw';
   const portalsReady=!!v&&v.rotor.phase==='idle'&&v.rotor.locked&&v.rotor.gates===1,portalState=String(portalsReady);if(portalState!==portalKey){portalKey=portalState;for(const key of['west','east']as const)portalSigns[key].draw([portalsReady?'BUKAAN AMAN':'TUNGGU GERBANG',key==='west'?'BARAT · LEWAT TENGAH':'TIMUR · LEWAT TENGAH']);}
   for(const[op,item]of items){
     const option=options.find(o=>o.action===op);if(option){item.label=option.label+(option.reason?' · '+option.reason:'');item.shortLabel=option.label;item.prioritizeOverSecondary=op===preferred;item.secondaryTo=op===preferred?undefined:'hotel_turn_'+preferred;}
     if(v){const p=turnActionPoint(v,op,position);item.position.set(p.x,1.2,p.z);}
     let enabled=!!state?.active&&active&&!!v&&(v.started||op==='briefing'&&!!state.shade.recorded);
     if(v)switch(op){
       case'briefing':enabled&&=!v.briefed;break;
       case'demo':enabled&&=v.briefed&&v.demo!=='watch'&&!v.released;break;
       case'instructions':enabled&&=v.briefed;break;
       case'blank':enabled&&=v.demo==='done'&&!v.paper.approved;break;
       case'load':case'take':case'stamp':case'emboss':case'check':enabled&&=v.demo==='done'&&!v.released;break;
       case'cw':case'ccw':case'stop':case'resume':case'lock':enabled&&=v.demo==='done'&&!v.released;break;
       case'inspect':enabled&&=v.briefed;break;
       case'release':enabled&&=v.paper.approved&&!v.released;break;
       case'token':enabled&&=turnDeparted(v)&&!v.tokenTaken;break;
       case'record':enabled&&=v.tokenTaken&&!v.recorded;break;
       case'exit':enabled&&=v.recorded&&!v.exitOpen;break;
       case'shortcut':enabled&&=v.crossed&&!v.shortcutOpen&&position.x>108;break;
       case'report':enabled&&=v.exitOpen;break;
     }
     if(option&&op!=='inspect')enabled&&=option.reason===null;
     item.enabled=enabled;
   }
 }
 function can(op:TurnAction){const item=items.get(op),motor=!!current&&current.turn.demo==='done'&&!current.turn.released&&motionNames.includes(op);return!!(live&&current?.active&&item&&(item.enabled||motor)&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);}
 function sweep(before:number,next:number,p:TurnPoint,carried:TurnPoint):true|'player'|'ghost'|'door'{
   if(!current)return true;
   if(current.turn.rotor.phase==='closing'){
     for(const x of[C.x-TURN_RADIUS-.04,C.x+TURN_RADIUS+.04])if(Math.abs(p.x-x)<.46&&Math.abs(p.z-C.z)<2.5)return'door';
     return true;
   }
   const delta=Math.atan2(Math.sin(next-before),Math.cos(next-before)),steps=Math.max(1,Math.ceil(Math.abs(delta)/.018));
   for(let i=1;i<=steps;i++){
     const angle=before+delta*i/steps,d=turnPlayerDelta(before,angle,p),q={x:p.x+d.x,z:p.z+d.z};
     if(panelHit(angle,q))return'player';
     if(colliders.some(c=>!empty.has(c)&&bodyHit(c,q)))return'player';
   }
   return true;
 }
 function tick(state:HotelState,dt:number,position:TurnPoint):HotelEffect|null{
   current=state;player=position;const before=state.turn.rotor.angle;
   const effect=tickTurn(state,dt,position,sweep,point=>!colliders.some(c=>c!==ghostBlock&&bodyHit(c,point,.34))&&Math.hypot(point.x-position.x,point.z-position.z)>.76);
   const d=turnPlayerDelta(before,state.turn.rotor.angle,position);
   sync(state,position,live);
   if(Math.abs(d.x)+Math.abs(d.z)>1e-8){const result=onCarry?.(d);if(result){player=result;sync(state,result,live);}}
   return effect;
 }
 const ray=new THREE.Raycaster(),headPosition=new THREE.Vector3(),side=new THREE.Vector3(),direction=new THREE.Vector3();
 function ghostPhoto(){
   if(!live||!actor.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ghostHead.getWorldPosition(headPosition);side.setFromMatrixColumn(camera.matrixWorld,0);
   for(const offset of[-.17,0,.17]){
     const target=headPosition.clone().addScaledVector(side,offset),ndc=target.clone().project(camera);if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1||camera.position.distanceTo(target)>34)continue;
     direction.copy(target).sub(camera.position);ray.set(camera.position,direction.normalize());ray.far=camera.position.distanceTo(target)+.2;
     const hit=ray.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>{const m=h.object as THREE.Mesh;if(!m.isMesh||!m.visible)return false;const mat=m.material;return!(mat instanceof THREE.Material&&mat.transparent&&mat.opacity<.3);});
     let object:THREE.Object3D|null=hit?.object??null;while(object){if(object===actor)return true;object=object.parent;}
   }
   return false;
 }
 sync(null,P.entry,false);
 return{sync,can,tick,ghostPhoto,isWatching:()=>!!(live&&current?.turn.demo==='watch'),groundHeightAt:turnHeight};
}
