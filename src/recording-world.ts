import * as THREE from 'three';
import type { HotelEffect, HotelState } from './hotel-case';
import type { Interactable } from './types';
import {
  GUARD_X,MONITOR_PERIOD,RECORDING_AREA,RECORDING_DOOR,RECORDING_SAFE,RECORDING_SHORTCUT,
  monitorPhase,recordingAvailable,recordingStations,type RecordingCommand,type RecordingStation,
} from './recording-case';

interface Tools {
  scene:THREE.Scene; colliders:THREE.Box3[]; interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
  action:(command:RecordingCommand)=>void;
}

export function buildRecording({scene,colliders,interactables,box,label,action}:Tools) {
  const paint=0x546873, metal=0x353f49, wood=0x664f3d;
  const wallX=(x:number,a:number,b:number)=>box(paint,x,1.7,(a+b)/2,.18,3.4,b-a,true);
  const wallZ=(z:number,a:number,b:number)=>box(paint,(a+b)/2,1.7,z,b-a,3.4,.18,true);
  const {minX,maxX,minZ,maxZ}=RECORDING_AREA;
  box(0x768282,(minX+maxX)/2,-.12,(minZ+maxZ)/2,maxX-minX,.24,maxZ-minZ);
  wallX(minX,minZ,maxZ);wallX(maxX,minZ,555.1);wallX(maxX,558.9,maxZ);wallZ(minZ,minX,maxX);
  wallX(GUARD_X,minZ,557.4);wallX(GUARD_X,563.25,maxZ);
  wallZ(563.25,318.6,GUARD_X);
  wallZ(563.25,327.2,maxX);

  function gate(x:number,z:number,width:number){
    const door=box(metal,x,1.6,z,width,3.2,.18);
    const block=new THREE.Box3();colliders.push(block);
    const low=new THREE.Vector3(x-width/2,0,z-.09),high=new THREE.Vector3(x+width/2,3.2,z+.09);
    return (open:boolean)=>{door.visible=!open;if(open)block.makeEmpty();else block.set(low,high);};
  }
  const entrance=gate(RECORDING_DOOR.x,RECORDING_DOOR.z,2.8);
  const shortcut=gate(RECORDING_SHORTCUT.x,RECORDING_SHORTCUT.z,3.2);
  label(['POS REKAMAN','Daftar kamera S-4'],306.4,2.64,572.12,2.6,.64);
  label(['RUANG SIMPAN S-4','Jalur kembali'],306.4,2.59,571.88,2.6,.64,Math.PI);
  label(['BILIK MONITOR','Rekaman 10.08'],310.5,2.65,567,3.2,.64);
  label(['LORONG KABEL','Amati pantauan sebelum melintas'],318.1,2.72,563.37,4.2,.68);
  label(['MEJA PENGALIHAN','Slip pengiriman'],332.7,2.59,558.9,3.6,.62);
  label(['PINTAS SAYAP RENOVASI','Gerendel di sisi Pos Rekaman'],333,2.6,571.88,3.1,.63,Math.PI);
  label(['PINTU POS REKAMAN','Pintas dibuka dari sisi meja'],333,2.59,572.12,3.1,.63);
  for(const x of [317.1,318.9,320.7,322.5,324.3,326.1,327.9]){
    box(0x9e8860,x,.018,561.3,1.24,.025,.12);
    box(metal,x,3.12,561.3,1.65,.17,.23);
  }
  for(const x of [325,329,335])box(metal,x,1.05,551.2,2.4,2.1,.84,true);

  const targets:Array<[RecordingStation,Interactable]>=[];
  for(const [id,station] of Object.entries(recordingStations) as Array<[RecordingStation,typeof recordingStations[RecordingStation]]>){
    const {x,z}=station;
    targets.push([id,{id:'recording_'+id,label:station.title,shortLabel:station.title,
      hint:'Pos Rekaman · E / Interaksi',position:new THREE.Vector3(x,1.2,z),radius:1.95,enabled:false,
      onInteract:()=>action({kind:'recording',action:id}),
    }]);
    if(id==='latch'){box(0xbb995d,x,1.03,z,.48,.14,.14);continue;}
    const deck=id==='deck'||id==='monitor';
    box(deck?metal:wood,x,.48,z,deck?1.65:1.25,.96,.63,true);
    if(id==='deck'){
      for(const side of [-1,1]){
        box(paint,x+side*.38,1.2,z,.58,.42,.18);
        box(0x202c2a,x+side*.38,1.2,z+.1,.48,.3,.03);
      }
    }else if(id!=='monitor'){
      for(let i=-1;i<=1;i++)box(0xe2d6ad,x+i*.29,1.01,z,.23,.035,.46);
    }
  }
  interactables.push(...targets.map(([,item])=>item));

  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=272;
  const screen=canvas.getContext('2d')!;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(2.65,1.4),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  display.position.set(314.7,1.84,563.5);scene.add(display);
  box(metal,314.7,1.84,563.4,2.83,1.58,.16);

  const ghost=new THREE.Group();
  ghost.position.set(GUARD_X,0,564);scene.add(ghost);
  box(0x263139,0,1.09,0,.66,1.72,.37,false,ghost);
  box(0x989d91,0,2.04,0,.46,.52,.42,false,ghost);
  box(0x374b55,0,2.34,0,.65,.12,.55,false,ghost);
  for(const side of [-1,1]){
    box(0x748d89,side*.44,1.2,0,.17,.97,.15,false,ghost);
    box(0xd7d18a,side*.12,2.07,-.218,.087,.045,.027,false,ghost);
  }
  const shadow=box(0x303b38,GUARD_X,.015,564,1.06,.025,1.34);
  const warningBar=box(0xbb8852,322,.035,561.32,.23,.04,3.35);
  let elapsed=0,lastDraw='';
  const drawMonitor=(enabled:boolean,shot:ReturnType<typeof monitorPhase>)=>{
    const status=!enabled?'AKTIFKAN DARI BILIK':shot.warning?'SOSOK DI LAYAR · TUNGGU':shot.crossing?'PENJAGA SEDANG MELINTAS':'LORONG KOSONG';
    const y=shot.warning?Math.round(165+(shot.forecastZ-559)*10):0;
    if(lastDraw===status+y)return;
    lastDraw=status+y;
    screen.fillStyle='#172d31';screen.fillRect(0,0,512,272);
    screen.strokeStyle='#748e8e';screen.lineWidth=4;screen.strokeRect(12,12,488,248);
    screen.fillStyle='#cce3dd';screen.font='bold 28px monospace';screen.fillText('PANTAUAN LORONG',28,49);
    screen.strokeStyle='#799c95';screen.strokeRect(145,75,228,132);
    screen.beginPath();screen.moveTo(255,76);screen.lineTo(255,207);screen.stroke();
    if(shot.warning&&enabled){
      screen.fillStyle='#e9ca87';screen.fillRect(239,y-17,28,33);screen.fillRect(246,y-31,14,13);
    }
    screen.fillStyle=shot.warning||shot.crossing?'#f3d691':'#b9dbce';screen.font='bold 20px monospace';
    screen.fillText(status,27,239);texture.needsUpdate=true;
  };

  const sync=(state:HotelState|null,active:boolean)=>{
    const r=state?.recording;
    entrance(!!r?.listed);shortcut(!!r?.shortcut);
    for(const [id,item] of targets)item.enabled=!!state&&active&&recordingAvailable(state)&&(id==='manifest'||!!r?.listed);
    const enabled=!!r?.monitored&&!r.reported;
    const shot=monitorPhase(enabled?elapsed:0);
    ghost.visible=shadow.visible=enabled&&shot.crossing;
    ghost.position.z=shadow.position.z=shot.z;
    warningBar.visible=enabled&&(shot.warning||shot.crossing);
    if(active)drawMonitor(enabled,shot);
  };
  function tick(s:HotelState,dt:number,p:{x:number;z:number}):HotelEffect|null {
    if(!s.recording.monitored||s.recording.reported||p.x<minX||p.x>maxX||p.z<minZ||p.z>maxZ)return null;
    elapsed=(elapsed+dt)%MONITOR_PERIOD;
    const shot=monitorPhase(elapsed);
    if(shot.crossing&&Math.hypot(p.x-GUARD_X,p.z-shot.z)<1.21){
      elapsed=0;
      return {ok:false,message:'Penjaga Monitor melintas. Kamu kembali ke bilik. Bukti tetap tersimpan.',caught:true,recovery:RECORDING_SAFE,sanityPenalty:0};
    }
    return null;
  }
  return {apparition:ghost,sync,tick,reset:()=>{elapsed=0;}};
}
