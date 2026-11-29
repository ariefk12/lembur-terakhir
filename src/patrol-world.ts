import * as THREE from 'three';
import type {Interactable} from './types';
import type {HotelState} from './hotel-case';
import {patrolAvailable,patrolStations,coatSeconds,guardNames,type PatrolCommand,type PatrolStation,type Guardhouse} from './patrol-case';
interface Tools{
 scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
 box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
 label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
 action:(cmd:PatrolCommand)=>void;
}
export const lanternSpots={pump:{x:374.65,z:660.95},loading:{x:386.35,z:660.95}};
export function buildPatrol({scene,colliders,interactables,box,label,action}:Tools){
 const iron=0x354842,wood=0x78583b,brass=0xaa8b52,concrete=0x788177,paper=0xe6d3a6;
 const lamp=new THREE.MeshBasicMaterial({color:0xffcd78});
 function cylinder(color:number,x:number,y:number,z:number,top:number,base:number,height:number,segments=12,parent:THREE.Object3D=scene){
   const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,base,height,segments),new THREE.MeshStandardMaterial({color,roughness:.77}));mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 box(0x555e56,380.5,-.1,655.5,21,.2,21);
 box(concrete,391,.85,655.5,.16,1.7,21,true);
 for(const [start,end] of [[645,646.65],[649.85,662.2],[665.4,666]])box(concrete,370,.85,(start+end)/2,.16,1.7,end-start,true);
 box(concrete,380.5,.85,666,21,1.7,.17,true);
 for(const z of [646,652,658,665.65])for(const x of [370,391])box(iron,x,1.3,z,.21,2.6,.23);
 // Drain covers and separate paths run past the pump and the loading canopy.
 for(const x of [373.5,387.5])box(0x8b8977,x,.008,657,2.5,.015,15.7);
 for(const z of [653.7,663.2])box(0x8b8977,380.5,.01,z,14,.016,1.5);
 for(const z of [654.5,656,657.5,659,660.5,662])box(0x49554e,380.5,.007,z,.25,.015,.95);
 function gate(x:number){
   const leaf=box(wood,x,1.55,645,3.0,3.1,.14),barrier=new THREE.Box3();colliders.push(barrier);
   const min=new THREE.Vector3(x-1.5,0,644.91),max=new THREE.Vector3(x+1.5,3.13,645.09);
   return(open:boolean)=>{leaf.visible=!open;if(open)barrier.makeEmpty();else barrier.set(min,max);};
 }
 const entrance=gate(375),shortcut=gate(387);
 label(['HALAMAN RONDA','Pos jaga · Gardu Pompa / Muat'],375,2.45,644.83,3.25,.7,Math.PI);
 label(['PINTAS KE LOKET','Gerendel halaman'],387,2.42,645.18,2.8,.66);
 box(brass,387,1.04,645.24,.48,.1,.12);
 box(0x49534e,379.7,3.32,648.2,10.4,.16,6.2);
 for(const x of [374.65,384.75])box(iron,x,1.63,651.27,.13,3.26,.15,true);
 box(paper,379,3.19,648.2,1.65,.06,.25).material=lamp;
 label(['POS JAGA','Jam ronda R-03'],376.88,2.14,650.12,2.26,.58,Math.PI);
 box(wood,376.9,.92,649.8,.72,1.84,.44,true);
 box(brass,376.9,1.55,649.45,.09,.12,.32);
 const watch=new THREE.Group();watch.name='Jam ronda R-03';scene.add(watch);
 const drum=cylinder(brass,0,0,0,.22,.22,.15,18,watch);drum.rotation.x=Math.PI/2;
 const dial=cylinder(paper,0,0,-.084,.165,.165,.018,18,watch);dial.rotation.x=Math.PI/2;
 box(iron,0,.07,-.103,.024,.13,.02,false,watch);box(iron,0,.25,0,.2,.12,.08,false,watch);
 box(wood,383.8,.54,649.4,1.62,1.08,.82,true);box(paper,383.8,1.1,649.4,.82,.04,.48);
 label(['MEJA RONDA','Penyandingan cakram'],383.8,2,649.86,2.5,.55,Math.PI);
 box(iron,379.85,1.13,651.42,.15,2.26,.16,true);
 box(brass,379.85,2.05,651.19,.6,.1,.42);
 // Raised supply line and flanges are visible above the low wall from the post.
 for(const z of [656.7,662.35]){
   cylinder(0x789689,371.05,1.38,z,.37,.37,2.76);cylinder(iron,371.05,.26,z,.48,.48,.15);
 }
 const pipe=cylinder(0x789689,371.05,2.7,659.52,.4,.4,5.8);pipe.rotation.x=Math.PI/2;
 for(const z of [657.2,659.3,661.8])cylinder(iron,371.05,2.7,z,.44,.44,.13).rotation.x=Math.PI/2;
 box(iron,371.08,.57,659.5,1.2,1.14,5.9,true);
 box(0x778882,387.65,3.24,660.1,5.6,.15,5.35);
 for(let i=0;i<13;i++)box(0x9ca99b,385.05+i*.42,3.34,660.1,.105,.1,5.35);
 for(const x of [385,390.2])for(const z of [657.55,662.6])box(iron,x,1.56,z,.13,3.12,.13,true);
 box(wood,389,.52,661.1,1.15,.13,1.75,true);
 for(const x of [388.51,389.49])for(const z of [660.45,661.75])cylinder(iron,x,.27,z,.2,.2,.14).rotation.z=Math.PI/2;
 box(brass,389,1.03,661.91,1.02,.1,.1);for(const x of [388.53,389.47])box(iron,x,.8,661.91,.075,.55,.09);
 const levers={} as Record<Guardhouse,THREE.Group>;
 for(const id of ['pump','loading'] as const){
   const p=patrolStations[id];box(iron,p.x,.51,p.z,.65,1.02,.48,true);
   box(brass,p.x,1.05,p.z,.53,.09,.43);box(iron,p.x,1.1,p.z,.31,.04,.21);
   const lever=new THREE.Group();lever.position.set(p.x+.22,1.08,p.z);scene.add(lever);levers[id]=lever;
   box(brass,0,.16,-.03,.06,.36,.08,false,lever);box(wood,0,.35,-.04,.18,.1,.12,false,lever);
   label([guardNames[id].toUpperCase(),'Dudukan jam · tuas cap'],p.x,2.16,p.z+.43,2.35,.58,Math.PI);
 }
 const ghost=new THREE.Group();ghost.name='Penunggu Berseragam Hujan';scene.add(ghost);
 const coat=new THREE.Group();ghost.add(coat);
 const wax=0xb6a065,wet=0x82774e;
 cylinder(wax,0,1.02,0,.27,.48,1.22,10,coat).scale.z=.74;
 box(wet,0,1.1,.248,.036,1.04,.025,false,coat);
 box(wet,.21,1.01,.23,.17,.2,.06,false,coat);
 cylinder(wax,0,1.76,-.005,.19,.33,.48,10,coat).scale.z=.82;
 box(0x252d29,0,1.76,.212,.26,.25,.04,false,coat);
 const sleeveA=box(wax,-.38,1.3,0,.2,.68,.23,false,coat);sleeveA.rotation.z=-.22;
 const sleeveB=box(wax,.4,1.34,.02,.21,.62,.24,false,coat);sleeveB.rotation.z=.38;
 const boots=[-.16,.16].map(dx=>box(iron,dx,.18,.058,.21,.3,.37,false,ghost));
 const lantern=new THREE.Group();ghost.add(lantern);lantern.position.set(.52,.91,.1);
 box(iron,0,.22,0,.06,.24,.05,false,lantern);box(iron,0,-.17,0,.27,.08,.23,false,lantern);
 box(iron,0,.13,0,.25,.07,.23,false,lantern);box(paper,0,-.01,0,.19,.24,.16,false,lantern).material=lamp;
 for(const dx of [-.105,.105])for(const dz of [-.078,.078])box(iron,dx,-.01,dz,.022,.25,.022,false,lantern);
 const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;
 const ctx=haloCanvas.getContext('2d')!;
 const haloPaint=ctx.createRadialGradient(32,32,2,32,32,32);
 haloPaint.addColorStop(0,'rgba(255,205,100,.73)');haloPaint.addColorStop(.32,'rgba(255,177,65,.38)');haloPaint.addColorStop(1,'rgba(255,152,47,0)');
 ctx.fillStyle=haloPaint;ctx.fillRect(0,0,64,64);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(haloCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 halo.scale.set(.93,.93,1);lantern.add(halo);
 const envelope=box(paper,379.85,1.37,650.97,.38,.22,.035);envelope.rotation.z=-.1;
 const targets=Object.entries(patrolStations).map(([key,p])=>{
   const id=key as PatrolStation,t:Interactable={id:'patrol_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:new THREE.Vector3(p.x,1.2,p.z),radius:1.85,enabled:false,onInteract:()=>action({kind:'patrol',action:id})};
   interactables.push(t);return {id,t};
 });
 function sync(s:HotelState|null,active:boolean,reduced=false){
   const p=s?.patrol;entrance(!!p?.entered);shortcut(!!p?.shortcut);
   for(const {id,t} of targets){
     t.enabled=active&&!!s&&patrolAvailable(s)&&(id==='door'||!!p?.entered);
     if(id==='pump'||id==='loading')t.label=t.shortLabel=p?.clock===id?'Tarik tuas · '+guardNames[id]:'Pasang jam · '+guardNames[id];
   }
   watch.visible=!!p?.entered&&p.clock!=='hand';ghost.visible=!!p?.opposite;envelope.visible=!!p&&p.arrival===coatSeconds&&!p.opened;
   if(!p||!active)return;
   if(p.clock==='hook'){watch.position.set(376.9,1.31,649.45);watch.rotation.x=0;}
   else if(p.clock!=='hand'){const at=patrolStations[p.clock];watch.position.set(at.x,1.22,at.z);watch.rotation.x=-1.05;}
   for(const id of ['pump','loading'] as const)levers[id].rotation.x=p.clock===id?-.17:.73;
   if(!p.opposite)return;
   const at=lanternSpots[p.opposite],end=patrolStations.pocket;
   const time=reduced?Math.floor(p.arrival*3)/3:p.arrival;
   const walk=Math.max(0,Math.min(1,time/4.8)),deflate=Math.max(0,Math.min(1,(time-4.8)/1.2));
   ghost.position.set(at.x+(end.x-at.x)*walk,deflate*.54,at.z+(end.z-at.z)*walk);
   ghost.rotation.y=p.arrival<0?(p.opposite==='pump'?Math.PI/2:-Math.PI/2):walk<1?Math.atan2(end.x-at.x,end.z-at.z):Math.PI;
   coat.scale.set(1-deflate*.16,1-deflate*.35,1-deflate*.80);
   boots.forEach((b,i)=>{b.visible=deflate<.35;b.rotation.x=walk>0&&walk<1&&!reduced?.28*Math.sin(time*8+i*Math.PI):0;});
   lantern.visible=deflate<.88;
 }
 function tick(s:HotelState,dt:number){if(s.patrol.arrival>=0)s.patrol.arrival=Math.min(coatSeconds,s.patrol.arrival+dt);}
 sync(null,false);
 return {apparition:ghost,sync,tick};
}
