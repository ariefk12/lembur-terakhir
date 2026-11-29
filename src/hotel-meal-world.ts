import * as THREE from 'three';
import type {HotelState,HotelEffect} from './hotel-case';
import type {Interactable} from './types';
import {MEAL_AREAS,MEAL_POINTS as P,mealHeight,type MealPoint,type MealPose} from './hotel-meal-layout';
import {tickMeal,mealActionPoint,mealContainerPose,mealHandPoint,mealFoodPose,mealHoodOpening,mealDemoOpening,mealInspection,mealPanelsMoving,mealProtected,type MealAction,type MealCommand,type MealPanelId} from './hotel-meal-case';
interface Tools {
 scene:THREE.Scene;camera:THREE.PerspectiveCamera;colliders:THREE.Box3[];interactables:Interactable[];props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void};action(command:MealCommand):void;
}
const STEEL=0x435b4b,PAPER=0xe7d7a8,WOOD=0x8e7654,BRASS=0xc8ad6d,INK=0x263e33;
/** One hinged food container and one seated keeper share the actual saved physical poses. */
export function buildMealWing({scene,camera,colliders,interactables,props,box,label,action}:Tools){
 const named=<T extends THREE.Object3D>(o:T,id:string):T=>{o.name='hotel_meal_'+id+'43';props[o.name]=o;return o;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(lines:string[],x:number,y:number,z:number,w=3,h=.7,yaw=Math.PI)=>label(lines,x,y,z,w,h,yaw);
 const wallX=(x:number,a:number,b:number,h=3.2)=>box(0x9b9b7e,x,h/2,(a+b)/2,.14,h,b-a,true);
 const wallZ=(z:number,a:number,b:number,h=3.2)=>box(0x9b9b7e,(a+b)/2,h/2,z,b-a,h,.14,true);
 const dynamic=new Set<THREE.Box3>();
 for(const [key,r]of Object.entries(MEAL_AREAS))box(key==='court'?0xc2b497:0xb4b49a,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 wallX(168,330,336);wallX(172,330,336);wallZ(336,160,168);wallZ(336,172,196);wallX(160,336,370);wallX(196,336,374);wallZ(370,160,188);wallZ(370,192,196);wallX(184,370,378);wallZ(378,184,188);wallZ(378,192,196);
 wallZ(338,160,166);wallZ(338,174,184);wallZ(338,192,196);wallX(184,338,342);wallX(184,346,350);
 box(STEEL,178,3.7,337,36,.16,2);box(STEEL,167,3.7,347,14,.16,18);box(STEEL,190,3.7,348,12,.16,20);
 sign(['KANTIN PAGI','BEKAL MEJA EMPAT · 08.30 → 08.45'],170,3.1,336.2,8,.85);
 sign(['POS KUPON MAKAN','SATU WADAH · DUA PETUNJUK PESANAN'],166,2.7,337.5,5.4,.65);
 sign(['MEJA PERSIAPAN','TAMBAH DAN KEMBALIKAN TAKARAN'],165.7,2.6,346,4.6,.65,-Math.PI/2);
 sign(['MEJA BUNGKUS','LIPAT DALAM · LIPAT LUAR · PENGUNCI'],170.8,2.6,351,5.2,.65,-Math.PI/2);
 sign(['RUANG BAHAN','AMBIL KE KERANJANG · RACIK DI MEJA'],191.3,2.8,347.5,5.2,.65,-Math.PI/2);
 sign(['MEJA EMPAT','SAJIAN TERBUKA MENGUNDANG TANGAN'],181,2.9,357,5.8,.7);
 sign(['PENCATATAN KANTIN','CATATAN DARI DASAR WADAH'],191.5,2.7,367.8,4.4,.65,-Math.PI/2);
 named(box(WOOD,164,.95,346,.85,.14,1.2,true),'rack_table');
 const prep=named(box(WOOD,165.8,.95,346,1.8,.14,2.2,true),'prep_table');
 const wrap=named(box(WOOD,171,.95,351,1.2,.14,2.0,true),'wrap_table');
 for(const p of [{x:165.8,z:346},{x:171,z:351}])for(const z of[-.75,.75])box(STEEL,p.x,.45,p.z+z,.12,.9,.12);
 const sourceColors={rice:0xdfd8b7,tempe:0xb39b67,egg:0xd9c794};
 for(const [id,z]of [['rice',344],['tempe',348],['egg',352]]as const){
  named(box(WOOD,190.2,.95,z,2,.14,2.3,true),'source_table_'+id);
  const bowl=group('source_'+id,189.8,1.08,z);box(STEEL,0,0,0,.9,.10,.9,false,bowl);for(const x of[-.47,.47])box(STEEL,x,.16,0,.06,.35,.98,false,bowl);for(const dz of[-.47,.47])box(STEEL,0,.16,dz,.98,.35,.06,false,bowl);
  for(let i=0;i<6;i++)box(sourceColors[id],-.28+(i%3)*.27,.15,Math.floor(i/3)*.28-.15,.22,.16,.21,false,bowl);
  sign([id==='rice'?'NASI':id==='tempe'?'TEMPE':'TELUR','BAWA TAKARAN DALAM KERANJANG'],190.3,2.3,z,3.6,.6,-Math.PI/2);
 }
 // Three vacated places make the fourth visibly distinct from the entrance.
 for(const [i,p]of[{x:164,z:358},{x:169,z:363},{x:175,z:367}].entries()){
  named(box(WOOD,p.x,.88,p.z,2,.12,1.8,true),'empty_table_'+i);box(STEEL,p.x-1,.46,p.z,.7,.10,.7);box(PAPER,p.x,.96,p.z,.48,.025,.48);sign(['MEJA '+(i+1),'SUDAH DIBERESKAN'],p.x,2,p.z,2.4,.55);
 }
 const table=named(box(WOOD,182,.98,360,2.4,.14,2.2,true),'table_four');
 for(const z of[-.75,.75])box(STEEL,181.1,.45,360+z,.14,.9,.14);
 box(STEEL,179.6,.53,360,.75,.12,.8);box(STEEL,179.3,1.0,360,.12,1,.85);
 // The tray handle reaches the safe edge while its food stays inside the keeper's reach.
 named(box(STEEL,181.8,1.075,360,1.25,.03,1.05),'serve_tray');box(BRASS,182.9,1.085,360,1.4,.045,.12);box(BRASS,183.58,1.12,360,.08,.12,.45);
 named(box(PAPER,184,.012,360,1.05,.018,1.1),'safe_service');sign(['TANDA SERVIS AMAN','LETAKKAN BEKAL · BUKA DARI TEPI'],184.5,2.5,360,4.8,.65,-Math.PI/2);
 // A real opaque return hatch shields open food after the hand has withdrawn.
 const hood=named(box(STEEL,182.1,1.05,361.5,1.8,.14,1.6,true),'return_table');
 box(STEEL,181.10,1.62,361.5,.10,1.12,1.9,true);box(STEEL,182.1,1.62,362.4,2.0,1.12,.1,true);box(STEEL,182.1,2.2,361.5,2.0,.10,1.9,true);
 const hoodDoor=named(box(0x788c6d,182.05,1.62,360.6,2.0,1.12,.10),'return_hatch');const hoodBlock=new THREE.Box3();colliders.push(hoodBlock);dynamic.add(hoodBlock);
 box(BRASS,183.25,1.09,361.5,1.55,.05,.10);named(box(PAPER,184,.012,361.8,1.05,.018,.7),'safe_recovery');
 sign(['BAKI PENAMPUNG','AMBIL DARI SISI LUAR PENUTUP'],184.6,2.4,362,4.5,.6,-Math.PI/2);
 const reachArc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:49},(_,i)=>new THREE.Vector3(180+Math.cos(-Math.PI/2+i*Math.PI/48)*2.6,.015,360+Math.sin(-Math.PI/2+i*Math.PI/48)*2.6))),new THREE.LineBasicMaterial({color:BRASS}));scene.add(named(reachArc,'reach_limit'));
 const actor=group('ghost',180,0,360);actor.rotation.y=-Math.PI/2;
 const body=named(box(0x4b5540,0,1.05,0,.64,1.04,.38,false,actor),'ghost_body'),head=named(new THREE.Group(),'ghost_head_rig');head.position.set(0,1.77,0);actor.add(head);named(box(0xc7c5a7,0,0,0,.45,.49,.36,false,head),'ghost_head');
 for(const x of[-.1,.1])named(box(INK,x,.05,-.19,.065,.04,.018,false,head),x<0?'ghost_eye_left':'ghost_eye_right');named(box(INK,0,-.10,-.19,.16,.03,.018,false,head),'ghost_mouth');
 for(const x of[-.18,.18]){const leg=box(0x3b4936,x,.43,-.30,.22,.68,.25,false,actor);leg.rotation.x=-.8;box(0x293a30,x,.12,-.56,.26,.14,.45,false,actor);}
 const actorBlock=new THREE.Box3();colliders.push(actorBlock);dynamic.add(actorBlock);
 const restArm=named(box(0xaeb092,179.99,1.2,360.45,1.0,.17,.20),'rest_arm');
 const upperArm=named(new THREE.Mesh(new THREE.CylinderGeometry(.10,.115,1,8),new THREE.MeshStandardMaterial({color:0xaeb092,roughness:.85})),'reach_upper');scene.add(upperArm);
 const lowerArm=named(new THREE.Mesh(new THREE.CylinderGeometry(.09,.10,1,8),new THREE.MeshStandardMaterial({color:0xbcc0a0,roughness:.85})),'reach_lower');scene.add(lowerArm);
 const hand=named(box(0xd0cdb0,180.5,1.18,360,.24,.10,.25),'hand');
 // Exactly one box, one liner and one food group change location through the simulation.
 const container=group('container');box(PAPER,0,.025,0,.78,.05,.62,false,container);
 for(const x of[-.39,.39])box(0x94794f,x,.16,0,.025,.28,.64,false,container);for(const z of[-.31,.31])box(0x94794f,0,.16,z,.78,.28,.025,false,container);
 const noteGroup=named(new THREE.Group(),'note');container.add(noteGroup);const baseNote=named(box(0xecd99f,0,.056,0,.59,.01,.43,false,noteGroup),'base_note');for(let i=0;i<3;i++)box(INK,-.16+i*.16,.064,0,.035,.007,.27,false,noteGroup);
 const liner=group('liner');box(0xd1bf8c,0,.015,0,.70,.025,.54,false,liner);
 const food=group('food'),ricePieces:THREE.Mesh[]=[],tempePieces:THREE.Mesh[]=[],eggPieces:THREE.Mesh[]=[];
 for(let i=0;i<3;i++){ricePieces.push(box(0xe4dfc2,-.19+i*.18,.18,-.06,.18,.24,.25,false,food));tempePieces.push(box(0xa98a57,-.20+i*.18,.18,.12,.16,.20,.16,false,food));eggPieces.push(box(0xddc987,-.20+i*.18,.20,.10,.17,.21,.18,false,food));}
 const panels={} as Record<'N'|'S'|'E'|'W',THREE.Group>;
 for(const id of ['N','S','E','W']as const){const g=new THREE.Group();g.name='hotel_meal_panel_'+id+'43';props[g.name]=g;container.add(g);panels[id]=g;
  if(id==='N'||id==='S'){g.position.set(0,.325,id==='N'?-.31:.31);const part=box(id==='N'?0xd9c393:0xc9b17f,0,0,id==='N'?-.105:.105,.78,.018,.21,false,g);named(part,'flap_'+id);}
  else{g.position.set(id==='E'?.39:-.39,.35,0);const part=box(id==='E'?0xdfcc9f:0xcdb78b,id==='E'?.195:-.195,0,0,.39,.018,.62,false,g);named(part,'flap_'+id);}
 }
 const latch=named(box(BRASS,0,.37,0,.16,.035,.28,false,container),'latch');
 const basket=group('basket');box(0x8b7450,0,0,0,.80,.08,.48,false,basket);for(const x of[-.42,.42])box(0xa58f66,x,.15,0,.06,.35,.52,false,basket);
 const basketFood={} as Record<string,THREE.Mesh[]>;for(const id of ['rice','tempe','egg']as const)basketFood[id]=Array.from({length:3},(_,i)=>box(sourceColors[id],-.25+i*.23,.14,id==='rice'?-.13:id==='tempe'?.03:.18,.18,.16,.13,false,basket));
 const shortcut=group('shortcut',188,0,338),shortcutLeaf=box(STEEL,0,1.6,0,8,3.2,.13,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);dynamic.add(shortcutBlock);
 const gate=group('gate',190,0,370),gateLeaf=box(STEEL,0,1.6,0,4,3.2,.13,false,gate),gateBlock=new THREE.Box3();colliders.push(gateBlock);dynamic.add(gateBlock);
 named(box(WOOD,191.5,.95,368,1.6,.14,1.4,true),'register_table');
 const status=sign(['BEKAL MEJA EMPAT','BACA TUGAS POS KUPON'],185.3,2.7,357.5,4.6,.9,-Math.PI/2);
 // The sample is explicitly separate from the player's single earned container.
 const sample=group('demo_sample',181.8,1.12,360);box(STEEL,0,.02,0,.88,.04,.72,false,sample);const sampleFood=named(box(0xe4dfc2,0,.18,0,.56,.24,.40,false,sample),'demo_food');
 const sampleLid=new THREE.Group();sampleLid.position.set(0,.36,-.38);sample.add(sampleLid);named(box(PAPER,0,0,.38,.92,.025,.76,false,sampleLid),'demo_lid');
 sign(['CONTOH AMAN','BUKAN PESANAN PEMAIN'],181.8,.65,358.6,2.5,.55);
 const definitions:[MealAction,string,string][]=[
  ['briefing','Baca Tugas Kantin Pagi','Tugas kantin'],['instructions','Baca Aturan Bekal Meja Empat','Aturan bekal'],['coupon','Periksa Kupon Makan Meja Empat','Kupon makan'],['kitchen','Periksa Catatan Dapur dan Takaran','Catatan dapur'],['demo','Amati Contoh Penunggu Meja Empat','Amati Penunggu'],['inspect','Periksa Bekal dan Jangkauan Penunggu','Keadaan bekal'],
  ['takeContainer','Ambil Wadah Bekal dari Rak','Ambil wadah'],['take','Bawa Wadah dengan Isi dan Lipatannya','Bawa wadah'],['prep','Letakkan Wadah di Meja Persiapan','Meja persiapan'],['wrap','Letakkan Bekal di Meja Bungkus','Meja bungkus'],['supplyRice','Ambil Satu Takar Nasi ke Keranjang','Ambil nasi'],['supplyTempe','Ambil Satu Takar Tempe ke Keranjang','Ambil tempe'],['supplyEgg','Ambil Satu Takar Telur ke Keranjang','Ambil telur'],
  ['placeServe','Letakkan Bekal Tertutup pada Baki Servis','Letakkan bekal'],['serveOpen','Tarik Tab Sajian dari Tanda Servis Aman','Buka tab sajian'],['note','Ambil Catatan dari Dasar Wadah','Catatan dasar wadah'],['register','Catat Pemilik Bekal Meja Empat','Pencatatan bekal'],['shortcut','Buka Pintas Kantin dari Dalam','Pintas kantin'],['exit','Buka Gerbang Halaman Kantin','Gerbang 08.45'],['report','Baca Laporan Bekal Meja Empat 08.45','Laporan 08.45'],
 ];
 const items=new Map<MealAction,Interactable>();
 for(const[op,title,shortLabel]of definitions){const at=(P as Record<string,MealPoint>)[op]??P.inspect;const item:Interactable={id:'hotel_meal_'+op,label:title,shortLabel,hint:'Kantin Pagi · E / Interaksi',radius:1.85,position:new THREE.Vector3(at.x,1.2,at.z),enabled:false,onInteract:()=>action({kind:'meal',action:op})};items.set(op,item);interactables.push(item);}
 for(const op of['briefing','instructions','coupon','kitchen','register','report']as const){const p=P[op];named(box(PAPER,p.x+.65,1.12,p.z,.48,.035,.35),op);}
 let current:HotelState|null=null,player:MealPoint&{yaw?:number}=P.entry,live=false,statusKey='';
 const segmentUp=new THREE.Vector3(0,1,0),sweep=new THREE.Box3(),partBox=new THREE.Box3(),foldBox=new THREE.Box3(),ray=new THREE.Raycaster();
 const v3=(p:MealPose)=>new THREE.Vector3(p.x,p.y,p.z);
 const isChild=(object:THREE.Object3D,parent:THREE.Object3D)=>{for(let p:THREE.Object3D|null=object;p;p=p.parent)if(p===parent)return true;return false;};
 function setPanel(id:MealPanelId,angle:number){const g=panels[id];g.rotation.set(0,0,0);if(id==='N'||id==='S')g.rotation.x=(id==='N'?1:-1)*Math.PI*angle;else g.rotation.z=(id==='E'?1:-1)*Math.PI*angle;g.updateMatrixWorld(true);}
 function armPoints(p:MealPose){const shoulder=new THREE.Vector3(180.10,1.42,359.72),tip=new THREE.Vector3(p.x,p.y+.14,p.z),elbow=shoulder.clone().lerp(tip,.48);elbow.y+=.16;elbow.z-=.14;const phase=current?.meal.ghost.phase;if((phase==='return'||phase==='returnRetract')&&p.x>181.2){const blend=Math.max(0,Math.min(1,(p.z-360)/.4));elbow.lerp(new THREE.Vector3(Math.min(p.x,181.85),1.5,360.15),blend);}return[shoulder,elbow,tip]as const;}
 function limb(mesh:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3){mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=a.distanceTo(b);mesh.quaternion.setFromUnitVectors(segmentUp,b.clone().sub(a).normalize());mesh.updateMatrixWorld(true);}
 function syncPhysical(){const v=current?.meal;if(!v)return;const base=mealContainerPose(v,player),fp=mealFoodPose(v,player),hp=mealHandPoint(v);container.position.copy(v3(base));container.rotation.set(0,0,0);container.visible=!!v.briefed;liner.visible=food.visible=!!v.briefed;liner.position.set(fp.x,fp.y+.075,fp.z);food.position.set(fp.x,fp.y+.015,fp.z);liner.rotation.set(0,0,0);food.rotation.set(0,0,0);
  for(const id of['N','S','E','W']as const)setPanel(id,v.panels[id].angle);latch.visible=v.latched;
  for(const[id,list]of[['rice',ricePieces],['tempe',tempePieces],['egg',eggPieces]]as const)list.forEach((mesh,i)=>mesh.visible=i<v.contents[id]);
  basket.visible=!!v.briefed&&Object.values(v.supplies).some(n=>n>0);const yaw=player.yaw??0;basket.position.set(player.x-Math.sin(yaw)*.45+Math.cos(yaw)*.55,.64,player.z-Math.cos(yaw)*.45-Math.sin(yaw)*.55);basket.rotation.y=yaw;for(const id of['rice','tempe','egg']as const)basketFood[id].forEach((mesh,i)=>mesh.visible=i<v.supplies[id]);
  const opening=mealHoodOpening(v);hoodDoor.position.y=1.62+opening*2.2;hoodDoor.updateMatrixWorld(true);hoodBlock.setFromObject(hoodDoor);
  sample.visible=v.demo==='watch';sampleLid.rotation.x=-(1-mealDemoOpening(v))*Math.PI/2;sample.updateMatrixWorld(true);
  actor.visible=restArm.visible=upperArm.visible=lowerArm.visible=hand.visible=!!v.briefed;
  const[shoulder,elbow,tip]=armPoints(hp);limb(upperArm,shoulder,elbow);limb(lowerArm,elbow,tip);hand.position.copy(tip);hand.rotation.set(0,0,0);
  const alert=v.ghost.phase==='notice'||v.ghost.phase==='reach'||v.demo==='watch'&&v.demoClock>.8&&v.demoClock<3.8;const gaze=v.demo==='watch'?sampleFood:food,gazeBounds=new THREE.Box3();gaze.updateMatrixWorld(true);gaze.traverse(o=>{if((o as THREE.Mesh).isMesh&&o.visible)gazeBounds.union(new THREE.Box3().setFromObject(o));});const look=gazeBounds.isEmpty()?v3(base).add(new THREE.Vector3(0,.2,0)):gazeBounds.getCenter(new THREE.Vector3()),dx=look.x-180,dz=look.z-360;head.rotation.order='YXZ';head.rotation.x=alert?Math.atan2(look.y-1.77,Math.hypot(dx,dz)):0;head.rotation.y=alert?-Math.atan2(dz,dx):0;head.rotation.z=alert?-.06:0;
  if(v.noteTaken){if(noteGroup.parent!==scene)scene.add(noteGroup);noteGroup.position.set(v.recorded?191.1:player.x-Math.sin(yaw)*.52-Math.cos(yaw)*.40,v.recorded?1.07:.93,v.recorded?368:player.z-Math.cos(yaw)*.52+Math.sin(yaw)*.40);noteGroup.rotation.set(0,v.recorded?0:yaw,0);}else{if(noteGroup.parent!==container)container.add(noteGroup);noteGroup.position.set(0,0,0);noteGroup.rotation.set(0,0,0);}noteGroup.visible=!!v.briefed;
  actor.updateMatrixWorld(true);if(actor.visible)actorBlock.set(new THREE.Vector3(179.64,0,359.64),new THREE.Vector3(180.36,2.05,360.36));else actorBlock.makeEmpty();
  container.updateMatrixWorld(true);liner.updateMatrixWorld(true);food.updateMatrixWorld(true);hand.updateMatrixWorld(true);
 }
 function sync(state:HotelState|null,position:MealPoint&{yaw?:number},active:boolean){current=state;player=position;live=active;const v=state?.meal;
  shortcut.position.y=v?.shortcutOpen?3.65:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);gate.position.y=v?.exitOpen?3.65:0;gate.updateMatrixWorld(true);gateBlock.setFromObject(gateLeaf);
  if(v)syncPhysical();else for(const o of[actor,restArm,upperArm,lowerArm,hand,container,liner,food,basket,sample,noteGroup])o.visible=false;
  const key=v?[v.container.location,...Object.values(v.contents),...Object.values(v.supplies),...Object.values(v.panels).map(p=>Math.round(p.angle*10)+p.blocked),v.latched,v.ghost.phase,v.ghost.blocked,v.accepted].join('|'):'';if(v&&key!==statusKey){statusKey=key;status.draw(mealInspection(v).split('\n').slice(0,4));}
  for(const[op,item]of items){if(v){const p=mealActionPoint(v,op,player);item.position.set(p.x,1.2,p.z);}let enabled=!!state?.active&&active&&!!v&&(v.started||op==='briefing'&&!!state.witness.recorded);if(v)switch(op){case'briefing':enabled&&=!v.briefed;break;case'instructions':case'coupon':case'kitchen':case'inspect':enabled&&=v.briefed;break;case'demo':enabled&&=v.briefed&&v.demo!=='watch'&&!v.accepted&&v.ghost.phase==='idle'&&!['serve','hand'].includes(v.container.location);break;case'takeContainer':enabled&&=v.demo==='done'&&v.container.location==='rack';break;case'take':enabled&&=v.demo==='done'&&!v.accepted&&!mealPanelsMoving(v)&&!['rack','hand','carried'].includes(v.container.location)&&(v.container.location!=='recovery'||v.ghost.phase==='idle');break;case'prep':case'wrap':enabled&&=v.demo==='done'&&v.container.location==='carried'&&!v.accepted;break;case'supplyRice':case'supplyTempe':case'supplyEgg':enabled&&=v.demo==='done'&&!v.accepted;break;case'placeServe':enabled&&=v.container.location==='carried'&&mealProtected(v)&&!v.accepted;break;case'serveOpen':enabled&&=v.container.location==='serve'&&!v.accepted&&!v.rejected&&!v.serviceOpening&&!mealPanelsMoving(v)&&v.ghost.phase==='idle';break;case'note':enabled&&=v.accepted&&!v.noteTaken;break;case'register':enabled&&=v.noteTaken&&!v.recorded;break;case'shortcut':enabled&&=v.insideVisited&&!v.shortcutOpen&&player.z>338;break;case'exit':enabled&&=v.recorded&&!v.exitOpen;break;case'report':enabled&&=v.exitOpen;break;default:enabled=false;}item.enabled=enabled;}
 }
 function clearApproach(a:MealPoint,b:MealPoint){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.07));for(let i=1;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(colliders.some(c=>!c.isEmpty()&&c.max.y>.3&&c.min.y<1.8&&x>c.min.x&&x<c.max.x&&z>c.min.z&&z<c.max.z))return false;}return true;}
 function can(command:MealCommand|MealAction,allowInactiveDialog=false){const v=current?.meal,op=typeof command==='string'?command:command.action;if(!current?.active||!v||!live&&!allowInactiveDialog)return false;if(op==='briefing'&&!v.started&&!current.witness.recorded)return false;if(op!=='briefing'&&!v.briefed)return false;const p=mealActionPoint(v,command,player);return Math.hypot(player.x-p.x,player.z-p.z)<=2.03&&clearApproach(player,p);}
 function solidHit(bounds:THREE.Box3,candidates=colliders){return candidates.some(c=>!c.isEmpty()&&c!==actorBlock&&c!==shortcutBlock&&c!==gateBlock&&bounds.intersectsBox(c));}
 function canReach(before:MealPose,next:MealPose):true|'player'|'wall'{syncPhysical();const localSolids=colliders.filter(c=>!c.isEmpty()&&c.max.x>=176.5&&c.min.x<=184&&c.max.z>=356.5&&c.min.z<=363.5&&c.max.y>=.1&&c.min.y<=2.7);const held=current?.meal.container.location==='hand',lift=current?.meal.liner==='hand';let extent:THREE.Box3|null=null;if(held)extent=new THREE.Box3().setFromObject(container);else if(lift)extent=new THREE.Box3().setFromObject(liner).union(new THREE.Box3().setFromObject(food));const origin=held?mealContainerPose(current!.meal,player):lift?mealFoodPose(current!.meal,player):null;if(extent&&origin)extent.translate(v3(origin).negate());
  const meal=current!.meal,mealBase=mealContainerPose(meal,player);if(meal.ghost.phase==='reach'&&meal.container.location==='carried'&&Math.hypot(next.x-mealBase.x,next.y-mealBase.y,next.z-mealBase.z)<.08){partBox.setFromObject(container).expandByScalar(-.002);if(solidHit(partBox,localSolids))return'wall';}
  const n=Math.max(1,Math.ceil(Math.hypot(next.x-before.x,next.y-before.y,next.z-before.z)/.025));for(let i=0;i<=n;i++){const t=i/n,q={x:before.x+(next.x-before.x)*t,y:before.y+(next.y-before.y)*t,z:before.z+(next.z-before.z)*t};sweep.set(new THREE.Vector3(q.x-.13,q.y+.085,q.z-.14),new THREE.Vector3(q.x+.13,q.y+.195,q.z+.14));if(extent)sweep.union(partBox.copy(extent).translate(v3(q)));sweep.expandByScalar(-.002);
   if(sweep.max.x>player.x-.38&&sweep.min.x<player.x+.38&&sweep.max.z>player.z-.38&&sweep.min.z<player.z+.38&&sweep.min.y<1.83&&sweep.max.y>0)return'player';if(solidHit(sweep,localSolids))return'wall';const[shoulder,elbow,tip]=armPoints(q);for(const[a,b,radius]of[[shoulder,elbow,.115],[elbow,tip,.10]]as const){const steps=Math.max(1,Math.ceil(a.distanceTo(b)/.05));for(let j=0;j<=steps;j++){const c=a.clone().lerp(b,j/steps);partBox.set(c.clone().addScalar(-radius+.002),c.clone().addScalar(radius-.002));if(partBox.max.x>player.x-.38&&partBox.min.x<player.x+.38&&partBox.max.z>player.z-.38&&partBox.min.z<player.z+.38&&partBox.min.y<1.83)return'player';if(solidHit(partBox,localSolids))return'wall';}}}return true;}
 function canFold(id:MealPanelId,_before:number,next:number):true|MealPanelId|'world'{syncPhysical();const v=current!.meal;setPanel(id,next);foldBox.setFromObject(panels[id]).expandByScalar(-.002);let result:true|MealPanelId|'world'=true;if(solidHit(foldBox))result='world';else for(const other of['N','S','E','W']as const){if(other===id)continue;partBox.setFromObject(panels[other]).expandByScalar(-.002);if(foldBox.intersectsBox(partBox)){result=other;break;}}setPanel(id,v.panels[id].angle);return result;}
 function canHood(before:number,next:number):true|'player'|'wall'{syncPhysical();const min=Math.min(before,next),max=Math.max(before,next);sweep.set(new THREE.Vector3(181.05,1.06+min*2.2,360.55),new THREE.Vector3(183.05,2.18+max*2.2,360.65));if(sweep.max.x>player.x-.38&&sweep.min.x<player.x+.38&&sweep.max.z>player.z-.38&&sweep.min.z<player.z+.38&&sweep.min.y<1.83)return'player';const hp=mealHandPoint(current!.meal);if(sweep.containsPoint(new THREE.Vector3(hp.x,hp.y+.14,hp.z)))return'wall';return true;}
 function opaqueHit(object:THREE.Object3D){const mesh=object as THREE.Mesh;if(!mesh.isMesh)return false;for(let p:THREE.Object3D|null=mesh;p;p=p.parent)if(!p.visible)return false;if(isChild(mesh,actor)||mesh===restArm||mesh===upperArm||mesh===lowerArm||mesh===hand)return false;const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];return!materials.every(m=>m.transparent&&m.opacity<.45);}
 function canSeeFood(_base:MealPose){syncPhysical();const v=current!.meal,target=v.demo==='watch'?sampleFood:food;scene.updateMatrixWorld(true);const meshes:THREE.Mesh[]=[];target.traverse(o=>{if((o as THREE.Mesh).isMesh&&o.visible)meshes.push(o as THREE.Mesh);});const origin=new THREE.Vector3(180.27,1.80,360);for(const mesh of meshes){partBox.setFromObject(mesh);for(const f of[.25,.5,.75]){const targetPoint=new THREE.Vector3(partBox.min.x+(partBox.max.x-partBox.min.x)*f,partBox.max.y-.002,(partBox.min.z+partBox.max.z)/2);ray.set(origin,targetPoint.clone().sub(origin).normalize());ray.far=origin.distanceTo(targetPoint)+.02;const hit=ray.intersectObjects(scene.children,true).find(h=>opaqueHit(h.object));if(hit&&(hit.object===mesh||isChild(hit.object,target)))return true;}}return false;}
 function tick(state:HotelState,dt:number,position:MealPoint&{yaw?:number}):HotelEffect|null{current=state;player=position;syncPhysical();const e=tickMeal(state,dt,position,{canReach,canSeeFood,canFold,canHood});sync(state,position,live);return e;}
 const photoRay=new THREE.Raycaster(),headPosition=new THREE.Vector3(),side=new THREE.Vector3();
 function ghostPhoto(){if(!live||!actor.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);head.getWorldPosition(headPosition);side.setFromMatrixColumn(camera.matrixWorld,0);for(const offset of[-.16,0,.16]){const target=headPosition.clone().addScaledVector(side,offset),ndc=target.clone().project(camera);if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1||camera.position.distanceTo(target)>28)continue;photoRay.set(camera.position,target.clone().sub(camera.position).normalize());photoRay.far=camera.position.distanceTo(target)+.1;const hit=photoRay.intersectObjects(scene.children,true).find(h=>{const m=h.object as THREE.Mesh;if(!m.isMesh)return false;for(let p:THREE.Object3D|null=m;p;p=p.parent)if(!p.visible)return false;const mats=Array.isArray(m.material)?m.material:[m.material];return!mats.every(mat=>mat.transparent&&mat.opacity<.45);});if(hit&&isChild(hit.object,actor))return true;}return false;}
 return {sync,can,tick,ghostPhoto,isWatching:()=>!!(live&&current?.meal.demo==='watch'),groundHeightAt:mealHeight};
}
