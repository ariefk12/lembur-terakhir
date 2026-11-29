import * as THREE from 'three';
import {cinemaPattern,cinemaStations,type CinemaStation,type CinemaState,type Cue} from './cinema-case';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {createRoomScenery} from './room-scenery';
import type {Interactable} from './types';

export function buildCinema(scene:THREE.Scene,use:(id:CinemaStation)=>void,play:(cue:Cue)=>void){
  const root=new THREE.Group();root.name='Bioskop Pegawai';scene.add(root);
  const {colliders,bounds,box,part,sign,wallX,wallZ,finish}=createRoomScenery(root);
  const velvet=0x643242,brass=0xb89a60,wood=0x765245,ink=0x2d3539,ivory=0xe9d8b2,teal=0x426369;
  const diskGeometry=new THREE.CylinderGeometry(1,1,1,20);
  const paints=new Map<number,THREE.MeshLambertMaterial>();
  function disk(parent:THREE.Group,color:number,x:number,y:number,z:number,r:number,h:number,front=false){
    if(!paints.has(color))paints.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.21}));
    const m=new THREE.Mesh(diskGeometry,paints.get(color));m.scale.set(r,h,r);
    m.position.set(x,y,z);if(front)m.rotation.x=Math.PI/2;parent.add(m);return m;
  }
  function figure(name:string,x:number,z:number){
    const g=new THREE.Group();g.name=name;g.position.set(x,0,z);root.add(g);return g;
  }
  for(const [left,right,color] of [[-16.4,-9.6,0x855348],[-23,-16.4,0x704f56],[-29.4,-23,0x596d68],[-36,-29.4,0x5e5856]]){
    const x=(left+right)/2,w=right-left;
    box(color,x,-.07,26.6,w,.14,6);box(ink,x,3.47,26.6,w,.12,6);
    box(ivory,x,3.35,26.6,1.35,.06,.25);
    for(const z of [25.44,27.76])box(brass,x,.014,z,w,.023,.045);
  }
  wallZ(23.73,-36,-9.6,velvet);wallZ(29.48,-36,-20.8,wood);wallZ(29.48,-18.4,-9.6,wood);
  wallX(-35.91,23.6,29.6,ink);
  for(const [x,color] of [[-16.4,velvet],[-23,teal],[-29.4,ink]]){
    wallX(x,23.6,25.4,color);wallX(x,27.8,29.6,color);
    box(color,x,3.02,26.6,.18,.67,2.4);
  }
  sign('BIOSKOP PEGAWAI','PEMUTARAN PUKUL 00.07',-9.46,2.98,26.6,Math.PI/2,2.7);
  sign('KE ATRIUM','KELUAR FOYER',-9.76,2.95,26.6,-Math.PI/2);
  sign('GALERI BAYANGAN','GAMBAR DAN EFEK SUARA',-16.22,2.98,26.6,Math.PI/2);
  sign('BILIK EFEK SUARA','PITA LATIHAN',-22.82,2.98,26.6,Math.PI/2);
  sign('RUANG PROYEKSI','BAWA GAMBAR DAN SUARA',-29.22,2.98,26.6,Math.PI/2);
  sign('KELUAR KE PARKIR','SESUDAH PEMUTARAN',-19.6,2.97,29.43,Math.PI);
  // Foyer ticket grille and folded cinema seats.
  box(wood,-12.25,.55,24.43,2,1.1,.82,true);box(brass,-12.25,1.13,24.45,2.14,.10,.86);
  for(const x of [-13.12,-12.87,-12.62,-11.88,-11.63,-11.38])box(brass,x,1.62,24.24,.033,.9,.035);
  const ticket=part(root,ivory,-12.25,1.21,24.62,.42,.035,.21);
  sign('KARCIS 07','LOKET WENING',-12.25,2.34,23.87);
  for(const x of [-11.1,-12.27,-13.44,-14.61]){
    box(velvet,x,.53,28.87,.87,.19,.75,true);box(velvet,x,.89,29.12,.87,.56,.16);
    box(ink,x,.25,28.87,.15,.5,.51);
  }
  // Gallery screen, pin lights and the floor mark from which both eyes align.
  box(ink,-19.6,1.61,23.92,3.04,2.35,.16);box(0xb9baa5,-19.6,1.61,24.03,2.86,2.15,.07);
  for(const x of [-21.22,-17.98])box(velvet,x,1.6,24.13,.28,2.58,.32);
  disk(root,brass,-19.6,.026,27.1,.77,.035);disk(root,ink,-19.6,.05,27.1,.69,.02);
  box(ivory,-19.6,.067,26.75,.065,.018,.35);
  const lamps=[-.38,0,.38].map(offset=>disk(root,0xffcf6a,-19.6+offset,2.92,24.11,.09,.07,true));
  sign('TANDA KAMERA','TATAP PEMERAN DARI LINGKARAN',-17.6,2.22,23.86,0,1.64);
  box(wood,-21.55,.49,24.6,1.14,.98,.74,true);box(ink,-21.55,1.01,24.69,.94,.12,.64);
  const film=part(root,ivory,-21.55,1.1,24.7,.48,.032,.39);
  const actor=figure('Pemeran Mundur',-19.6,24.44);
  part(actor,ink,0,1.13,0,.53,.74,.19);disk(actor,0xd5c3a3,0,1.78,0,.204,.4);
  disk(actor,ink,0,1.99,0,.32,.06);disk(actor,ink,0,2.09,0,.21,.16);
  for(const x of [-.082,.082])part(actor,ink,x,1.81,.19,.058,.095,.036);
  part(actor,ink,0,1.66,.19,.12,.022,.028);
  part(actor,ivory,0,1.38,.114,.23,.16,.036);
  const legs=[-.15,.15].map(x=>part(actor,ink,x,.48,0,.15,.82,.14));
  const arms=[-.34,.34].map(x=>part(actor,ink,x,1.23,0,.15,.67,.16));
  // Real instruments flank a quieter curtain puppet.
  const props=['deck','steps','bell','keys'] as const;
  const labels={deck:'PITA PANDUAN',steps:'SEPATU',bell:'BEL',keys:'TUTS'};
  for(const id of props){
    const {x,z}=cinemaStations[id],north=z<26;
    box(wood,x,.47,z,1.12,.94,.66,true);
    sign(labels[id],id==='deck'?'PUTAR DAN DENGARKAN':'REKAM BUNYI',x,2.17,north?23.88:29.34,north?0:Math.PI,1.76);
    if(id==='deck')for(const dx of [-.25,.25])disk(root,brass,x+dx,1.03,z,.19,.09);
    if(id==='steps')for(const dx of [-.22,.22])box(ink,x+dx,1.08,z,.21,.19,.49);
    if(id==='bell'){disk(root,brass,x,1.08,z,.24,.19);disk(root,ivory,x,1.22,z,.075,.12);}
    if(id==='keys'){box(ink,x,1.05,z,.78,.2,.47);for(let j=0;j<6;j++)box(ivory,x-.3+j*.12,1.17,z+.1,.08,.04,.12);}
  }
  for(let i=0;i<9;i++)box(i%2?velvet:0x784959,-26.18+i*.16,1.6,24.01,.17,2.56,.22);
  const mimic=figure('Si Peniru',-25.55,24.32);
  part(mimic,teal,0,1.12,0,.51,1.34,.3);disk(mimic,ivory,0,1.98,0,.24,.45);
  for(const x of [-.1,.1])part(mimic,ink,x,2.01,.216,.06,.09,.045);
  const hands=[-.54,-.34,.34,.54].map(x=>part(mimic,ivory,x,1.38,0,.09,.61,.12));
  // The continuous guard leaves one real crossing through film ribbons.
  for(const [a,b] of [[23.6,25.54],[27.66,29.6]]){
    box(ink,-32.24,.72,(a+b)/2,.22,1.44,b-a,true);box(brass,-32.24,1.45,(a+b)/2,.26,.08,b-a);
  }
  const closed=bounds(-32.24,1,26.6,.26,2,2.12),gate=closed.clone();colliders.push(gate);
  const ribbons=[-.65,0,.65].map(off=>part(root,brass,-32.24,1+off,26.6,.09,.11,2.16));
  const cart=figure('Troli peneduh',-31.48,26.6);
  part(cart,teal,0,.89,0,.28,1.38,.93);part(cart,brass,.22,1.23,0,.3,.09,.8);
  for(const z of [-.33,.33])disk(cart,ink,0,.19,z,.15,.12,true);
  const operator=figure('Juru Putar',-33.9,24.29);
  part(operator,ink,0,1.1,0,.55,1.82,.33);disk(operator,brass,0,2.13,0,.29,.26,true);
  disk(operator,ink,0,2.13,.15,.18,.04,true);
  const lever=part(operator,ivory,.46,1.57,.16,.78,.12,.16);
  box(wood,-34.74,.56,24.63,1.18,1.12,.66,true);box(teal,-34.74,1.31,24.63,.8,.41,.43);
  for(const x of [-35,-34.48])disk(root,brass,x,1.72,24.64,.24,.12,true);
  sign('POROS','GAMBAR + PITA',-34.75,2.48,23.89,0,1.74);
  for(const id of ['screen','family'] as const){
    const {x,z}=cinemaStations[id];box(wood,x,.54,z,.86,1.08,.55,true);
    if(id==='screen')box(brass,x,1.26,z,.09,.36,.12);else box(teal,x,1.15,z,.63,.16,.43);
    sign(id==='screen'?'PUTAR DI LAYAR':'UNTUK KELUARGA',id==='screen'?'PEGAWAI':'TITIPKAN FILM',x,2.03,29.34,Math.PI,1.65);
  }
  // A returned reel stays in the family box. A public screening leaves Wening on the wall.
  const frame=figure('Layar pemutaran terakhir',-35.72,26.53);frame.rotation.y=Math.PI/2;
  part(frame,ink,0,1.88,0,2.28,1.55,.1);
  const still=new THREE.Group();frame.add(still);
  part(still,0xe3cb99,0,1.88,.09,2.15,1.43,.035);
  part(still,teal,0,1.6,.13,.42,.63,.025);disk(still,wood,0,2.09,.14,.17,.035,true);
  part(still,ink,0,2.25,.14,.49,.07,.037);
  part(still,teal,.31,1.9,.14,.12,.53,.04).rotation.z=-.55;
  const familyCan=disk(root,brass,-32.8,1.29,28.75,.24,.09);
  finish();
  const lamp=new THREE.PointLight(0xffdab0,26,12,2);root.add(lamp);
  const targets=(Object.keys(cinemaStations) as CinemaStation[]).map((id):Interactable=>{
    const p=cinemaStations[id];return {id:'cinema70_'+id,label:p.label,shortLabel:p.verb,hint:'E / Interaksi',
      position:new THREE.Vector3(p.x,p.y,p.z),radius:1.75,enabled:false,onInteract:()=>use(id)};
  });
  const direction=new THREE.Vector3(),target=new THREE.Vector3();
  let previous:CinemaState|undefined,hold=0,playTime=-1,beat=-1,enabled=false;
  function playGuide(){playTime=0;beat=-1;}
  function syncGate(s:CinemaState){
    if(s.cart)gate.makeEmpty();else gate.copy(closed);
    cart.position.z=s.cart?24.72:26.6;
    ribbons.forEach((mesh,i)=>{mesh.position.y=s.cart?2.9+i*.07:.48+i*.56;});
  }
  function update(active:boolean,dt:number,s:CinemaState,seed:string,elapsed:number,camera:THREE.PerspectiveCamera,reduced:boolean){
    const p=camera.position;
    if(s!==previous){previous=s;hold=0;playTime=-1;beat=-1;}
    if(enabled!==active){enabled=active;targets.forEach(t=>t.enabled=active);}
    root.visible=active&&p.x<14&&p.x>-43&&p.z>15&&p.z<38;
    if(!root.visible){hold=0;playTime=-1;return false;}
    lamp.position.set(Math.max(-34,Math.min(-12,p.x)),2.95,26.5);
    still.visible=s.ending==='screen';familyCan.visible=s.ending==='family';
    syncGate(s);ticket.visible=!s.ticket;film.visible=!s.negative;
    actor.visible=s.ticket&&!s.negative;mimic.visible=s.ticket&&!s.sound;operator.visible=s.negative&&s.sound&&!s.ending;
    const stride=s.framed||reduced?0:Math.sin(elapsed*2.2);
    actor.position.x=-19.6+stride*.47;
    legs.forEach((mesh,i)=>mesh.rotation.z=stride*.32*(i?1:-1));arms.forEach((mesh,i)=>mesh.rotation.z=-stride*.25*(i?1:-1));
    lever.rotation.z=s.cart?.72:-.19;
    if(playTime>=0){
      if(p.x<-23&&p.x>-29.4&&p.z>23.6&&p.z<29.6){
        playTime+=dt;const n=Math.floor(playTime/.8);
        if(dt&&n!==beat){beat=n;if(n<3)play(cinemaPattern(seed)[n]);}
        if(n>=4)playTime=-1;
      }else playTime=-1;
    }
    hands.forEach((m,i)=>{m.rotation.z=(i<2?-1:1)*(playTime>=0&&beat===i?1.28:.35);});
    if(dt>0){
      target.set(actor.position.x,1.65,actor.position.z).sub(p).normalize();
      const aligned=!s.framed&&s.ticket&&Math.hypot(p.x+19.6,p.z-27.1)<.93&&camera.getWorldDirection(direction).dot(target)>.90;
      hold=aligned?hold+dt:0;
    }
    lamps.forEach((m,i)=>m.visible=s.framed||hold>=(i+1)*.49);
    return dt>0&&!s.framed&&hold>=1.48;
  }
  const ghosts=[{actor,id:'pemeran_mundur70'},{actor:mimic,id:'si_peniru70'},{actor:operator,id:'juru_putar70'}];
  function photoSubject(camera:THREE.PerspectiveCamera,obstacles:THREE.Box3[]){
    if(!root.visible)return null;
    for(const g of ghosts){
      if(g.actor.visible&&checkAnomalyPhotoFraming({camera,target:target.copy(g.actor.position).setY(1.72),colliders:obstacles,hasAnomaly:true,maxDistance:8,ndcMargin:.63}).captured)
        return {id:g.id,title:g.actor.name,category:'horror' as const};
    }
    return null;
  }
  return {colliders,interactables:targets,update,syncGate,photoSubject,playGuide};
}
