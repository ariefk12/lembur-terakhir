import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {displayText} from './language';
import {line,type Copy} from './kite-script';
import {available,flightRoom,gust,type KiteState} from './kite-case';
import {kiteRooms,kiteDoors,inKite,sites,roofHeight,ringPosition,type Site} from './kite-layout';
import {drawBird,drawView,word} from './kite-art';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';
const steel=0x48616b,wood=0x987352,bamboo=0xc3a06a,ink=0x344752,cloth=0xbc6254,cream=0xf0dfb1,teal=0x61918b,gold=0xdeaf64,skin=0xb98b73;
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
export function buildKite(scene:THREE.Scene,use:(id:Site)=>void){
 const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
 const k=createRoomScenery(root),o=createRoomScenery(office),{box,part,sign}=k;
 const g=(x:number,y:number,z:number,parent=root)=>{const q=new THREE.Group();q.position.set(x,y,z);parent.add(q);return q;};
 const sphere=new THREE.SphereGeometry(1,12,9),disc=new THREE.CylinderGeometry(1,1,1,20),materials=new Map<number,THREE.MeshLambertMaterial>();
 function solid(parent:THREE.Group,geom:THREE.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(!materials.has(c))materials.set(c,new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15}));const m=new THREE.Mesh(geom,materials.get(c));
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function screen(x:number,y:number,z:number,w:number,h:number,angle:number,parent=root){
  const canvas=document.createElement('canvas');canvas.width=420;canvas.height=170;const ctx=canvas.getContext('2d')!;
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));mesh.position.set(x,y,z);mesh.rotation.y=angle;parent.add(mesh);
  return {ctx,tex,mesh};
 }
 function reel(parent:THREE.Group,x:number,y:number,z:number,size=1){const r=g(x,y,z,parent);
  for(const dx of [-.18,.18])solid(r,disc,wood,dx,0,0,.17,.045,.17).rotation.z=Math.PI/2;
  solid(r,disc,gold,0,0,0,.125,.34,.125).rotation.z=Math.PI/2;part(r,cream,.20,.12,0,.07,.035,.032);r.scale.setScalar(size);return r;}
 function tea(parent:THREE.Group,x:number,y:number,z:number){const q=g(x,y,z,parent);solid(q,disc,cream,0,.09,0,.12,.18,.12);
  solid(q,disc,teal,0,.189,0,.127,.018,.127);solid(q,sphere,gold,0,.212,0,.029,.021,.029);part(q,cream,.13,.10,0,.065,.07,.044);return q;}
 function figure(x:number,z:number,coat:number,parent=root){const q=g(x,0,z,parent);
  solid(q,disc,coat,0,.93,0,.25,.84,.19);solid(q,sphere,skin,0,1.55,0,.18,.218,.166);solid(q,sphere,ink,0,1.72,-.02,.19,.13,.18);
  for(const dx of [-.072,.072]){part(q,ink,dx,1.565,.15,.032,.026,.026);part(q,ink,dx*1.6,.27,0,.13,.54,.17);}
  const arms=[-.27,.27].map(dx=>{const a=g(dx,1.27,0,q);part(a,coat,0,-.19,0,.14,.37,.15);part(a,skin,0,-.445,.03,.13,.18,.13);return a;});
  return {q,arms};
 }
 function table(x:number,z:number,w:number,d:number,h=.86){box(wood,x,h,z,w,.12,d,true);for(const dx of [-1,1])for(const dz of [-1,1])box(bamboo,x+dx*(w/2-.12),h/2,z+dz*(d/2-.11),.10,h,.10);}
 const spool=reel(office,16.35,.98,28.78,1.48);o.box(wood,16.35,.44,28.82,1.14,.88,.69,true);
 const officeView=screen(16.36,1.77,29.19,1.50,.66,Math.PI,office),officeCup=tea(office,15.02,.83,28.62),officeReward=reel(office,15.02,1,28.64,1.21);
 for(const dx of [-.058,.058])part(officeReward,ink,dx,.128,0,.032,.015,.18);
 o.box(wood,15.02,.40,28.7,.79,.80,.60,true);o.finish();
 root.add(new THREE.HemisphereLight(0xffdbac,0x8799a8,1.68));const sun=new THREE.DirectionalLight(0xffdcac,1.00);sun.position.set(-23,15,-155);sun.target.position.set(5,0,-147);root.add(sun,sun.target);
 const walls=new Set<string>();
 for(const r of kiteRooms){const {minX:a,maxX:b,minZ:c,maxZ:d}=r.bounds,x=(a+b)/2,z=(c+d)/2;
  box(r.color,x,-.08,z,b-a,.16,d-c);
  for(let i=a+.4;i<b;i+=1.18)box(r.id==='roof81'?steel:0xa39379,i,.007,z,.025,.011,d-c);
  if(['shop81','tank81','slats81','hut81'].includes(r.id)){box(steel,x,4.07,z,b-a,.14,d-c);for(let xx=a+.55;xx<b;xx+=3)box(wood,xx,3.9,z,.17,.2,d-c);}
  for(const [axis,n,lo,hi] of [['x',a,c,d],['x',b,c,d],['z',c,a,b],['z',d,a,b]] as const){const key=[axis,n,lo,hi].join('/');if(walls.has(key))continue;walls.add(key);
   const link=kiteDoors.find(e=>e.axis===axis&&e.position[axis]===n&&e.position[axis==='x'?'z':'x']>lo&&e.position[axis==='x'?'z':'x']<hi),ctr=link?.position[axis==='x'?'z':'x'];
   for(const [l,h] of ctr===undefined?[[lo,hi]]:[[lo,ctr-1.4],[ctr+1.4,hi]]){
    const exterior=axis==='z'&&(n===-166||n===-142)||axis==='x'&&(n===-32||n===16),high=exterior?.98:2.30;
    box(0x838f87,axis==='x'?n:(l+h)/2,high/2,axis==='x'?(l+h)/2:n,axis==='x'?.16:h-l,high,axis==='z'?.16:h-l,true);
    box(wood,axis==='x'?n:(l+h)/2,high+.02,axis==='x'?(l+h)/2:n,axis==='x'?.20:h-l,.09,axis==='z'?.20:h-l);}
  }sign(displayText(r.name),word('short'),x,2.6,c+.14,0,2.9);
 }
 const landscape=screen(-8,6.7,-166.9,51,14,0);
 {const c=landscape.ctx;const sky=c.createLinearGradient(0,0,0,170);sky.addColorStop(0,'#465f7b');sky.addColorStop(.65,'#daa993');sky.addColorStop(1,'#e6c792');c.fillStyle=sky;c.fillRect(0,0,420,170);
  c.fillStyle='#f1cf9d';c.beginPath();c.arc(315,67,11,0,7);c.fill();for(let j=0;j<21;j++){const x=j*23-12,y=104+9*Math.sin(j*4);
   c.fillStyle=j%2?'#718287':'#68777f';c.fillRect(x,y,32,80);c.beginPath();c.moveTo(x-3,y);c.lineTo(x+13,y-13);c.lineTo(x+35,y);c.fill();
   c.fillStyle='#d3b384';c.fillRect(x+9,y+11,4,7);}landscape.tex.needsUpdate=true;}
 const far=landscape.mesh.clone();far.position.z=-141.2;far.rotation.y=Math.PI;root.add(far);
 for(const x of [-28,-24])box(bamboo,x,1.33,-163.2,.11,2.66,.12);
 box(cream,-26,2.37,-163.2,4.1,.035,.035);box(0xe4dec4,-26,1.34,-164.15,4.40,2.45,.12);
 const shadow=screen(-26,1.70,-164.06,1.27,.70,0);shadow.ctx.clearRect(0,0,420,170);drawBird(shadow.ctx,210,87,0,3.6);
 shadow.ctx.globalCompositeOperation='source-in';shadow.ctx.fillStyle='#677267';shadow.ctx.fillRect(0,0,420,170);shadow.tex.needsUpdate=true;
 (shadow.mesh.material as THREE.MeshBasicMaterial).transparent=true;const drillShadow=shadow.mesh;
 const rini=figure(10.96,-144.12,cloth);rini.q.rotation.y=Math.PI;solid(rini.q,sphere,ink,0,1.58,-.17,.12,.15,.12);const riniReel=reel(rini.arms[0],0,-.44,.11,.73);
 const spare=figure(-24.96,-163.02,cloth);reel(spare.arms[0],0,-.44,.11,.76);
 table(-14,-163.12,3.16,1.10);for(let j=0;j<6;j++)part(root,bamboo,-14.95+j*.13,1,-163.08,.04,.043,.80);
 const blades=g(-13.02,1.41,-163.11);for(let i=0;i<4;i++){const blade=g(0,0,0,blades);blade.rotation.z=i*Math.PI/2;part(blade,teal,0,.21,0,.13,.32,.04);}
 for(const x of [-3.5,-.75])for(const z of [-164.6,-163.1])box(steel,x,1.28,z,.14,2.56,.14);
 solid(root,disc,teal,-2.12,2.92,-163.85,1.67,1.2,.95);box(bamboo,-.38,1.69,-162.58,.08,3.38,.09);
 const ribbons=[0,1,2].map(i=>{const q=g(-.38,3.11-i*.63,-162.58);part(q,[gold,cloth,cream][i],.39,0,0,.78,.11,.04);return q;});
 for(let i=0;i<36;i++){const x=4.03+i*.335;const y=roofHeight('roof81',{x,z:-159.8});box(0x87959a,x,y-.09,-160.1,.34,.18,7);
  if(i%2===0)box(steel,x,y+.011,-160.1,.036,.042,7);}
 for(const t of [sites.nook1,sites.nook2,sites.nook3]){box(wood,t.x,.86,t.z-.73,1.78,.55,.16);box(steel,t.x,2.75,t.z-.61,1.85,.08,1.07);}
 const louvers=[sites.vent1,sites.vent2].map(t=>{const q=g(t.x,1.28,t.z+.36);for(let i=0;i<4;i++)part(q,wood,0,(i-1.5)*.20,0,1.20,.11,.15);return q;});
 const floorShadow=part(root,ink,-4.6,.036,-149.55,.86,.026,.42);floorShadow.rotation.y=-.4;
 const collector=figure(0,0,0x4e5354);collector.q.scale.set(.75,1.15,.75);const ruffles=Array.from({length:9},(_,i)=>{const a=g((i%3-1)*.15,1.4-Math.floor(i/3)*.20,-.16,collector.q);part(a,[gold,cloth,cream][i%3],0,-.24,-.045,.065,.48,.065);return a;});
 const tailShadow=g(-2,.04,-151.38);const torsoShadow=part(tailShadow,0x55615d,0,0,0,.31,.018,.77);torsoShadow.rotation.y=.23;
 for(let i=0;i<6;i++)part(tailShadow,ink,(i-2.5)*.10,0,-.51,.045,.018,.32).rotation.y=(i-2.5)*.14;
 const stolenTail=g(0,.77,0);for(let i=0;i<3;i++)part(stolenTail,[cream,cloth,gold][i],i*.10,0,0,.065,.30,.06);
 table(10.2,-143.9,2.8,1.0);const mugs=[-1,0,1].map(i=>tea(root,10.2+i*.63,.97,-143.8));const teaBird=g(10.15,1.01,-143.99);
 const porchView=screen(10.0,2.17,-142.6,3.25,1.32,Math.PI),hutView=screen(-26.1,2.12,-142.65,3.28,1.33,Math.PI);
 for(const x of [-27.85,-24.37])box(wood,x,1.73,-142.65,.13,2.64,.13);table(-26.12,-144.36,2.25,.75);
 const darma=figure(-27.41,-144.44,teal);darma.q.rotation.y=Math.PI*.87;const flask=g(.04,-.44,.11,darma.arms[1]);solid(flask,disc,teal,0,0,0,.083,.34,.083);solid(flask,disc,cream,0,.18,0,.086,.036,.086);
 const hutCup=tea(root,-26.62,.96,-144.38),morning=figure(-25.18,-144.2,0x958253);morning.q.rotation.y=Math.PI;reel(morning.arms[1],0,-.43,.11,.70);
 const visit=figure(9.04,-144.3,teal);visit.q.rotation.y=-Math.PI*.76;
 const lights=[0,1].map(i=>part(root,gold,-26.52+i*.70,3.07,-142.75,.26,.20,.12));
 const distant=[0,1].map(i=>part(root,gold,-15.05+i*.80,2.53,-142.42,.3,.25,.10));
 const ad=g(-14.58,2.20,-143.46);for(let i=0;i<6;i++)part(ad,i%2?0x728c8d:0x677981,-1.36+i*.54,0,0,.50,1.64,.085);
 for(const x of [-16.07,-13.09])box(steel,x,1.23,-143.49,.14,2.46,.16);
 const stand=g(-15.85,0,-147.3);part(stand,bamboo,0,.67,-.44,.08,1.34,.08);reel(stand,0,1.32,-.44,.62);
 for(let i=0;i<18;i++){const a=i*Math.PI/9;part(stand,gold,Math.sin(a)*.80,.025,Math.cos(a)*.80,.14,.025,.09);}
 const birdTextures=[10,0,-3].map(sag=>{const texture=document.createElement('canvas');texture.width=192;texture.height=160;drawBird(texture.getContext('2d')!,96,78,0,2.1,sag);
  const tex=new THREE.CanvasTexture(texture);tex.colorSpace=THREE.SRGBColorSpace;return tex;});
 const bird=new THREE.Sprite(new THREE.SpriteMaterial({map:birdTextures[1],transparent:true,depthWrite:false,toneMapped:false}));bird.scale.set(1.63,1.35,1);root.add(bird);
 const folded=bird.clone();teaBird.add(folded);folded.scale.set(.84,.62,1);
 const poleBird=bird.clone();poleBird.scale.set(.63,.49,1);root.add(poleBird);
 const pole=part(root,bamboo,-13.7,1.24,-144.45,.07,2.48,.065);
 const stringGeometry=new THREE.BufferGeometry(),vertices=new Float32Array(15*3);stringGeometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
 const string=new THREE.Line(stringGeometry,new THREE.LineBasicMaterial({color:0xf8dfb1}));string.frustumCulled=false;root.add(string);
 const ids=Object.keys(sites) as Site[];
 for(const id of ['back','lesson','fan','vane','nook1','nook2','nook3','vent1','vent2','demo','chair','board'] as const){
  const t=sites[id],south=['demo','chair','board'].includes(id);sign(displayText(t.label),word('short'),t.x+(id==='demo'||id==='chair'?1.92:0),t.y+1.16,t.z+(south?.76:-.76),south?Math.PI:0,1.62);}
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'kite81_'+id,label:t.label,shortLabel:t.label,hint:line('use'),position:v(t.x,t.y+(t.room==='roof81'?roofHeight(t.room,t):0),t.z),radius:1.9,enabled:false,onInteract:()=>use(id)};});
 k.finish();let clock=0,paintTime=-1,paintKey='';const eye=v(0,0,0),target=v(0,0,0);
 function update(active:boolean,s:KiteState,room:string,p:{x:number;z:number},dt:number,reduced:boolean){
  root.visible=active&&inKite(room);office.visible=active&&room==='guard_post';
  ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));if(!root.visible&&!office.visible)return;
  clock+=dt;const sceneKey=room+'/'+s.step+'/'+s.observed+'/'+s.fix+'/'+s.tension;
  if(sceneKey!==paintKey||clock-paintTime>.14){
   paintKey=sceneKey;paintTime=clock;
   const replay=s.step===6||s.step===7,dip=replay?Math.min(1,s.observed):Math.floor(clock/2)%2;
   const time=replay?s.film:clock%2;
   for(const [screen,watch] of [[officeView,true],[porchView,false],[hutView,true]] as const){
    if(screen===officeView?!office.visible:screen===porchView?room!=='kitchen81':room!=='hut81')continue;
    drawView(screen.ctx,watch,dip,time,s.step>=9?s.fix:'',reduced);
    if(screen!==officeView&&(s.dips===2||s.step>=11)){const c=screen.ctx;for(let i=0;i<2;i++){
     const on=s.step>=11||(i===0?s.reply>.14&&(reduced||s.reply<1.35):s.reply>2&&s.reply<3.55);
     c.fillStyle=on?'#ffd577':'#4f605b';c.beginPath();c.arc(365+i*23,125,7,0,Math.PI*2);c.fill();}}
    screen.tex.needsUpdate=true;}
  }
  spool.rotation.x=reduced?.20:clock*1.35;officeCup.visible=s.step===12&&s.choice==='kitchen';officeReward.visible=s.step===12&&s.choice==='hut';
  if(!root.visible)return;const wave=reduced?0:Math.sin(clock*2.25);
  blades.rotation.z=reduced?s.knot*.30:clock*4.5;ribbons.forEach((r,i)=>r.rotation.z=(clock%3>i*.48&&clock%3<1.55+i*.48)?-.12:-1.12);
  rini.arms[0].rotation.x=s.flying?-1.34:-.78+wave*.13;riniReel.visible=s.step<9;spare.q.visible=s.step<=2;spare.arms[1].rotation.x=-1.15;
  collector.q.visible=s.step>=4&&s.step<=6&&room===(s.route==='roof'?'roof81':'slats81');const encounter=s.route==='roof'?sites.roofGhost:sites.lowGhost;
  const away=s.trick==='decoy'?2.4:s.trick==='still'?1.65:s.stolen?-1.0:s.waiting?-.35*s.quiet:0;
  collector.q.position.set(encounter.x+away,s.route==='roof'?.64:0,encounter.z-1.55+(s.stolen?.48:0));collector.q.rotation.y=s.trick?.94:0;
  tailShadow.visible=collector.q.visible&&room==='slats81';tailShadow.position.x=collector.q.position.x;tailShadow.rotation.y=collector.q.rotation.y;
  ruffles.forEach((a,i)=>a.rotation.x=s.encounter&&!s.waiting?-1.89:-.32+wave*.09*Math.cos(i));
  const ret=s.route==='roof'?sites.roofTail:sites.lowTail;stolenTail.visible=s.stolen;stolenTail.position.set(ret.x,.82+roofHeight(ret.room,ret),ret.z);
  louvers.forEach((a,i)=>a.rotation.x=s.vent===i+1?1.22:0);floorShadow.visible=room==='slats81';floorShadow.position.set(-4.75+3.09*s.shadow,.032,-149.55+1.54*s.shadow);
  const tension=s.tension,practice=room==='yard81',liveBird=flightRoom(s,room);
  bird.visible=liveBird||practice&&s.step<=2||room==='shop81'&&s.step===2;string.visible=liveBird;
  const bx=practice?-26:room==='shop81'?-14.35:p.x+.55,bz=practice?-163.72:room==='shop81'?-162.95:p.z+(room==='board81'||room==='hut81'?3.45:-3.1);
  bird.position.set(bx+(reduced?0:.17*Math.sin(clock)),room==='shop81'?1.63:2.45+tension*.64+(room==='roof81'?.87:0),bz);
  bird.material.map=birdTextures[tension];bird.material.rotation=room==='shop81'?(2-s.knot)*.29:tension===0?-.56:tension===2?wave*.13:.04;bird.scale.set(1.63,1.35-(tension===0?.27:0),1);
  if(string.visible){for(let i=0;i<15;i++){const t=i/14;vertices[3*i]=p.x+(bird.position.x-p.x)*t;vertices[3*i+1]=(1.08+roofHeight(room,p))*(1-t)+bird.position.y*t-Math.sin(Math.PI*t)*[.83,.23,.012][tension];vertices[3*i+2]=p.z+(bird.position.z-p.z)*t;}stringGeometry.attributes.position.needsUpdate=true;}
  drillShadow.position.y=1.30+s.tension*.38;drillShadow.rotation.z=tension===0?-.56:.03;
  ad.rotation.x=s.fix==='slat'?1.34:0;const ring=ringPosition(s.fix);stand.position.x=ring.x;poleBird.position.set(s.fix==='stand'?-11.65:-13.7,2.56,-144.45);pole.position.x=poleBird.position.x;
  const after=s.step>=11,glow=s.reply;
  lights.forEach((l,i)=>{l.visible=after||(i===0?glow>.14&&(glow<1.35||reduced):glow>2&&glow<3.55);distant[i].visible=l.visible;});
  hutCup.visible=after;darma.arms[1].rotation.x=after?-1.26:room==='hut81'?-.36+wave*.13:-.48;flask.rotation.z=after?.72:-.22;
  mugs.forEach((q,i)=>q.visible=i===0||s.choice==='kitchen');visit.q.visible=s.choice==='kitchen';morning.q.visible=s.choice==='hut';morning.arms[1].rotation.x=s.flying?-1.16:-.65;
  teaBird.visible=s.choice==='kitchen';folded.scale.x=s.step===12?.27:s.folded?.55:.84;
 }
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){if(!root.visible)return null;
  for(const [q,id] of [[rini.q,'rini'],[collector.q,'collector'],[darma.q,'darma']] as const){if(!q.visible)continue;q.getWorldPosition(target);target.y+=1.45;
   if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.70,maxDistance:8}).captured)return {id:'kite81_'+id,title:line(id),category:'horror' as const};}return null;}
 return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders],birdPosition:()=>bird.getWorldPosition(eye)};
}
