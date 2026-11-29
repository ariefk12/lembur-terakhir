import * as THREE from 'three';
import type { HotelEffect, HotelState } from './hotel-case';
import type { Interactable } from './types';
import {
  RENOVATION_AREA, RENOVATION_CERUK, RENOVATION_DATUM, RENOVATION_DOOR, RENOVATION_SHORTCUT,
  SURVEY_PERIOD, SURVEY_Z, renovationAvailable, renovationStations, surveyPosition,
  type RenovationCommand, type RenovationStation,
} from './renovation-case';

interface Tools {
  scene: THREE.Scene;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  box: (color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label: (lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
  action: (command:RenovationCommand)=>void;
}

export function buildRenovation({scene,colliders,interactables,box,label,action}: Tools) {
  const plaster=0x73806d, metal=0x485957, wood=0x694638, chalkColor=0xe9dbc0;
  const wallX=(x:number,a:number,b:number)=>box(plaster,x,1.65,(a+b)/2,.18,3.3,b-a,true);
  const wallZ=(z:number,a:number,b:number)=>box(plaster,(a+b)/2,1.65,z,b-a,3.3,.18,true);
  const {minX,maxX,minZ,maxZ} = RENOVATION_AREA;
  box(0x899082,(minX+maxX)/2,-.12,(minZ+maxZ)/2,maxX-minX,.24,maxZ-minZ);
  wallX(minX,minZ,maxZ);
  wallX(maxX,minZ,maxZ);
  wallZ(minZ,minX,305);wallZ(minZ,307.8,331.4);wallZ(minZ,334.6,maxX);
  wallZ(maxZ,314,maxX);
  wallX(309,minZ,580.5);
  wallX(309,583.5,maxZ);
  wallZ(594,309,317.7);
  wallZ(594,321.3,maxX);

  function door(x:number,z:number,width:number,axis:'x'|'z',color:number){
    const w=axis==='z'?width:.18, d=axis==='x'?width:.18;
    const leaf=box(color,x,1.56,z,w,3.12,d);
    const collider=new THREE.Box3();
    const low=new THREE.Vector3(x-w/2,0,z-d/2), high=new THREE.Vector3(x+w/2,3.12,z+d/2);
    colliders.push(collider);
    return (open:boolean)=>{
      leaf.visible=!open;
      if(open)collider.makeEmpty();else collider.set(low,high);
    };
  }
  const entrance=door(RENOVATION_DOOR.x,RENOVATION_DOOR.z,3.1,'z',metal);
  const shortcut=door(RENOVATION_SHORTCUT.x,RENOVATION_SHORTCUT.z,2.7,'z',metal);
  const panel=door(309,582,3,'x',plaster);

  label(['PINTU SERVIS','Sayap renovasi · catatan Ratri'],312.2,2.55,602.12,3,.69);
  label(['LOKET B','Kembali lewat sini'],312.2,2.55,601.88,2.6,.65,Math.PI);
  label(['RUANG GAMBAR','Denah lama dan denah renovasi'],316,2.12,596.9,4.4,.8);
  label(['CERUK AMAN','Amati goresan sebelum melintas'],319.5,2.65,593.98,4.4,.73);
  label(['P-1','Titik awal pengukuran'],309.38,1.74,590,1.9,.62,Math.PI/2);
  label(['RUANG SIMPAN','Buku pembukaan dan salinan kiriman'],305.4,2.6,577.2,3.4,.7);
  label(['PINTAS KE LOKET B','Grendel dari sisi ruang simpan'],306,2.61,601.88,2.65,.72,Math.PI);
  box(metal,309.17,1.55,590,.35,3.1,.67,true);
  for(const x of [324,328,332,336]){
    box(0xc3bba0,x,.011,590.8,2.25,.02,.12);
    box(metal,x,3.09,590.8,1.38,.16,.24);
  }

  const targets: Array<[RenovationStation,Interactable]>=[];
  for(const [id,station] of Object.entries(renovationStations) as Array<[RenovationStation,typeof renovationStations[RenovationStation]]>){
    targets.push([id,{ id:'renovation_'+id,label:station.title,shortLabel:station.title,
      hint:'Sayap Renovasi · E / Interaksi',position:new THREE.Vector3(station.x,1.22,station.z),
      radius:1.95,enabled:false,onInteract:()=>action({kind:'renovation',action:id}),
    }]);
    const {x,z}=station;
    if(id.startsWith('bay')){
      box(metal,309.11,2.08,z,.12,.21,.56);
      label(['PANEL '+id.slice(-1)],309.185,2.09,z,.84,.31,Math.PI/2);
      box(0x8c7a5f,309.43,.018,z,.46,.026,.13);
    }else if(id==='latch'){
      box(0xb48a51,x,1.04,z,.52,.14,.14);
    }else if(id==='observe'){
      const post=box(chalkColor,x,.035,z+.25,1.85,.046,.09);
      post.rotation.y=.17;
    }else{
      const isPlan=id==='plans';
      box(wood,x,.49,z,isPlan?2.25:1.05,.98,isPlan?1.35:.65,true);
      const sheet=box(0xe0d6b8,x,1.007,z,isPlan?1.65:.69,.045,isPlan?.91:.39);
      sheet.rotation.y=-.14;
      if(isPlan)box(0x809895,x+.18,1.047,z-.08,1.4,.032,.73);
    }
  }
  interactables.push(...targets.map(([,item])=>item));
  for(const x of [334,337])for(const z of [575,597])box(0x526460,x,1,z,1.3,2,1.05,true);

  const ghost=new THREE.Group();
  ghost.position.set(307,0,SURVEY_Z);
  scene.add(ghost);
  box(0x283638,0,1.05,0,.62,1.59,.42,false,ghost);
  box(0xb0aa90,0,1.97,0,.42,.49,.31,false,ghost);
  box(0x596451,0,2.23,0,.64,.15,.52,false,ghost);
  for(const side of [-1,1]){
    box(0x827e6d,side*.38,1.38,0,.15,1,.18,false,ghost);
    box(0xd7b574,side*.1,2.01,.162,.065,.033,.03,false,ghost);
  }
  const rod=box(0xd2c6a6,.42,1.24,.17,.075,1.98,.085,false,ghost);
  rod.rotation.z=-.19;
  const shadow=box(0x384b47,307,.018,SURVEY_Z+.18,1.36,.024,1.56);
  const chalk:THREE.Mesh[]=[];
  for(let x=310;x<=337;x+=1.5){
    for(const side of [-1,1])chalk.push(box(chalkColor,x,.024,SURVEY_Z+side*.42,1.1,.025,.082));
  }
  let seconds=0;
  const sync=(state:HotelState|null,active:boolean)=>{
    const r=state?.renovation;
    const available=!!(state&&renovationAvailable(state));
    entrance(!!r?.note);shortcut(!!r?.shortcut);panel(!!r?.opened);
    for(const [id,item] of targets){
      const inStore=id==='copy'||id==='ledger'||id==='latch';
      item.enabled=active&&available&&(id==='note'||!!r?.note)&&(!inStore||!!r?.opened);
    }
    const shot=surveyPosition(seconds);
    const visible=!!r?.aligned&&!r.reported;
    ghost.visible=shadow.visible=visible&&shot.crossing;
    ghost.position.x=shadow.position.x=shot.x;
    for(const mark of chalk)mark.visible=visible&&(shot.warning||shot.crossing);
  };
  function tick(state:HotelState,dt:number,player:{x:number;z:number}):HotelEffect|null {
    if(!state.renovation.aligned||state.renovation.reported||player.x<309.4||player.x>340||player.z<572||player.z>601.9)return null;
    const last=surveyPosition(seconds);
    seconds=(seconds+dt)%SURVEY_PERIOD;
    const now=surveyPosition(seconds);
    if(now.crossing&&Math.hypot(now.x-player.x,SURVEY_Z-player.z)<1.28){
      seconds=0;
      return {ok:false,message:'Juru Ukur menyilang. Kembali ke ceruk. Denah dan hasil ukur masih di Tas.', caught:true,recovery:RENOVATION_CERUK,sanityPenalty:0};
    }
    if(!last.crossing&&now.crossing)return {ok:true,message:'',cue:'step',cuePosition:{x:309,y:.3,z:SURVEY_Z}};
    return null;
  }
  return {apparition:ghost,sync,tick,reset:()=>{seconds=0;}};
}
