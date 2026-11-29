import * as THREE from 'three';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {advanceKeeper, calls, queueAvailable, queueStations, ropeOpen, type QueueCommand, type QueueStation} from './queue-case';

interface Tools {
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{mesh:THREE.Mesh;draw:(lines:string[])=>void};
  action:(c:QueueCommand)=>void;
}
export function buildQueue({scene,colliders,interactables,box,label,action}:Tools){
  const wall=0x696d60,iron=0x384441,wood=0x694e38,brass=0xbd9354,paper=0xe3d2a5;
  const tube=new THREE.MeshBasicMaterial({color:0xdfd9b9});
  box(0x716f60,380.5,-.095,595,21,.19,20);
  box(0x504f47,380.5,3.24,595,21,.12,20);
  for(const x of [370,391])box(wall,x,1.6,595,.18,3.2,20,true);
  for(const [a,b] of [[370,371.8],[375.2,385.5],[388.5,391]])box(wall,(a+b)/2,1.6,605,b-a,3.2,.18,true);
  for(const z of [588.8,597,603.5]){
    box(iron,383.6,3.12,z,2.5,.1,.35);box(paper,383.6,3.05,z,2.28,.05,.13).material=tube;
    box(0xb1a38a,384.8,.008,z,11,.012,.08);
  }
  // The glass partition ends at the single opening crossed by the retractable strap.
  const glass=new THREE.MeshStandardMaterial({color:0x9bbdb2,transparent:true,opacity:.16,roughness:.25,depthWrite:false});
  for(const [start,end] of [[585,595],[598,605]]){
    const z=(start+end)/2,d=end-start;
    box(wood,377,.49,z,.18,.98,d,true);
    box(iron,377,2.7,z,.17,.14,d);box(0x9bbdb2,377,1.85,z,.09,1.6,d,true).material=glass;
    for(let i=start+.1;i<end;i+=2.45)box(iron,377,1.86,i,.14,1.74,.075);
  }
  for(const x of [381.5,387.8])for(const z of [589.4,591.3,602.4]){
    box(iron,x,.51,z,.85,.1,.62,true);box(0x85775d,x,1.0,z+.28,.82,.78,.09);
    for(const dx of [-.32,.32])box(iron,x+dx,.26,z,.06,.51,.48);
  }
  function barrier(x:number,z:number,w:number,h:number,d:number,color:number,y:number){
    const mesh=box(color,x,y,z,w,h,d),bounds=new THREE.Box3();
    const low=new THREE.Vector3(x-w/2,0,z-d/2),high=new THREE.Vector3(x+w/2,3.1,z+d/2);
    colliders.push(bounds);
    return (open:boolean,retract=0)=>{
      mesh.visible=!open;
      mesh.scale.z=d*(1-retract);mesh.position.z=z+d*retract/2;
      if(open)bounds.makeEmpty();else bounds.set(low,high);
    };
  }
  const entrance=barrier(383.6,585,3.2,3.12,.18,wood,1.56);
  const shortcut=barrier(372.25,585,2.7,3.12,.18,wood,1.56);
  const strap=barrier(377,596.5,.09,.16,3,0x9b5044,.96);
  for(const z of [595,598]){box(brass,377,.59,z,.14,1.18,.14);box(iron,377,.09,z,.37,.17,.37);}
  const sign=label(['GALERI ANTREAN →','Ambil karcis · pintu di sebelah dispenser'],382.5,2.47,583.1,3.9,.76,Math.PI);
  const frame=label(['GALERI ANTREAN MALAM','Lorong kursi · loket penerbitan'],383.6,2.67,584.85,3.2,.69,Math.PI);
  const laneSign=label(['TUNGGU GILIRAN','Karcis di ujung antrean'],377.16,1.4,594.42,2.2,.63,Math.PI/2);
  label(['BIRO PENGADUAN','Pintu ruang tunggu'],383.6,2.68,585.15,3.2,.64);
  label(['PINTAS KE BIRO','Geser grendel'],372.25,2.53,585.2,2.6,.66);
  box(brass,372.25,1.04,585.34,.58,.11,.14);
  label(['LOKET PENERBITAN','Buku shift malam'],387.8,2.17,594.15,2.9,.66,Math.PI);
  label(['UJUNG ANTREAN','Karcis kunjungan → penjepit'],379.5,2.06,599.82,2.55,.68,Math.PI);
  for(const z of [594,600.8])box(iron,390.1,1.3,z,.1,2.6,.12);
  box(wood,390.1,.55,597.4,.3,1.1,6.8);
  box(iron,390.1,2.6,597.4,.16,.13,6.8);
  box(paper,390.1,1.85,597.4,.055,1.48,6.7).material=glass;
  for(const p of [queueStations.book,queueStations.board,queueStations.desk]){
    box(wood,p.x,.52,p.z,1.75,1.04,.87,true);
    box(paper,p.x,1.06,p.z,.97,.045,.56);
  }
  box(iron,387.8,1.09,593.9,.035,.054,.59);
  box(iron,379.4,.57,599.35,.32,1.14,.38,true);
  const jaw=box(brass,379.4,1.21,599.35,.44,.09,.37);
  const visit=box(paper,379.4,1.16,599.18,.28,.025,.36);
  const hole=box(iron,379.4,1.18,599.05,.047,.009,.047);
  label(['MEJA PERKARA','Laporan pemanggilan'],373.5,2.0,590.1,2.8,.66);
  const display=label(['PAPAN PANGGIL','—'],373.5,2.13,600.12,2.45,.95,Math.PI);
  box(iron,373.5,1.28,599.7,1.27,.4,.47);
  const spool=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.14,14),new THREE.MeshStandardMaterial({color:brass}));
  spool.rotation.x=Math.PI/2;spool.position.set(373.03,1.52,599.68);scene.add(spool);
  const handle=new THREE.Group();handle.position.set(374.14,1.35,599.51);scene.add(handle);
  box(brass,0,.1,0,.08,.31,.07,false,handle);box(wood,0,.225,-.09,.11,.1,.23,false,handle);
  const strip=box(paper,373.5,1.505,599.68,.74,.025,.18);
  const keeper=new THREE.Group();scene.add(keeper);
  const limb=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,keeper);
  const legs=[-.15,.15].map(dx=>{
    const leg=new THREE.Group();leg.position.set(dx,.85,0);keeper.add(leg);
    box(0x353936,0,-.41,0,.19,.78,.24,false,leg);box(0x242825,0,-.76,.055,.24,.18,.37,false,leg);return leg;
  });
  limb(0x465a52,0,1.17,0,.64,.82,.37);limb(0x3a4035,0,.9,0,.68,.09,.4);
  limb(brass,-.17,1.39,.204,.15,.065,.02);
  const head=limb(0xc2bca3,0,1.86,0,.43,.46,.38);
  limb(iron,0,2.1,-.006,.5,.14,.41);limb(iron,0,2.04,.17,.54,.06,.33);
  for(const dx of [-.092,.092])limb(0x39382e,dx,1.88,.197,.056,.035,.012);
  const arm=limb(0x465a52,-.35,1.27,.24,.16,.16,.54);
  const palm=limb(0xd6c9ad,-.35,1.24,.57,.19,.065,.22);
  limb(0x465a52,.34,1.14,0,.15,.55,.19);
  const targets=Object.entries(queueStations).map(([key,p])=>{
    const id=key as QueueStation;
    const target:Interactable={id:'queue_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',
      position:new THREE.Vector3(p.x,1.2,p.z),radius:1.85,enabled:false,onInteract:()=>action({kind:'queue',action:id})};
    interactables.push(target);return {id,target};
  });
  let cutting=false,lastDisplay='',lastLane='',walking=0;
  function tick(s:HotelState,dt:number,p:{x:number;z:number}){
    cutting=p.x>=377&&p.x<379.25&&Math.abs(p.z-596.5)<1.25;
    const z=s.queue.keeperZ;
    if(p.z>=582&&p.z<=605&&p.x>=370&&p.x<=391&&queueAvailable(s))advanceKeeper(s.queue,dt,cutting);
    walking=s.queue.keeperZ===z?0:Math.sin((s.queue.keeperZ-590)*4.5)*.31;
  }
  function sync(s:HotelState|null,active:boolean){
    const q=s?.queue,available=!!s&&queueAvailable(s),open=!!q&&ropeOpen(q);
    entrance(!!q?.entered);shortcut(!!q?.shortcut);strap(open,Math.max(0,((q?.service??0)-1.25)/1.25));
    sign.mesh.visible=frame.mesh.visible=available;
    for(const {id,target} of targets){
      target.enabled=active&&available&&(id==='ticket'||id==='door'||!!q?.entered);
      if(id==='ticket'||id==='clip')target.shortLabel=target.label=id==='ticket'?(q?.ticket?'Lihat karcis':'Ambil K-01'):open?'Periksa bekas lubang':q?.offered?'Lihat Penjaga':'Serahkan K-01';
    }
    keeper.visible=available&&active;visit.visible=!!q?.offered;hole.visible=!!q&&q.service>=1;strip.visible=!!q?.mounted;
    if(!q||!active||!available)return;
    const serving=q.offered,atClip=q.service>0;
    keeper.position.set(serving?378.67:cutting?378.13:378.67,0,q.keeperZ);
    keeper.rotation.y=serving?Math.PI/2:cutting?.95+(596.5-q.keeperZ)*.08:q.forward?.35:2.8;
    legs[0].rotation.x=walking;legs[1].rotation.x=-walking;
    const dip=atClip&&q.service<1.6?Math.sin(Math.PI*q.service/1.6):0;
    arm.position.y=1.27-.12*dip;palm.position.y=1.24-.14*dip;head.rotation.x=.12*dip;
    jaw.position.y=1.21-.07*dip;
    handle.rotation.z=q.index*Math.PI/2;spool.rotation.y=q.index*Math.PI/4;
    const lane=open?'Silakan ke bilik':serving?'Karcis di penjepit':cutting?'Antre dari penjepit':'Ikuti barisan kursi';
    if(lane!==lastLane){lastLane=lane;laneSign.draw(['PENJAGA GILIRAN',lane]);}
    // The board retains the preceding number when a blank notch passes under the pins.
    const value=q.mounted?(calls[q.index]??calls[q.index-1]??'—'):'—';
    if(value!==lastDisplay){lastDisplay=value;display.draw(['PAPAN PANGGIL',value]);}
  }
  return {apparition:keeper,tick,sync};
}
