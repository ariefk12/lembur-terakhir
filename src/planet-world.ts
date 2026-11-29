import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {displayText} from './language';
import {sites,planetRooms,planetDoors,inPlanet,ground,ramp,type Site} from './planet-layout';
import {available,walker,type PlanetState} from './planet-case';
import {line,type Copy} from './planet-script';
import type {Interactable} from './types';
import {checkAnomalyPhotoFraming} from './scanner-logic';

const brass=0xdbac62,cream=0xffe7ab,night=0x202f4e,blue=0x699fae,wood=0x926642,red=0x94616c,skin=0xd3a88a;
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
export function buildPlanet(scene:THREE.Scene,use:(id:Site)=>void){
 const root=new THREE.Group(),outside=new THREE.Group();root.visible=outside.visible=false;scene.add(root,outside);
 const k=createRoomScenery(root),o=createRoomScenery(outside),{part,box,sign,bounds}=k;
 const word=(key:Copy)=>displayText(line(key));
 const group=(x:number,y:number,z:number,parent=root)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const mats=new Map<number,THREE.MeshBasicMaterial>();
 function glow(color:number,geo:THREE.BufferGeometry,x:number,y:number,z:number,parent=root){
  if(!mats.has(color))mats.set(color,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
  const m=new THREE.Mesh(geo,mats.get(color));m.position.set(x,y,z);parent.add(m);return m;}
 const ball=new THREE.SphereGeometry(1,14,9),ring=new THREE.TorusGeometry(1,.095,7,28),disk=new THREE.CircleGeometry(1,30);
 const dot=(x:number,y:number,z:number,r:number,c=cream,parent=root)=>{const m=glow(c,ball,x,y,z,parent);m.scale.setScalar(r);return m;};
 function hoop(x:number,y:number,z:number,r:number,c=brass,parent=root){const m=glow(c,ring,x,y,z,parent);m.scale.setScalar(r);return m;}
 function rod(a:THREE.Vector3,b:THREE.Vector3,w:number,c:number,parent=root){const d=b.clone().sub(a),m=part(parent,c,0,0,0,w,d.length(),w);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m;}
 function person(x:number,z:number,c:number){const g=group(x,0,z);part(g,c,0,1.02,0,.47,.69,.32);part(g,skin,0,1.55,0,.31,.39,.30);part(g,night,0,1.75,-.02,.36,.12,.36);
  const arms=[-.29,.29].map(dx=>{const a=group(dx,1.27,0,g);part(a,c,0,-.23,0,.16,.49,.18);part(a,skin,0,-.52,0,.12,.14,.14);return a;});
  const legs=[-.13,.13].map(dx=>{const l=group(dx,.72,0,g);part(l,night,0,-.35,0,.19,.70,.22);return l;});return {g,arms,legs};}
 root.add(new THREE.HemisphereLight(0xffe9d4,0x8296b9,1.75));
 const sun=new THREE.DirectionalLight(0xffdbad,.78);sun.position.set(45,10,-44);sun.target.position.set(40,1,-68);root.add(sun,sun.target);
 o.box(wood,25.97,.84,-17.42,.36,.41,1.0);o.box(brass,25.76,.89,-17.42,.10,.10,.38);
 o.box(night,26.05,1.18,-16.4,.14,2.36,1.16);o.sign(word('short'),word('entry'),25.90,1.75,-17.40,-Math.PI/2,1.7);o.finish();
 const done=new Set<string>();
 for(const r of planetRooms){
  const {minX:a,maxX:b,minZ:c,maxZ:d}=r.bounds,x=(a+b)/2,z=(c+d)/2,base=ground(r.id,{x,z},true,true);
  if(r.id==='hall78'){
   box(r.color,x,-.10,-64.2,b-a,.2,3.6);box(r.color,x,1.02,-56,b-a,.2,4);
   box(night,x,-1.65,-60.2,b-a,.12,4.4);
   for(let i=0;i<18;i++){const zz=-62.4+(i+.5)*4.4/18,h=1.12*(i+.5)/18;box(wood,60.75,h-.09,zz,2.50,.18,.26);}
   box(night,59.47,1.2,-60.1,.075,.10,4.4);for(const zz of [-61.8,-60.4,-59])box(brass,59.47,.72,zz,.065,1,.07);
  }else if(r.id==='booth78'){for(let i=0;i<36;i++){const zz=c+(i+.5)/3,h=ground(r.id,{x,z:zz},true,true);box(r.color,x,h-.09,zz,b-a,.18,.35);}}
  else box(r.color,x,base-.10,z,b-a,.2,d-c);
  for(const [axis,n,start,end] of [['x',a,c,d],['x',b,c,d],['z',c,a,b],['z',d,a,b]] as const){
   const id=[axis,n,start,end].join();if(done.has(id))continue;done.add(id);
   const wall=(lo:number,hi:number,y=2.18,h=4.36,solid=true,col=night)=>{if(hi<=lo)return;const mid=(lo+hi)/2,len=hi-lo;
    box(col,axis==='x'?n:mid,y,axis==='x'?mid:n,axis==='x'?.16:len,h,axis==='x'?len:.16,solid);};
   const cuts=planetDoors.filter(t=>t.axis===axis&&t.position[axis]===n&&t.position[axis==='x'?'z':'x']>start&&t.position[axis==='x'?'z':'x']<end).map(t=>{const p=t.position[axis==='x'?'z':'x'];return {a:p-1.4,b:p+1.4,window:false};});
   if(axis==='z'&&n===-66&&start===38)cuts.push({a:39.4,b:48.6,window:true});
   if(axis==='z'&&n===-54&&start===38)cuts.push({a:39.15,b:42.52,window:true},{a:45.48,b:48.78,window:true});
   if(axis==='x'&&n===50&&start===-54)for(const zz of [-52.35,-46.9])cuts.push({a:zz-.52,b:zz+.52,window:true});
   let last:number=start;for(const cut of cuts.sort((u,v)=>u.a-v.a)){wall(last,cut.a);if(cut.window){const sill=axis==='x'?2.17:n===-54?1.48:.83;wall(cut.a,cut.b,sill/2,sill,true,wood);wall(cut.a,cut.b,sill+.045,.09,false,brass);}
    wall(cut.a,cut.b,4.20,.32,false,wood);last=cut.b;}wall(last,end);
  }
  if(r.id!=='dome78'&&r.id!=='terrace78'){box(0x414d61,x,4.51,z,b-a,.18,d-c);box(cream,x,4.39,z,1.22,.05,.19);}
  sign(displayText(r.name),word('short'),r.id==='booth78'?48.35:x,3.45,c+.14,0,r.id==='booth78'?2.3:3.2);
 }
 const ids=Object.keys(sites) as Site[];
 for(const id of ids){const t=sites[id];if(t.room==='creative')continue;
  if(['endTrial','endHall','wrongSeat','crank'].includes(id))continue;
  sign(displayText(t.label),t.room==='dome78'?word('dome'):word('short'),t.x,t.y+.66,t.z-.42,0,id==='seat'?1.3:1.85);}
 const ticket=group(21.3,1.0,-75.8);part(ticket,wood,0,-.52,0,1.6,.86,.67);part(ticket,brass,-.34,.07,0,.22,.14,.44);part(ticket,brass,-.34,.25,-.16,.2,.35,.11);part(ticket,cream,.3,.08,0,.50,.04,.32);dot(21.85,1.55,-76,.13);
 function globe(x:number,z:number){const g=group(x,1.14,z);box(wood,x,.49,z,.72,.98,.75);dot(0,0,0,.39,night,g);hoop(0,0,0,.48,brass,g).rotation.z=.42;
  for(let j=0;j<6;j++)dot(.37*Math.cos(j),.11*Math.sin(j*3),.37*Math.sin(j),.046,cream,g);
  return g;}
 const practice=globe(28.65,-72),upper=globe(56,-64.12);
 const spans=[group(0,0,0),group(0,0,0)];
 for(let i=0;i<28;i++)for(const trial of [true,false]){
  const t=(i+.5)/28,x=trial?29.4+t*6.4:56,z=trial?-72:-62.4+t*4.4,y=ground(trial?'shop78':'hall78',{x,z},true,true);
  part(spans[trial?0:1],i%4===0?cream:blue,x,y-.037,z,trial?.24:2.25,.075,trial?1.96:.17);}
 const pins=[[29.6,.36,-72.91],[35.55,.36,-72.91],[55.04,.38,-62.35],[55.04,1.50,-58.06]].map(([x,y,z])=>{hoop(x,y,z,.19,brass);return dot(x,y,z,.13);});
 rod(v(53.2,.12,-63.5),v(53.2,.22,-62.015),.09,cream);
 const side=rod(v(53.2,.22,-62.015),v(53.2,.28,-61.28),.09,cream);
 rod(v(53.2,.28,-61.28),v(53.2,.50,-58),.09,cream);rod(v(53.2,.12,-62.9),v(56,.12,-62.9),.075,brass);rod(v(53.2,.5,-58),v(56,1.15,-58),.075,brass);
 const frame=group(54.2,.98,-63.45);part(frame,brass,0,0,0,.65,.07,.11);part(frame,wood,-.3,-.28,0,.08,.6,.1);
 box(blue,60.69,1.06,-60.1,1.62,.11,.54);box(wood,61.48,1.55,-60.1,.12,1,1.3);
 const barriers=[bounds(52.44,1,-60.2,4.89,4,4.4),bounds(58.33,1,-60.2,2.41,4,4.4)];
 const full=bounds(56,1,-60.2,2.3,4,4.4),gate=full.clone();
 function syncBarriers(s:PlanetState){if(s.bridge)gate.makeEmpty();else gate.copy(full);}
 const canopy=glow(0x19243c,new THREE.SphereGeometry(5.95,32,14,0,Math.PI*2,0,Math.PI/2),44,2.05,-72);canopy.scale.y=.71;
 const coords:number[]=[];for(let i=0;i<250;i++){const az=i*2.399963,h=.07+(i%93)/106,rad=Math.sqrt(1-h*h);coords.push(5.82*rad*Math.cos(az),4.05*h,5.82*rad*Math.sin(az));}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffe8bd,size:.060}));stars.position.set(44,2.05,-72);root.add(stars);
 for(let row=0;row<3;row++)for(const x of [41.2,42.8,45.4,47]){
  const z=-75.6+row*1.5;box(red,x,.48,z,.65,.17,.59);box(row===2&&x===42.8?brass:red,x,.90,z+.25,.65,.74,.13);box(wood,x,.23,z,.16,.46,.23);}
 sign(word('exit'),'↘',48.5,2.48,-74.2,0,1.48);
 const finalLight=dot(44,5.9,-72,.11,0xfff1b8);
 const panes=[0,1].map(i=>{const x=54.35+i*1.25;box(blue,x,1.55,-76.55,1.05,1.2,.11);const m=glow(i?brass:cream,i?new THREE.RingGeometry(.10,.23,24,1,.4,4.9):disk,x,1.6,-76.45);if(!i)m.scale.setScalar(.14);return m;});
 const mask=glow(night,disk,54.35,1.6,-76.47);mask.scale.setScalar(.40);
 const walkerRig=person(56,-58,0xced6db),finger=part(walkerRig.g,cream,.07,.25,.28,.08,.45,.10);finger.rotation.x=1.1;
 const danu=person(41.3,-48.9,blue),ratri=person(46.55,-63.8,red);
 const lantern=group(.36,1.12,.18,danu.g);part(lantern,wood,0,.21,0,.34,.08,.26);part(lantern,wood,0,-.18,0,.34,.08,.26);
 const crescent=glow(0xffcd6f,new THREE.RingGeometry(.08,.19,22,1,.52,5.1),0,0,.15,lantern);
 const shutters=[0,1,2].map(i=>{const g=group(39.02,2.38,-50.37+i*1.12);for(let j=0;j<5;j++)part(g,wood,0,j*.17-.3,0,.14,.12,.92);return g;});
 for(const id of ['slitA','slitB'] as const){const t=sites[id];box(brass,t.x,1.73,t.z,.16,1.22,.16);hoop(t.x,2.47,t.z,.20).rotation.y=Math.PI/2;}
 const handles=[43.1,46.55].map(x=>{const g=group(x,1.35,-64.04);hoop(0,0,0,.43,brass,g);part(g,wood,0,.18,0,.085,.4,.09);part(g,cream,0,.38,.12,.12,.12,.31);box(night,x,.58,-64.12,.81,1.16,.64);return g;});
 const projection=glow(0xc7947d,new THREE.PlaneGeometry(6.9,2.7),44,2.12,-77.64);
 const sunDisk=glow(0xffdc93,disk,44.55,2.1,-77.58);sunDisk.scale.setScalar(.44);
 for(let j=0;j<9;j++){const h=.5+(j*7%5)*.14;box(night,40.95+j*.76,.85+h/2,-77.48,.76,h,.11);}
 const morningLight=new THREE.SpotLight(0xffdda0,0,18,.44,.28,1);
 morningLight.position.set(42.25,4.45,-66.7);morningLight.target.position.set(42.8,.28,-72.6);root.add(morningLight,morningLight.target);
 const sunPatch=glow(0xf7c784,disk,42.8,.016,-72.3);sunPatch.rotation.x=-Math.PI/2;sunPatch.scale.set(1.15,2.35,1);
 const litBack=part(root,0xffcf88,42.8,.88,-72.274,.58,.64,.04);
 const daylight=part(root,cream,42.8,.574,-72.6,.64,.034,.59);
 const beamMaterial=new THREE.MeshBasicMaterial({color:0xffdc9a,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide});
 const ray=new THREE.Mesh(new THREE.BufferGeometry(),beamMaterial);
 ray.geometry.setAttribute('position',new THREE.Float32BufferAttribute([40.0,3.38,-49.25,41.18,3.38,-49.25,43.12,.59,-72.65,40.0,3.38,-49.25,43.12,.59,-72.65,42.48,.59,-72.65],3));root.add(ray);
 const interactions:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'planet78_'+id,label:t.label,shortLabel:t.label,hint:line('hint'),position:v(t.x,t.y,t.z),radius:1.86,enabled:false,onInteract:()=>use(id)};});
 k.finish();let elapsed=0;
 function update(active:boolean,s:PlanetState,room:string,dt:number,reduced:boolean,low:boolean){
  root.visible=active&&inPlanet(room);outside.visible=active&&room==='creative';syncBarriers(s);
  ids.forEach((id,i)=>interactions[i].enabled=active&&sites[id].room===room&&available(s,id));if(!root.visible)return;
  elapsed+=dt;const slow=reduced||s.still;
  practice.rotation.y=s.practice*Math.PI/4;upper.rotation.y=s.upper*Math.PI/4;
  spans[0].visible=s.trial;spans[1].visible=s.bridge;side.visible=s.bridge&&!s.cut;frame.rotation.z=s.cut?.72:0;
  pins.forEach((m,i)=>m.visible=i===0?s.practice===1||s.trial:i===1?s.trial:i===2?s.upper===2||s.bridge:s.bridge);
  stars.visible=!s.dark;starGeo.setDrawRange(0,low?68:250);if(!slow)stars.rotation.y+=dt*.025;
  const path=[v(44,5.7,-72),v(48.48,2.64,-74.11),v(42.80,1.14,-72.33)],t=Math.min(1,s.trail/3);
  finalLight.visible=s.dark&&s.step<12;finalLight.position.copy(path[t<.50?0:1]).lerp(path[t<.50?1:2],t<.5?t*2:(t-.5)*2);
  mask.visible=s.covered;mask.position.x=s.pane?55.60:54.35;panes[0].visible=!(s.covered&&!s.pane);panes[1].position.y=1.66+(slow?0:.1*Math.sin(elapsed*2));
  const w=walker(s);walkerRig.g.visible=s.bridge&&s.step<7;walkerRig.g.position.set(w.x,ground('hall78',w,true,true),w.z);
  walkerRig.g.children.forEach(m=>m.visible=m===finger||w.reveal>(walkerRig.arms.includes(m as THREE.Group)?.32:.72));
  const escort=s.step>=11?1:s.escort;const outsideAt=s.step>=11&&room==='terrace78'||s.step===12;
  ratri.g.position.set(outsideAt?41.56:46.55+(42.8-46.55)*escort,outsideAt?1.12:s.seated?-.18:0,outsideAt?-48.85:-63.8-8.8*escort);
  ratri.g.rotation.y=outsideAt?1.4:escort>0?Math.PI:0;
  const sleeveOnly=room==='dome78'&&s.step<8;
  ratri.g.children.forEach(m=>m.visible=!sleeveOnly||m===ratri.arms[1]);
  ratri.legs.forEach(l=>l.rotation.x=s.seated&&!outsideAt?-1.17:0);
  ratri.arms[1].rotation.x=s.stopped&&s.step<10?-.26:-.86+Math.sin(elapsed*3)*.28;
  const guiding=s.step>=10&&(s.step<11||room==='booth78'||room==='dome78'||s.step===12);
  const usherWalk=ramp(escort*1.55);
  danu.g.position.set(guiding?45.28-3.45*usherWalk:s.step<11?38.67:40.74,guiding?0:1.12,guiding?-65.5-6.5*usherWalk:-49.2+(s.step<8?1.38*Math.sin(elapsed*1.3):0));
  danu.g.rotation.y=guiding?-1.0:Math.PI/2;
  danu.arms[1].rotation.x=-.8;crescent.visible=s.step<12;
  shutters.forEach((g,i)=>g.rotation.y=(i===1?s.found:s.step===7&&s.inspected===i||(i===0?s.open>=1:s.open>=2))?1.34:0);
  const film=s.step>=11?1:s.step===10?s.sun:s.stopped?.48:.44+Math.sin(elapsed*.55)*.23;
  handles[0].rotation.z=s.gripped?-(s.drive*7+s.sun*8):s.phase*2.095;handles[1].rotation.z=s.stopped?0:-elapsed*2.1;
  projection.visible=!s.dark||s.step>=8;sunDisk.visible=projection.visible;sunDisk.position.y=1.15+film*1.8;daylight.visible=ray.visible=sunPatch.visible=litBack.visible=s.step===12;
  morningLight.intensity=s.open*34;sun.intensity=.78+s.open*.24;
  if(s.step===12){sunDisk.scale.setScalar(.62);projection.material.color.setHex(0xf9c595);}else{sunDisk.scale.setScalar(.44);projection.material.color.setHex(0xc7947d);}
 }
 const target=v(0,0,0);
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  if(!root.visible)return null;for(const [obj,key] of [[danu.g,'danu'],[ratri.g,'operator'],[walkerRig.g,'walker']] as const){if(!obj.visible)continue;
   obj.getWorldPosition(target);target.y+=1.35;if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.68,maxDistance:9}).captured)return {id:'planet78_'+key,title:line(key),category:'horror' as const};}return null;
 }
 return {update,interactables:interactions,colliders:[...k.colliders,...barriers,gate],syncBarriers,photoSubject,light:finalLight.position};
}
