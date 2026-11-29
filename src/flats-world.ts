import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {displayText} from './language';
import {line,type Copy} from './flats-script';
import {flatsRooms,flatsDoors,sites,height,inFlats,type Site} from './flats-layout';
import {available,ropeSite,isClear,type FlatsState} from './flats-case';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';

const cream=0xf4ddb4,blue=0x72aab5,navy=0x29464e,wood=0x926241,tea=0xb36d3f,brass=0xe4b261,ink=0x384444,cloth=0xc59a94,green=0x749989,skin=0xc99a7d;
export function buildFlats(scene:THREE.Scene,use:(id:Site)=>void){
 const root=new THREE.Group(),outside=new THREE.Group();scene.add(root,outside);root.visible=outside.visible=false;
 const k=createRoomScenery(root),o=createRoomScenery(outside),{box,part,sign}=k;
 const word=(key:Copy)=>displayText(line(key));
 const sky=new THREE.HemisphereLight(0xffead4,0x91b7b5,1.65);root.add(sky);
 const sun=new THREE.DirectionalLight(0xffda9b,.87);sun.position.set(-21,18,-45);sun.target.position.set(-23,1,-60);root.add(sun,sun.target);
 const group=(x:number,y:number,z:number,parent:THREE.Object3D=root)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const shapes=new Map<number,THREE.MeshLambertMaterial>();
 function solid(parent:THREE.Object3D,geo:THREE.BufferGeometry,color:number){if(!shapes.has(color))shapes.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.12,side:THREE.DoubleSide}));const m=new THREE.Mesh(geo,shapes.get(color));parent.add(m);return m;}
 const jugGeo=new THREE.CylinderGeometry(.22,.155,.37,14,1,true),disk=new THREE.CylinderGeometry(1,1,.05,18),loop=new THREE.TorusGeometry(1,.14,6,18);
 function cup(g:THREE.Group,x:number,y:number,z:number,color=blue){
  const c=group(x,y,z,g);solid(c,jugGeo,color);const base=solid(c,disk,color);base.scale.set(.157,1,.157);base.position.y=-.17;
  const rim=solid(c,loop,cream);rim.rotation.x=Math.PI/2;rim.scale.setScalar(.208);rim.position.y=.18;
  const handle=solid(c,loop,color);handle.scale.set(.11,.118,.11);handle.position.x=.235;return c;
 }
 function plate(parent:THREE.Group,x:number,y:number,z:number,color=cream){const m=solid(parent,disk,color);m.position.set(x,y,z);m.scale.set(.36,1,.36);return m;}
 function pot(parent:THREE.Group,x:number,y:number,z:number){const g=group(x,y,z,parent);const body=solid(g,new THREE.SphereGeometry(.30,14,9),green);body.scale.y=.78;const spout=part(g,green,-.30,.10,0,.26,.10,.13);spout.rotation.z=-.6;part(g,brass,0,.27,0,.12,.08,.12);const h=solid(g,loop,wood);h.scale.setScalar(.17);h.position.x=.25;return g;}
 function person(parent:THREE.Group,x:number,y:number,z:number,color:number){
  const g=group(x,y,z,parent);part(g,color,0,.99,0,.48,.7,.31);part(g,skin,0,1.56,0,.33,.40,.31);part(g,ink,0,1.78,-.02,.37,.12,.34);part(g,ink,-.16,1.52,-.02,.07,.31,.32);
  const arms=[-1,1].map(i=>part(g,color,.30*i,1.06,.01,.15,.50,.18));
  const hands=arms.map((a,i)=>part(g,skin,a.position.x,.78,.06,.145,.16,.15));
  const legs=[-1,1].map(i=>part(g,navy,i*.13,.39,0,.18,.77,.20));
  return {g,arms,hands,legs};}
 function string(a:number[],b:number[],color:number,w=.02){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start);const m=solid(root,new THREE.CylinderGeometry(w,w,d.length(),5),color);m.position.copy(start).lerp(end,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
 function bench(x:number,z:number,w:number,y=0){box(wood,x,y+.83,z,w,.16,.82,true);for(const dx of [-1,1])box(navy,x+dx*(w/2-.15),y+.40,z,.15,.80,.58);}
 function plaque(id:Site,yaw=0){const t=sites[id];sign(displayText(t.label),word('short'),t.x,t.y+.86,t.z-.48*Math.cos(yaw),yaw,1.97);}
 o.box(green,-21.30,1.3,18.55,.14,2.6,1.63);o.sign(word('short'),word('entry'),-21.19,1.8,18.55,Math.PI/2,1.75);o.finish();
 for(const [i,r] of flatsRooms.entries()){
  const b=r.bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,y=height(x);
  if(r.id==='gallery77'){for(let j=0;j<24;j++){const xx=b.minX+(j+.5)/3,h=height(xx);box(r.color,xx,h/2-.04,z,.34,h+.08,b.maxZ-b.minZ);box(brass,xx-.13,h+.012,z,.026,.025,b.maxZ-b.minZ-.3);}}
  else box(r.color,x,y-.08,z,8,.16,b.maxZ-b.minZ);
  const outsideRoom=['yard77','gallery77','landing77'].includes(r.id);
  if(!outsideRoom){box(0x878f83,x,y+3.70,b.maxZ-2.1,8,.16,4.2);box(cream,x,y+3.59,b.maxZ-2.1,1.22,.07,.25);}
  box(navy,x,y+1.15,b.maxZ,8,2.3,.16,true);
  if(r.id!=='wash77'){box(navy,x,y+.42,b.minZ,8,.84,.16,true);box(0x637d78,x,4.75,-67.8,8,9.6,.25);
   for(let level=0;level<3;level++)for(const dx of [-2.1,1.6]){const hh=1.1+level*2.4;box(i%2?0x8da8a2:0x9eaca0,x+dx,hh+1,-67.57,2.53,1.78,.15);box(navy,x+dx,hh+1,-67.43,2.17,1.52,.10);
    box(cream,x+dx,hh+.24,-67.23,2.72,.16,.65);box(wood,x+dx,hh+.7,-67.03,2.65,.09,.08);for(let n=-1;n<=1;n++)box(wood,x+dx+n*.84,hh+.51,-67.04,.055,.43,.06);}
  }
  sign(displayText(r.name),word('short'),x,2.92+y,b.maxZ-.16,Math.PI,3.1);
 }
 // The two halves of the neighbors' wing share a wall.
 k.wallZ(-58,-20,-12,green);
 for(const x of [-44,-36,-28,-20,-12,-4,4,12]){
  let z=-66;const level=height(x);const wall=(a:number,b:number)=>{if(b>a)box(green,x,level+1.52,(a+b)/2,.18,3.04,b-a,true);};
  for(const d of flatsDoors.filter(d=>d.position.x===x)){const zz=d.position.z;wall(z,zz-1.4);box(wood,x,level+3.02,zz,.22,.30,2.8);z=zz+1.4;}wall(z,-50);
 }
 const door=(id:Site)=>{const t=sites[id];box(green,t.x,t.y+.02,t.z+.48,1.57,2.4,.10);plaque(id,Math.PI);};
 door('back');door('stairs');door('latch');plaque('cup');plaque('practice');plaque('sugar');plaque('wrap',Math.PI);plaque('window');
 bench(-40.25,-64.65,1.7);bench(-37.76,-62.6,1.32);bench(-33.9,-63.87,1.82);bench(-30.5,-52.85,1.96);bench(-30.12,-65,1.61);
 const kitchenPot=pot(root,-30.45,1.18,-52.85);const jar=solid(root,new THREE.CylinderGeometry(.24,.24,.47,14),cream);jar.position.set(-33.37,1.16,-63.86);
 for(const x of [-25.75,-22.35]){const a=x<-24;box(wood,x+.62,1.5,a?-61.45:-54.85,.21,3,.26,true);box(wood,x+.04,2.93,a?-61.45:-54.85,1.40,.16,.26);}
 string([-25.2,2.77,-61.45],[-15,4.2,-64.55],brass);string([-21.8,2.77,-54.85],[-15.4,3.9,-51.4],blue);
 string([-19.2,3.26,-53.55],[-15,3.45,-54.67],blue);
 for(let i=0;i<4;i++)box(brass,-21.9+i*.25,3.23+i*.04,-62.43-i*.07,.10,.22,.09);
 plaque('archA');plaque('archB',Math.PI);bench(-16.6,-64.45,2.30);plaque('cloth');bench(-15.4,-51.31,2.23);plaque('tray',Math.PI);
 const patches=[-1,0,1].map(i=>{const g=group(-16.6+i*.47,.98,-64.45);part(g,cloth,0,0,0,.45,.04,.55);part(g,cream,0,.033,0,.43,.02,.045).rotation.y=.45;return g;});
 const mirror=part(root,0xafc5c3,-15.4,1.11,-51.35,.94,.08,.64);
 const reflection=group(-15.38,1.19,-51.34);for(let n=0;n<4;n++)part(reflection,skin,n*.07-.1,0,0,.05,.055,.18);
 const euis=person(root,-17.93,0,-64.88,green),needle=part(root,brass,-17.55,1.13,-64.55,.026,.23,.025);
 const courtyardHands=group(-19.85,2.39,-62.95);for(const x of [-.25,.25])part(courtyardHands,skin,x,0,0,.22,.22,.27);
 const knot=part(root,brass,-19.80,2.98,-62.78,.20,.33,.14);
 const pin=group(-15.39,1.18,-51.36);part(pin,brass,0,0,0,.24,.09,.09);part(pin,brass,.12,.08,0,.095,.1,.09);
 plaque('peg');plaque('winch');for(const id of ['doorA','doorB','grille'] as const){const t=sites[id];sign(displayText(t.label),word('landing'),3.74,t.y+1.06,t.z,-Math.PI/2,1.56);}plaque('table');plaque('sendInvite',Math.PI);
 const hungPeg=part(root,brass,-8.95,3.4,-64.86,.19,.27,.12);
 const sheets=[0,1,2].map(i=>{const g=group(-9.3+i*1.57,3.12+i*.5,-65.1);part(g,i===1?cream:cloth,0,.87,0,1.33,1.74,.07);part(g,brass,0,1.75,0,1.39,.065,.09);return g;});
 const elbows=[-.36,.36].map(dx=>{const m=part(sheets[1],0xb8a38b,dx,.90,.08,.27,.42,.16);m.rotation.z=dx;return m;});
 const leaves=[sites.doorA,sites.doorB].map(t=>{const g=group(3.96,2.7,t.z-1.09);part(g,wood,0,1.21,1.09,.12,2.42,2.18);part(g,navy,-.086,1.56,1.09,.05,.51,.96);return g;});
 const handles=leaves.map(g=>part(g,brass,-.15,1.06,1.86,.11,.09,.32));
 const saucers=[sites.doorA,sites.doorB].map(t=>plate(root,3.69,t.y+.14,t.z-.46));for(let i=0;i<6;i++)box(ink,3.72,4.23,-61.03+i*.25,.06,.92,.05);
 const doorShelf=group(3.69,3.87,-60.32);part(doorShelf,wood,0,0,0,.39,.08,1.64);
 const guestChair=group(5.05,2.7,-58.33);part(guestChair,green,0,.5,0,.61,.12,.55);part(guestChair,wood,.26,.89,0,.09,.77,.55);
 const guest=group(8,2.7,-62.03);part(guest,wood,0,.83,0,1.96,.16,.89);for(const dx of [-.77,.77])part(guest,wood,dx,.40,0,.16,.79,.53);
 const cups=[cup(guest,-.48,1.14,0),cup(guest,.44,1.14,0,cream)];const teaPot=pot(guest,.03,1.13,0);
 for(const z of [-60.9,-63.1]){box(wood,8,3.17,z,.65,.12,.59);box(green,8,3.65,z+(z<-62?-.26:.26),.65,.88,.11);}
 const mira=person(root,8,2.7,-63.12,cloth);
 const top=group(-29.72,4.18,-67.02),topHand=part(top,skin,.38,.49,.07,.16,.43,.16);for(const x of [-.38,.42])plate(top,x,.05,.21);const spoon=part(top,brass,.42,.15,.20,.07,.06,.30);
 const trayCup=cup(root,-40.25,1.17,-64.65);string([-40.25,8.2,-64.65],[-40.25,1.15,-64.65],cream);
 const trolley=group(0,0,0);part(trolley,wood,0,-.05,0,.75,.10,.51);for(const dx of [-.34,.34]){part(trolley,brass,dx,.10,0,.06,.30,.47);part(trolley,cream,dx,.44,0,.025,.56,.025);}
 const haulCup=cup(trolley,0,.22,0);const sugarTop=plate(haulCup,0,.16,0,0xffefc5);sugarTop.scale.set(.17,1,.17);
 const haulPot=pot(trolley,0,.24,0),sling=part(haulPot,cloth,0,-.09,.10,.47,.18,.36);
 const tin=part(trolley,0x9ca7a2,0,.20,0,.31,.35,.31),card=part(trolley,cream,0,.13,0,.36,.06,.26);
 const bait=part(root,0xb6b9b0,-7.55,3.2,-65,.24,.28,.24);
 function endpoints(id:Site){const t=sites[id];return [new THREE.Vector3(t.x,t.y+.03,t.z-.28),new THREE.Vector3(t.x+(id==='sendInvite'?-1.6:1.2),id==='sendInvite'?1.25:t.y+3.42,id==='sendInvite'?-51.10:-66.95)];}
 const ropes={practice:endpoints('practice'),sugar:endpoints('sugar'),winch:endpoints('winch'),sendInvite:endpoints('sendInvite')};
 for(const [a,b] of Object.values(ropes)){string(a.toArray(),b.toArray(),cream);for(const t of [.5,1]){const v=a.clone().lerp(b,t);box(brass,v.x,v.y,v.z,.15,.12,.15);}}
 // Connect the top-floor windows with the landing where the final tea party is seen.
 box(wood,-40.2,4.34,-66.97,5.6,.22,1.16);box(brass,-40.2,4.94,-66.45,5.55,.075,.07);
 for(const x of [-42.88,-41.55,-38.82,-37.52])box(wood,x,4.65,-66.45,.07,.58,.07);
 box(wood,-40.44,5.02,-66.83,1.46,.10,.53);
 const neighbors=[person(root,-41.45,4.49,-66.90,green),person(root,-38.8,4.49,-66.92,navy)];
 const after=group(-40.45,5.11,-66.81);const waiting=cup(after,0,.23,0);plate(after,0,.03,0);const biscuits=group(-40.25,1.04,-64.65);plate(biscuits,0,.03,0);for(let j=0;j<4;j++)part(biscuits,tea,(j%2-.5)*.19,.11,(Math.floor(j/2)-.5)*.19,.15,.065,.16);
 const lights=[-41.7,-39,-37.3].map(x=>part(root,0xffcc77,x,4.25,-67.29,.64,1,.12));
 const ids=Object.keys(sites) as Site[];
 const interactables:Interactable[]=ids.map(id=>{const t=sites[id];return {id:'flats77_'+id,label:t.label,shortLabel:t.label,hint:line('hint'),position:new THREE.Vector3(t.x,t.y,t.z),radius:1.83,enabled:false,onInteract:()=>use(id)};});
 k.finish();let elapsed=0,epilogueTime=0;
 function update(active:boolean,s:FlatsState,room:string,dt:number,reduced:boolean){
  root.visible=active&&inFlats(room);outside.visible=active&&room==='canteen';
  for(const [i,id] of ids.entries())interactables[i].enabled=active&&sites[id].room===room&&available(s,id);
  if(!root.visible)return;elapsed+=dt;
  trayCup.visible=s.step===0;trayCup.position.y=1.17+Math.max(0,1-s.descent/2.3)*6.85;
  const motion=reduced?.42:1;
  top.visible=room==='kitchen77'&&s.step>=2;topHand.rotation.x=.5+Math.sin(elapsed*1.8)*.25*motion;spoon.visible=s.filled;
  euis.g.visible=room==='sew77';euis.arms[1].rotation.x=.7+Math.sin(elapsed*3)*.3*motion;needle.position.y=1.12+.11*Math.sin(elapsed*3);
  courtyardHands.visible=room==='yard77';courtyardHands.rotation.y=Math.sin(elapsed*2)*.25;knot.visible=s.sling;
  patches.forEach((patch,i)=>patch.rotation.y=(s.patches&(1<<i))?Math.PI:0);mirror.rotation.x=s.tilt*.15;reflection.visible=s.tilt===2;pin.visible=s.bird&&s.step<6;
  kitchenPot.visible=!s.wrapped;hungPeg.visible=s.marked;
  sheets.forEach((g,i)=>{const lift=i===1&&isClear(s);g.position.y=3.12+i*.50+(lift?1.38:0);g.rotation.z=Math.sin(s.sheetClock*1.3+i)*.055*motion;});elbows.forEach(e=>e.visible=!isClear(s));bait.visible=s.decoy;
  const winch=ropeSite(s),t=winch?s.progress:0;trolley.visible=!!winch&&sites[winch].room===room;
  if(winch){const [a,b]=ropes[winch];trolley.position.copy(a).lerp(b,t/2);trolley.rotation.z=Math.sin(t*Math.PI)*.085*motion;}
  haulCup.visible=s.step===2;sugarTop.visible=s.filled;haulPot.visible=s.step===7;sling.visible=s.wrapped;tin.visible=s.step===1;card.visible=!!s.ending;
  handles.forEach((m,i)=>{m.rotation.z=s.echoTime>.15&&s.echoTime<3-i*.2?Math.sin(s.echoTime*17)*.34:0;});saucers[1].rotation.x=s.saucer?1.13:0;
  leaves[1].rotation.y=s.step>=10?1.44:s.step===9?.26:0;
  const atDoor=room==='landing77'&&s.step>=8&&s.step<10,epilogue=room==='post77'&&!!s.ending;
  mira.g.visible=atDoor||room==='flat77'&&s.step>=10||epilogue||room==='kitchen77'&&s.filled;
  mira.g.position.set(atDoor?4.57:epilogue?-40.78:room==='kitchen77'?-29.68:8,atDoor?2.7:epilogue?4.48:room==='kitchen77'?4.15:2.7,atDoor?-58.27-Math.min(1,s.echoTime)*.70:epilogue?-67.16:room==='kitchen77'?-67.2:-63.12);
  for(const leg of mira.legs)leg.rotation.x=room==='flat77'&&s.tea>=2?-1.14:0;
  mira.g.position.y-=room==='flat77'&&s.tea>=2?.28:0;mira.arms[1].rotation.x=s.tea===3?-1.12:0;
  guest.position.set(s.ending==='landingEnd'?.15:8,2.7,s.ending==='landingEnd'?-53.5:-62.03);cups.forEach(c=>c.visible=s.tea>=1);teaPot.rotation.z=s.tea===3?-.53:0;
  epilogueTime=epilogue?Math.min(3,epilogueTime+dt):0;
  neighbors.forEach((n,i)=>{n.g.visible=epilogue&&s.invites;n.g.rotation.y=i?-.48:.48;});
  after.visible=epilogue&&s.ending==='windowEnd';waiting.rotation.z=Math.min(1,epilogueTime/2)*Math.PI;biscuits.visible=epilogue&&s.invites;lights.forEach(m=>m.visible=s.invites);
 }
 const target=new THREE.Vector3();
 function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
  if(!root.visible)return null;
  for(const [obj,name,dy] of [[euis.g,'euis',1.56],[mira.g,'mira',1.56],[elbows[0],'neighbor',0]] as const){
   if(!obj.visible)continue;obj.getWorldPosition(target);target.y+=dy;
   if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.68,maxDistance:9}).captured)return {id:'flats77_'+name,title:line(name),category:'horror' as const};}
  return null;
 }
 return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders],basket:trolley.position};
}
