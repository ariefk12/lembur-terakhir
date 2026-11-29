import * as THREE from 'three';
import type {Interactable} from './types';
import type {HotelState} from './hotel-case';
import {gaugeAvailable,gaugeHeight,gaugeStations,gaugeFloor,type GaugeCommand,type GaugeStation} from './gauge-case';

type Tools={
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
  box:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
  action:(cmd:GaugeCommand)=>void;
};
export function buildGauge({scene,colliders,interactables,box,label,action}:Tools){
  const floor=gaugeFloor,iron=0x374848,brass=0xb79959,wall=0x70817b,paper=0xe3d6b7,blue=0x548893,red=0xa34836;
  const fixture=(c:number,x:number,h:number,z:number,w:number,t:number,d:number,solid=false)=>box(c,x,floor+h,z,w,t,d,solid);
  const sign=(lines:string[],x:number,h:number,z:number,w:number,t:number,yaw=0)=>label(lines,x,floor+h,z,w,t,yaw);
  function mesh(geometry:THREE.BufferGeometry,color:number,x:number,y:number,z:number){
    const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.74}));m.position.set(x,y,z);scene.add(m);return m;
  }
  function bar(c:number,a:number[],b:number[],radius:number){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
    const m=mesh(new THREE.CylinderGeometry(radius,radius,dir.length(),10),c,0,0,0);
    m.position.copy(start).lerp(end,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return m;
  }
  function gate(z:number,grille:boolean){
    const root=new THREE.Group();root.position.set(370,0,z);scene.add(root);
    if(grille){
      for(let i=-3;i<=3;i++)box(iron,0,1.12,i*.42,.13,2.24,.09,false,root);
      for(const h of [.25,1.83])box(iron,0,h,0,.15,.12,3.22,false,root);
    }else box(0x54675d,0,1.17,0,.14,2.34,3.2,false,root);
    box(brass,-.11,1.02,0,.23,.13,.56,false,root);
    const bounds=new THREE.Box3(new THREE.Vector3(369.9,-.2,z-1.6),new THREE.Vector3(370.1,2.5,z+1.6));
    const collider=bounds.clone();colliders.push(collider);
    return(open:boolean)=>{root.visible=!open;if(open)collider.makeEmpty();else collider.copy(bounds);};
  }
  const entryGate=gate(663.8,true),returnGate=gate(648.25,false);
  label(['PAGAR SERVIS','Tangga ruang ukur'],370.15,2.7,663.78,3,.65,Math.PI/2);
  label(['KEMBALI KE POS','Palang di sisi tangga'],369.65,2.35,648.25,2.75,.55,-Math.PI/2);
  for(const z of [663.75,648.25]){
    for(let i=0;i<16;i++){
      const x=369.75-i*.5,h=(x-370)*.3;
      box(i%2?0x829390:0x748682,x,h-.1,z,.5,.2,3.5);
    }
    for(const side of [-1,1]){
      const edge=z+side*1.66;
      bar(iron,[362,floor+1,edge],[370,1,edge],.065);
      for(const x of [362,364,366,368,370])box(iron,x,(x-370)*.3+.5,edge,.08,1,.08);
    }
    bar(blue,[362,floor+1.72,z-1.8],[370,1.72,z-1.8],.17);
  }
  fixture(0x65716b,355.5,-.11,656,13,.22,20);
  fixture(wall,349,1.88,656,.22,3.76,20,true);
  fixture(wall,355.5,1.88,666,13,3.76,.2,true);
  for(const [a,b] of [[349,350.65],[353.05,358.945],[361.495,362]])fixture(wall,(a+b)/2,1.88,646,b-a,3.76,.2,true);
  fixture(wall,362,1.88,656,.22,3.76,11.95,true);
  fixture(0x475952,355.5,3.77,656,13,.2,20);
  for(const z of [649,655,662]){
    fixture(iron,355.5,3.52,z,13,.26,.22);
    fixture(paper,355.5,3.33,z,1.8,.08,.35).material=new THREE.MeshBasicMaterial({color:0xffdfaa});
  }
  // The grated side passage leads around the tank to the other side of the window.
  fixture(iron,359.65,.035,657.55,2.45,.07,14.8);
  for(let i=0;i<29;i++)fixture(0x80908b,359.65,.079,650.5+i*.5,2.38,.028,.085);
  for(const x of [358.5,360.8]){
    bar(brass,[x,floor+1,652.2],[x,floor+1,657.4],.041);
    for(const z of [652.2,654.8,657.4])fixture(iron,x,.5,z,.08,1,.08,true);
  }
  sign(['TITIAN INSPEKSI','← Belakang kaca'],358.1,2.45,662.35,2.65,.55,Math.PI);
  // Training gauge and sight glass. The face and high-water stripe share the same scale.
  const cx=355.35,glassZ=660.96,base=.49,step=.36,waterY=(level:number)=>floor+base+step*level;
  fixture(iron,cx,.24,661.08,5.05,.48,1.15,true);
  for(const x of [352.87,357.84])fixture(iron,x,1.44,661.08,.12,2.35,1.15,true);
  fixture(iron,cx,2.58,661.08,5.05,.14,1.15);
  const glass=fixture(paper,cx,1.45,glassZ,4.85,2.15,.04);
  glass.material=new THREE.MeshBasicMaterial({color:0xacd7cf,transparent:true,opacity:.11,depthWrite:false});
  const water=fixture(blue,cx,base,661.15,4.79,.01,.68);
  water.material=new THREE.MeshStandardMaterial({color:0x448984,transparent:true,opacity:.54,depthWrite:false});
  const surface=fixture(0xb9ded5,cx,base,660.86,4.77,.046,.04);
  const stripe=fixture(0x9b7253,cx,base,660.88,4.75,.031,.025);
  const scaleX=356.16;
  function scalePlate(x:number,z:number,front:boolean,bottom:number){
    const canvas=document.createElement('canvas');canvas.width=168;canvas.height=768;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle='#ebe0be';ctx.fillRect(0,0,168,768);
    ctx.fillStyle='#303627';ctx.font='bold 78px monospace';ctx.textBaseline='middle';
    for(let i=0;i<=4;i++){
      const py=768-(.2+i*step)/1.84*768;
      ctx.fillRect(4,py-4,70,8);ctx.fillText(String(i),88,py);
    }
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(.38,1.84),new THREE.MeshBasicMaterial({map:tex}));
    plate.rotation.y=front?Math.PI:0;plate.position.set(x,floor+bottom-.2+.92,z);scene.add(plate);
  }
  scalePlate(scaleX,660.70,true,base);
  fixture(0x465654,cx,1.44,661.72,5.02,2.85,.10,true);
  const ball=mesh(new THREE.SphereGeometry(.138,12,10),0xf1d594,scaleX+.23,waterY(0),660.61);
  function triangle(x:number,z:number){
    const shape=new THREE.Shape();shape.moveTo(-.15,-.115);shape.lineTo(.15,0);shape.lineTo(-.15,.115);shape.closePath();
    const m=mesh(new THREE.ExtrudeGeometry(shape,{depth:.052,bevelEnabled:false}),red,x,waterY(0),z);
    (m.material as THREE.MeshStandardMaterial).emissive.setHex(0x451810);
    return m;
  }
  const peak=triangle(scaleX-.25,660.62);
  sign(['BAK LATIHAN · LT-01','● permukaan   ▲ puncak'],354.8,2.95,660.87,3.75,.55,Math.PI);
  const lever=fixture(brass,354.1,.99,659.45,.58,.11,.15);
  fixture(iron,354.1,.45,659.45,.3,.9,.3,true);
  const valve=mesh(new THREE.TorusGeometry(.24,.055,8,16),red,356.6,floor+1.06,659.45);
  fixture(iron,356.6,.46,659.45,.22,.92,.22,true);
  for(const angle of [0,Math.PI/2])fixture(red,356.6,1.06,659.45,.45,.045,.05).rotation.z=angle;
  const reset=fixture(brass,351.9,.82,659.45,.3,.16,.34);fixture(iron,351.9,.38,659.45,.24,.76,.25,true);
  sign(['NOL'],351.9,1.28,659.47,.62,.28,Math.PI);
  // The face stays at the peak when the float falls. The reverse side holds the uniform.
  const face=new THREE.Group();scene.add(face);face.position.set(356.86,waterY(0),660.99);
  box(0x36453f,0,.13,0,.48,.12,.25,false,face);
  box(0x293c35,0,.087,-.13,.44,.04,.15,false,face);
  box(brass,0,.137,-.145,.075,.064,.018,false,face);
  box(0x9db8a4,0,-.058,0,.34,.35,.21,false,face);
  for(const x of [-.095,.095])box(0x222920,x,-.015,-.116,.064,.042,.016,false,face);
  box(iron,0,-.144,-.116,.105,.027,.015,false,face);
  const coat=new THREE.Group();scene.add(coat);coat.position.set(355.5,floor+1.42,662.12);
  box(0x425d59,0,0,0,.67,.84,.21,false,coat);
  for(const side of [-1,1])box(0x506f69,side*.40,.04,.035,.23,.69,.23,false,coat).rotation.z=side*.18;
  box(0xa4b9a6,.48,-.28,.18,.19,.16,.30,false,coat);
  const card=box(paper,.48,-.26,.4,.39,.035,.26,false,coat);
  fixture(brass,355.5,2.06,662.14,.56,.07,.16);
  fixture(iron,353.65,1.25,646.42,.69,2.5,.19,true);
  fixture(0x8a773f,353.65,1.14,646.53,.69,.07,.03);
  scalePlate(353.68,646.61,false,.42);
  triangle(353.44,646.66).position.y=floor+1.86;
  mesh(new THREE.SphereGeometry(.115,12,8),brass,353.83,floor+.42,646.66);
  sign(['PINTU BAWAH · PB-02','Ambang 2'],352.6,2.85,646.52,2.85,.54);
  fixture(0x715c42,357.9,.53,648.3,1.74,1.06,.83,true);fixture(paper,357.9,1.08,648.3,.79,.045,.5);
  sign(['MEJA INSPEKSI','Laporan pintu bawah'],357.9,1.93,647.88,2.6,.56);
  const targets=Object.entries(gaugeStations).map(([key,p])=>{
    const id=key as GaugeStation,t:Interactable={id:'gauge_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:new THREE.Vector3(p.x,(gaugeHeight(p)??0)+1.1,p.z),radius:1.95,enabled:false,onInteract:()=>action({kind:'gauge',action:id})};
    const control=id==='pump'?lever:id==='drain'?valve:id==='reset'?reset:null;
    if(control){
      const mat=(control.material as THREE.MeshStandardMaterial).clone();control.material=mat;
      t.setTargetOutline=selected=>mat.emissive.setHex(selected?0x927348:0);
    }
    interactables.push(t);return {id,t};
  });
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=88;
  const ctx=canvas.getContext('2d')!,texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const indicator=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));indicator.name='Petunjuk bak LT-01';indicator.scale.set(1.21,.28,1);indicator.position.set(356.56,floor+2.25,660.61);indicator.visible=false;scene.add(indicator);
  let remaining=0;
  function pulse(level:number,peak:number){
    ctx.clearRect(0,0,384,88);ctx.fillStyle='#142824';ctx.fillRect(0,0,384,88);ctx.fillStyle='#fff0b9';ctx.font='bold 48px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('● '+level+' · ▲ '+peak,192,44);texture.needsUpdate=true;remaining=2.1;
  }
  let drawn=0,previous:HotelState|null=null;
  return {apparition:face,pulse,sync(s:HotelState|null,active:boolean,dt:number){
    remaining=active&&previous===s?Math.max(0,remaining-dt):0;indicator.visible=remaining>0;indicator.material.opacity=Math.min(1,remaining/.7);
    const g=s?.gauge;entryGate(!!g?.entered);returnGate(!!g?.shortcut);
    for(const {id,t} of targets){
      const referenceDesk=id==='desk'&&s?.screen.reference&&!g?.reported;
      t.enabled=!!s&&active&&(!!referenceDesk||gaugeAvailable(s)&&(id==='gate'||!!g?.entered)&&(id!=='coat'||!!g?.offered));
      if(id==='desk')t.label=t.shortLabel=referenceDesk?'Baca laporan 12.45':gaugeStations.desk.title;
    }
    if(!g){previous=null;return;}
    drawn=previous!==s||!active?g.level:THREE.MathUtils.damp(drawn,g.level,7,dt);previous=s;
    if(!active)return;
    const h=waterY(drawn);surface.position.y=h;water.scale.y=Math.max(.015,drawn*step);water.position.y=waterY(0)+water.scale.y/2;
    ball.position.y=h;peak.position.y=waterY(g.peak);stripe.position.y=waterY(g.peak);
    lever.rotation.z=g.level%2?.22:-.22;valve.rotation.z=g.level*Math.PI/3;
    face.visible=g.face>0;face.position.y=waterY(g.face);coat.visible=g.offered;card.visible=!g.card;
  }};
}
