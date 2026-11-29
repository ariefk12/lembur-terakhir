import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {displayText} from './language';
import {line,type Copy} from './batik-script';
import {sites,batikRooms,batikDoors,inBatik,height,type Site} from './batik-layout';
import {available,wetContact,palmX,type BatikState} from './batik-case';
import {drawBatik,textile,mural} from './batik-art';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';
const wood=0x896049,indigo=0x365869,ivory=0xeed5a5,copper=0xc4855e,teal=0x758e84,iron=0x38484a,skin=0xbb8d71;
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
export function buildBatik(scene:THREE.Scene,use:(id:Site)=>void){
 const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
 const k=createRoomScenery(root),o=createRoomScenery(office),{box,part,sign}=k;
 const group=(x:number,y:number,z:number,parent=root)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const word=(id:Copy)=>displayText(line(id));
 const materials=new Map<number,THREE.MeshLambertMaterial>();
 function solid(g:THREE.Object3D,geo:THREE.BufferGeometry,x:number,y:number,z:number,col:number){
  if(!materials.has(col))materials.set(col,new THREE.MeshLambertMaterial({color:col,emissive:col,emissiveIntensity:.10}));
  const m=new THREE.Mesh(geo,materials.get(col));m.position.set(x,y,z);g.add(m);return m;}
 const disc=new THREE.CylinderGeometry(1,.90,1,20),sphere=new THREE.SphereGeometry(1,12,9),ring=new THREE.TorusGeometry(1,.07,7,24);
 function bowl(x:number,z:number,r:number,col:number){const m=solid(root,disc,x,.55,z,col);m.scale.set(r,.83,r);const rim=solid(root,ring,x,.99,z,copper);rim.scale.setScalar(r);rim.rotation.x=-Math.PI/2;const liquid=solid(root,disc,x,.985,z,indigo);liquid.scale.set(.91*r,.025,.91*r);return liquid;}
 function figure(x:number,z:number,coat:number,parent=root){const g=group(x,0,z,parent);
  const body=solid(g,disc,0,.91,0,coat);body.scale.set(.27,.84,.22);const head=solid(g,sphere,0,1.55,0,skin);head.scale.set(.185,.232,.17);const hair=solid(g,sphere,0,1.72,-.02,iron);hair.scale.set(.20,.13,.19);
  for(const dx of [-.075,.075])part(g,iron,dx,1.575,.151,.044,.025,.023);
  part(g,0x885749,.015,1.466,.151,.070,.016,.016);part(g,copper,-.14,1.15,.165,.04,.27,.04);
  const arms=[-.28,.28].map(dx=>{const a=group(dx,1.27,0,g);part(a,coat,0,-.20,0,.15,.4,.16);part(a,skin,0,-.46,.02,.13,.15,.14);return a;});
  const legs=[-.11,.11].map(dx=>part(g,iron,dx,.27,0,.16,.54,.18));return {g,arms,legs};}
 function art(w:number,h:number,x:number,y:number,z:number,angle=0,parent=root){
  const c=document.createElement('canvas');c.width=480;c.height=220;const ctx=c.getContext('2d')!,tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=angle;parent.add(mesh);
  return {mesh,ctx,tex};}
 const swatches=[0,1,2].map(i=>{const a=art(1.72,2.34,0,-1.17,0);textile(a.ctx,480,220,i);a.tex.needsUpdate=true;root.remove(a.mesh);return a.mesh;});
 function fabric(x:number,y:number,z:number,i:number,yaw=0){const rail=group(x,y,z);rail.rotation.y=yaw;rail.add(swatches[i%3].clone());return rail;}
 function furniture(x:number,z:number,w:number,d:number){box(wood,x,.83,z,w,.12,d,true);for(const dx of [-1,1])for(const dz of [-1,1])box(iron,x+dx*(w/2-.15),.4,z+dz*(d/2-.12),.11,.8,.12);}
 function plaque(id:Site,yaw=0){const t=sites[id];sign(displayText(t.label),word('short'),t.x,t.y+1.04,t.z-.45*Math.cos(yaw),yaw,2.22);}
 const officeArt=art(1.82,.93,15.145,1.55,-17.67,-Math.PI/2,office);
 const surround=o.part(office,wood,15.24,1.55,-17.67,.10,1.05,1.94);o.box(indigo,15.28,1.22,-16.47,.12,2.44,.85);
 const doorLamp=o.part(office,ivory,15.17,2.42,-16.55,.09,.08,.72);
 const nameplate=o.sign('NINGSIH',word('credit'),15.14,.93,-17.67,-Math.PI/2,.92);
 const visitor=figure(14.05,-18.25,teal,office),commuter=figure(14.18,-16.76,wood,office);
 const curtainOffice=group(15.13,2.33,-16.55,office);const panel=swatches[1].clone();panel.scale.set(.62,.83,1);panel.position.y=-.92;curtainOffice.rotation.y=-Math.PI/2;curtainOffice.add(panel);
 o.finish();
 root.add(new THREE.HemisphereLight(0xffedd4,0x9db0a5,1.66));
 const sun=new THREE.DirectionalLight(0xffd69b,.95);sun.position.set(-4,12,-95);sun.target.position.set(-20,0,-104);root.add(sun,sun.target);
 const walls=new Set<string>();
 for(const r of batikRooms){const {minX:a,maxX:b,minZ:c,maxZ:d}=r.bounds,x=(a+b)/2,z=(c+d)/2;
  box(r.color,x,-.10,z,b-a,.2,d-c);
  for(let i=a+.34;i<b;i+=1.6)box(r.id==='rain79'?teal:0x937e68,i,.007,z,.026,.012,d-c);
  if(r.id!=='rain79'){box(0x756b5a,x,4.34,z,b-a,.16,d-c);for(let xx=a+.7;xx<b;xx+=3.15)box(wood,xx,4.11,z,.17,.26,d-c);
   box(ivory,x,3.93,z,1.35,.08,.27);}
  for(const [axis,n,l,h] of [['x',a,c,d],['x',b,c,d],['z',c,a,b],['z',d,a,b]] as const){
   const key=[axis,n,l,h].join('/');if(walls.has(key))continue;walls.add(key);
   const wall=(lo:number,hi:number)=>{if(hi<=lo)return;const mid=(lo+hi)/2,len=hi-lo;
    box(0x687974,axis==='x'?n:mid,2.01,axis==='x'?mid:n,axis==='x'?.18:len,4.02,axis==='x'?len:.18,true);
    box(wood,axis==='x'?n:mid,.59,axis==='x'?mid:n,axis==='x'?.21:len,.13,axis==='x'?len:.21);};
   let prev:number=l;
   for(const door of batikDoors.filter(e=>e.axis===axis&&e.position[axis]===n)){const pos=door.position[axis==='x'?'z':'x'];if(pos<l||pos>h)continue;
    wall(prev,pos-1.30);box(wood,axis==='x'?n:pos,3.52,axis==='x'?pos:n,axis==='x'?.19:2.6,.98,axis==='x'?2.6:.19);prev=pos+1.30;}wall(prev,h);
  }
  sign(displayText(r.name),word('short'),x,3.13,c+.135,0,2.86);
 }
 const display=art(3.2,1.46,-26,1.7,-108.12);
 for(const x of [-27.75,-24.25])box(wood,x,1.26,-108.15,.12,2.52,.16);box(copper,-26,2.52,-108.15,3.65,.11,.14);
 furniture(-14.8,-107.18,4.0,1.2);const practice=art(2.30,1.02,-14.8,1.25,-107.40);practice.mesh.rotation.x=-.78;
 const nib=solid(root,disc,-13.10,1.00,-106.99,copper);nib.scale.set(.10,.20,.1);nib.rotation.z=-.95;
 box(wood,-13.25,.97,-107.02,.44,.06,.06);
 bowl(-3.9,-107.38,.98,copper);const lastBath=bowl(-1.65,-107.5,.77,teal);
 furniture(.45,-106.99,2.2,.95);const test=art(1.5,.76,-3.35,1.63,-107.68);
 for(let i=0;i<3;i++){const reel=solid(root,disc,-.2+i*.47,.99,-107,ivory);reel.scale.set(.15,.27,.15);}
 const rackSamples=art(2.08,.98,6.14,1.68,-100.94,Math.PI);box(wood,6.15,2.32,-100.94,2.35,.10,.12);
 for(let i=0;i<37;i++){const x=6.8+(i+.5)*9.7/37,y=height('rails79',{x,z:-108});box(wood,x,y-.08,-108.47,.28,.16,2.10);
  if(i%4===0){box(iron,x,y+.51,-107.39,.055,.98,.055);box(copper,x,y+.98,-107.4,.32,.07,.07);}}
 box(iron,11.65,2.72,-105.02,10.3,.1,.12);
 const cloths=[0,1,2,3].map((i)=>fabric(8.6+i*1.75,2.58,-105.02,i));const railHandle=part(root,copper,7.53,1.18,-104.18,.52,.12,.15);
 for(let i=0;i<2;i++){box(wood,8.8+i*4.8,.74,-100.16,2.9,1.48,1.52,true);}
 const palms=group(9.6,1.0,-104.89);for(const dx of [-.18,.18]){const hand=part(palms,ivory,dx,0,0,.15,.21,.055);hand.rotation.z=dx;for(let f=0;f<4;f++)part(palms,ivory,dx-.057+f*.039,.15,0,.024,.14,.04);}
 furniture(12.5,-88.88,3.05,1.30);const drawer=part(root,wood,12.5,.68,-89.53,2.8,.22,.58);
 const stamps=[0,1,2].map(i=>{const g=group(11.61+i*.88,1.02,-89.02);part(g,copper,0,0,0,.57,.12,.46);part(g,wood,0,.16,0,.15,.25,.18);return g;});
 const dul=figure(13.82,-88.14,indigo);dul.g.rotation.y=Math.PI;part(dul.g,ivory,0,.98,.17,.28,.49,.04);
 for(const a of dul.arms){part(a,iron,0,-.50,.089,.105,.072,.02);part(a,indigo,0,-.43,.091,.07,.04,.018);}
 const paper=part(root,ivory,12.5,1.12,-89.02,.65,.018,.52);
 const sheetRain=art(2.60,1.22,-1.9,.92,-94);sheetRain.mesh.rotation.x=-1.39;furniture(-1.90,-94,3.3,1.58);
 const gutters=[sites.gutterA,sites.gutterB].map((t,i)=>{const g=group(t.x,2.45,t.z);part(g,copper,0,0,0,.17,.14,1.20);box(wood,t.x,1.20,t.z+.18,.13,2.4,.16);
  const lever=part(root,copper,t.x,1.13,t.z+.32,.59,.085,.12);
  const stream=part(root,0xa5c4bd,0,1.2,0,.055,2.4,.055);return {g,lever,stream,i};});
 const rainfall=group(-2,2,-92);for(let j=0;j<23;j++)part(rainfall,0xa5beb7,Math.sin(j*4.1)*5,j%5*.55,Math.cos(j*6.8)*4,.022,.26,.022);
 furniture(-13.9,-88.96,3.36,1.32);const piecing=art(2.65,1.2,-13.9,1.20,-88.96,Math.PI);piecing.mesh.rotation.x=.96;
 const doorFaces=([-29,-26,-23]).map((x,i)=>{const leaf=group(x-.68,0,-86.6);part(leaf,wood,.68,1.26,0,1.31,2.52,.12);for(let j=0;j<4;j++)part(leaf,copper,.68,.43+j*.52,-.08,1.13,.034,.05);
  part(leaf,ivory,i===0?.10:1.22,1.62,-.1,.11,.24,.07);part(leaf,ivory,i===2?1.12:.22,.18,-.11,.12,.11,.10);return leaf;});
 const galleryArt=art(1.44,2.19,-26,1.32,-87.25,Math.PI);
 const ningsih=figure(-26,-87.3,0xad6956);const bun=solid(ningsih.g,sphere,0,1.65,-.18,iron);bun.scale.set(.12,.12,.13);
 for(let i=0;i<4;i++)part(ningsih.g,ivory,-.15+i*.085,.68+(i%2)*.07,.219,.045,.052,.02);
 const skirt=solid(ningsih.g,disc,0,.59,0,indigo);skirt.scale.set(.29,.68,.23);
 const threadFeet=[0,1,2,3,4].map(i=>{const m=solid(root,disc,-26+i*.22+(i%2-.5)*.16,.03,-87.42-i*.23,ivory);m.scale.set(.088,.03,.17);return m;});
 sign(word('gallery'),'NINGSIH',-30.42,2.83,-86.18,Math.PI,1.9);
 const ids=Object.keys(sites) as Site[];
 for(const id of ids){if(['frame','entry','doors','hang','finish'].includes(id))continue;plaque(id,['rack','cabinet','stitch','doors'].includes(id)?Math.PI:0);}
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'batik79_'+id,label:t.label,shortLabel:t.label,hint:line('use'),position:v(t.x,t.y,t.z),radius:1.85,enabled:false,onInteract:()=>use(id)};});
 k.finish();let elapsed=0,signature='';
 function update(active:boolean,s:BatikState,room:string,dt:number,reduced:boolean,low:boolean){
  root.visible=active&&inBatik(room);office.visible=active&&room==='hrd';
  ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));
  if(!root.visible&&!office.visible)return;elapsed+=dt;
  const sig=[room,s.step,s.label,s.unfolded,s.foot,s.bath,s.wax.join(),s.order.join(),s.fold,s.hung,s.ending,s.drain,s.hinge,s.spread].join('/');
  if(signature!==sig){signature=sig;
   const paint=(a:ReturnType<typeof art>,fn:()=>void)=>{fn();a.tex.needsUpdate=true;};
   if(office.visible)paint(officeArt,()=>mural(officeArt.ctx,s));
   if(room==='sample79')paint(display,()=>s.unfolded?drawBatik(display.ctx,'sample',s):mural(display.ctx,s));
   if(room==='rails79')paint(rackSamples,()=>drawBatik(rackSamples.ctx,'rack',s));
   if(room==='pattern79')paint(practice,()=>drawBatik(practice.ctx,'desk',s));
   if(room==='baths79')paint(test,()=>drawBatik(test.ctx,'vat',s));
   if(room==='seams79')paint(piecing,()=>drawBatik(piecing.ctx,'stitch',s));
   if(room==='gallery79')paint(galleryArt,()=>mural(galleryArt.ctx,s));
   if(room==='rain79'){textile(sheetRain.ctx,480,220,2);if(s.spread){
     if(s.drain===2){sheetRain.ctx.strokeStyle='#fff2c9';sheetRain.ctx.lineWidth=10;sheetRain.ctx.beginPath();sheetRain.ctx.moveTo(40,170);sheetRain.ctx.lineTo(170,165);sheetRain.ctx.lineTo(208,132);sheetRain.ctx.lineTo(430,132);sheetRain.ctx.stroke();}
     if(s.hinge===1){sheetRain.ctx.fillStyle='#ffe9bb';sheetRain.ctx.fillRect(356,41,36,23);sheetRain.ctx.fillRect(356,91,36,22);}}
    sheetRain.tex.needsUpdate=true;}
  }
  const slide=s.step>0&&s.step<12?-.65:0;officeArt.mesh.position.z=surround.position.z=-17.67+slide;doorLamp.visible=s.step>0;
  officeArt.mesh.visible=surround.visible=s.ending!=='curtain';
  nameplate.visible=visitor.g.visible=s.ending==='framed';curtainOffice.visible=commuter.g.visible=s.ending==='curtain';
  const cycle=(elapsed%7)/7;commuter.g.position.z=-18.2+cycle*2.5;commuter.g.rotation.y=.13;visitor.g.rotation.y=1.6;curtainOffice.rotation.x=s.ending==='curtain'?.43*Math.max(0,1-Math.abs(cycle-.65)*4):0;
  if(!root.visible)return;
  const motion=reduced?0:1;cloths.forEach((g,i)=>{const contact=wetContact(s),curl=s.rail%5>=.9&&s.rail%5<1.55;
   g.position.x=8.65+i*(s.separated?2.45:contact?1.62:1.89);g.rotation.z=motion*(curl?.12*Math.sin(i+1):.035*Math.sin(elapsed+i));g.position.y=2.59+(curl?.12:0);});
  railHandle.rotation.z=s.separated?1.03:0;palms.visible=s.original;const transfer=(palmX(s)-9.35)/4.48;
  palms.position.set(palmX(s),1.38+Math.sin(transfer*Math.PI)*.30,-104.94);
  lastBath.material.color.setHex(s.bath==='raw'?teal:s.bath==='dyed'?indigo:ivory);
  stamps.forEach((g,i)=>g.visible=!s.carried||i!==s.stamp);drawer.position.z=s.returned?-89.40:-89.7;
  paper.visible=s.paper;paper.position.x=11.61+s.stamp*.88;dul.arms[0].rotation.x=s.paper?-1.13:s.carried?-.79:-.28;
  sheetRain.mesh.visible=s.spread;rainfall.position.y=2-(elapsed%1);rainfall.visible=!low&&!reduced;
  gutters.forEach(({g,stream,lever,i})=>{const setting=i?s.hinge:s.drain,t=i?sites.gutterB:sites.gutterA;
   const correct=setting===(i?1:2),dx=correct?(i?-1.5:-2.35):t.x+.90*(setting-1),dz=correct?-94:t.z+.8;
   g.rotation.y=Math.atan2(dx-t.x,dz-t.z);lever.rotation.z=(setting-1)*.55;
   const start=v(t.x,2.42,t.z),end=v(dx,correct?.95:.05,dz),dir=end.clone().sub(start);stream.position.copy(start).lerp(end,.5);stream.scale.y=dir.length();stream.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());});
  doorFaces.forEach((g,i)=>g.rotation.y=s.door===i?1.10:0);
  galleryArt.mesh.visible=s.hung;galleryArt.mesh.scale.x=s.hung?Math.max(.58,1-s.exitTime*.11):1;
  ningsih.g.visible=s.hung;const f=Math.min(1,s.exitTime/2.7);ningsih.g.position.set(-26+f*1.04,0,-87.23-1.18*f);
  ningsih.g.rotation.y=Math.PI-.65*f;ningsih.arms[1].rotation.x=-.43*f;ningsih.legs.forEach((leg,i)=>leg.rotation.x=f<1?Math.sin(f*15+i*Math.PI)*.36:0);
  threadFeet.forEach((m,i)=>m.visible=s.hung&&s.exitTime>i*.46);
 }
 const target=v(0,0,0);
 function photoSubject(cam:THREE.PerspectiveCamera,cols:THREE.Box3[]){
  if(!root.visible)return null;
  for(const [g,key,dy] of [[ningsih.g,'ningsih',1.45],[dul.g,'dul',1.44],[palms,'seep',.1]] as const){if(!g.visible)continue;g.getWorldPosition(target);target.y+=dy;
   if(checkAnomalyPhotoFraming({camera:cam,target,colliders:cols,hasAnomaly:true,ndcMargin:.68,maxDistance:9}).captured)return {id:'batik79_'+key,title:line(key),category:'horror' as const};}return null;
 }
 return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
