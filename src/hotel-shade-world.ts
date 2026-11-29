import * as THREE from 'three';
import type { HotelState } from './hotel-case';
import type { Interactable } from './types';
import {
 SHADE_POINTS as P, SHADE_AREAS, SHADE_CANOPY_SIZE, SHADE_CANOPY_Z, SHADE_SUN_OFFSET,
 SHADE_SOURCE, SHADE_GATE, SHADE_ORIGIN, SHADE_DEPARTURE, SHADE_DESTINATIONS,
 shadeHeight, type ShadePoint, type ShadeRect, type ShadeCanopy,
} from './hotel-shade-layout';
import { tickShade, shadeActionPoint, shadeCanopyRect, shadeCanopyPosts, shadeGhostPoint, shadeCanopyReading, shadeNotch, type ShadeAction, type ShadeCommand } from './hotel-shade-case';
interface Tools {
 scene:THREE.Scene;camera:THREE.PerspectiveCamera;colliders:THREE.Box3[];
 interactables:Interactable[];props:Record<string,THREE.Object3D>;
 box(color:number,x:number,y:number,z:number,width:number,height:number,depth:number,solid?:boolean,parent?:THREE.Object3D):THREE.Mesh;
 label(lines:string[],x:number,y:number,z:number,width?:number,height?:number,yaw?:number):{mesh:THREE.Mesh;draw(lines:string[]):void};
 action(command:ShadeCommand):void;
}
const STEEL=0x3b554c,BRASS=0xc4ad68,PAPER=0xeadbb2,WOOD=0x967951;
const WEST=-Math.PI/2;
/** Shared projected footprints drive the visible sunlight boundary and domain navigation. */
export function buildShadeWing({scene,camera,colliders,interactables,props,box,label,action}:Tools){
 const named=<T extends THREE.Object3D>(object:T,id:string):T=>{object.name='hotel_shade_'+id+'37';props[object.name]=object;return object;};
 const group=(id:string,x=0,y=0,z=0)=>{const g=named(new THREE.Group(),id);g.position.set(x,y,z);scene.add(g);return g;};
 const sign=(text:string[],x:number,y:number,z:number,w=3,h=.8,yaw=Math.PI)=>label(text,x,y,z,w,h,yaw);
 const floor=(r:ShadeRect,color:number)=>box(color,(r.minX+r.maxX)/2,-.09,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.18,r.maxZ-r.minZ);
 const fenceX=(x:number,z0:number,z1:number)=>box(STEEL,x,.65,(z0+z1)/2,.12,1.3,z1-z0,true);
 const fenceZ=(z:number,x0:number,x1:number)=>box(STEEL,(x0+x1)/2,.65,z,x1-x0,1.3,.12,true);
 const outline=(mesh:THREE.Mesh)=>{const edge=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color:0xffdf91,toneMapped:false}));edge.scale.setScalar(1.13);edge.visible=false;mesh.add(edge);return(show:boolean)=>edge.visible=show;};
 for(const [id,r]of Object.entries(SHADE_AREAS))floor(r,id==='yard'||id==='bays'?0xb5b59a:0x9ea78d);
 fenceX(90,84,116);fenceX(124,88,110);fenceZ(84,90,92);fenceZ(84,97,97.3);fenceZ(84,99.7,118);
 fenceZ(88,118,124);fenceZ(110,118,124);fenceZ(116,90,92);fenceZ(116,97,118);fenceX(118,110,116);
 // The western post remains bright and reachable independently of either canopy position.
 box(0x788569,94.5,3.55,88.3,9.4,.14,6.4);
 for(const x of[90.45,99.1])for(const z of[x>99?88:85.2,91.35])box(STEEL,x,1.75,z,.12,3.5,.12,true);
 for(const z of[90,98,106]){
   box(0xddcc85,92,.018,z,1.4,.025,.14);
   box(0xddcc85,96.5,.018,z,1.4,.025,.14);
 }
 sign(['HALAMAN PENJEMPUTAN','BAYANGAN KEDUA · 07.00 → 07.15'],94.4,3.0,85.1,5.0,.8);
 sign(['← POS KANOPI','JALUR TERANG MENGITARI HALAMAN'],100,2.9,86.2,4.3,.72);
 sign(['CAHAYA PAGI MEMUTUS BAYANGAN','SENTER DAN UV HANYA UNTUK MELIHAT'],112,3.45,85.2,5.4,.8);
 sign(['SELasar TERANG'.toUpperCase(),'TETAP DI SISI BARAT SAAT MENGATUR'],90.1,2.5,98,4.5,.7,Math.PI/2);
 // A morning wash keeps the field boundary readable even without expensive GPU shadows.
 const sun=new THREE.DirectionalLight(0xf8e9b6,.9);sun.position.set(-24,35,-12);scene.add(sun);
 const planeMaterial=new THREE.MeshBasicMaterial({color:0x253b30,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
 function shadeField(id:string,r:ShadeRect){
   const mesh=named(new THREE.Mesh(new THREE.PlaneGeometry(1,1),planeMaterial),id);mesh.rotation.x=-Math.PI/2;scene.add(mesh);setField(mesh,r);return mesh;
 }
 function setField(mesh:THREE.Mesh,r:ShadeRect){mesh.position.set((r.minX+r.maxX)/2,.022,(r.minZ+r.maxZ)/2);mesh.scale.set(r.maxX-r.minX,r.maxZ-r.minZ,1);}
 const sourceField=shadeField('source_field',SHADE_SOURCE),gateField=shadeField('gate_field',SHADE_GATE);
 function fixedRoof(r:ShadeRect,id:string){
   const x=(r.minX+r.maxX)/2-SHADE_SUN_OFFSET.x,z=(r.minZ+r.maxZ)/2-SHADE_SUN_OFFSET.z;
   const roof=named(box(0x506b52,x,SHADE_CANOPY_SIZE.height,z,r.maxX-r.minX,.14,r.maxZ-r.minZ),id);
   return roof;
 }
 fixedRoof(SHADE_SOURCE,'source_roof');fixedRoof(SHADE_GATE,'pickup_roof');
 for(const r of[SHADE_SOURCE,SHADE_GATE])for(const x of[r.minX-SHADE_SUN_OFFSET.x,r.maxX-SHADE_SUN_OFFSET.x])for(const z of[r.minZ-SHADE_SUN_OFFSET.z,r.maxZ-SHADE_SUN_OFFSET.z])box(STEEL,x,1.6,z,.12,3.2,.12,true);
 const canopyGroups={}as Record<ShadeCanopy,THREE.Group>,fields={}as Record<ShadeCanopy,THREE.Mesh>,postBlocks:THREE.Box3[]=[];
 for(const key of['a','b']as const){
   const g=group('canopy_'+key,key==='a'?100:112,0,SHADE_CANOPY_Z[key]);canopyGroups[key]=g;
   box(key==='a'?0x57795a:0x777851,0,SHADE_CANOPY_SIZE.height,0,6,.14,10,false,g);
   for(let stripe=0;stripe<6;stripe++)box(0x9fa86e,-2.5+stripe,SHADE_CANOPY_SIZE.height+.08,0,.15,.02,10,false,g);
   for(const dx of[-2.85,2.85])for(const dz of[-4.85,4.85]){
     box(STEEL,dx,1.6,dz,.12,3.2,.12,false,g);const c=new THREE.Box3();colliders.push(c);postBlocks.push(c);
   }
   for(const dx of[-2.9,2.9])box(BRASS,dx,3.05,0,.12,.12,10.2,false,g);
   const railZ=SHADE_CANOPY_Z[key];
   for(const dz of[-5.2,5.2])box(STEEL,106,3.42,railZ+dz,18,.13,.15);
   fields[key]=shadeField('canopy_'+key+'_field',{minX:0,maxX:1,minZ:0,maxZ:1});
   sign(['KANOPI '+key.toUpperCase(),'TAKIK I ← II → III'],98.8,2.8,railZ,2.7,.65,WEST);
 }
 // Brighter edge stones make the exact fixed boundary visible with audio disabled.
 for(const [r,id]of[[SHADE_SOURCE,'source'],[SHADE_GATE,'gate']]as const){
   for(const x of[r.minX,r.maxX])box(0xd3c88b,x,.015,(r.minZ+r.maxZ)/2,.07,.02,r.maxZ-r.minZ);
   sign([id==='source'?'POS GELAP':'JEMPUTAN 22','BATAS TERANG / TEDUH'],r.maxX+.2,2.9,(r.minZ+r.maxZ)/2,3.0,.65,WEST);
 }
 const briefing=named(box(WOOD,P.briefing.x,1.3,P.briefing.z,1.6,.9,.09),'briefing');
 sign(['BACA TUGAS PENJEMPUTAN','AMATI BAYANGAN DARI TANDA AMAN'],P.briefing.x,1.32,P.briefing.z-.06,1.55,.72);
 const demo=named(box(BRASS,P.demo.x,.07,P.demo.z,.5,.06,.5),'demo');
 box(0xbac79c,P.demo.x,.018,P.demo.z,1.2,.026,1.2);
 const ticket=named(box(PAPER,P.ticket.x,1.2,P.ticket.z,.78,.52,.045),'ticket');
 const book=named(box(PAPER,P.book.x,1.2,P.book.z,.78,.52,.045),'book');
 sign(['KARCIS PENJEMPUTAN'],P.ticket.x,1.85,P.ticket.z+.08,1.7,.35);
 sign(['BUKU KEBERANGKATAN'],P.book.x,1.85,P.book.z+.08,1.8,.35);
 const handles=new Map<ShadeAction,THREE.Mesh>();
 for(const key of['a','b']as const){
   for(const[ending,text,color]of[['Left','GESER KIRI',0xa9b183],['Right','GESER KANAN',BRASS],['Lock','KUNCI / LEPAS',0xcb9e62]]as const){
     const operation=(key+ending)as ShadeAction,p=P[operation as keyof typeof P],mesh=named(box(color,p.x,1.1,p.z,.2,.3,.2),operation);handles.set(operation,mesh);
     box(STEEL,p.x+.35,.55,p.z,.15,1.1,.2);
     sign([key.toUpperCase()+' · '+text],p.x+.05,.7,p.z,1.15,.3,WEST);
   }
 }
 const boardA=sign(['KANOPI A','POSISI 106'],98.8,2.0,94,2.7,.62,WEST),boardB=sign(['KANOPI B','POSISI 112'],98.8,2.0,103,2.7,.62,WEST);
 const reset=named(box(BRASS,P.reset.x,1.15,P.reset.z,.28,.32,.22),'reset');
 const call=named(box(BRASS,P.call.x,1.15,P.call.z,.28,.32,.22),'call');
 sign(['KEMBALIKAN KANOPI'],P.reset.x,1.9,P.reset.z+.12,1.9,.35);
 sign(['PANGGIL PENJEMPUTAN'],P.call.x,1.9,P.call.z+.12,2.0,.35);
 const choice=named(box(WOOD,95,1.3,106.25,1.7,.8,.1),'choice');
 sign(['TETAPKAN TUJUAN','21 · 22 · 23'],95,1.33,106.18,1.65,.65);
 const bays:THREE.Mesh[]=[];
 for(const d of SHADE_DESTINATIONS){
   const p=P[('inspect'+d.id)as'inspect1'|'inspect2'|'inspect3'];
   const bay=named(box(STEEL,p.x,1.15,p.z+.7,2.5,2.3,.1,true),'bay'+d.id);bays.push(bay);
   sign(['JEMPUTAN '+d.number,d.holes,d.seal],p.x,1.3,p.z+.63,2.25,1.4);
   const seal=new THREE.Mesh(new THREE.CircleGeometry(.21,d.seal==='SEGITIGA'?3:4),new THREE.MeshBasicMaterial({color:0xe6d39c,toneMapped:false,side:THREE.DoubleSide}));
   seal.position.set(p.x-.8,2.0,p.z+.6);seal.rotation.z=d.seal==='SEGITIGA'?Math.PI/2:0;scene.add(seal);
   for(let i=0;i<3;i++){const filled=d.holes.split(' ')[i]==='●';const hole=new THREE.Mesh(new THREE.RingGeometry(filled?0:.055,.1,16),new THREE.MeshBasicMaterial({color:0xf0dfaf,toneMapped:false,side:THREE.DoubleSide}));hole.position.set(p.x-.4+i*.4,2.0,p.z+.6);scene.add(hole);}
 }
 // The passenger gate lifts vertically, retaining a clear east/west departure path.
 const passengerGate=group('passenger_gate',108,0,112.0);
 for(const x of[105.4,110.6])box(STEEL,x,1.9,112,.16,3.8,.16,true);
 const passengerLeaf=box(STEEL,0,1.4,0,4.8,2.8,.1,false,passengerGate),passengerBlock=new THREE.Box3();colliders.push(passengerBlock);
 for(const x of[-2,-1,0,1,2])box(BRASS,x,1.4,-.08,.04,2.7,.05,false,passengerGate);
 sign(['GERBANG PENJEMPUTAN','TUNGGU BAYANGAN MELEWATI BATAS'],108,3.5,111.9,4.8,.7);
 const token=named(box(PAPER,P.token.x,1.0,P.token.z,.6,.045,.42),'token');
 const tokenTray=box(WOOD,P.token.x,.82,P.token.z+.22,1.0,.12,.45);
 const record=named(box(PAPER,P.record.x,1.2,P.record.z,.7,.5,.045),'record');
 sign(['CATAT TANDA KEBERANGKATAN'],P.record.x,1.9,P.record.z+.1,2.4,.4);
 // A private report court is fenced off from the bright bay inspection strip.
 fenceX(99,112,116);fenceZ(112,90,93);fenceZ(112,96,99);
 const exit=group('exit',94.5,0,112),exitLeaf=box(STEEL,0,1.4,0,3,2.8,.12,false,exit),exitBlock=new THREE.Box3();colliders.push(exitBlock);
 const exitHandle=named(box(BRASS,0,1.15,-.15,.22,.12,.12,false,exit),'exit_handle');
 sign(['LAPORAN 07.15','CATAT TANDA SEBELUM KELUAR'],94.5,3.0,111.8,3.5,.7);
 const report=named(box(PAPER,P.report.x,1.2,P.report.z,.7,.5,.05),'report');
 box(WOOD,P.report.x,.75,P.report.z+.65,1.65,.16,.45,true);
 sign(['BAYANGAN KEDUA','LAPORAN 07.15'],P.report.x,2.6,P.report.z+.85,3.1,.8);
 const shortcut=group('shortcut',98.5,0,83),shortcutLeaf=box(STEEL,0,1.4,0,2.4,2.8,.12,false,shortcut),shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);
 const shortcutHandle=named(box(BRASS,0,1.15,.14,.25,.12,.1,false,shortcut),'shortcut_handle');
 sign(['JALAN PINTAS','RUMAH TROLI'],98.5,2.9,83.3,2.7,.7,0);
 // Thin leading shadow visibly reaches ahead during the warning; it is not a teleport.
 const ghost=group('ghost',SHADE_ORIGIN.x,0,SHADE_ORIGIN.z);
 const dark=new THREE.MeshStandardMaterial({color:0x14251e,roughness:1});
 const body=named(new THREE.Mesh(new THREE.BoxGeometry(.68,1.15,.32),dark),'body');body.position.y=1.0;ghost.add(body);
 const head=named(new THREE.Mesh(new THREE.BoxGeometry(.44,.48,.34),dark),'head');head.position.y=1.85;ghost.add(head);
 for(const x of[-.11,.11])box(0xe5dfa9,x,1.9,-.18,.055,.035,.018,false,ghost);
 const arms=[-.46,.46].map(x=>box(0x182c23,x,.95,0,.16,1.0,.2,false,ghost));
 const legs=[-.2,.2].map(x=>box(0x14251e,x,.3,0,.2,.6,.23,false,ghost));
 const leading=group('leading_shadow',SHADE_ORIGIN.x,.04,SHADE_ORIGIN.z);
 const leadMat=new THREE.MeshBasicMaterial({color:0x101d18,side:THREE.DoubleSide,toneMapped:false});
 const leadBody=new THREE.Mesh(new THREE.PlaneGeometry(.65,1.4),leadMat);leadBody.rotation.x=-Math.PI/2;leadBody.position.z=-.6;leading.add(leadBody);
 const leadHead=new THREE.Mesh(new THREE.CircleGeometry(.26,16),leadMat);leadHead.rotation.x=-Math.PI/2;leadHead.position.z=-1.55;leading.add(leadHead);
 for(const dx of[-.3,.3]){const limb=new THREE.Mesh(new THREE.PlaneGeometry(.15,1.6),leadMat);limb.rotation.x=-Math.PI/2;limb.position.set(dx,0,-.65);limb.rotation.z=dx<0?.14:-.14;leading.add(limb);}
 const ghostBlock=new THREE.Box3();colliders.push(ghostBlock);
 const itemProps:Partial<Record<ShadeAction,THREE.Mesh>>={inspectA:handles.get('aLock'),inspectB:handles.get('bLock'),briefing,demo,ticket,book,reset,call,record,exit:exitHandle,shortcut:shortcutHandle,report,token,inspect1:bays[0],inspect2:bays[1],inspect3:bays[2],choose1:choice,choose2:choice,choose3:choice,...Object.fromEntries(handles)};
 const definitions:[ShadeAction,string,string][]=[
 ['briefing','Baca Tugas Halaman Penjemputan','Baca tugas'],['demo','Amati Penunggu Bayangan','Amati bayangan'],['ticket','Baca Karcis Penjemputan','Karcis'],['book','Baca Buku Keberangkatan','Buku tujuan'],
 ['aLeft','Geser Kanopi A ke Kiri','A ke kiri'],['aRight','Geser Kanopi A ke Kanan','A ke kanan'],['aLock','Pasang atau Lepas Kunci Kanopi A','Kunci A'],['bLeft','Geser Kanopi B ke Kiri','B ke kiri'],['bRight','Geser Kanopi B ke Kanan','B ke kanan'],['bLock','Pasang atau Lepas Kunci Kanopi B','Kunci B'],
 ['inspectA','Periksa Kanopi A','Periksa A'],['inspectB','Periksa Kanopi B','Periksa B'],
 ['reset','Kembalikan Susunan Kanopi','Atur ulang'],['inspect1','Periksa Segel Jemputan 21','Segel 21'],['inspect2','Periksa Segel Jemputan 22','Segel 22'],['inspect3','Periksa Segel Jemputan 23','Segel 23'],['choose1','Pilih Jemputan 21','Tujuan 21'],['choose2','Pilih Jemputan 22','Tujuan 22'],['choose3','Pilih Jemputan 23','Tujuan 23'],
 ['call','Panggil Penjemputan Bayangan','Panggil'],['token','Ambil Tanda Keberangkatan','Ambil tanda'],['record','Catat Tanda dan Kartu Keluar','Catat tanda'],['exit','Buka Pintu Laporan 07.15','Buka pintu'],['shortcut','Buka Kait Pintas ke Rumah Troli','Buka pintas'],['report','Baca Laporan 07.15','Laporan 07.15']];
 const items=new Map<ShadeAction,Interactable>();
 for(const[operation,title,shortLabel]of definitions){const point=P[operation==='inspectA'?'aLock':operation==='inspectB'?'bLock':operation as keyof typeof P];const item:Interactable={id:'hotel_shade_'+operation,label:title,shortLabel,hint:'Bayangan Kedua · E / Interaksi',radius:1.6,position:new THREE.Vector3(point.x,1.2,point.z),enabled:false,onInteract:()=>action({kind:'shade',action:operation})};const prop=itemProps[operation];if(prop)item.setTargetOutline=outline(prop);items.set(operation,item);interactables.push(item);}
 let current:HotelState|null=null,player:ShadePoint=P.entry,live=false,boardKey='';
 function sync(state:HotelState|null,position:ShadePoint,active:boolean){
   current=state;player=position;live=active;const v=state?.shade;
   // The yard's dawn wash must not illuminate earlier night chapters globally.
   const approach=Math.max(0,Math.min(1,(position.z-78)/6))*Math.max(0,Math.min(1,(position.x-84)/6));
   sun.intensity=state ? .9*approach : 0;
   for(const[key,i]of[['a',0],['b',1]]as const){
     const x=v?.canopies[key].x??(key==='a'?100:112);canopyGroups[key].position.x=x;
     const rect=v?shadeCanopyRect(v,key):{minX:x-1,maxX:x+5,minZ:SHADE_CANOPY_Z[key]-4,maxZ:SHADE_CANOPY_Z[key]+6};setField(fields[key],rect);
     const posts=v?shadeCanopyPosts(v,key):[-2.85,2.85].flatMap(dx=>[-4.85,4.85].map(dz=>({x:x+dx,z:SHADE_CANOPY_Z[key]+dz})));
     posts.forEach((p,n)=>postBlocks[i*4+n].set(new THREE.Vector3(p.x-.06,0,p.z-.06),new THREE.Vector3(p.x+.06,3.2,p.z+.06)));
   }
   const p=v?shadeGhostPoint(v):SHADE_ORIGIN;ghost.position.set(p.x,0,p.z);ghost.visible=!!v?.briefed&&!v.departed;
   const g=v?.ghost,moving=g?.phase==='walking',warning=g?.phase==='windup';
   if(g){ghost.rotation.y=Math.atan2(g.targetX-g.x,g.targetZ-g.z);leading.position.set(g.x,.04,g.z);leading.rotation.y=ghost.rotation.y+Math.PI;leading.scale.z=warning?1.0+(2-g.windup)*.6:1;}
   leading.visible=ghost.visible;head.rotation.x=warning?.23:0;
   legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin((state?.elapsed??0)*7+i*Math.PI)*.3:0);arms.forEach((arm,i)=>arm.rotation.x=moving?-Math.sin((state?.elapsed??0)*7+i*Math.PI)*.2:warning?-.25:0);
   ghost.updateMatrixWorld(true);if(ghost.visible){ghostBlock.setFromObject(body);ghostBlock.min.y=0;ghostBlock.max.y=2.15;}else ghostBlock.makeEmpty();
   passengerGate.position.y=v?.called?3.0:0;passengerGate.updateMatrixWorld(true);passengerBlock.setFromObject(passengerLeaf);
   exit.position.y=v?.exitOpen?3.0:0;exit.updateMatrixWorld(true);exitBlock.setFromObject(exitLeaf);
   shortcut.position.y=v?.shortcutOpen?3.0:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);
   token.visible=!!v?.departed&&!v.tokenTaken;tokenTray.visible=!!v?.departed;
   const readings=v?{a:shadeCanopyReading(v,'a',position),b:shadeCanopyReading(v,'b',position)}:null;
   const key=readings?JSON.stringify(readings):'';
   if(v&&readings&&key!==boardKey){boardKey=key;for(const[k,b]of[['a',boardA],['b',boardB]]as const){const r=readings[k];b.draw(['KANOPI '+k.toUpperCase()+' · '+(r.moving?r.metres+' m':r.current)+' → '+r.target,r.moving?'↔ '+r.phase.toUpperCase():r.phase==='terkunci'?'✓ TERKUNCI':'○ DIAM · BELUM TERKUNCI',r.reason]);}}
   for(const[operation,item]of items){
     if(v){const p=shadeActionPoint(v,operation);item.position.set(p.x,1.2,p.z);}
     let available=!!v&&active&&!!state?.active&&(v.started||(operation==='briefing'&&!!state?.brake.recorded));
     if(v)switch(operation){
       case'briefing':available&&=!v.briefed;break;
       case'demo':available&&=v.briefed&&v.demo!=='watch'&&!v.called;break;
       case'ticket':case'book':available&&=v.demo==='done';break;
       case'inspectA':case'inspectB':available&&=v.demo==='done';break;
       case'aLeft':case'aRight':case'aLock':case'bLeft':case'bRight':case'bLock':case'reset':available&&=v.demo==='done'&&!v.departed;break;
       case'inspect1':case'inspect2':case'inspect3':available&&=v.demo==='done';break;
       case'choose1':case'choose2':case'choose3':available&&=v.ticketRead&&v.bookRead&&!v.identified;break;
       case'call':available&&=v.identified===2&&!v.departed;break;
       case'token':available&&=v.departed&&!v.tokenTaken;break;
       case'record':available&&=v.tokenTaken&&!v.recorded;break;
       case'exit':available&&=v.recorded&&!v.exitOpen;break;
       case'report':available&&=v.exitOpen;break;
       case'shortcut':available&&=v.briefed&&!v.shortcutOpen&&position.z>83.3;break;
     }
     if(v&&/^[ab](Left|Right|Lock)$/.test(operation)){
       const key=operation[0] as ShadeCanopy,c=v.canopies[key],name=key.toUpperCase();
       if(operation.endsWith('Lock')){item.label=c.x!==c.target?'Tunggu Kanopi '+name+' Tiba':(c.locked?'Lepas':'Pasang')+' Kunci Kanopi '+name;item.shortLabel=c.x!==c.target?'Tunggu '+name:c.locked?'Lepas kunci '+name:'Kunci '+name;}
       else{const index=Math.max(0,Math.min(2,([100,106,112].indexOf(c.target))+(operation.endsWith('Right')?1:-1)));const notch=['I','II','III'][index];item.label='Geser Kanopi '+name+' ke '+(operation.endsWith('Right')?'Kanan':'Kiri')+' · Takik '+notch;item.shortLabel=name+' → '+notch;}
     }
     item.enabled=available;
   }
 }
 function can(operation:ShadeAction){const item=items.get(operation);return!!(live&&current?.active&&item?.enabled&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);}
 const ray=new THREE.Raycaster(),target=new THREE.Vector3(),direction=new THREE.Vector3();
 function ghostPhoto(){if(!live||!ghost.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);head.getWorldPosition(target);direction.copy(target).project(camera);if(Math.abs(direction.x)>.85||Math.abs(direction.y)>.85||direction.z< -1||direction.z>1||target.distanceTo(camera.position)>30)return false;ray.set(camera.position,direction.copy(target).sub(camera.position).normalize());ray.far=target.distanceTo(camera.position)+.3;const hit=ray.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>{const m=h.object as THREE.Mesh;return m.isMesh&&m.visible&&!(m.material instanceof THREE.MeshStandardMaterial&&m.material.transparent&&m.material.opacity<.3);});let object:THREE.Object3D|null=hit?.object??null;while(object){if(object===ghost)return true;object=object.parent;}return false;}
 sync(null,P.entry,false);
 return{sync,can,tick:(state:HotelState,dt:number,position:ShadePoint)=>tickShade(state,dt,position,point=>!colliders.some(c=>c!==ghostBlock&&!c.isEmpty()&&c.max.y>.05&&c.min.y<2.2&&point.x+.34>c.min.x&&point.x-.34<c.max.x&&point.z+.34>c.min.z&&point.z-.34<c.max.z)),ghostPhoto,isWatching:()=>!!(live&&current?.shade.demo==='watch'),groundHeightAt:shadeHeight};
}
