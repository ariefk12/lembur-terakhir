import * as THREE from 'three';
import type {HotelState,HotelEffect} from './hotel-case';
import type {Interactable} from './types';
import {WITNESS_AREAS,WITNESS_POINTS as P,WITNESS_CARD_POINTS,witnessHeight,type WitnessPoint} from './hotel-witness-layout';
import {tickWitness,witnessActionPoint,witnessPose,witnessCopyPoint,witnessSignatureAmount,witnessCardsReady,witnessInspection,witnessPrimaryAction,witnessCounterLabel,WITNESS_SAFE_WAIT,type WitnessAction,type WitnessCommand} from './hotel-witness-case';
interface Tools {
 scene:THREE.Scene;camera:THREE.PerspectiveCamera;colliders:THREE.Box3[];interactables:Interactable[];props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void};action(command:WitnessCommand):void;
}
const STEEL=0x42584d,PAPER=0xe8dfbf,WOOD=0x8a785b,BRASS=0xc1b075,INK=0x243c32;
/** The testimony hall keeps its actor, original evidence, cards and statement in their saved locations. */
export function buildWitnessWing({scene,camera,colliders,interactables,props,box,label,action}:Tools){
 const named=<T extends THREE.Object3D>(o:T,id:string):T=>{o.name='hotel_witness_'+id+'42';props[o.name]=o;return o;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.7,yaw=Math.PI)=>label(lines,x,y,z,w,h,yaw);
 const wallX=(x:number,a:number,b:number,h=3.2)=>box(0x8b9a84,x,h/2,(a+b)/2,.14,h,b-a,true);
 const wallZ=(z:number,a:number,b:number,h=3.2)=>box(0x8b9a84,(a+b)/2,h/2,z,b-a,h,.14,true);
 const dynamic=new Set<THREE.Box3>();
 for(const[key,r]of Object.entries(WITNESS_AREAS))box(key==='court'?0xc2bda2:0xb2b9a2,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 wallX(158,284,290);wallX(162,284,290);wallZ(290,148,158);wallZ(290,162,180);wallX(148,290,322);wallX(180,290,330);wallZ(322,148,168);wallZ(322,172,180);wallX(164,322,330);wallZ(330,164,168);wallZ(330,172,180);
 // A wide visitor loop leaves generous approach space around every physical station.
 wallZ(296,148,155);wallZ(296,163,172);wallZ(296,176,180);
 wallX(168,296,298);wallX(168,302,306);wallX(168,310,313);
 wallZ(304,172,180);wallZ(311,172,180);
 box(STEEL,164,3.7,293,32,.16,6);box(STEEL,154.2,3.7,304,11.5,.16,13);box(STEEL,174,3.7,307,12,.16,22);
 sign(['BALAI KESAKSIAN','SAKSI YANG DISELA · 08.15 → 08.30'],160,3.1,290.2,8,.85);
 sign(['POS PENERIMAAN','BACA TUGAS · TEMUI SAKSI DI BALIK KACA'],160,2.65,294,7,.7);
 sign(['RUANG LOG AKSES'],176,2.8,298,4,.55,-Math.PI/2);
 sign(['ARSIP SERAH TERIMA'],176,2.8,306,4,.55,-Math.PI/2);
 sign(['ARSIP FOTO'],176,2.8,312,4,.55,-Math.PI/2);
 sign(['PAPAN REKONSTRUKSI','SUSUN TIGA PERISTIWA'],172.4,2.8,316,4.8,.7,-Math.PI/2);
 sign(['PENCATATAN AKHIR','SALINAN BERTANDA TANGAN'],170,2.8,319.4,5,.6);
 sign(['LAPORAN 08.30'],172,3,324,4.8,.65);
 sign(['KANTIN PAGI','LEWAT GANG · 08.45'],170,2.7,329.8,4,.65,Math.PI);
 // The whole body remains visible. The narrow desk-height slot passes paper, never the player.
 const glassMaterial=new THREE.MeshStandardMaterial({color:0xb6d1be,transparent:true,opacity:.09,depthWrite:false,roughness:.16});
 const glassPart=(id:string,y:number,z:number,h:number,d:number)=>{const g=named(new THREE.Mesh(new THREE.BoxGeometry(.055,h,d),glassMaterial),id);g.position.set(159,y,z);scene.add(g);colliders.push(new THREE.Box3(new THREE.Vector3(158.94,y-h/2,z-d/2),new THREE.Vector3(159.06,y+h/2,z+d/2)));};
 wallX(150,298,310);wallZ(298,150,159);wallZ(310,150,159);
 glassPart('glass_north',1.45,300.7,2.9,5.4);glassPart('glass_south',1.45,307.3,2.9,5.4);glassPart('glass_low',.51,304,1.02,1.2);glassPart('glass_high',2.14,304,1.58,1.2);
 for(const z of[298,310])box(BRASS,159,1.5,z,.1,3,.1);box(BRASS,159,2.94,304,.09,.07,12);
 sign(['SAKSI PUCAT','BACA SAMPAI TUNTAS · TANYA ULANG BILA PERLU'],160.6,2.8,304,5.8,.75,-Math.PI/2);
 named(box(WOOD,159.2,1.05,304,2,.12,2.6,true),'counter');named(box(WOOD,158.1,1.05,304,1.2,.12,1.15,true),'writing_desk');
 const safeFootprint=named(new THREE.Mesh(new THREE.RingGeometry(.16,.22,32),new THREE.MeshBasicMaterial({color:0xe7d99d,side:THREE.DoubleSide,transparent:true,opacity:.85})), 'safe_standing');safeFootprint.rotation.x=-Math.PI/2;safeFootprint.position.set(WITNESS_SAFE_WAIT.x,.012,WITNESS_SAFE_WAIT.z);scene.add(safeFootprint);sign(['TANDA AMAN','TUNGGU DI LUAR LINTASAN KERTAS'],162.4,.55,304,2,.38,-Math.PI/2);
 box(STEEL,160.3,1.12,304,.72,.03,.62);box(BRASS,160.3,1.14,303.67,.74,.06,.04);box(BRASS,160.3,1.14,304.33,.74,.06,.04);
 const shortcut=group('shortcut',174,0,296),shortcutLeaf=box(STEEL,0,1.6,0,4,3.2,.13,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);dynamic.add(shortcutBlock);
 const gate=group('gate',170,0,322),gateLeaf=box(STEEL,0,1.6,0,4,3.2,.13,false,gate),gateBlock=new THREE.Box3();colliders.push(gateBlock);dynamic.add(gateBlock);
 const actor=group('ghost',157,0,304);actor.rotation.y=-Math.PI/2;
 const body=named(box(0x3b4941,0,1.05,0,.65,1.15,.38,false,actor),'ghost_body'),head=named(box(0xd5d3b3,0,1.86,0,.45,.49,.37,false,actor),'ghost_head');
 for(const x of[-.105,.105])box(0x20362d,x,1.91,-.196,.07,.04,.018,false,actor);const mouth=box(0x20362d,0,1.75,-.196,.17,.03,.018,false,actor);
 const arms=[-.43,.43].map(x=>box(0xb7b798,x,1.03,0,.17,.92,.21,false,actor));
 for(const x of[-.18,.18]){box(0x303d35,x,.37,0,.22,.74,.25,false,actor);box(0x26362d,x,.065,-.11,.26,.13,.47,false,actor);}
 const folder=group('folder',157.4,1.16,304),folderLower=box(0x705944,0,0,0,.67,.035,.48,false,folder),folderUpper=box(0x90744c,0,.025,0,.67,.025,.48,false,folder);folder.rotation.y=-Math.PI/2;
 const pen=named(box(0x263e43,0,0,0,.025,.025,.28,false,actor),'pen');
 const actorBlock=new THREE.Box3(new THREE.Vector3(156.65,0,303.65),new THREE.Vector3(157.35,2.2,304.35));colliders.push(actorBlock);dynamic.add(actorBlock);
 const paperGeometry=new THREE.BoxGeometry(.62,.025,.46),paperMaterial=new THREE.MeshStandardMaterial({color:PAPER,roughness:.95});
 const proofGroups:Record<string,THREE.Group>={},cardGroups:Record<string,THREE.Group>={};
 function paper(id:string){const g=group(id);g.add(new THREE.Mesh(paperGeometry,paperMaterial));return g;}
 const proofSource={access:{x:175.3,z:300},handover:{x:175.3,z:307},photo:{x:175.3,z:313}};
 for(const[id,p]of Object.entries(proofSource)){named(box(WOOD,175.8,1.03,p.z,1.2,.12,1.4,true),'proof_table_'+id);proofGroups[id]=paper('proof_'+id);proofGroups[id].position.set(p.x,1.12,p.z);sign([id==='access'?'LOG AKSES':id==='handover'?'LEMBAR SERAH TERIMA':'FOTO ARSIP'],175.7,2.2,p.z,3.6,.55,-Math.PI/2);}
 // An archival print depicts the same independent location/time clues as its inspection sheet.
 const photoCanvas=document.createElement('canvas');photoCanvas.width=640;photoCanvas.height=480;const pc=photoCanvas.getContext('2d')!;
 pc.fillStyle='#c8c6aa';pc.fillRect(0,0,640,480);pc.fillStyle='#344b43';pc.fillRect(24,24,592,370);pc.fillStyle='#809486';pc.fillRect(45,45,550,330);
 for(const x of[90,390]){pc.fillStyle='#283e38';pc.fillRect(x,72,118,205);pc.fillStyle='#d6d9b9';pc.fillRect(x+8,80,102,189);pc.fillStyle='#607b6d';pc.fillRect(x+55,80,8,189);pc.fillRect(x+8,165,102,7);}
 pc.fillStyle='#203c32';pc.fillRect(238,90,140,52);pc.fillStyle='#e5dfba';pc.font='bold 20px monospace';pc.fillText('ARSIP TIMUR',243,122);
 pc.fillStyle='#8b7757';pc.fillRect(122,290,397,39);pc.fillRect(142,325,22,52);pc.fillRect(472,325,22,52);pc.fillStyle='#314f43';pc.fillRect(340,276,132,22);pc.fillStyle='#e6dfc0';pc.fillRect(354,260,106,24);pc.fillStyle='#283e36';pc.font='bold 24px monospace';pc.fillText('ARSIP DAN BAKI',35,435);pc.fillText('22.26',505,435);
 const photoTexture=new THREE.CanvasTexture(photoCanvas);photoTexture.colorSpace=THREE.SRGBColorSpace;const photoPrint=named(new THREE.Mesh(new THREE.PlaneGeometry(.60,.44),new THREE.MeshBasicMaterial({map:photoTexture,side:THREE.DoubleSide,toneMapped:false})),'archive_photo_print');photoPrint.rotation.x=-Math.PI/2;photoPrint.position.y=.014;proofGroups.photo.add(photoPrint);
 // Three distinctive marks make each original distinguishable even without color.
 for(const[id,g]of Object.entries(proofGroups)){for(let i=0;i<(id==='access'?1:id==='handover'?2:3);i++)box(INK,-.18+i*.16,.024,0,.045,.014,.3,false,g);}
 named(box(WOOD,172.1,1.0,316,2.2,.12,4.8,true),'board_table');
 const board=named(box(0xd8d7bb,172.45,1.72,316,.10,1.18,4.5),'board');
 for(const z of[314.5,316,317.5]){box(INK,172.38,1.72,z,.02,1,1.25);sign([String(Math.round((z-314.5)/1.5)+1)],172.31,2.45,z,.7,.35,-Math.PI/2);}
 for(const key of['slot1','slot2','slot3']as const){const p=WITNESS_CARD_POINTS[key];named(box(INK,p.x,1.135,p.z,.7,.018,.65),'pad_'+key);box(PAPER,p.x,1.147,p.z,.64,.015,.59);}
 for(const id of['A','B','C']){const g=paper('card_'+id);box(INK,-.18,.026,0,.04,.01,.28,false,g);for(let i=0;i<id.charCodeAt(0)-64;i++)box(INK,-.08+i*.09,.026,.06,.035,.01,.13,false,g);cardGroups[id]=g;}
 named(box(WOOD,171.5,1.03,320,1.5,.12,1.3,true),'register_table');
 const statement=paper('statement'),signatureCanvas=document.createElement('canvas');signatureCanvas.width=512;signatureCanvas.height=384;const signatureContext=signatureCanvas.getContext('2d')!,signatureTexture=new THREE.CanvasTexture(signatureCanvas);signatureTexture.colorSpace=THREE.SRGBColorSpace;
 const signatureSheet=new THREE.Mesh(new THREE.PlaneGeometry(.60,.44),new THREE.MeshBasicMaterial({map:signatureTexture,side:THREE.DoubleSide,toneMapped:false}));signatureSheet.rotation.x=-Math.PI/2;signatureSheet.position.y=.014;statement.add(signatureSheet);
 let signatureKey='';function drawSignature(progress:number){const key=String(Math.round(progress*100));if(key===signatureKey)return;signatureKey=key;signatureContext.fillStyle='#e8dfbf';signatureContext.fillRect(0,0,512,384);signatureContext.fillStyle='#243c32';signatureContext.font='bold 33px monospace';signatureContext.fillText('KESAKSIAN',35,62);signatureContext.font='22px monospace';for(let i=0;i<4;i++)signatureContext.fillText('──────────────────',35,110+i*37);signatureContext.strokeStyle='#334c63';signatureContext.lineWidth=6;signatureContext.beginPath();const n=Math.floor(progress*80);for(let i=0;i<=n;i++){const x=75+i*4.2,y=298-Math.sin(i*.42)*14-Math.sin(i*.13)*22;i?signatureContext.lineTo(x,y):signatureContext.moveTo(x,y);}signatureContext.stroke();signatureTexture.needsUpdate=true;}
 const status=sign(['SAKSI MENUNGGU','BACA TUGAS PENERIMAAN'],162.2,2.3,307,4.2,.85,-Math.PI/2);

 const definitions:[Exclude<WitnessAction,'mark'|'markFact'>,string,string][]=[
  ['briefing','Baca Tugas Balai Kesaksian','Baca tugas'],['instructions','Baca Aturan Wawancara dan Rekonstruksi','Aturan kesaksian'],['demo','Amati Saksi Pucat dari Balik Kaca','Amati Saksi'],['inspect','Periksa Keadaan Kesaksian dan Salinan','Keadaan saksi'],['transcript','Baca Ulang Kutipan Saksi','Kutipan saksi'],
  ['access','Periksa Log Akses Arsip Timur','Log akses'],['handover','Periksa Lembar Serah Terima','Serah terima'],['photo','Periksa Foto Arsip dan Baki','Foto arsip'],['takeAccess','Bawa Log Akses dalam Map','Bawa log'],['takeHandover','Bawa Lembar Serah Terima dalam Map','Bawa serah terima'],['takePhoto','Bawa Foto Arsip dalam Map','Bawa foto'],
  ['interview','Wawancarai Saksi Pucat di Loket','Wawancara'],['board','Susun Kartu pada Papan Rekonstruksi','Papan peristiwa'],['sign','Minta Tanda Tangan Pernyataan','Tanda tangan'],['takeCopy','Ambil Salinan dari Baki Loket','Ambil salinan'],['register','Catat Salinan Pernyataan Saksi','Catat salinan'],['shortcut','Buka Pintas Balai dari Dalam','Pintas serambi'],['exit','Buka Gerbang Halaman Kesaksian','Gerbang 08.30'],['report','Baca Laporan Kesaksian 08.30','Laporan 08.30'],
 ];
 const items=new Map<WitnessAction,Interactable>();
 for(const[op,title,shortLabel]of definitions){const at=(P as Record<string,WitnessPoint>)[op]??(op==='takeAccess'?P.access:op==='takeHandover'?P.handover:op==='takePhoto'?P.photo:P.interview);const item:Interactable={id:'hotel_witness_'+op,label:title,shortLabel,hint:'Balai Kesaksian · E / Interaksi',radius:1.85,position:new THREE.Vector3(at.x,1.2,at.z),enabled:false,onInteract:()=>action({kind:'witness',action:op==='interview'&&current?witnessPrimaryAction(current.witness):op})};if(op==='interview')item.prioritizeOverSecondary=true;if(['sign','takeCopy','inspect','transcript'].includes(op))item.secondaryTo='hotel_witness_interview';items.set(op,item);interactables.push(item);}
 for(const op of['briefing','instructions','register','report']as const){const p=P[op];named(box(PAPER,p.x+.7,1.12,p.z,.48,.035,.35),op);}
 let current:HotelState|null=null,player:WitnessPoint=P.entry,live=false,statusKey='';
 const forward=new THREE.Vector3();
 function carriedPosition(index:number){camera.getWorldDirection(forward);return new THREE.Vector3(player.x+forward.x*.6+index*.08,.8+index*.045,player.z+forward.z*.6+index*.06);}
 function sync(state:HotelState|null,position:WitnessPoint,active:boolean){
  current=state;player=position;live=active;const v=state?.witness;
  shortcut.position.y=v?.shortcutOpen?3.65:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);
  gate.position.y=v?.exitOpen?3.65:0;gate.updateMatrixWorld(true);gateBlock.setFromObject(gateLeaf);
  actor.visible=folder.visible=statement.visible=!!v?.briefed;
  const pose=v?witnessPose(v):'waiting',closed=pose==='closed',writing=pose==='writing',offering=pose==='offering';
  head.rotation.x=closed?.27:writing?.35:pose==='checking'?.22:pose==='speaking'?.08:0;
  head.rotation.z=closed?-.13:0;mouth.scale.y=pose==='speaking'?2.2:1;
  arms.forEach((arm,i)=>{arm.rotation.x=closed?-.4:writing&&i===1?-1.12:offering?-1.0:pose==='checking'?-.72:pose==='speaking'&&i===0?-.4:0;arm.rotation.z=closed?(i===0?.18:-.18):0;});
  folderUpper.rotation.x=closed?Math.PI*.9:0;folderUpper.position.y=closed?.06:.025;
  pen.visible=writing;pen.position.set(.42,1.12,-.7);pen.rotation.x=.4;pen.rotation.z=writing?Math.sin((v?.signature.progress??0)*18)*.17:0;
  actor.updateMatrixWorld(true);if(actor.visible)actorBlock.set(new THREE.Vector3(156.65,0,303.65),new THREE.Vector3(157.35,2.2,304.35));else actorBlock.makeEmpty();
  let folderIndex=0,counterIndex=0;
  for(const id of['access','handover','photo']as const){const g=proofGroups[id];g.visible=!!v?.briefed;g.rotation.set(0,0,0);const loc=v?.proofs[id].location??'source';if(loc==='source'){const p=proofSource[id];g.position.set(p.x,1.12,p.z);}else if(loc==='folder'){g.position.copy(carriedPosition(folderIndex++));g.rotation.set(-.25,camera.rotation.y,0);}else{g.position.set(159.95,1.135,counterIndex++===0?303.15:304.85);}}
  const cardsReady=!!v&&witnessCardsReady(v);
  for(const id of['A','B','C']as const){const g=cardGroups[id];g.visible=!!v?.briefed&&cardsReady;g.rotation.set(0,0,0);const loc=v?.cards[id]??'tray';if(loc==='held'){g.position.copy(carriedPosition(0));g.rotation.set(-.2,camera.rotation.y,0);}else{const p=loc==='tray'?WITNESS_CARD_POINTS.tray[id]:WITNESS_CARD_POINTS[loc];g.position.set(p.x,loc==='tray'?1.08:1.16,p.z);}}
  if(v){const phase=v.signature.phase,at=witnessCopyPoint(v);drawSignature(witnessSignatureAmount(v));statement.rotation.set(0,0,0);if(phase==='taken'){statement.position.copy(carriedPosition(folderIndex));statement.rotation.set(-.25,camera.rotation.y,0);}else if(phase==='filed'){statement.position.set(171.1,1.12,320);}else statement.position.set(at.x,1.17,at.z);}
  const key=v?[witnessPose(v),Object.values(v.topics).filter(Boolean).length,v.boardValidated,v.signature.phase,v.signature.blocked,v.shortcutOpen].join('|'):'';
  if(v&&key!==statusKey){statusKey=key;status.draw(witnessInspection(v).split('\n').slice(0,4));}
  for(const[op,item]of items){if(v&&op==='interview'){item.label=witnessCounterLabel(v);item.shortLabel=v.signature.phase==='blank'?(v.boardValidated?'Tanda tangan':'Wawancara'):v.signature.phase==='ready'?'Ambil salinan':v.signature.phase==='taken'?'Menuju pencatatan':v.signature.phase==='filed'?'Salinan tercatat':'Menunggu salinan';}if(v){const p=witnessActionPoint(v,op,position);item.position.set(p.x,1.2,p.z);}let enabled=!!state?.active&&active&&!!v&&(v.started||op==='briefing'&&!!state.trail.recorded);
   if(v)switch(op){case'briefing':enabled&&=!v.briefed;break;case'demo':enabled&&=v.briefed&&v.demo!=='watch'&&v.signature.phase==='blank';break;case'access':case'handover':case'photo':case'instructions':case'inspect':case'transcript':case'interview':case'board':enabled&&=v.briefed;break;case'takeAccess':case'takeHandover':case'takePhoto':{const id=op==='takeAccess'?'access':op==='takeHandover'?'handover':'photo';enabled&&=v.demo==='done'&&v.proofs[id].read&&v.proofs[id].location==='source';break;}case'sign':enabled&&=v.demo==='done'&&v.signature.phase==='blank'&&v.boardValidated;break;case'takeCopy':enabled&&=v.signature.phase==='ready';break;case'register':enabled&&=v.signature.phase==='taken';break;case'shortcut':enabled&&=v.insideVisited&&!v.shortcutOpen&&position.z>296;break;case'exit':enabled&&=v.recorded&&!v.exitOpen;break;case'report':enabled&&=v.exitOpen;break;default:enabled=false;}
   item.enabled=enabled;
  }
 }
 const bodyRay=new THREE.Box3();
 function clearApproach(a:WitnessPoint,b:WitnessPoint){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.07));for(let i=1;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(colliders.some(c=>!c.isEmpty()&&c.max.y>.3&&c.min.y<1.8&&x>c.min.x&&x<c.max.x&&z>c.min.z&&z<c.max.z))return false;}return true;}
 function can(command:WitnessCommand|WitnessAction,allowInactiveDialog=false){const v=current?.witness,op=typeof command==='string'?command:command.action;if(!current?.active||!v||!live&&!allowInactiveDialog)return false;if(op==='mark'||op==='markFact')return v.briefed;if(op==='briefing'&&!v.started&&!current.trail.recorded)return false;if(op!=='briefing'&&!v.briefed)return false;const p=witnessActionPoint(v,command,player);return Math.hypot(player.x-p.x,player.z-p.z)<=2.03&&clearApproach(player,p);}
 function canHandoff(before:WitnessPoint,next:WitnessPoint):true|'player'|'wall'{const n=Math.max(1,Math.ceil(Math.hypot(next.x-before.x,next.z-before.z)/.025));for(let i=0;i<=n;i++){const q={x:before.x+(next.x-before.x)*i/n,z:before.z+(next.z-before.z)*i/n};bodyRay.set(new THREE.Vector3(q.x-.31,1.157,q.z-.23),new THREE.Vector3(q.x+.31,1.183,q.z+.23));if(q.x+.31>player.x-.38&&q.x-.31<player.x+.38&&q.z+.23>player.z-.38&&q.z-.23<player.z+.38)return'player';if(colliders.some(c=>!dynamic.has(c)&&bodyRay.intersectsBox(c)))return'wall';}return true;}
 function tick(state:HotelState,dt:number,position:WitnessPoint):HotelEffect|null {current=state;player=position;const result=tickWitness(state,dt,position,canHandoff);sync(state,position,live);return result;}
 const photoRay=new THREE.Raycaster(),headPosition=new THREE.Vector3(),side=new THREE.Vector3(),direction=new THREE.Vector3();
 function ghostPhoto(){if(!live||!actor.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);head.getWorldPosition(headPosition);side.setFromMatrixColumn(camera.matrixWorld,0);for(const offset of[-.16,0,.16]){const target=headPosition.clone().addScaledVector(side,offset),ndc=target.clone().project(camera);if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1||camera.position.distanceTo(target)>28)continue;direction.copy(target).sub(camera.position);photoRay.set(camera.position,direction.normalize());photoRay.far=camera.position.distanceTo(target)+.1;const hit=photoRay.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>{const m=h.object as THREE.Mesh;if(!m.isMesh)return false;for(let p:THREE.Object3D|null=m;p;p=p.parent)if(!p.visible)return false;const mats=Array.isArray(m.material)?m.material:[m.material];return !mats.every(mat=>mat.transparent&&mat.opacity<.45);});if(hit){for(let p:THREE.Object3D|null=hit.object;p;p=p.parent)if(p===actor)return true;}}return false;}
 return{sync,can,tick,ghostPhoto,isWatching:()=>!!(live&&current?.witness.demo==='watch'),groundHeightAt:witnessHeight};
}
