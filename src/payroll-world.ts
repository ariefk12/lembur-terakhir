import * as THREE from 'three';
import type {HotelEffect,HotelState} from './hotel-case';
import type {Interactable} from './types';
import {payrollAreas,payrollStations,hallSafe,warehouseAvailable,cashAvailable,type PayrollCommand,type PayrollStation} from './payroll-case';

interface Tools {
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{mesh:THREE.Mesh;draw:(lines:string[])=>void};
  action:(c:PayrollCommand)=>void;
}
export function buildPayroll({scene,box,label,colliders,interactables,action}:Tools){
  const wall=0x49605a,wood=0x74503c,iron=0x34413f,paper=0xe9d4a7,brass=0xb59b66;
  function sign(lines:string[],x:number,y:number,z:number,w:number,h:number,yaw=0){
    const dx=Math.sin(yaw)*.015,dz=Math.cos(yaw)*.015;
    label(lines,x+dx,y,z+dz,w,h,yaw);
    label(lines,x-dx,y,z-dz,w,h,yaw+Math.PI);
  }
  const side=(x:number,a:number,b:number)=>box(wall,x,1.65,(a+b)/2,.18,3.3,b-a,true);
  const end=(z:number,a:number,b:number)=>box(wall,(a+b)/2,1.65,z,b-a,3.3,.18,true);
  for(const [id,b] of Object.entries(payrollAreas)){
    box(id==='porch'?0x7a7466:id==='hall'?0x87816d:0x68776b,(b.minX+b.maxX)/2,-.1,(b.minZ+b.maxZ)/2,b.maxX-b.minX,.2,b.maxZ-b.minZ);
  }
  end(548,340,361);end(568,340,361);side(361,548,555.1);side(361,558.9,568);
  end(546,370,391);end(566,370,370.35);end(566,373.25,385.3);end(566,388.7,391);side(391,546,566);side(370,546,555.1);side(370,558.9,566);
  for(const z of [554,560]){
    box(brass,365.5,.55,z,8.8,.1,.08,true);
    for(const x of [361.4,365.5,369.6])box(iron,x,1.55,z,.14,3.1,.14,true);
  }
  box(iron,365.5,3.23,557,9.4,.18,6.6);
  for(const x of [343,349,355]){
    for(const z of [549.5,565.8]){
      box(wood,x,1.04,z,3.8,2.05,.78,true);
      for(let j=0;j<5;j++)box(j%2?0xa49475:0x829389,x-1.5+j*.68,1.38,z+(z<555?.44:-.44),.55,.72,.14);
    }
  }
  function gate(x:number){
    const mesh=box(iron,x,1.55,557,.2,3.1,3.8);
    const collider=new THREE.Box3();colliders.push(collider);
    const a=new THREE.Vector3(x-.1,0,555.1),b=new THREE.Vector3(x+.1,3.1,558.9);
    return(open:boolean)=>{mesh.visible=!open;if(open)collider.makeEmpty();else collider.set(a,b);};
  }
  const warehouseGate=gate(340),porchGate=gate(361);
  // The employee entrance is the only opening in the partition.
  box(wood,376.9,.55,553,13.8,1.1,.25,true);end(553,389,391);
  const glass=box(0x94c4b4,376.9,1.99,553,13.8,1.78,.08);
  glass.material=new THREE.MeshBasicMaterial({color:0xb2daca,transparent:true,opacity:.23,depthWrite:false});
  for(const x of [370.4,375,381,383.7])box(iron,x,1.95,553,.08,1.83,.11);
  box(wood,374,1.11,547.3,2.6,2.2,.54,true);
  for(const y of [.37,1.1,1.83])box(brass,374,y,547.6,.48,.07,.07);
  sign(['GUDANG BERITA ACARA','Bundel K-43'],339.83,2.65,557,3.2,.66,-Math.PI/2);
  sign(['KANTOR KAS MALAM →','Serambi · aula pengambilan'],359.8,2.45,555.6,3.2,.8,-Math.PI/2);
  sign(['← GUDANG BERITA ACARA','Loket arsip'],370.22,2.62,557,3,.67,Math.PI/2);
  sign(['LOKET PELANGGAN','Pita dan amplop'],378,2.74,553.18,3.55,.65);
  sign(['PINTU PEGAWAI','Khusus petugas kas'],386.5,2.69,553.1,3.4,.66);
  sign(['LEMARI RETUR'],374,2.55,547.67,2.5,.55);
  const targets=Object.entries(payrollStations).map(([key,s])=>{
    const id=key as PayrollStation;
    if(id!=='drawer')box(wood,s.x,.46,s.z,1.7,.92,.7,true);
    if(id==='roll'){
      box(iron,s.x,1.06,s.z,.85,.33,.48);
      box(paper,s.x,1.25,s.z-.03,.46,.1,.29);
      for(let i=0;i<4;i++)box(brass,s.x-.24+i*.15,1.25,s.z+.15,.09,.05,.08);
    }else if(id!=='drawer')box(paper,s.x,.96,s.z,1.05,.08,.52);
    if(id!=='drawer')sign([s.title],s.x,2.05,s.z-.35,3.1,.55);
    const target:Interactable={id:'payroll_'+id,label:s.title,shortLabel:s.title,hint:'E / Interaksi',
      position:new THREE.Vector3(s.x,1.2,s.z),radius:1.95,enabled:false,onInteract:()=>action({kind:'payroll',action:id})};
    interactables.push(target);return {id,target};
  });
  const chair=new THREE.Group();scene.add(chair);chair.position.set(378,0,552.14);
  box(wood,0,.48,0,.68,.12,.65,false,chair);box(wood,0,.83,-.28,.68,.72,.09,false,chair);
  for(const x of [-.27,.27])for(const z of [-.22,.22])box(iron,x,.24,z,.07,.48,.07,false,chair);
  const ghost=new THREE.Group();scene.add(ghost);
  box(0x30373f,0,1.09,0,.61,1.62,.37,false,ghost);
  box(0xb1b3a0,0,2.02,0,.44,.48,.36,false,ghost);box(0x313333,0,2.28,0,.51,.12,.42,false,ghost);
  for(const x of [-.33,.33])box(0xb1b3a0,x,1.16,.12,.14,.77,.15,false,ghost);
  for(const dx of [-.095,.095])box(0x222a27,dx,2.07,.187,.072,.028,.016,false,ghost);
  const carried=box(paper,.33,.87,.23,.46,.035,.28,false,ghost);
  const hands=[-.23,.23].map(dx=>box(0xd1c6a4,378+dx,1.42,553.08,.17,.09,.055));
  const cashDrawer=box(brass,378,1.04,553.2,1.05,.09,.7);
  const plate=label(['LACI PELANGGAN','Serahkan pita'],380.5,1.98,553.18,2.95,.78);
  let lastPlate='';
  const envelope=box(paper,378,1.14,553.68,.58,.045,.32);
  const home={x:378,z:552.14},cabinet={x:374,z:548.12};
  let x=home.x,z=home.z,warning=0,clock=0;
  let retreat:'threshold'|'chair'|null=null,exitX=386;
  function reset(){x=home.x;z=home.z;warning=0;clock=0;retreat=null;chair.rotation.y=0;}
  function sync(s:HotelState|null,active:boolean){
    const p=s?.payroll;
    warehouseGate(!!s&&warehouseAvailable(s));porchGate(!!p&&cashAvailable(p));
    for(const {target,id} of targets)target.enabled=active&&!!s&&(id==='bundle'||id==='registry'?warehouseAvailable(s):cashAvailable(s.payroll));
    const service=p?.service??0;
    const traveling=!!p?.offered&&service<6;
    const chase=(warning>0||retreat!==null)&&!traveling;
    ghost.visible=active&&(chase||!!p?.offered);
    const seated=!!p?.offered&&(service<.7||service>=6)&&!chase&&Math.hypot(x-home.x,z-home.z)<.12;
    carried.visible=traveling&&service>=3.3;
    ghost.position.set(x,seated?-.44:0,z);
    for(let i=0;i<hands.length;i++){
      hands[i].visible=active&&!ghost.visible;hands[i].position.y=1.45+.035*Math.sin(clock*4+i*2);
    }
    envelope.visible=active&&service===6&&!p?.envelope;
    cashDrawer.position.z=envelope.visible?553.65:553.2;
    const legend=p?.envelope?'Amplop diambil':service===6?'Siap diambil':service>=.7?'Sedang dicari':p?.offered?'Pita diterima':'Serahkan pita';
    if(active&&lastPlate!==legend){lastPlate=legend;plate.draw(['LACI PELANGGAN',legend]);}
    plate.mesh.rotation.x=active&&service>0&&service<.35?-.35*Math.sin(Math.PI*service/.35):0;
  }
  const approach=(tx:number,tz:number,step:number)=>{
    const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
    if(d>.001){const f=Math.min(1,step/d);x+=dx*f;z+=dz*f;ghost.rotation.y=Math.atan2(dx,dz);}
  };
  function tick(s:HotelState,dt:number,player:{x:number;z:number}):HotelEffect|null{
    const p=s.payroll;
    if(!cashAvailable(p)||player.x<369||player.x>392)return null;
    const step=Math.min(.25,dt);clock+=step;
    if(p.offered&&p.service<6){
      warning=0;retreat=null;
      if(p.service===0&&Math.hypot(x-home.x,z-home.z)>.05){
        approach(home.x,home.z,step*3);return null;
      }
      p.service=Math.min(6,p.service+step);
      const outward=p.service<3.45;
      const t=outward?Math.max(0,Math.min(1,(p.service-.7)/2.45)):(p.service-3.45)/2.55;
      const a=outward?home:cabinet,b=outward?cabinet:home;
      x=a.x+(b.x-a.x)*t;z=a.z+(b.z-a.z)*t;ghost.rotation.y=p.service<.7||p.service===6?0:Math.atan2(b.x-a.x,b.z-a.z);
      if(p.service===6)return {ok:true,message:'Kasir meletakkan amplop di laci pelanggan.'};
    }else if(player.z<552.86&&player.z>=546&&player.x>=370&&player.x<=391){
      retreat=null;exitX=Math.max(384.2,Math.min(388.6,player.x));
      warning+=step;chair.rotation.y=Math.min(1,warning)*1.7;
      if(warning>1.25){
        approach(player.x,player.z,step*2.65);
        if(Math.hypot(x-player.x,z-player.z)<.86){
          s.caught++;reset();return {ok:false,caught:true,recovery:hallSafe,sanityPenalty:0,message:'Kasir menyusul di sisi pegawai. Kamu kembali ke aula bersama bukti.'};
        }
      }
    }else{
      if(warning>0)retreat='threshold';
      warning=0;chair.rotation.y=Math.max(0,chair.rotation.y-step*1.8);
      if(retreat==='threshold'){
        approach(exitX,552.75,step*2.5);
        if(Math.hypot(x-exitX,z-552.75)<.05)retreat='chair';
      }else{
        approach(home.x,home.z,step*2.4);
        if(Math.hypot(x-home.x,z-home.z)<.05)retreat=null;
      }
    }
    return null;
  }
  return {apparition:ghost,sync,tick,reset};
}
