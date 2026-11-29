import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import * as THREE from 'three';
import { uniformStations, steamClear, type UniformStation } from './uniform-case';
import type { Interactable } from './types';

export function buildUniformWing(scene:THREE.Scene,use:(id:UniformStation)=>void) {
  const root=new THREE.Group();
  root.name='Depo Seragam';scene.add(root);
  const cloth=0x536d65,brass=0xbb975b,iron=0x324346,wood=0x795943,paper=0xe4d9b5,tiles=0x788c89;
  const {colliders,bounds,box,part,sign,wallX,wallZ,finish}=createRoomScenery(root);
  for(const [x,z,w,d,color] of [[-14.1,-13.8,9,9.6,0x726d59],[-23.3,-13.8,9.4,9.6,0x727a76],[-23.3,-5,9.4,8,0x766853]]){
    box(color,x,-.07,z,w,.14,d);box(iron,x,3.42,z,w,.12,d);
    box(paper,x,3.32,z,1.5,.08,.36);
  }
  wallZ(-18.6,-28,-9.6,tiles);wallZ(-9,-18.6,-9.6,cloth);
  wallZ(-9,-28,-26.7,tiles);wallZ(-9,-24.3,-18.6,tiles);wallZ(-1,-28,-18.6,wood);
  wallX(-28,-18.6,-1,tiles);wallX(-18.6,-9,-1,wood);
  for(const x of [-18.6,-9.6]){
    wallX(x,-18.6,x===-9.6?-14.7:-14.8,cloth);wallX(x,x===-9.6?-12.5:-12.4,-9,cloth);
  }
  // Depo: rail, hanging uniforms, and the empty peg facing the entrance.
  box(iron,-15.85,1.89,-17.7,3.55,.09,.09);
  for(const x of [-17.45,-14.27])box(iron,x,.95,-17.7,.09,1.9,.09,true);
  for(const x of [-17.03,-16.4,-15.75,-15.1,-14.62]){
    box(brass,x,1.77,-17.7,.05,.24,.07);box(cloth,x,1.39,-17.72,.48,.68,.27);
    box(0xafbba1,x,1.55,-17.54,.09,.31,.04);
  }
  box(wood,-11.2,1.38,-18.32,1.8,1.12,.18);box(paper,-11.2,1.32,-18.19,.51,.63,.05);
  sign('BON 04.17','DEPO SERAGAM',-11.2,2.26,-18.36);
  sign('REL BAJU','MERUNDUK DI BAWAH LENGAN',-16,2.4,-18.36);
  box(wood,-12.9,1.73,-9.22,1.04,.48,.1);box(brass,-12.9,1.69,-9.42,.13,.15,.38);
  sign('PASAK DIAH','PENGEMBALIAN',-12.9,2.35,-9.16,Math.PI);
  sign('RUANG SETRIKA','BAWA LABEL KAIN',-18.40,2.91,-13.6,Math.PI/2);
  sign('KELUAR','SAYAP BARAT',-9.76,2.9,-13.6,-Math.PI/2);

  // Machine guards form a continuous partition with a single 2.8 m steam crossing.
  const crossingX=-23.4;
  for(const [a,b] of [[-18.6,-15],[-12.2,-9]]){
    box(iron,crossingX,.65,(a+b)/2,.22,1.3,b-a,true);
    box(brass,crossingX,1.34,(a+b)/2,.29,.09,b-a);
  }
  const gateBox=bounds(crossingX,.74,-13.6,.24,1.48,2.8),gateCollider=gateBox.clone();colliders.push(gateCollider);
  const gate=part(root,brass,crossingX,1,-13.6,.16,.18,2.8);
  for(const z of [-15.05,-12.15])box(iron,crossingX,1.53,z,.24,3.06,.22,true);
  for(const x of [-24.14,-22.66])box(paper,x,.017,-13.6,.10,.03,2.8);
  const jets=[-14.65,-14,-13.35,-12.65].map(z=>{
    box(iron,crossingX,.11,z,.34,.2,.28);
    return part(root,0xc1cbc2,crossingX,1.07,z,.09,1.82,.12);
  });
  const stop=sign('TUNGGU','UAP NAIK',crossingX+.15,2.52,-13.6,Math.PI/2);
  const pass=sign('LEWAT','UAP SURUT',crossingX+.16,2.52,-13.6,Math.PI/2);
  const stopBack=sign('TUNGGU','UAP NAIK',crossingX-.15,2.52,-13.6,-Math.PI/2);
  const passBack=sign('LEWAT','UAP SURUT',crossingX-.16,2.52,-13.6,-Math.PI/2);
  box(iron,-20.6,.65,-17.77,1.24,1.3,.74,true);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.28,.065,6,14),new THREE.MeshLambertMaterial({color:brass}));
  wheel.position.set(-20.6,1.29,-17.34);root.add(wheel);
  sign('KATUP BALIK','PUTAR UNTUK MEMBUANG UAP',-20.65,2.15,-18.36);
  box(iron,-26.55,.54,-17.23,1.86,1.08,.8,true);box(paper,-26.55,1.1,-17.12,.55,.04,.43);
  sign('CAP KAIN','GUNAKAN SAAT LENGAN NAIK',-26.53,2.49,-18.37);
  sign('LOKET','BARANG TEMUAN',-25.5,2.88,-9.18,Math.PI);
  // Claim room: numbered rails, carbon tray and three readable hook symbols.
  box(wood,-27.35,.56,-4.9,.82,1.12,2.46,true);
  box(iron,-26.82,1.14,-4.9,.6,.08,.66);
  const carbon=part(root,paper,-26.7,1.2,-4.9,.36,.035,.5);
  sign('BAKI KARBON','PADAMKAN SENTER',-27.82,2.37,-4.9,Math.PI/2);
  for(const [id,glyph] of [['moon','☾'],['star','☆'],['sun','☼']] as const){
    const s=uniformStations[id];box(brass,s.x,1.91,-1.38,.12,.15,.42);
    box(cloth,s.x,1.31,-1.51,.75,1.04,.32);box(paper,s.x,1.5,-1.72,.18,.27,.04);
    sign(glyph+'  '+s.label.split(' ')[1].toUpperCase(),'CANTOLAN',s.x,2.41,-1.23,Math.PI,1.95);
  }
  sign('RUANG SETRIKA','KEMBALI KE DEPO',-25.5,2.87,-8.85);
  finish();

  const lamp=new THREE.PointLight(0xffdeb0,22,15,2);
  root.add(lamp);
  function figure(name:string,x:number,z:number,yaw:number){
    const g=new THREE.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=yaw;root.add(g);return g;
  }
  const kelim=figure('Ibu Kelim',-15.52,-17.10,0);
  part(kelim,0x384c47,0,.72,0,.66,1.44,.39);part(kelim,0xcabca0,0,1.65,0,.32,.42,.3);
  part(kelim,iron,0,1.9,.02,.47,.2,.37);part(kelim,paper,0,.96,.21,.33,.74,.06);
  for(const x of [-.096,.096])part(kelim,iron,x,1.69,.16,.065,.045,.025);
  part(kelim,0x303732,-.18,1.5,.07,.105,.48,.27);part(kelim,0x303732,.19,1.56,.07,.085,.4,.27);
  part(kelim,0xab8462,0,.91,.25,.38,.045,.05);
  const seamArm=part(kelim,0xa6b4a2,-.36,1.15,.26,.88,.14,.18);
  const presser=figure('Si Penyetrika',-26.43,-17.91,0);
  part(presser,0x34373a,0,.95,0,.65,1.9,.37);part(presser,0xab9c82,0,2.04,0,.34,.39,.32);
  part(presser,iron,0,2.24,0,.61,.16,.44);part(presser,0xa27952,0,1.1,.2,.45,.85,.07);
  part(presser,iron,0,2.06,.17,.3,.075,.02);part(presser,brass,.03,1.13,.24,.06,.64,.04);
  const ironArm=part(presser,0xd2bf9e,0,1.54,.44,.2,.24,.84);
  const shoe=part(presser,iron,0,1.35,.76,.42,.24,.52);
  const clerk=figure('Penjaga Nomor',-27.56,-4.9,Math.PI/2);
  part(clerk,0x435568,0,.92,0,.64,1.76,.33);part(clerk,paper,0,1.94,0,.42,.52,.32);
  for(const x of [-.1,.1])part(clerk,iron,x,2,.173,.045,.065,.02);
  part(clerk,iron,0,2.23,0,.57,.12,.44);part(clerk,brass,.17,1.53,.18,.14,.12,.02);
  const hand=part(clerk,0xc9bda3,0,1.25,.63,.31,.13,.84);
  const finalCoat=part(root,0x728791,-12.9,1.25,-9.47,.73,.94,.28);
  const targets=(Object.keys(uniformStations) as UniformStation[]).map((id):Interactable=>{
    const s=uniformStations[id];return {id:'uniform69_'+id,label:s.label,shortLabel:s.verb,hint:'E / Interaksi',position:new THREE.Vector3(s.x,s.y,s.z),radius:1.75,enabled:false,onInteract:()=>use(id)};
  });
  let enabled:boolean|undefined;
  function update(active:boolean,step:number,elapsed:number,player:{x:number;z:number},crouching:boolean,light:boolean,restoring=false) {
    if(active!==enabled){enabled=active;for(const t of targets)t.enabled=active;}
    root.visible=active&&player.x<1&&player.x>-40&&player.z<9&&player.z>-30;
    if(!root.visible)return;
    lamp.position.set(player.x<-18.6?-23.6:-14.3,2.99,player.z>-9?-4.8:-14.4);
    const working=step===3, lifted=step>=4||(working&&steamClear(elapsed));
    const crossing=Math.abs(player.x-crossingX)<.55&&Math.abs(player.z+13.6)<1.78;
    const clear=lifted||(crossing&&(gateCollider.isEmpty()||restoring&&step>=3));
    if(clear)gateCollider.makeEmpty();else gateCollider.copy(gateBox);
    gate.position.y=clear?2.92:1;pass.visible=passBack.visible=clear;stop.visible=stopBack.visible=!clear;
    jets.forEach(mesh=>mesh.visible=!clear);
    presser.visible=step>=2&&step<=4;ironArm.position.y=lifted?1.93:1.57;shoe.position.y=lifted?1.76:1.32;
    kelim.visible=step<7;seamArm.rotation.z=crouching?-.95:.12;seamArm.position.y=crouching?1.65:1.04;
    clerk.visible=step>=4&&step<7;clerk.rotation.y=light?Math.PI/2:Math.PI*.86;hand.visible=light&&step===4;
    carbon.visible=step===4;finalCoat.visible=step===7;wheel.rotation.z=step>=3?Math.PI/3:0;

  }
  const spirits=[{actor:kelim,id:'ibu_kelim69'},{actor:presser,id:'penyetrika69'},{actor:clerk,id:'penjaga_nomor69'}];
  function photoSubject(camera:THREE.PerspectiveCamera,obstacles:THREE.Box3[]){
    if(!root.visible)return null;
    for(const {actor,id} of spirits){
      if(!actor.visible)continue;
      const target=actor.position.clone().setY(1.7);
      if(checkAnomalyPhotoFraming({camera,target,colliders:obstacles,hasAnomaly:true,maxDistance:8,ndcMargin:.63}).captured)
        return {id,title:actor.name,category:'horror' as const};
    }
    return null;
  }
  return {colliders,interactables:targets,update,photoSubject};
}
