import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {displayText} from './language';
import {line,type Copy} from './auction-script';
import {available,cartPose,type AuctionState} from './auction-case';
import {sites,auctionRooms,auctionDoors,inAuction,height,type Site} from './auction-layout';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';

const wood=0x89674f,plank=0xab8663,metal=0x435857,sea=0x467675,cream=0xe3d2a8,rust=0xb16b4c,gold=0xdcb065,skin=0xb38b73;
const vec=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
export function buildAuction(scene:THREE.Scene,use:(id:Site)=>void){
 const market=new THREE.Group(),dock=new THREE.Group();scene.add(market,dock);market.visible=dock.visible=false;
 const k=createRoomScenery(market),o=createRoomScenery(dock),{box,part,sign}=k;
 const group=(x:number,y:number,z:number,parent=market)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const word=(key:Copy)=>displayText(line(key));
 const sphere=new THREE.SphereGeometry(1,12,10),cylinder=new THREE.CylinderGeometry(1,1,1,18);
 const materials=new Map<number,THREE.MeshLambertMaterial>();
 function shape(g:THREE.Group,geo:THREE.BufferGeometry,col:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(!materials.has(col))materials.set(col,new THREE.MeshLambertMaterial({color:col,emissive:col,emissiveIntensity:.12}));
  const m=new THREE.Mesh(geo,materials.get(col));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
 }
 function crate(g:THREE.Group,x:number,y:number,z:number,w=1,col=plank){const c=group(x,y,z,g);
  part(c,col,0,.32*w,0,w,.60*w,.76*w);for(const dx of [-.42,.42])part(c,wood,dx*w,.33*w,.39*w,.07*w,.59*w,.035*w);
  part(c,wood,0,.31*w,.39*w,w,.035*w,.04*w);return c;}
 function fish(g:THREE.Group,x:number,y:number,z:number){shape(g,sphere,0xa7b6a2,x,y,z,.20,.067,.07);part(g,sea,x-.20,y,z,.10,.095,.033).rotation.z=.6;shape(g,sphere,metal,x+.13,y+.02,z+.048,.016,.016,.016);}
 function person(x:number,z:number,coat:number,parent=market){const g=group(x,0,z,parent);
  const torso=shape(g,cylinder,coat,0,.93,0,.26,.86,.21);torso.rotation.z=.025;shape(g,sphere,skin,0,1.59,0,.186,.218,.176);
  shape(g,sphere,metal,0,1.74,-.012,.196,.115,.186);for(const dx of [-.073,.073])part(g,metal,dx,1.59,.16,.032,.019,.021);
  const arms=[-.28,.28].map(dx=>{const a=group(dx,1.29,0,g);part(a,coat,0,-.18,0,.13,.38,.16);part(a,skin,0,-.45,.012,.127,.18,.13);return a;});
  const legs=[-.11,.11].map(dx=>part(g,metal,dx,.27,0,.14,.54,.16));return {g,arms,legs};}
 function table(x:number,z:number,w:number,d:number,h=.86){box(wood,x,h,z,w,.13,d,true);for(const xx of [-1,1])for(const zz of [-1,1])box(metal,x+xx*(w/2-.12),h/2,z+zz*(d/2-.11),.09,h,.10);}
 function paddle(g:THREE.Group){const a=group(0,0,0,g);part(a,wood,0,-.21,0,.055,.36,.078);
  shape(a,sphere,cream,0,.09,0,.205,.24,.048);for(const x of [-.06,.05])part(a,sea,x,.09,-.055,.032,.27,.02);
  const n=sign('9','',0,0,0,0,.28);a.add(n);n.position.set(0,.10,.054);return a;}
 const icebox=crate(dock,21.2,0,43.7,1.38,0xc8cec0),lid=part(icebox,sea,0,.88,0,1.46,.105,1.13);
 o.sign(word('short'),'09',21.2,1.55,44.39,Math.PI,1.65);
 const shutter=group(21.2,0,44.66,dock);
 for(let i=0;i<9;i++)part(shutter,0x72807c,0,.20+i*.25,0,2.3,.21,.11);
 const dockHand=group(21.6,1.08,44.53,dock);part(dockHand,skin,0,0,0,.14,.2,.085);for(let i=0;i<4;i++)part(dockHand,skin,-.051+i*.035,.14,0,.025,.14,.048);
 const token=group(22.8,.66,43.55,dock),bowl=shape(token,sphere,0xc0d4bd,0,.10,0,.36,.17,.29);
 const soup=shape(token,cylinder,0xd5b36e,0,.16,0,.31,.018,.25);const receipt=part(token,cream,0,.075,0,.51,.025,.37);
 o.box(wood,22.8,.31,43.6,.88,.62,.78,true);const signature=o.sign('Samin','6 kg',22.8,.85,43.39,Math.PI,.46);o.finish();
 const hemi=new THREE.HemisphereLight(0xffe4bd,0x91a9ae,1.61);market.add(hemi);
 const sun=new THREE.DirectionalLight(0xffcf96,1.04);sun.position.set(-12,12,-110);sun.target.position.set(-12,0,-130);market.add(sun,sun.target);
 const walls=new Set<string>();
 for(const r of auctionRooms){const {minX:a,maxX:b,minZ:c,maxZ:d}=r.bounds,x=(a+b)/2,z=(c+d)/2;
  box(r.color,x,-.09,z,b-a,.18,d-c);for(let i=a+.65;i<b;i+=1.42)box(0x71807a,i,.003,z,.025,.012,d-c);
  const outdoors=r.id==='quay80'||r.id==='terrace80';if(!outdoors){box(0x738580,x,4.12,z,b-a,.14,d-c);for(let i=a+.55;i<b;i+=2.9)box(wood,i,3.94,z,.15,.22,d-c);box(cream,x,3.78,z,1.3,.08,.25);}
  for(const [axis,n,lo,hi] of [['x',a,c,d],['x',b,c,d],['z',c,a,b],['z',d,a,b]] as const){
   const key=[axis,n,lo,hi].join('/');if(walls.has(key))continue;walls.add(key);
   const opening=auctionDoors.find(e=>e.axis===axis&&e.position[axis]===n&&e.position[axis==='x'?'z':'x']>lo&&e.position[axis==='x'?'z':'x']<hi);
   const center=opening?.position[axis==='x'?'z':'x'];
   for(const [l,h] of center===undefined?[[lo,hi]]:[[lo,center-1.30],[center+1.30,hi]]){
    const mx=axis==='x'?n:(l+h)/2,mz=axis==='z'?n:(l+h)/2,wallHeight=outdoors&&axis==='z'&&(n===-114||n===-138)?1.2:3.85;
    box(outdoors?0x788f87:0x778785,mx,wallHeight/2,mz,axis==='x'?.16:h-l,wallHeight,axis==='z'?.16:h-l,true);
    box(plank,mx,1.03,mz,axis==='x'?.21:h-l,.11,axis==='z'?.21:h-l);
   }
  }
  sign(displayText(r.name),word('short'),x,2.82,c+.13,0,3.0);
 }
 // The hall is seen first from a buyer’s bench, then from below the auctioneer’s table.
 table(-14.55,-136.72,3.25,1.02,1.04);const ida=person(-14.6,-137.33,rust);
 const hammer=group(0,-.46,.12,ida.arms[1]);part(hammer,plank,0,0,.13,.06,.06,.36);part(hammer,wood,0,0,.32,.22,.12,.13);
 for(const x of [-17,-11.9]){table(x,-135.48,1.35,.53,.47);table(x,-129.0,1.60,.45,.46);}
 const hand=group(-12.16,.81,-135.1);part(hand,skin,0,0,0,.16,.23,.11);const board=paddle(hand);board.position.y=.26;
 table(-12.12,-135.25,1.74,.7,.93);
 for(let i=0;i<4;i++){crate(market,-28.8+i*.62,.03,-136.5,.61);fish(market,-28.8+i*.62,.43,-136.5);}
 const stack=[0,1,2].map(i=>crate(market,-2,.61*i,-135.35,1.02));const patch=shape(stack[1],sphere,gold,.04,.05,.403,.17,.13,.02);
 shape(stack[1],sphere,wood,.10,.09,.423,.13,.12,.013);
 table(10,-135.75,2.5,1.04);part(market,metal,10,1.03,-135.7,1.16,.13,.78);
 const dial=shape(market,cylinder,cream,10,1.58,-136.12,.38,.09,.38);dial.rotation.x=Math.PI/2;
 const needle=part(market,rust,10,1.6,-136.052,.035,.28,.021);const load=crate(market,10,1.13,-135.61,.66);
 const ice=part(market,0xb9d9d6,10.0,1.26,-135.62,.58,.28,.33);for(let i=0;i<4;i++)fish(load,-.2+i*.12,.45,0);
 const trolley=group(13.1,0,-119.9);part(trolley,sea,0,.44,0,1.48,.13,.82);part(trolley,metal,.68,.82,0,.08,.76,.70);
 const wheels=[[-.5,-.36],[.5,-.36],[-.5,.36],[.5,.36]].map(([x,z])=>{const w=shape(trolley,cylinder,metal,x,.22,z,.18,.085,.18);w.rotation.x=Math.PI/2;return w;});
 const cargo=crate(trolley,0,.50,0,.92);const amat=person(0,0,sea,trolley);amat.g.position.x=1.07;amat.g.rotation.y=-Math.PI/2;
 for(const a of amat.arms)a.rotation.x=-1.02;
 const raised=group(0,0,0);for(let i=0;i<33;i++){const x=5.55+i*.274,y=height('lane80',{x,z:-123.72});part(raised,plank,x,y-.056,-123.76,.27,.11,1.85);}
 const flags=[sites.flag,sites.signal].map((s,i)=>{box(wood,s.x,1.17,s.z,.075,2.36,.075);const f=group(s.x,1.57,s.z);part(f,i?sea:rust,.28,0,0,.55,.34,.035);
  const mark=sign(i?'▧':'◎','',0,0,0,0,.40);f.add(mark);mark.position.set(.29,0,.028);return f;});
 box(gold,8.1,.012,-118.4,4.6,.025,.075);box(gold,8.1,.012,-121.15,4.6,.025,.075);
 table(-1.8,-116.8,2.7,.92,.76);const leaf=part(market,plank,-1.8,.79,-117.31,1.14,.092,.55);
 const samin=person(-1.1,-116.46,0x82816c);samin.g.rotation.y=Math.PI;const lowPaddle=paddle(samin.arms[0]);lowPaddle.position.set(0,-.24,-.15);
 table(-2.22,-118.02,.78,.45,.40);const unloaded=crate(market,-.15,.03,-116.9,.97);
 table(-26,-116.75,2.76,1.04);const slips=[0,1].map((i)=>part(market,i?0xa4b9bb:cream,-26,.94+i*.018,-116.82,.8,.016,.59));
 // The open end of the quay looks out to sea. Dawn breaks when the crew receive their share.
 function harbour(dawn:boolean){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=240;const c=canvas.getContext('2d')!;
  const sky=c.createLinearGradient(0,0,0,147);sky.addColorStop(0,dawn?'#708ea3':'#203a49');sky.addColorStop(.72,dawn?'#eac099':'#4b666b');sky.addColorStop(1,dawn?'#ffdba3':'#83928a');c.fillStyle=sky;c.fillRect(0,0,640,150);
  if(dawn){c.fillStyle='#fff0c0';c.beginPath();c.arc(355,128,22,0,Math.PI*2);c.fill();}
  c.fillStyle=dawn?'#547b7e':'#354f58';c.fillRect(0,145,640,95);
  for(let i=0;i<48;i++){const x=(i*113)%640,y=148+(i*41)%90;c.fillStyle=dawn&&Math.abs(x-355)<70?'#eac499':'#769295';c.fillRect(x,y,7+i%23,1+i%2);}
  for(const [x,y,w] of [[100,138,53],[450,142,35],[518,140,47]]){c.fillStyle='#465d5b';c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-8,y+6);c.lineTo(x+7,y+6);c.fill();c.fillRect(x+w*.55,y-14,2,14);}
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tex});
 }
 const nightHarbour=harbour(false),morningHarbour=harbour(true);
 const horizon=new THREE.Mesh(new THREE.PlaneGeometry(11.62,4.45),nightHarbour);horizon.position.set(-14,2.22,-114.20);horizon.rotation.y=Math.PI;market.add(horizon);
 const boat=group(-14.4,0,-115.17);part(boat,sea,0,.35,0,4.42,.46,1.08);for(const zz of [-.57,.57])part(boat,wood,0,.63,zz,4.6,.36,.10);for(const xx of [-2.17,2.17])part(boat,plank,xx,.64,0,.15,.38,1.18);
 for(let i=0;i<3;i++)part(boat,plank,-1+i,.71,0,.28,.09,1.07);
 const crew=person(-15.75,-115.28,0x756b85);crew.g.rotation.y=Math.PI;const other=person(-12.93,-115.22,sea);other.g.rotation.y=-Math.PI*.67;
 const pan=shape(boat,cylinder,metal,0,.80,0,.38,.12,.34);const supper=group(0,.88,0,boat);fish(supper,-.09,0,0);fish(supper,.10,0,0);
 const pay=part(boat,cream,0,.84,0,.55,.03,.38);const witness=person(-14.83,-115.29,0x82816c);witness.g.rotation.y=Math.PI*.60;
 const ids=Object.keys(sites) as Site[];
 for(const id of ['back','practice','bench','stack','scale','flag','overlook','stool','copies','deliver','gate'] as const){
  const t=sites[id];const south=['stool','copies','deliver'].includes(id);
  sign(displayText(t.label),word('short'),t.x,t.y+1.23,t.z+(south?.72:-.60),south?Math.PI:0,1.83);
 }
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'auction80_'+id,label:t.label,shortLabel:t.label,hint:line('use'),radius:1.90,position:vec(t.x,t.y,t.z),enabled:false,onInteract:()=>use(id)};});
 k.finish();let clock=0;
 function update(active:boolean,s:AuctionState,room:string,dt:number,reduced:boolean){
  market.visible=active&&inAuction(room);dock.visible=active&&room==='loading';
  ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));
  if(!dock.visible&&!market.visible)return;clock+=dt;
  if(dock.visible){dockHand.visible=s.step>0&&!s.entered;dockHand.position.y=1.08+(reduced?0:.09*Math.sin(clock*2));lid.rotation.x=s.step?-.76:0;shutter.position.y=s.step?1.72:0;token.visible=s.step===12;bowl.visible=soup.visible=s.decision==='boat';signature.visible=receipt.visible=s.step===12&&s.decision==='sale';}
  if(!market.visible)return;
  const pulse=reduced?0:Math.sin(clock*2.1);ida.arms[1].rotation.x=s.held&&s.step===2||s.step>=9?-1.55:-.78+pulse*.31;
  hand.position.y=s.raised?.99:.79+pulse*.05;hand.rotation.y=s.raised?Math.PI:pulse*.46;
  stack.forEach((c,i)=>{c.position.x=-2+(s.unstacked?(i-1)*1.20:0);c.position.y=s.unstacked?.02:i*.61;c.rotation.y=s.turns[i]*Math.PI/2;});patch.visible=s.unstacked;
  needle.rotation.z=(s.sample===1?11-(s.tara&1?2:0)-(s.tara&2?3:0):s.sample===2?2:s.sample===3?3:0)*-.15+.84;
  load.visible=s.sample===1||s.sample===2;ice.visible=s.sample===3;load.children.slice(4).forEach(m=>m.visible=s.sample===1);
  const pos=cartPose(s);trolley.position.set(pos.x,0,pos.z);cargo.visible=s.step<6;raised.visible=s.stairs;
  wheels.forEach(w=>w.rotation.z=s.cart===1?.37:s.cart===3?-.23:0);
  amat.legs[1].rotation.x=(s.cart===1||s.cart===3)?s.cartTime<.75?-.44:pulse*.27:0;
  flags[0].position.y=s.cart===1||s.cart===2?2.09:1.45;flags[1].position.y=s.cart>=3?2.09:1.45;
  leaf.rotation.x=s.chair?-.91:0;samin.g.position.y=s.chair===2?-.24:-1.24;samin.arms[0].rotation.x=s.side?-1.18:-.67;lowPaddle.rotation.y=s.side?Math.PI:0;unloaded.visible=s.step>=6&&s.step<12;
  slips[1].position.set(-26+s.dx*.13,.963,-116.82+s.dy*.10);
  horizon.material=s.step===12?morningHarbour:nightHarbour;
  pan.visible=supper.visible=s.step===12&&s.decision==='boat';pay.visible=witness.g.visible=s.step===12&&s.decision==='sale';boat.rotation.z=reduced?0:pulse*.009;
  crew.arms[0].rotation.x=s.step===12?-.97+pulse*.09:-.32;witness.arms[1].rotation.x=-1.23;
 }
 const target=vec(0,0,0);
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){if(!market.visible)return null;
  for(const [g,key,dy] of [[ida.g,'ida',1.48],[samin.g,'samin',1.50],[amat.g,'amat',1.5]] as const){
   if(key==='samin'&&samin.g.position.y<-1)continue;g.getWorldPosition(target);target.y+=dy;
   if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.70,maxDistance:8}).captured)return {id:'auction80_'+key,title:line(key),category:'horror' as const};}return null;
 }
 return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
