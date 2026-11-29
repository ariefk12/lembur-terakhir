import * as THREE from 'three';
import {ROOM_DOORS,ROOM_FOOTPRINTS} from './rooms';
import type {Interactable} from './types';
import {AULA_LEVER,AULA_LATCH,AULA_SET,AULA_FLOOR_HEIGHT,AULA_RAMP,aulaGroundHeightAt} from './aula-config';

interface AulaLayoutState {stageRotation:number;}

/** Static architecture and a rotating set whose colliders follow its saved orientation. */
export function buildAulaLayout(root:THREE.Object3D,onAction:(id:'rotate_stage25'|'aula_latch25')=>void) {
  const group=new THREE.Group();group.name='aula_layout25';root.add(group);
  const colliders:THREE.Box3[]=[],interactables:Interactable[]=[];
  const geometry=new THREE.BoxGeometry(1,1,1);
  const materials=new Map<number,THREE.MeshStandardMaterial>();
  function material(color:number) {
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.84}));
    return materials.get(color)!;
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false,parent:THREE.Object3D=group) {
    const mesh=new THREE.Mesh(geometry,material(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true;parent.add(mesh);
    if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));
    return mesh;
  }
  function sign(lines:string[],x:number,y:number,z:number,width=3,height=.8,yaw=0) {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;
    const c=canvas.getContext('2d')!;c.fillStyle='#252b28';c.fillRect(0,0,1024,320);c.strokeStyle='#c6ae72';c.lineWidth=9;c.strokeRect(10,10,1004,300);c.textAlign='center';
    lines.forEach((line,index)=>{c.fillStyle=index?'#d3d8bd':'#f3df9a';c.font=`${index?'':'bold '}47px monospace`;c.fillText(line,512,90+index*92,970);});
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);return mesh;
  }
  function wall(axis:'x'|'z',fixed:number,min:number,max:number,height=3.8) {
    const cross=axis==='x'?'z':'x';
    const doors=ROOM_DOORS.filter(door=>door.axis===axis&&Math.abs(door.position[axis]-fixed)<.01&&door.position[cross]>min&&door.position[cross]<max).sort((a,b)=>a.position[cross]-b.position[cross]);
    const segment=(start:number,end:number)=>{
      if(end-start<.01)return;
      if(axis==='x')box(0x605c54,fixed,height/2,(start+end)/2,.18,height,end-start,true);
      else box(0x605c54,(start+end)/2,height/2,fixed,end-start,height,.18,true);
    };
    let cursor=min;
    for(const door of doors){const center=door.position[cross];segment(cursor,center-door.width/2);cursor=center+door.width/2;}
    segment(cursor,max);
  }
  for(const id of ['aula_lobby25','aula25','aula_stage25','aula_back25','aula_booth25'] as const) {
    for(const b of ROOM_FOOTPRINTS[id]) {
      const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
      box(id==='aula_stage25'?0x594b3c:id==='aula25'?0x4b3f43:0x676652,x,-.07,z,w,.14,d);
      box(0x292d2a,x,4.1,z,w,.12,d);
    }
  }
  wall('x',-50,29.6,47);
  wall('z',29.6,-50,-21.6);
  // Existing campus owns the east park wall. Existing printworks owns the south gallery wall.
  wall('x',-21.6,43,47);
  wall('z',43,-27,-21.6);
  wall('x',-27,43,47);
  wall('z',43,-50,-27);
  // A broad proscenium and the existing registered door share the same opening.
  wall('x',-40,29.6,43);
  // Lobby west wall has a real observation window and a separate audience doorway.
  box(0x746a56,-27,.45,34,.18,.9,8.8,true);
  box(0x746a56,-27,3.45,34,.18,1.3,8.8);
  box(0x746a56,-27,1.85,38.55,.18,3.7,.7,true);
  box(0x746a56,-27,1.85,42.4,.18,3.7,1.2,true);
  const glassMaterial=new THREE.MeshStandardMaterial({color:0x97b5a6,transparent:true,opacity:.12,roughness:.2,side:THREE.DoubleSide,depthWrite:false});
  const window=new THREE.Mesh(new THREE.BoxGeometry(.06,1.95,8.6),glassMaterial);window.position.set(-27,1.85,34);group.add(window);
  // The sill blocks bodies while rays above it can see through the glass.
  for(const z of [29.7,34,38.25])box(0xb4a270,-27,1.8,z,.12,3.6,.1);
  sign(['AULA SERBAGUNA','← LOKET KURSI G-13'],-21.45,2.7,40.5,3.7,.9,Math.PI/2);
  sign(['LOKET PERTUNJUKAN','INTIP KURSI G-13 MELALUI KACA'],-24.3,2.7,42.85,4.6,.85,Math.PI);
  sign(['← RUANG PENONTON','BILIK LAMPU ↑ RAMP'],-26.75,2.6,40.5,3.3,.85,Math.PI/2);
  sign(['DERET G · KURSI 13','← PANGGUNG / RUANG RIAS'],-33,2.7,42.7,4.2,.8,Math.PI);
  // Folded chairs leave a central aisle and both side aisles open. G-13 belongs to the case actor.
  for(const x of [-30.2,-33,-35.8])for(const z of [32.2,34.7,37.5]) {
    if(x===-33&&z===37.5)continue;
    box(0x805d42,x,.45,z,.7,.12,.75,true);
    box(0x805d42,x,.9,z+.33,.7,.85,.12);
    for(const dx of [-.25,.25])box(0x393e38,x+dx,.24,z,.08,.48,.6);
  }
  for(let i=0;i<5;i++)box(0xbda86a,-38,.014,31.2+i*2.2,.09,.028,.9);
  // Raised lamp booth reached by a visible, gently sloped ramp.
  box(0x6c6856,-24.3,AULA_FLOOR_HEIGHT/2,31.8,5.4,AULA_FLOOR_HEIGHT,4.4);
  const rampLength=AULA_RAMP.maxZ-AULA_RAMP.minZ;
  const ramp=new THREE.Mesh(new THREE.PlaneGeometry(2.3,Math.hypot(rampLength,AULA_FLOOR_HEIGHT)),material(0x88775b));
  ramp.rotation.x=-Math.PI/2+Math.atan2(AULA_FLOOR_HEIGHT,rampLength);ramp.position.set(-24.5,AULA_FLOOR_HEIGHT/2,(AULA_RAMP.minZ+AULA_RAMP.maxZ)/2);group.add(ramp);
  // Rails block lateral exits, so camera height changes only along the ramp.
  for(const x of [AULA_RAMP.minX-.08,AULA_RAMP.maxX+.08]) {
    box(0x9e916f,x,.6,36.1,.12,1.2,4.2,true);
    box(0xd6c78e,x,1.22,36.1,.1,.08,4.2);
  }
  box(0x6d6752,-26.45,1.03,34,1.1,.65,.15,true);
  box(0x6d6752,-22.55,1.03,34,1.9,.65,.15,true);
  sign(['BILIK LAMPU','← AMATI TIGA SOROT PANGGUNG'],-24.5,3.3,29.85,4.6,.85);
  // Stage markings remain visible even with volumetric lighting disabled.
  sign(['PANGGUNG PUTAR','DENAH RUANG RIAS DI TUAS'],-49.8,2.7,40.3,3.1,.8,Math.PI/2);
  sign(['RUANG RIAS','SUSUN BUKAAN SET MENGHADAP SELATAN'],-46,2.85,42.9,4.2,.75,Math.PI);
  box(0x8d7757,AULA_LEVER.x,.55,AULA_LEVER.z,.55,1.1,.55,true);
  box(0x3d493f,AULA_LEVER.x,1.3,AULA_LEVER.z,.08,.5,.08);
  sign(['DENAH SET → RUANG RIAS','N ↑  |  S ↓  PUTAR KE POSISI 1'],AULA_LEVER.x,2.1,AULA_LEVER.z-.3,2.5,.8);
  // Fixed side walls force the player through the rotating room's actual opening.
  for(const x of [-47.65,-44.35])box(0x6a5948,x,1.3,41.1,.16,2.6,3.8,true);
  const rotatingSet=new THREE.Group();rotatingSet.name='aula_rotating_set25';rotatingSet.position.set(AULA_SET.x,0,AULA_SET.z);group.add(rotatingSet);
  const movingParts:THREE.Mesh[]=[],movingColliders:THREE.Box3[]=[];
  function setBox(x:number,z:number,w:number,d:number) {
    const mesh=box(0x8c7253,x,1.3,z,w,2.6,d,false,rotatingSet);movingParts.push(mesh);
    const collider=new THREE.Box3();movingColliders.push(collider);colliders.push(collider);
  }
  setBox(-1.4,0,.16,2.8);setBox(1.4,0,.16,2.8);
  for(const z of [-1.4,1.4])for(const x of [-1.15,1.15])setBox(x,z,.5,.16);
  // Portal headers remain above the player's standing eye height.
  for(const z of [-1.4,1.4])box(0x8c7253,0,2.75,z,2.8,.3,.16,false,rotatingSet);
  const correctOpening=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.25),new THREE.MeshBasicMaterial({color:0x9cad91,transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false}));correctOpening.position.set(0,1.2,-1.49);rotatingSet.add(correctOpening);
  let stageRotation=0,enabled=false;
  function syncSet() {
    rotatingSet.rotation.y=stageRotation===1?0:Math.PI/2;rotatingSet.updateMatrixWorld(true);
    movingParts.forEach((mesh,index)=>movingColliders[index].setFromObject(mesh));
  }
  interactables.push({id:'rotate_stage25',label:'Tuas Panggung Putar',hint:'Putar bukaan set ke ruang rias · E / Interaksi',position:new THREE.Vector3(AULA_LEVER.x,AULA_LEVER.y,AULA_LEVER.z),radius:AULA_LEVER.radius,enabled:false,onInteract:()=>onAction('rotate_stage25')});
  interactables.push({id:'aula_latch25',label:'Kait Pintu Bongkar Aula',hint:'Buka jalan pulang ke Loading Dock · E / Interaksi',position:new THREE.Vector3(AULA_LATCH.x,AULA_LATCH.y,AULA_LATCH.z),radius:AULA_LATCH.radius,enabled:false,onInteract:()=>onAction('aula_latch25')});
  // Dressing mirror, paper desk and the long return aisle.
  box(0x8a7050,-46,.5,45.65,2.5,1,.7,true);
  box(0xc6b98f,-46,1.07,45.65,2.65,.12,.8);
  const mirror=new THREE.Mesh(new THREE.PlaneGeometry(2,1.2),new THREE.MeshStandardMaterial({color:0x92aa9a,metalness:.65,roughness:.3}));mirror.position.set(-46,2.05,46.8);group.add(mirror);
  sign(['RUANG RIAS · LARAS','LEMBAR ABA-ABA DI MEJA'],-46,3.1,46.8,4.4,.7,Math.PI);
  box(0xb79e64,-30,1.2,46.8,.35,.18,.12);
  sign(['KAIT PINTU BONGKAR','E: BUKA JALAN PULANG → LOADING DOCK'],-30,2.3,46.85,4.4,.75,Math.PI);
  sign(['← LOKET / PARKIR','LOADING DOCK LEWAT SELASAR →'],-37,2.65,46.8,5,.8,Math.PI);
  for(const [x,z] of [[-24,40],[-24,31.5],[-33,36],[-46,45]]) {
    const lamp=new THREE.PointLight(0xd6c99a,19,15,1.6);lamp.position.set(x,3.5,z);group.add(lamp);box(0xd9ce9d,x,3.8,z,1.1,.06,.3);
  }
  syncSet();
  return {
    group,colliders,interactables,props:{aulaLayout25:group,aulaRotatingSet25:rotatingSet},
    setState(state:AulaLayoutState) {stageRotation=state.stageRotation===1?1:0;syncSet();},
    setEnabled(value:boolean) {enabled=value;interactables.forEach(target=>target.enabled=enabled);},
    tryRotate(player:{x:number;z:number}) {
      return Math.hypot(player.x-AULA_SET.x,player.z-AULA_SET.z)>AULA_SET.radius;
    },
    groundHeightAt:aulaGroundHeightAt,
  };
}
