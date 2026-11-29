import * as THREE from 'three';
import type {Interactable} from './types';
import type {HotelState} from './hotel-case';
import {workshopAvailable,workshopStations,walkSeconds,type WorkshopCommand,type WorkshopStation} from './workshop-case';

type Label=(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{mesh:THREE.Mesh;draw:(lines:string[])=>void};
export function readableSigns(label:Label,targets:Interactable[],camera:THREE.Camera,colliders:THREE.Box3[],read:(lines:string[])=>void){
  const signs:{mesh:THREE.Mesh;target:Interactable;normal:THREE.Vector3;width:number;height:number}[]=[];
  const ray=new THREE.Ray(),offset=new THREE.Vector3(),hit=new THREE.Vector3();
  const make:Label=(lines,x,y,z,w=3,h=.9,yaw=0)=>{
    const sign=label(lines,x,y,z,w,h,yaw);
    let copy=lines;
    const target:Interactable={id:'worksign_'+signs.length,label:'Baca plang · '+lines[0],shortLabel:'Baca plang',hint:'E / Interaksi',position:new THREE.Vector3(x,y,z),radius:6,enabled:false,onInteract:()=>read(copy)};
    signs.push({mesh:sign.mesh,target,normal:new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),width:w,height:h});targets.push(target);
    return {mesh:sign.mesh,draw(next){copy=next;target.label='Baca plang · '+next[0];sign.draw(next);}};
  };
  function sync(active:boolean){
    ray.origin.copy(camera.position);camera.getWorldDirection(ray.direction);
    for(const {mesh,target,normal,width,height} of signs){
      target.enabled=false;
      if(!active||!mesh.visible||target.position.distanceToSquared(ray.origin)>38)continue;
      const dot=ray.direction.dot(normal);
      if(dot>=-.16)continue;
      const dist=offset.subVectors(target.position,ray.origin).dot(normal)/dot;
      if(dist<0||dist>6.2)continue;
      ray.at(dist,hit);offset.subVectors(hit,target.position);
      if(Math.abs(offset.x*normal.z-offset.z*normal.x)>width/2||Math.abs(offset.y)>height/2)continue;
      if(colliders.some(b=>!b.isEmpty()&&ray.intersectBox(b,hit)&&ray.origin.distanceToSquared(hit)<(dist-.08)**2))continue;
      target.enabled=true;
    }
  }
  return {make,sync};
}
interface Tools{
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];label:Label;
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  action:(c:WorkshopCommand)=>void;
}
export function buildWorkshop({scene,colliders,interactables,label,box,action}:Tools){
  const brass=0xb59459,steel=0x3a4c47,wood=0x71523c,paper=0xe0cfa3,wall=0x677669;
  const glow=new THREE.MeshBasicMaterial({color:0xffe1a1});
  const slab=(x:number,z:number,w:number,d:number)=>{box(0x716b5c,x,-.1,z,w,.2,d);box(steel,x,3.32,z,w,.16,d);};
  slab(373.5,609,3.4,8);slab(387,609,3,8);slab(380.5,621,21,16);
  box(0x393e39,380.5,-2.6,609,22,.2,8);
  for(const x of [371.8,375.2,385.5,388.5]){
    box(steel,x,.92,609,.13,.14,8,true);box(steel,x,.43,609,.1,.09,8);
    for(const z of [605.2,609,612.8])box(brass,x,1.63,z,.12,3.26,.13,true);
  }
  for(const x of [370,391])box(wall,x,1.63,621,.18,3.26,16,true);
  for(const [a,b] of [[370,371.5],[374.5,385.5],[388.5,391]])box(wall,(a+b)/2,1.63,629,b-a,3.26,.18,true);
  for(const [a,b] of [[370,371.8],[375.2,385.5],[388.5,391]])box(wall,(a+b)/2,1.63,613,b-a,3.26,.17,true);
  for(const [a,b] of [[613,620.5],[624.5,629]])box(wall,382,1.63,(a+b)/2,.18,3.26,b-a,true);
  function gate(x:number,w:number){
    const door=box(wood,x,1.56,605,w,3.12,.14);
    const bounds=new THREE.Box3();colliders.push(bounds);
    const min=new THREE.Vector3(x-w/2,0,604.9),max=new THREE.Vector3(x+w/2,3.12,605.1);
    return (open:boolean)=>{door.visible=!open;if(open)bounds.makeEmpty();else bounds.set(min,max);};
  }
  const entry=gate(373.5,3.4),shortcut=gate(387,3);
  label(['JEMBATAN SERVIS','Bengkel pita panggil →'],373.5,2.43,604.83,3.3,.67,Math.PI);
  label(['GALERI ANTREAN','Kembali melalui bilik'],373.5,2.5,605.19,3.15,.67);
  label(['GUDANG GULUNGAN','Grendel menuju galeri'],387,2.35,605.2,2.87,.69);
  box(brass,387,1.03,605.22,.54,.1,.11);
  // An offset glazed display leaves the entrance and the view of the pedals open.
  label(['PP-04','BENGKEL PITA PANGGIL'],375.8,2.16,614.1,2.25,.72,Math.PI);
  const glass=box(0xadcfc5,375.8,1.88,613.91,2.45,1.62,.04);
  glass.material=new THREE.MeshStandardMaterial({color:0xadcfc5,transparent:true,opacity:.14,depthWrite:false});
  for(const x of [374.55,377.05])box(steel,x,1.52,613.91,.09,3.04,.11,true);
  for(const z of [609,615.5,623,627])box(paper,z===609?373.5:376,3.16,z,1.65,.08,.24).material=glow;
  box(steel,374.5,1.07,618.4,2.05,.16,.94,true);
  for(const x of [373.57,375.43])box(steel,x,.54,618.62,.13,1.08,.48);
  box(steel,374.5,1.49,618.57,1.23,.69,.42);
  box(paper,374.5,1.2,618.05,.48,.06,.42);
  const pedals=[-.29,.29].map(dx=>box(brass,374.5+dx,.14,617.87,.37,.1,.73));
  label(['MESIN DUA PEDAL','Kiri · lubangi   Kanan · maju'],374.5,2.16,618.9,2.7,.58,Math.PI);
  box(wood,370.28,2.21,618.3,.54,.15,.75);
  for(const dz of [-.28,.28]){box(wood,370.12,2.62,618.3+dz,.09,.9,.09);box(wood,370.49,1.97,618.3+dz,.09,.48,.09);}
  box(wood,370.12,2.89,618.3,.12,.27,.76);
  label(['KURSI OPERATOR','Gantung di sini seusai shift'],370.13,1.48,618.3,1.8,.46,Math.PI/2);
  for(const [x,z] of [[371.3,623.6],[388.8,618.8],[388.8,626.8]])box(wood,x,.53,z,1.6,1.06,.91,true);
  box(paper,371.3,1.08,623.6,1.16,.04,.65).material=glow;
  label(['LAMPU PERIKSA','Baca dari tepi awal'],371.3,1.99,624.07,2.22,.57,Math.PI);
  box(steel,379.4,.81,618.4,.74,1.62,.53,true);
  const lever=box(brass,379.4,1.34,618.07,.13,.5,.15);
  label(['DAYA PP-04','Putus / sambung'],379.4,1.98,618.44,1.72,.55,Math.PI);
  for(const z of [619.4,621.2,625.2]){
    box(steel,385.45,.84,z,1.35,1.68,.63,true);
    for(const dx of [-.38,0,.38]){const roll=box(paper,385.45+dx,1.92,z,.31,.48,.47);roll.rotation.z=.08;}
  }
  label(['KARTU PENCATAT','Laci register pedal'],388.8,1.98,627.28,2.45,.58,Math.PI);
  box(brass,388.8,.77,626.31,.37,.09,.1);
  label(['MEJA PENYANDINGAN','Pita arsip · kartu pencatat'],388.8,2,618.28,2.65,.58);
  const route=[[374.5,617.87],[376.4,617.25],[378.7,621.9],[382.75,622.6],[386.9,622.8],[387.5,625.7],[388.8,626.02]];
  const trail=new THREE.CurvePath<THREE.Vector3>();
  for(let i=1;i<route.length;i++)trail.add(new THREE.LineCurve3(new THREE.Vector3(route[i-1][0],0,route[i-1][1]),new THREE.Vector3(route[i][0],0,route[i][1])));
  const disc=new THREE.CircleGeometry(1,12),dust=new THREE.MeshStandardMaterial({color:0x958469});
  const rim=new THREE.MeshStandardMaterial({color:0xb1a187}),litRim=new THREE.MeshStandardMaterial({color:0xeed5a4,emissive:0x594522});
  const steps=Array.from({length:28},(_,i)=>{
    const t=(i+1)/28,p=trail.getPoint(t),dir=trail.getTangent(t),side=i%2?.15:-.15;
    const group=new THREE.Group();group.position.set(p.x+side*dir.z,.018,p.z-side*dir.x);group.rotation.y=Math.atan2(dir.x,dir.z);group.visible=false;scene.add(group);
    const edges=[[-.135,.085,.065],[.065,.113,.148]].map(([z,rx,rz])=>{
      const edge=new THREE.Mesh(disc,rim);edge.rotation.x=-Math.PI/2;edge.position.z=z;edge.scale.set(rx,rz,1);group.add(edge);
      const middle=new THREE.Mesh(disc,dust);middle.rotation.copy(edge.rotation);middle.position.set(0,.003,z);middle.scale.set(rx*.75,rz*.74,1);group.add(middle);return edge;
    });return {group,edges};
  });
  const toStep=new THREE.Vector3();
  const shoes=[-1,1].map(()=>{
    const g=new THREE.Group();scene.add(g);
    box(0x322f29,0,.04,0,.24,.075,.46,false,g);
    box(0xa78a68,0,.11,0,.23,.15,.43,false,g);
    box(0x725b49,0,.15,-.13,.22,.09,.16,false,g);
    box(0x876d51,0,.215,.095,.22,.12,.22,false,g);
    box(0x201f1e,0,.278,.095,.145,.01,.145,false,g);return g;
  });
  const targets=Object.entries(workshopStations).map(([k,p])=>{
    const id=k as WorkshopStation;
    const t:Interactable={id:'workshop_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',radius:1.87,position:new THREE.Vector3(p.x,1.2,p.z),enabled:false,onInteract:()=>action({kind:'workshop',action:id})};
    interactables.push(t);return {id,t};
  });
  let phase=0;
  function tick(s:HotelState,dt:number){
    const w=s.workshop;if(!w.entered)return;
    if(w.power)phase=(phase+dt*4)%(2*Math.PI);
    else w.walk=Math.min(walkSeconds,w.walk+dt);
  }
  function sync(s:HotelState|null,active:boolean,reduced=false,beam?:{origin:THREE.Vector3;direction:THREE.Vector3}){
    const w=s?.workshop,available=!!s&&workshopAvailable(s);
    entry(!!w?.entered);shortcut(!!w?.shortcut);
    for(const {id,t} of targets)t.enabled=available&&active&&(id==='door'||!!w?.entered);
    if(!w||!active||!available)return;
    lever.rotation.x=w.power?.48:-.48;
    const progress=reduced?Math.floor(w.walk/walkSeconds*28)/28:w.walk/walkSeconds,at=trail.getPoint(progress),dir=trail.getTangent(progress);
    steps.forEach(({group,edges},i)=>{
      group.visible=!w.power&&(i+1)/steps.length<=progress;
      if(!group.visible)return;
      const lit=beam&&toStep.subVectors(group.position,beam.origin).lengthSq()<144&&toStep.normalize().dot(beam.direction)>.92;
      for(const edge of edges)edge.material=lit?litRim:rim;
    });
    shoes.forEach((shoe,i)=>{
      const side=i?1:-1,bob=w.power?(reduced?(Math.sin(phase+i*Math.PI)>0?.052:0):(1+Math.sin(phase+i*Math.PI))*.052):progress>0&&progress<1?Math.max(0,Math.sin(progress*28*Math.PI+i*Math.PI))*.12:0;
      if(w.power){shoe.position.set(374.5+side*.29,.15+bob,617.87);shoe.rotation.y=0;}
      else{shoe.position.set(at.x+side*.2*dir.z,bob,at.z-side*.2*dir.x);shoe.rotation.y=Math.atan2(dir.x,dir.z);}
      pedals[i].rotation.x=w.power?bob*2:0;
    });
  }
  return {apparition:shoes[0],sync,tick};
}
