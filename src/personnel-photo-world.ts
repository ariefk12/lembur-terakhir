import * as THREE from 'three';
import type {Interactable} from './types';
import type {PersonnelPhoto} from './personnel-photo';

export type StudioStation='desk'|'timer'|'pedal'|'unplug'|'mirror';
export const studioPositions:Record<StudioStation,[number,number]>={desk:[30.1,22.65],timer:[26.5,25.05],pedal:[27.8,26.25],unplug:[28.9,27.35],mirror:[31.35,26.5]};
export function buildPersonnelStudio(scene:THREE.Scene,use:(id:StudioStation)=>void) {
  const group=new THREE.Group();scene.add(group);
  const cube=new THREE.BoxGeometry(1,1,1), mats=new Map<number,THREE.MeshLambertMaterial>(),colliders:THREE.Box3[]=[];
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false){
    let mat=mats.get(color);if(!mat){mat=new THREE.MeshLambertMaterial({color});mats.set(color,mat);}
    const mesh=new THREE.Mesh(cube,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);
    if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));
    return mesh;
  }
  function sign(lines:string[],x:number,y:number,z:number,w:number,h:number,yaw=0) {
    const c=document.createElement('canvas');c.width=512;c.height=192;const ctx=c.getContext('2d')!;
    ctx.fillStyle='#1b2726';ctx.fillRect(0,0,512,192);ctx.strokeStyle='#b39e73';ctx.strokeRect(6,6,500,180);
    ctx.fillStyle='#e3dfc8';ctx.textAlign='center';ctx.font='bold 30px monospace';
    lines.forEach((l,i)=>ctx.fillText(l,256,80+i*46,485));
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=yaw;group.add(m);
  }
  box(0x8e806b,27.6,-.07,25.6,8.4,.14,8);box(0x45413d,27.6,3.57,25.6,8.4,.14,8);
  box(0xa18c77,31.8,1.75,25.6,.16,3.5,8,true);
  box(0xa18c77,23.4,1.75,25.6,.16,3.5,8,true);box(0x706961,27.6,1.75,29.6,8.4,3.5,.16,true);
  box(0x48576a,26.6,1.35,29.38,5.6,2.7,.09);
  for(const x of [25.25,26.55,27.85])box(0xf5d187,x,.018,28.45,.55,.036,.12);
  box(0x604338,30.1,.48,22.5,2.25,.96,.8,true);
  for(const [i,x] of [29.26,29.82,30.38,30.94].entries()){box(0xe4dcc4,x,.98,22.5,.47,.02,.57);box(i===3?0x809594:0x666757,x,1,22.5,.35,.02,.39);}
  const tripod=box(0x262822,26.5,1.52,25.05,.7,.48,.48);box(0x414741,26.5,1.54,25.36,.35,.32,.25);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const leg=box(0x473f35,26.5+Math.sin(a)*.2,.63,25.05+Math.cos(a)*.2,.07,1.37,.07);leg.rotation.set(Math.cos(a)*-.3,0,Math.sin(a)*.3);}
  const pedal=box(0xa4874d,27.8,.09,26.25,.46,.14,.64);
  const cable=box(0x282923,28.44,.035,26.86,.045,.05,1.67);cable.rotation.y=.77;
  box(0xc4b5a5,31.59,1.68,26.5,.12,1.65,2.25);
  box(0x687f80,31.50,1.68,26.5,.035,1.49,2.08);
  const reflection=[box(0x333538,31.46,1.52,26.5,.04,.71,.54),box(0xd0c2a4,31.45,2.02,26.5,.04,.34,.31),box(0x333538,31.44,2.21,26.5,.04,.13,.43)];
  const prints=[-.16,.16].map(d=>box(0x403930,26.5+d,.026,24.35,.19,.05,.43));
  sign(['STUDIO FOTO','lewat bilik operator →'],23.12,2.35,16.1,1.85,.65,-Math.PI/2);
  sign(['STUDIO FOTO PERSONALIA','TIGA POTRET RESMI'],26.5,2.92,21.47,2.5,.58,Math.PI);
  sign(['MEJA CETAK','SLIP · CETAKAN IV'],30.05,1.88,22.03,1.95,.72);
  sign(['TIMER'],26.5,1.91,25.03,.82,.28,Math.PI);
  sign(['PEDAL'],27.8,.32,26.54,.74,.28);sign(['KABEL RANA'],28.9,.36,27.35,.93,.3,Math.PI);
  sign(['KACA RIAS'],31.45,2.66,26.5,1.75,.36,-Math.PI/2);
  const light=new THREE.PointLight(0xffdfb0,23,13);light.position.set(27.6,3,25.4);group.add(light);
  const labels={desk:'Meja cetak · Jepretan Keempat',timer:'Timer kamera tripod',pedal:'Pedal rana',unplug:'Cabut kabel pedal',mirror:'Periksa kaca rias'};
  const interactables:Interactable[]=(Object.keys(studioPositions) as StudioStation[]).map(id=>{
    const [x,z]=studioPositions[id];return {id:'studio68_'+id,label:labels[id],hint:'E / Interaksi',position:new THREE.Vector3(x,(id==='pedal'||id==='unplug') ? .4 : 1.45,z),radius:1.95,enabled:false,onInteract:()=>use(id)};
  });
  function sync(s:PersonnelPhoto,access:boolean){
    for(const t of interactables)t.enabled=access;
    reflection.forEach(m=>m.visible=s.haunt==='unplugged'||s.haunt==='mirror');prints.forEach(m=>m.visible=s.haunt==='imprint');
    cable.visible=s.haunt==='idle';pedal.rotation.x=-.18;tripod.rotation.y=s.haunt==='imprint'?.15:0;
  }
  let pressStarted:number|null=null;
  function depressPedal(){pressStarted=performance.now();}
  function observe(s:PersonnelPhoto,p:{x:number;z:number;yaw:number}){
    if(pressStarted!==null){
      const elapsed=(performance.now()-pressStarted)/1000;
      const stroke=Math.max(0,Math.min(1,(elapsed-.45)*3.5,(1.65-elapsed)*2.6));
      pedal.rotation.x=-.18+stroke*.5;
      if(elapsed>=1.65)pressStarted=null;
    }
    function looking(x:number,z:number){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);return d>.1&&d<5&&(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/d>.88;}
    if(s.haunt==='unplugged'&&looking(31.5,26.5)){s.haunt='mirror';return 'Di kaca rias, seseorang berdiri di belakang tripod.';}
    if(s.haunt==='mirror'&&looking(26.5,25.05)&&!looking(31.5,26.5)){s.haunt='imprint';return 'Di belakang tripod hanya tersisa dua cekungan sepatu.';}
    return '';
  }
  return {colliders,interactables,sync,observe,depressPedal};
}
