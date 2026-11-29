import * as THREE from 'three';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {keyAvailable,keyStations,ghostSeconds,type KeyStation,type KeyCommand} from './keyroom-case';

interface Tools{
 scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
 label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
 box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
 action:(a:KeyCommand)=>void;
}
export function buildKeyroom({scene,colliders,interactables,label,box,action}:Tools){
 const oak=0x694e39,iron=0x334641,cream=0xe4cca1,brass=0xc4a266,wall=0x68786a;
 box(0x736a5b,380.5,-.1,637,21,.2,16);box(iron,380.5,3.3,637,21,.14,16);
 for(const x of [370,391])box(wall,x,1.63,637,.16,3.26,16,true);
 for(const [a,b] of [[370,373.5],[376.5,385.5],[388.5,391]])box(wall,(a+b)/2,1.63,645,b-a,3.26,.17,true);
 box(wall,382,1.63,634.6,.16,3.26,11.2,true);
 const light=new THREE.MeshBasicMaterial({color:0xffe1b5});
 for(const [x,z] of [[387,631],[387,636.5],[385.5,641.5],[377,641],[373,633]])box(cream,x,3.18,z,1.4,.08,.24).material=light;
 function door(x:number){
   const leaf=box(oak,x,1.56,629,3,3.12,.16),frame=new THREE.Box3(),low=new THREE.Vector3(x-1.5,0,628.91),high=new THREE.Vector3(x+1.5,3.12,629.09);
   colliders.push(frame);return (open:boolean)=>{leaf.visible=!open;if(open)frame.makeEmpty();else frame.set(low,high);};
 }
 const enter=door(387),returnDoor=door(373);
 label(['LORONG PENITIPAN','Loket Kunci Malam'],387,2.46,628.83,3.12,.66,Math.PI);
 label(['PINTAS KE BENGKEL','Lampu periksa'],373,2.47,629.17,2.82,.66);
 box(brass,373,1.06,629.22,.5,.1,.12);
 for(const z of [630.7,631.75,632.8,633.85]){
   box(iron,390.53,1.13,z,.75,2.26,.96,true);
   for(const y of [.72,1.78]){box(0x798578,390.138,y,z,.045,.85,.84);box(brass,390.1,y-.12,z+.23,.055,.1,.06);}
 }
 box(oak,389.65,.64,634,.8,1.28,.7,true);box(cream,389.62,1.29,634,.45,.025,.42);
 label(['CARIK MASUK','Urutan pengembalian'],389.66,1.99,634.48,1.97,.54,Math.PI);
 box(oak,385.15,.53,638.57,6.3,1.06,.71,true);
 const glass=box(0x9bbdb5,385.15,1.87,638.58,6.3,1.62,.06,true);
 glass.material=new THREE.MeshStandardMaterial({color:0xa5cfc3,transparent:true,opacity:.16,depthWrite:false});
 for(const x of [382.12,388.25])box(iron,x,1.55,638.56,.13,3.1,.17,true);
 box(iron,385.15,2.75,638.56,6.3,.15,.13);
 label(['LOKET KUNCI MALAM','Ketuk kaca · Akses belakang →'],385.55,2.8,638.41,3.75,.65,Math.PI);
 const tray=box(iron,385.6,1.1,639.08,.79,.12,.57);
 const paper=box(cream,385.6,1.09,639.52,.51,.025,.33);
 for(const [x,z] of [[380,633],[376.1,638],[372.1,634.6]])box(oak,x,.54,z,1.72,1.08,.85,true);
 box(cream,380,1.095,633,1.02,.045,.54);box(cream,372.1,1.095,634.6,.77,.05,.48);
 label(['INVENTARIS','Pintu bengkel PP-04'],380,1.96,633.47,2.35,.53,Math.PI);
 label(['SERAH TERIMA','Laporan akses bengkel'],372.1,2,635.03,2.35,.53,Math.PI);
 box(oak,376.1,1.58,638.29,1.9,.98,.12);
 label(['PAPAN REPLIKA','Kunci dan tanda pinjam'],376.1,2.36,638.29,2.45,.57,Math.PI);
 const piece=(name:string,token:boolean,tri:boolean)=>{
   const g=new THREE.Group();g.name=name;scene.add(g);
   if(token){box(tri?0x75a191:0xca9171,0,0,0,.21,.24,.055,false,g);box(cream,0,.05,-.031,.13,.035,.012,false,g);}
   else{
     const ring=new THREE.Mesh(new THREE.TorusGeometry(.09,.023,5,tri?3:14),new THREE.MeshStandardMaterial({color:brass}));ring.rotation.z=Math.PI/2;g.add(ring);
     box(brass,0,-.15,0,.04,.19,.04,false,g);box(brass,.03,-.22,0,.08,.04,.04,false,g);
   }
   return g;
 };
 const pieces=[0,1].map(i=>{box(brass,375.65+i*.89,1.91,638.18,.06,.07,.24);return {key:piece('Replika kunci',false,!!i),tag:piece('Tanda peminjam',true,!!i)};});
 const keeper=new THREE.Group();keeper.name='Juru Kunci di Balik Kaca';scene.add(keeper);
 box(iron,0,.49,0,.35,.96,.27,false,keeper);
 box(0x45675e,0,1.26,0,.64,.8,.39,false,keeper);
 box(0xbfb8a2,0,1.87,0,.41,.46,.31,false,keeper);
 box(iron,0,2.11,-.045,.5,.13,.41,false,keeper);
 for(const dx of [-.09,.09])box(0x2a3731,dx,1.91,-.159,.057,.032,.012,false,keeper);
 box(0x45675e,-.37,1.22,0,.15,.67,.25,false,keeper);
 const arm=new THREE.Group();arm.position.set(.36,1.49,0);keeper.add(arm);
 box(0x45675e,.19,0,0,.43,.16,.21,false,arm);box(0xcabda1,.43,0,-.02,.17,.12,.14,false,arm);
 const hanging=piece('Gelang Juru Kunci',false,false);
 box(brass,386.19,1.95,639.45,.09,.1,.14);
 const reflection=new THREE.Group();scene.add(reflection);reflection.position.set(385.73,1.62,638.49);
 const pale=0xd1dac2;
 box(pale,0,0,0,.22,.23,.025,false,reflection).rotation.z=-.23;
 box(pale,-.04,-.18,0,.053,.22,.025,false,reflection).rotation.z=-.22;
 for(const x of [.025,.076])box(pale,x,-.10,0,.045,.09,.024,false,reflection);
 const targets=Object.entries(keyStations).map(([key,p])=>{
   const id=key as KeyStation,t:Interactable={id:'keyroom_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:new THREE.Vector3(p.x,1.22,p.z),radius:1.88,enabled:false,onInteract:()=>action({kind:'keyroom',action:id})};
   interactables.push(t);return {id,t};
 });
 function sync(s:HotelState|null,active:boolean,playerZ:number,reduced=false){
   const k=s?.keyroom,available=!!s&&keyAvailable(s);
   enter(!!k?.entered);returnDoor(!!k?.shortcut);
   for(const {id,t} of targets)t.enabled=active&&available&&(id==='door'||!!k?.entered)&&(id!=='tray'||playerZ>=638.95)&&(id!=='knock'||playerZ<638.5);
   keeper.visible=!!k?.knocked&&k.ghostTime<ghostSeconds;
   hanging.visible=!!k?.knocked;reflection.visible=!!k?.knocked&&!k.trayOpen&&k.ghostTime>=ghostSeconds;
   paper.visible=!!k?.trayOpen;
   if(!active||!k)return;
   const t=reduced?Math.floor(k.ghostTime*2)/2:k.ghostTime;
   const rise=Math.min(1,t/1.55),depart=Math.max(0,(t-2.5)/2);
   keeper.position.set(385.45-depart*2.9,0,639.78+depart*.22);
   arm.rotation.z=Math.sin(rise*Math.PI*.5)*.86*(1-Math.min(1,depart*2));
   if(t<1.55){arm.updateWorldMatrix(true,false);hanging.position.set(.45,-.08,-.12).applyMatrix4(arm.matrixWorld);}
   else hanging.position.set(386.19,1.88,639.42);
   tray.position.z=k.trayOpen?639.86:639.11;
   pieces.forEach(({key,tag},i)=>{
     const h=i?k.hookB:k.hookA,x=375.65+i*.89;
     key.position.set(x,h==='key'?1.88:1.13,h==='key'?638.115:637.81);key.rotation.x=h==='key'?0:-Math.PI/2;
     tag.position.set(x+.2*(h!=='tag'?1:0),h==='tag'?1.78:1.13,h==='tag'?638.114:637.95);tag.rotation.x=h==='tag'?0:-Math.PI/2;
   });
 }
 function tick(s:HotelState,dt:number){const k=s.keyroom;if(k.knocked)k.ghostTime=Math.min(ghostSeconds,k.ghostTime+dt);}
 sync(null,false,0);
 return {apparition:keeper,sync,tick};
}
