import * as THREE from 'three';
import type {Interactable} from './types';
import type {HotelState} from './hotel-case';
import {filmFrames,filmStations,type FilmCommand,type FilmStation} from './microfilm-case';

interface Tools {
  scene:THREE.Scene; colliders:THREE.Box3[]; interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{draw(lines:string[]):void};
  action:(command:FilmCommand)=>void;
}

export function buildMicrofilm({scene,colliders,interactables,box,label,action}:Tools){
  const wall=0x3e504e, brass=0xb59b65, wood=0x5f4835, steel=0x526966;
  box(0x788178,326,-.12,615,24,.24,26);
  box(wall,338,1.65,615,.18,3.3,26,true);
  for(const z of [602,628])box(wall,326,1.65,z,24,3.3,.18,true);
  // Both openings meet the existing bureau's east wall. The latch opens from the stacks.
  function gate(z:number){
    const mesh=box(steel,314,1.62,z,.16,3.24,3.2),block=new THREE.Box3();
    colliders.push(block);
    return (open:boolean)=>{
      mesh.visible=!open;
      if(open)block.makeEmpty();
      else block.set(new THREE.Vector3(313.92,0,z-1.6),new THREE.Vector3(314.08,3.24,z+1.6));
    };
  }
  const entry=gate(623.5),shortcut=gate(607);
  label(['LOKET B · MIKROFILM','Pintu belakang · laporan 10.00'],313.85,2.67,623.5,3.4,.75,-Math.PI/2);
  label(['JALAN PINTAS KE RAK','Grendel di sisi dalam'],313.85,2.7,607,3.25,.7,-Math.PI/2);
  label(['LOKET B','Grendel di bawah plang'],314.15,2.55,607,3.3,.7,Math.PI/2);
  label(['BILIK PEMBACA','Roda · amati lorong lewat kaca'],325,2.92,616.85,4.8,.67);
  label(['RAK PENGEMBALIAN','Lewati ujung kaca'],335,2.48,614.8,3.4,.65);
  // A continuous sill prevents reaching a shelf through the transparent partition.
  box(steel,322.5,.39,616.7,17,.78,.14,true);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(17,1.97,.08),new THREE.MeshBasicMaterial({color:0xc9ead7,transparent:true,opacity:.11,depthWrite:false}));
  pane.position.set(322.5,1.76,616.7);scene.add(pane);
  for(const x of [314.15,322,330.95])box(steel,x,1.76,616.7,.11,2,.14);
  box(steel,322.5,2.76,616.7,17,.12,.15);
  const targets:Array<[FilmStation,Interactable]>=[];
  const envelopes:THREE.Mesh[]=[];
  for(const [id,s] of Object.entries(filmStations) as Array<[FilmStation,typeof filmStations[FilmStation]]>){
    const item:Interactable={id:'film_'+id,label:s.title,shortLabel:s.title,hint:'Loket B · E / Interaksi',position:new THREE.Vector3(s.x,1.2,s.z),radius:1.95,enabled:false,onInteract:()=>action({kind:'film',action:id})};
    interactables.push(item);targets.push([id,item]);
    if(id.startsWith('rack')){
      const n=Number(id.slice(-1)),code=['J-11','K-17','L-12'][n-1];
      box(steel,s.x,.76,s.z,2.8,1.52,.68,true);
      for(const side of [-1,1])box(wood,s.x+side*1.34,1.82,s.z,.12,.65,.7);
      box(steel,s.x,2.18,s.z,2.8,.08,.7);
      envelopes.push(box(0xc6ab75,s.x,1.62,s.z+.12,.77,.18,.36));
      label(['LORONG '+n,code],s.x,2.56,s.z+.35,2.75,.67);
    }else if(id==='latch'){
      box(brass,s.x,1.12,s.z,.5,.13,.18);
    }else{
      box(wood,s.x,.5,s.z,1.6,1,.85,true);
      box(id==='reader'?steel:0xe1d3ac,s.x,1.05,s.z,1.14,.1,.57);
      if(id!=='reader')label([id==='index'?'INDEKS · GULUNGAN PAGI':'BUKU SERAH-TERIMA','Loket B'],s.x,1.52,s.z+.32,2.6,.52);
    }
  }
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.28,.055,8,22),new THREE.MeshStandardMaterial({color:brass}));
  wheel.position.set(325.66,1.22,619.22);scene.add(wheel);
  const spoke=box(brass,325.66,1.22,619.22,.055,.51,.055);
  const screen=label(['PEMBACA MATI','E · Putar roda'],324.25,1.28,619.18,1.04,.46);
  const ghost=new THREE.Group();ghost.position.set(319,0,611.7);scene.add(ghost);
  box(0x273632,0,1.04,0,.67,1.64,.39,false,ghost);
  box(0xb7bba7,0,2.02,0,.41,.48,.37,false,ghost);
  box(0x313d38,0,2.26,0,.55,.13,.4,false,ghost);
  box(0x2d3833,0,2.08,.194,.45,.12,.025,false,ghost);
  for(const side of [-1,1]){
    box(0xe7cc83,side*.11,2.08,.216,.09,.048,.02,false,ghost);
    box(0x859084,side*.39,1.13,.03,.13,.73,.17,false,ghost);
  }
  box(0xb8a578,.24,.86,.18,.34,.5,.05,false,ghost);
  const shadow=box(0x38483f,319,.012,612.3,1.2,.018,2);
  let lastFrame=-2;
  const sync=(state:HotelState|null,near:boolean)=>{
    const f=state?.film,open=!!(state?.bureau.reported||f?.started);
    entry(open);shortcut(!!f?.shortcut);
    for(const [id,item] of targets)item.enabled=!!state?.active&&near&&open&&(id==='index'||!!f?.indexed);
    ghost.visible=shadow.visible=!!f?.lit;
    if(!near||!f)return;
    const frame=f.lit?f.frame:-1;
    if(frame!==lastFrame){
      lastFrame=frame;
      const shot=filmFrames[f.frame];
      screen.draw(f.lit?['BINGKAI '+shot.number,'LORONG '+shot.aisle,frame===1?'Tepi · K-17':'Rol pagi']:['PEMBACA MATI','E · Putar roda']);
      spoke.rotation.z=f.frame*Math.PI/3;
      ghost.position.x=shadow.position.x=filmStations.rack1.x+6*f.frame;
    }
    envelopes.forEach((mesh,i)=>mesh.visible=f.sleeve!==i+1);
  };
  return Object.assign(sync,{apparition:ghost});
}
