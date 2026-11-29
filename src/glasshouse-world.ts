import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {gardenStations as sites,gardenPlan,stoneNames,channels,calls,type Stone,type GardenStation,type GardenState} from './glasshouse-case';
import type {Interactable} from './types';

const stones:Stone[]=['leaf','shell','sun'];
const ink=0x293f39,iron=0x426555,clay=0xa8664d,oak=0x93724e,paper=0xe7d7ac,water=0x7bd2cc,gold=0xc3a05d,moss=0x67926c;
type Trigger={kind:'stone';id:Stone}|{kind:'follow';id:typeof calls[number]};
export function buildGlasshouse(scene:THREE.Scene,use:(id:GardenStation)=>void){
  const root=new THREE.Group();root.name='Rumah Kaca Ningsih';root.visible=false;scene.add(root);
  const {box,part,sign,wallX,wallZ,finish,colliders}=createRoomScenery(root);
  const round=new THREE.SphereGeometry(1,10,7),potGeo=new THREE.CylinderGeometry(1,.76,1,12);
  const paints=new Map<number,THREE.MeshLambertMaterial>();
  function shape(parent:THREE.Group,geometry:THREE.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
    if(!paints.has(color))paints.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.2}));
    const mesh=new THREE.Mesh(geometry,paints.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  function group(name:string,x:number,z:number){
    const g=new THREE.Group();g.name=name;g.position.set(x,0,z);root.add(g);return g;
  }
  // Batch the leaves. Each plant has a stem, five leaves and a different lean.
  const leaves:{matrix:THREE.Matrix4;color:THREE.Color}[]=[];
  function plant(x:number,y:number,z:number,height:number){
    box(iron,x,y+height*.5,z,.065,height,.065);
    for(let i=0;i<5;i++){
      const angle=i*2.41+x,leaf=new THREE.Object3D();
      leaf.position.set(x+Math.cos(angle)*.16,y+height*(.32+i*.13),z+Math.sin(angle)*.16);
      leaf.rotation.set(.48,angle,.62);leaf.scale.set(height*.26,.07,height*.15);leaf.updateMatrix();
      leaves.push({matrix:leaf.matrix,color:new THREE.Color([0x528764,0x789451,0x458773,0x809b67][i%4])});
    }
  }
  function pot(x:number,z:number,h=.65){
    box(clay,x,h/2,z,.65,h,.65,true);plant(x,h,z,.82);
  }
  for(const [x1,x2,z1,z2,c] of [[-16.6,-9.6,-4,9.6,0x967759],[-23.6,-16.6,-.8,4.2,0x70938e],[-23.6,-16.6,4.2,9.6,0x94705a],[-30.6,-23.6,-.8,9.6,0x7a8765],[-37.6,-30.6,-.8,9.6,0x737c69]]){
    const x=(x1+x2)/2,z=(z1+z2)/2;
    box(c,x,-.07,z,x2-x1,.14,z2-z1);
    box(0x849c96,x,3.57,z,x2-x1,.11,z2-z1);
    for(let edge=z1+.2;edge<z2;edge+=1.8)box(iron,x,3.39,edge,x2-x1,.12,.09);
    box(iron,x,3.41,z,.09,.15,z2-z1);
  }
  wallZ(-4,-16.6,-9.6,iron);wallX(-16.6,-4,-.8,iron);wallZ(-.8,-37.6,-16.6,iron);wallZ(9.6,-37.6,-9.6,iron);
  wallZ(4.2,-23.6,-16.6,iron);wallX(-37.6,-.8,9.6,iron);
  for(const x of [-16.6,-23.6]){
    for(const [a,b] of [[-.8,.6],[2.8,5.6],[7.8,9.6]])wallX(x,a,b,iron);
    for(const z of [1.7,6.7])box(iron,x,3.06,z,.18,.68,2.2);
  }
  wallX(-30.6,-.8,6.3,iron);wallX(-30.6,8.5,9.6,iron);box(iron,-30.6,3.06,7.4,.18,.68,2.2);
  sign('RUMAH KACA','KEBUN MALAM NINGSIH',-9.4,2.96,-1.7,Math.PI/2,2.55);
  sign('KANTOR UTAMA','JALAN KEMBALI',-9.8,2.94,-1.7,-Math.PI/2);
  sign('RUMAH TADAH HUJAN','JALUR EMBUN',-16.43,3,1.7,Math.PI/2);
  sign('PETAK PERSEMAIAN','JALUR AKAR',-16.43,3,6.7,Math.PI/2);
  for(const z of [1.7,6.7])sign('PERGOLA AKAR','POT RETAK',-23.43,3,z,Math.PI/2);
  sign('HERBARIUM','TUNTUN ANAK POT',-30.43,2.98,7.4,Math.PI/2);
  sign('BUKU KEBUN','NINGSIH · SHIFT MALAM',-12.5,2.18,-3.88);
  box(oak,-12.5,.51,-2.99,1.8,1.02,.79,true);box(paper,-12.5,1.06,-2.9,.65,.05,.41);
  for(const z of [3.35,5.5,8.45])pot(-10.32,z);
  for(const x of [-15.75,-14.5])pot(x,8.91);
  // Counterweight and routing wheel. The lit pipe and the word both show the selected channel.
  for(const x of [-18.5,-20.7])box(iron,x,.53,.06,1.06,1.06,.63,true);
  const wheel=group('Roda pembagi hujan',-18.5,.16);
  shape(wheel,potGeo,gold,0,1.21,0,.31,.12,.31).rotation.x=Math.PI/2;
  const needle=part(wheel,ink,0,1.2,.085,.045,.42,.035);
  const channelLabels=channels.map(name=>sign(name.toUpperCase(),'PUTAR RODA',-18.5,2.15,-.64,0,1.8));
  sign('PINTU AIR','TARIK SETELAH RODA SESUAI',-20.7,2.15,-.64,0,1.8);
  part(root,gold,-20.7,1.22,.12,.09,.42,.13).rotation.z=.32;
  for(let i=0;i<3;i++)box([0x547a85,water,0x86aaa5][i],-21.9,.32+i*.17,-.43,2.64,.12,.12);
  box(iron,-22.3,.48,3.43,.88,.96,.63,true);
  const bottle=shape(root,potGeo,water,-22.3,1.18,3.43,.14,.42,.14);
  const flow=part(root,water,-22.29,1.65,3.43,.055,.54,.055);
  sign('CERAT EMBUN','AMBIL BOTOL',-22.3,2.22,4.08,Math.PI,1.65);
  const hanging=group('Tukang Kebun Terbalik',-21.54,1.03);
  part(hanging,oak,0,3.15,0,.06,.49,.07);
  for(const x of [-.14,.14])part(hanging,ink,x,2.78,0,.19,.51,.22);
  part(hanging,0x4f817c,0,2.31,0,.56,.66,.32);
  shape(hanging,round,paper,0,1.8,0,.22,.27,.20);
  shape(hanging,potGeo,clay,0,1.57,0,.37,.09,.34);
  for(const x of [-.08,.08])part(hanging,ink,x,1.82,.185,.052,.067,.035);
  const arm=part(hanging,moss,.38,2.2,.06,.17,.51,.16);
  // Inlaid stones are crossed with the ordinary movement controls, including the mobile stick.
  for(const id of stones){
    const {x,z}=sites[id];
    shape(root,potGeo,ink,x,.035,z,.69,.07,.69);
    const name=sign(stoneNames[id].toUpperCase(),'PIJAK',x,.084,z,0,.97);name.rotation.x=-Math.PI/2;
  }
  const marks=stones.map(id=>shape(root,potGeo,gold,sites[id].x,.078,sites[id].z+.46,.082,.058,.082));
  box(clay,-21.78,.45,8.98,1.26,.9,.61,true);const bulb=shape(root,round,0xa6c87a,-21.78,1.01,8.92,.23,.16,.21);
  sign('BAK AKAR','IKUTI TIGA JEJAK',-21.78,2.13,9.45,Math.PI);
  const weaver=group('Perangkai Akar',-19.15,4.66);
  shape(weaver,potGeo,oak,0,1.02,0,.34,1.65,.28);shape(weaver,round,0xb19770,0,1.99,0,.25,.31,.19);
  for(const side of [-1,1]){
    part(weaver,ink,side*.105,2.04,.16,.055,.10,.04);
    part(weaver,oak,side*.25,2.32,0,.10,.48,.11).rotation.z=-side*.56;
  }
  const twig=part(weaver,gold,.43,1.55,.08,.59,.1,.12);
  for(const x of [-18.1,-20.4])plant(x,.01,4.66,1.06);
  // A single gap through the trellis lines up with the middle calling stone.
  for(const [a,b] of [[-30.6,-28.72],[-26.48,-23.6]]){
    box(iron,(a+b)/2,.68,4.35,b-a,1.36,.24,true);
    for(let x=a+.24;x<b-.1;x+=.43)plant(x,1.36,4.35,.56);
  }
  const potStand=shape(root,potGeo,clay,sites.pot.x,.47,sites.pot.z,.46,.94,.46);
  colliders.push(new THREE.Box3().setFromObject(potStand));
  sign('POT RETAK','SATUKAN EMBUN DAN AKAR',-25.7,2.21,-.65);
  for(const [i,id] of calls.entries()){
    const {x,z}=sites[id];shape(root,potGeo,0xc2a373,x,.026,z,.63,.048,.63);
    const tile=sign(String(i+1),'TUNGGU DI SINI',x,.066,z,0,1);tile.rotation.x=-Math.PI/2;
  }
  const child=group('Anak Pot',sites.pot.x,.81);
  shape(child,potGeo,clay,0,.52,0,.35,.64,.31);shape(child,potGeo,gold,0,.81,0,.39,.12,.35);
  for(const x of [-.12,.12]){shape(child,round,ink,x,.65,.27,.057,.084,.037);shape(child,round,ink,x,.14,.09,.13,.1,.18);}
  const shoot=shape(child,round,moss,.06,1.03,0,.12,.26,.06);shoot.rotation.z=-.49;
  for(const x of [-36.35,-34.9,-33.5])pot(x,-.19,.48);
  box(oak,-33.65,.54,.39,1.48,1.08,.72,true);
  const plain=sign('PELAT 07','LUMUT MENUTUP NAMA',-33.65,1.49,.65,0,1.14);
  const named=sign('NINGSIH','PERAWAT KEBUN MALAM',-33.65,1.49,.66,0,1.14);
  box(clay,-35.95,.40,2.95,1.04,.8,1.06,true);box(oak,-35.2,.53,8.67,1.31,1.06,.67,true);
  sign('POHON INDUK','TANAM DI RUMAH KACA',-37.46,2.1,2.95,Math.PI/2);
  sign('BENIH UNTUK WARGA','KIRIM LEWAT KERANJANG',-35.2,2.2,9.44,Math.PI);
  const tree=group('Pohon Ningsih',-35.95,2.95);
  part(tree,oak,0,1.37,0,.13,1.15,.13);
  for(let i=0;i<4;i++)shape(tree,round,moss,Math.sin(i*2)*.22,1.88+i*.09,Math.cos(i*2)*.22,.32,.26,.37);
  const bag=shape(root,round,paper,-35.2,1.22,8.67,.29,.20,.21);
  const canopy=new THREE.InstancedMesh(round,new THREE.MeshLambertMaterial(),leaves.length);
  leaves.forEach((l,i)=>{canopy.setMatrixAt(i,l.matrix);canopy.setColorAt(i,l.color);});root.add(canopy);finish();
  const lamp=new THREE.PointLight(0xffe8ba,26,14,2);root.add(lamp);
  const targets=(Object.keys(sites) as GardenStation[]).map((id):Interactable=>{
    const s=sites[id];return {id:'garden71_'+id,label:s.label,shortLabel:s.verb,hint:'E / Interaksi',position:new THREE.Vector3(s.x,s.y,s.z),radius:1.75,enabled:false,onInteract:()=>use(id)};
  });
  let lastState:GardenState|undefined,entered:Stone|undefined,enabled=false,restoring=false;
  function update(active:boolean,dt:number,s:GardenState,seed:string,time:number,p:{x:number;z:number},sprint:boolean,uv:boolean,reduced:boolean):Trigger|null{
    const previousStone=s.lead?sites[calls[s.lead-1]]:{x:sites.pot.x,z:.81};
    if(lastState!==s){lastState=s;restoring=true;entered=undefined;child.position.set(previousStone.x,0,previousStone.z);}
    if(active!==enabled){enabled=active;targets.forEach(t=>t.enabled=active);}
    root.visible=active&&p.x<4&&p.x>-46&&p.z>-13&&p.z<17;
    if(!root.visible){entered=undefined;return null;}
    lamp.position.set(Math.max(-35,Math.min(-12,p.x)),2.94,Math.max(.6,Math.min(8,p.z)));
    needle.rotation.z=(s.valve-1)*-.8;channelLabels.forEach((m,i)=>m.visible=i===s.valve);
    bottle.visible=s.watered&&!s.dew;flow.visible=s.watered&&!s.dew;bulb.visible=s.trail&&!s.root;
    hanging.visible=s.journal&&!s.dew;hanging.rotation.z=s.watered?-.11:reduced?0:Math.sin(time*1.6)*.075;
    arm.rotation.z=s.watered?.92:-.52;weaver.visible=s.journal&&!s.root;
    const plan=gardenPlan(seed);
    twig.rotation.z=.2+.31*stones.indexOf(plan.stones[s.pad]);marks.forEach((m,i)=>m.visible=s.trail||plan.stones.slice(0,s.pad).includes(stones[i]));
    plain.visible=!uv&&!s.plate;named.visible=uv||s.plate;
    child.visible=s.planted;tree.visible=s.ending==='plant';bag.visible=s.ending==='send';
    if(!dt)return null;
    const pad=stones.find(id=>Math.hypot(p.x-sites[id].x,p.z-sites[id].z)<.57);
    if(restoring){
      if(s.pad>0&&pad===plan.stones[s.pad-1])entered=pad;
      restoring=false;
    }
    if(s.journal&&!s.trail&&pad&&pad!==entered){entered=pad;return {kind:'stone',id:pad};}
    entered=pad;
    if(!s.planted||s.escorted||sprint)return null;
    const id=calls[s.lead],next=sites[id],cp=child.position;
    // Only follow the path while the player accompanies this section of the trellis.
    if(Math.hypot(p.x-cp.x,p.z-cp.z)>3.75||Math.hypot(p.x-next.x,p.z-next.z)>1.05)return null;
    const dx=next.x-cp.x,dz=next.z-cp.z,dist=Math.hypot(dx,dz),step=Math.min(dt*1.55,dist);
    if(dist>.015){cp.x+=dx/dist*step;cp.z+=dz/dist*step;child.rotation.y=Math.atan2(dx,dz);}
    cp.y=reduced?0:Math.abs(Math.sin(time*6))*.065;
    if(dist<=.07){cp.set(next.x,0,next.z);return {kind:'follow',id};}
    return null;
  }
  const ghosts=[{actor:hanging,id:'kebun_terbalik71',y:1.85},{actor:weaver,id:'perangkai_akar71',y:1.92},{actor:child,id:'anak_pot71',y:.65}];
  const target=new THREE.Vector3();
  function photoSubject(camera:THREE.PerspectiveCamera,obstacles:THREE.Box3[]){
    if(!root.visible)return null;
    for(const {actor,id,y} of ghosts){
      if(actor.visible&&checkAnomalyPhotoFraming({camera,target:target.copy(actor.position).setY(y),colliders:obstacles,hasAnomaly:true,maxDistance:8,ndcMargin:.63}).captured)
        return {id,title:actor.name,category:'horror' as const};
    }
    return null;
  }
  return {colliders,interactables:targets,update,photoSubject};
}
