import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {displayText} from './language';
import type {Interactable} from './types';
import {available,type PotteryState,type Pos} from './pottery-case';
import {inPottery,potteryDoors,potteryRooms,sites,type Site} from './pottery-layout';
import {line} from './pottery-script';
import {word} from './pottery-art';

const wood=0x634b38,clay=0xbc7850,dark=0x4a4036,ivory=0xf1dcaf,teal=0x4e7774;
const profile=[[.01,0],[.18,.02],[.21,.09],[.32,.20],[.35,.32],[.30,.44],[.17,.53],[.14,.64],[.18,.67],[.18,.70],[.145,.70],[.12,.62]].map(([x,y])=>new THREE.Vector2(x,y));
const jugShape=new THREE.LatheGeometry(profile,24),ringShape=new THREE.TorusGeometry(1,.12,6,20),discShape=new THREE.CylinderGeometry(1,1,1,24);
const materials=new Map<number,THREE.MeshLambertMaterial>();
function material(color:number){if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.11}));return materials.get(color)!;}
export function buildPottery(scene:THREE.Scene,use:(id:Site)=>void){
  const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
  const k=createRoomScenery(root),o=createRoomScenery(office),{box,part}=k;
  function group(x:number,y:number,z:number,parent=root){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function mesh(parent:THREE.Group,geo:THREE.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
    const m=new THREE.Mesh(geo,material(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function jug(parent:THREE.Group,x:number,y:number,z:number,size=1,hue=clay,old=true){
    const pot=group(x,y,z,parent);pot.scale.setScalar(size);mesh(pot,jugShape,hue,0,0,0,1,1,1);
    mesh(pot,ringShape,hue,.23,.48,0,.132,.176,.10);
    if(old){
      for(let i=0;i<5;i++){const join=part(pot,0xe9bf8b,-.20+i*.08,.25+Math.sin(i*1.5)*.032,.287+Math.sin(i*.81)*.044,.095,.024,.013);join.rotation.z=Math.cos(i)*.32;}
      for(let i=0;i<3;i++){const finger=mesh(pot,ringShape,dark,.03+i*.028,.278,.353,.010,.030,.007);finger.rotation.z=-.34;}
    }return pot;
  }
  function plank(id:Site,w=1.44){
    const t=sites[id];box(wood,t.x,.82,t.z-.57,w,.12,.75,true);
    for(const dx of [-.41,.41])box(dark,t.x+dx*w,.38,t.z-.58,.10,.77,.58);
    k.sign(displayText(t.label),word('short'),t.x,1.73,t.z-.91,0,Math.min(w+.3,2.1));
  }
  function floorMark(id:Site){
    const t=sites[id];for(const dx of [-.43,.43])box(ivory,t.x+dx,.02,t.z,.12,.025,.89);
    box(ivory,t.x,.02,t.z+.42,.89,.025,.10);
    k.sign(displayText(t.label),word('short'),t.x,1.5,t.z-1.03,0,1.55);
  }
  root.add(new THREE.HemisphereLight(0xffead3,0x85776a,1.45));
  const sun=new THREE.DirectionalLight(0xffe1ac,1.48);sun.position.set(4,9,-345);sun.target.position.set(18,0,-349);root.add(sun,sun.target);
  for(const r of potteryRooms){
    const b=r.bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    box(r.color,x,-.07,z,w,.14,d);
    if(r.id!=='yard87'&&r.id!=='porch87')box(wood,x,3.68,z,w,.18,d);
    for(let q=b.minX+1;q<b.maxX;q+=2)box(0x8d7a68,q,.01,z,.025,.016,d);
    for(const [axis,n,lo,hi] of [['x',b.minX,b.minZ,b.maxZ],['x',b.maxX,b.minZ,b.maxZ],['z',b.minZ,b.minX,b.maxX],['z',b.maxZ,b.minX,b.maxX]] as const){
      const along=axis==='x'?'z':'x';
      const gaps=potteryDoors.filter(v=>(v.from===r.id||v.to===r.id)&&v.axis===axis&&v.position[axis]===n).map(v=>v.position[along]).sort((a,b)=>a-b);
      let start:number=lo;
      for(const center of [...gaps,hi+1.5]){
        const end=center-1.5,mid=(end+start)/2;
        if(end>start+.02){const outside=r.id==='yard87'||r.id==='porch87',height=outside?1.5:3.52;
          box(r.color,axis==='x'?n:mid,height/2,axis==='z'?n:mid,axis==='x'?.18:end-start,height,axis==='z'?.18:end-start,true);
          box(wood,axis==='x'?n:mid,height+.02,axis==='z'?n:mid,axis==='x'?.26:end-start,.12,axis==='z'?.26:end-start);
        }start=center+1.5;
      }
    }
    k.sign(displayText(r.name),word('short'),x,2.91,b.minZ+.18,0,3.75);
  }
  const e=sites.entry;o.box(wood,e.x+.15,.78,e.z,.42,.12,.91,true);
  const cup=group(e.x,.85,e.z,office);jug(cup,0,0,0,.52,0xd2bb8a);
  mesh(cup,discShape,teal,0,.015,0,.27,.023,.24);
  for(let i=0;i<3;i++)o.box(0xbfd9c0,e.x-.17,.886,e.z-.065+i*.059,.20,.015,.019);
  o.sign(word('entry'),word('short'),e.x+.21,1.53,e.z,-Math.PI/2,1.15);o.finish();
  for(const id of ['rack','handle','rest','mark','saucer','restA','restB','tag','weight','lamp','bench','relay','arrival','place','waterTable','display'] as const)plank(id,id==='bench'||id==='lamp'?2.8:1.50);
  for(const id of ['bend','safeMat','jointA','jointB'] as const)floorMark(id);
  for(const id of ['back','shortcut','yardLink'] as const){const t=sites[id];box(wood,t.x,1.0,t.z-.72,1.38,2,.12,true);k.sign(displayText(t.label),word('short'),t.x,1.8,t.z-.64,0,1.32);box(ivory,t.x+.37,.91,t.z-.56,.22,.06,.08);}
  const stamp=sites.rack;for(let i=0;i<3;i++){const m=mesh(root,ringShape,dark,stamp.x+i*.097-.1,.9,stamp.z-.56,.024,.05,.02);m.rotation.x=-Math.PI/2;}
  const wheelPos=sites.wheel;const wheel=group(wheelPos.x,.79,wheelPos.z-.51);
  mesh(wheel,discShape,0xa2a892,0,0,0,.79,.13,.79);mesh(wheel,discShape,wood,0,-.44,0,.32,.79,.32);
  part(wheel,ivory,0,.077,.52,.09,.025,.43);jug(wheel,0,.08,0,.65);k.colliders.push(k.bounds(wheelPos.x,.41,wheelPos.z-.51,1.1,.82,1.1));
  box(ivory,wheelPos.x,.025,wheelPos.z+.48,.11,.03,.48);
  const marks=sites.mark,marked=jug(root,marks.x-.33,.89,marks.z-.54,.92),copy=jug(root,marks.x+.42,.89,marks.z-.58,.84,0xbc9070,false);
  // Alternating shelf ends force two turns. Open space under each lowest shelf frames the Gatherer's hands.
  for(const [x,z,length] of [[7,-359.92,7.5],[14,-356.05,7.45],[19.2,-361.9,2.8]]){
    for(const y of [.5,1.27,2.04])box(wood,x,y,z,.89,.105,length);
    for(const dz of [-length/2+.1,length/2-.1])box(dark,x,1.1,z+dz,.81,2.2,.11);
    k.colliders.push(k.bounds(x,1,z,.91,2,length));
    for(let dz=-length/2+.66;dz<length/2-.29;dz+=1.55){
      for(const y of [.56,1.33])jug(root,x,y,z+dz,.68,y>1?0x957560:0xb68061,false);
    }
  }
  const dish=sites.saucer;mesh(root,discShape,teal,dish.x,.91,dish.z-.54,.36,.055,.32);
  const baitShard=part(root,ivory,dish.x,.97,dish.z-.53,.12,.06,.14);
  const cart=group(sites.cart.x,0,sites.cart.z);
  part(cart,wood,0,.64,0,1.20,.12,1.00);part(cart,teal,0,.95,-.47,1.10,.09,.12);
  const wheels=Array.from({length:4},(_,i)=>{const axle=group(i%2?.51:-.51,.28,i<2?.34:-.34,cart);const w=mesh(axle,discShape,dark,0,0,0,.25,.095,.25);w.rotation.z=Math.PI/2;part(axle,ivory,0,.13,.03,.11,.16,.04);return axle;});
  const load=group(0,.73,0,cart);jug(load,-.23,0,0,.73);jug(load,.24,0,0,.86,0x9c8c61);
  k.sign(word('cart'),word('push'),sites.cart.x,1.85,sites.cart.z-.81,0,1.85);
  for(const t of [sites.jointA,sites.jointB]){box(teal,-4.1,.014,t.z,3.17,.022,.11);box(ivory,t.x,.023,t.z,.6,.02,.22);}
  const lamp=sites.lamp,vessel=jug(root,lamp.x-.45,.89,lamp.z-.56,1.18);jug(root,lamp.x+.61,.89,lamp.z-.56,1.04,0xbd9171,false);
  const strip=mesh(root,discShape,ivory,lamp.x-1.02,1.29,lamp.z-.49,.15,.39,.15);strip.rotation.z=-1.18;
  const taskLight=new THREE.PointLight(0xffdf9f,3.8,4);taskLight.position.set(lamp.x-1.0,1.37,lamp.z+.22);root.add(taskLight);
  const bench=sites.bench,repairJug=jug(root,bench.x,.89,bench.z-.6);
  const fragments=[0,1].map((i)=>{const v=part(root,i?0xad7656:0xd7a177,bench.x+(i?.56:-.56),.94,bench.z-.44,.16,.07,.18);v.rotation.y=i?.82:-.52;return v;});
  const tray=group(0,0,0);part(tray,wood,0,0,0,.89,.057,.56);for(const side of [-1,1])part(tray,ivory,side*.435,.048,0,.041,.095,.60);
  part(tray,ivory,0,.035,.245,.039,.013,.068);
  const contents=group(0,.042,0,tray),trayJug=jug(contents,0,0,0,.74);
  const bits=[-.20,0,.20].map((x,i)=>{const b=part(contents,i===1?ivory:clay,x,.043,0,.15,.086,.12);b.rotation.y=i*.74;return b;});
  const evidence=[sites.tag,sites.weight].map(t=>part(root,ivory,t.x,.913,t.z-.48,.42,.035,.29));
  const drink=sites.waterTable,ped=sites.display,finalDrink=jug(root,drink.x,.89,drink.z-.52,1.06),finalShow=jug(root,ped.x,.89,ped.z-.56,1.09);
  const morningCup=jug(root,drink.x+.4,.89,drink.z-.42,.42,teal,false);
  const water=mesh(root,discShape,0x8cb8aa,drink.x+.4,1.157,drink.z-.42,.061,.013,.061);
  const label=part(root,ivory,ped.x,1.0,ped.z-.23,.42,.13,.025);
  const signature=k.sign('LASTRI','14 · V',ped.x,.99,ped.z-.205,0,.38);
  function apparition(color:number,kind:'potter'|'crawler'|'wheel'){
    const g=group(0,0,0),body=group(0,.9,0,g);part(body,color,0,0,0,.45,.96,.33);
    const head=group(0,.68,0,body);mesh(head,discShape,0xcab28d,0,0,0,.157,.33,.14);part(head,dark,0,.15,0,.34,.10,.3);
    for(const x of [-.06,.06])part(head,ivory,x,.03,.139,.034,.019,.018);
    const arms=[-.30,.30].map(x=>{const a=group(x,.4,0,body);part(a,color,0,-.29,0,.13,.55,.15);
      if(kind!=='wheel'){part(a,0xc8a783,0,-.58,.034,.15,.13,.14);for(let j=0;j<3;j++)part(a,0xc8a783,-.046+j*.048,-.68,.055,.026,.15,.032);}return a;});
    if(kind==='potter'){part(body,0xc8a47a,0,-.03,.173,.32,.66,.03);mesh(head,discShape,dark,0,.14,-.16,.13,.16,.13);}
    if(kind==='crawler'){body.position.y=.45;body.rotation.x=1.10;head.rotation.x=-.8;}
    else for(const x of [-.14,.14])part(g,dark,x,.27,0,.17,.53,.22);
    return {g,arms};
  }
  const lastri=apparition(teal,'potter'),gatherer=apparition(0x797163,'crawler'),turner=apparition(0x5d5856,'wheel');
  const ids=Object.keys(sites) as Site[];
  const interactables:Interactable[]=ids.map(id=>{const p=sites[id];return {id:'pottery87_'+id,label:p.label,shortLabel:p.label,hint:line('use'),position:new THREE.Vector3(p.x,p.y,p.z),radius:1.86,enabled:false,onInteract:()=>use(id)};});
  k.finish();const target=new THREE.Vector3();let time=0;
  function update(active:boolean,s:PotteryState,room:string,dt:number,calm:boolean,p:Pos){
    root.visible=active&&inPottery(room);office.visible=active&&room==='pantry';
    ids.forEach((id,i)=>interactables[i].enabled=active&&sites[id].room===room&&available(s,id));
    if(!root.visible)return;time+=dt;
    wheel.rotation.y=s.spinning?(calm?Math.floor(s.wheelTime*3)*.52:s.wheelTime*2.8)*(1-s.brake*.68):0;
    marked.rotation.y=s.markRead?.68:0;copy.rotation.y=.54;vessel.rotation.y=[.82,.14,2.74][s.angle];
    taskLight.visible=room==='light87';baitShard.visible=s.bait;
    cart.position.set(s.cartX,0,s.cartZ);load.position.x=s.load*.19;wheels.forEach(w=>w.rotation.x=(s.cartZ-sites.cart.z)*3.6);
    repairJug.visible=s.step<9;fragments.forEach((v,i)=>{v.visible=s.step<=8;v.position.x=bench.x+(s.parts[i]?(i?.1:-.1):(i?.56:-.56));v.position.y=s.parts[i]?(i?1.02:1.53):.94;});
    evidence.forEach((v,i)=>v.visible=!(s.evidence&(1<<i)));
    const dryingPractice=room==='dry87'&&s.saucer&&!(s.evidence&1);
    tray.visible=s.step>=1&&!s.placed&&!(s.step>=6&&s.step<=8)||dryingPractice;
    if(s.carrying){
      const yaw=p.yaw??0;tray.position.set(p.x-.68*Math.sin(yaw),.96,p.z-.68*Math.cos(yaw));tray.rotation.y=yaw;tray.rotation.z=s.tilt*(calm?.07:.17);
    }else{const safe=sites[s.safe];tray.position.set(safe.x,.916,safe.z-.50);tray.rotation.set(0,0,0);}
    contents.position.x=s.tilt*.23;trayJug.visible=s.step>=9&&!dryingPractice;bits.forEach(b=>b.visible=!trayJug.visible);
    finalDrink.visible=s.choice==='drink'&&s.placed;finalShow.visible=s.choice==='show'&&s.placed;finalShow.rotation.y=s.placed?.15:2.3;
    morningCup.visible=s.choice==='drink';water.visible=s.choice==='drink'&&s.step===12;
    label.visible=s.choice==='show'&&s.step===12;signature.visible=label.visible;
    lastri.g.visible=room==='marks87'&&s.step>=3||room==='light87'&&s.step>=6||room==='repair87'&&s.step>=8||room==='yard87'&&s.step>=10;
    const l=room==='marks87'?marks:room==='light87'?lamp:room==='repair87'?bench:s.choice==='show'?ped:drink;
    lastri.g.position.set(l.x+.92,0,l.z-.9);lastri.g.rotation.y=-.75;lastri.arms[0].rotation.x=-.86+(calm?0:Math.sin(time*2)*.15);
    gatherer.g.visible=room==='dry87'&&s.saucer;gatherer.g.position.set(s.gatherX,0,s.gatherZ);
    const dest=s.bait?dish:p;gatherer.g.rotation.y=Math.atan2(dest.x-s.gatherX,dest.z-s.gatherZ);
    gatherer.arms.forEach((a,i)=>a.rotation.x=-1.22+(calm?0:Math.sin(time*4+i*Math.PI)*.31));
    turner.g.visible=room==='wheel87'&&s.spinning&&s.wheelTime>.65||room==='service87'&&s.atMark;
    turner.g.position.set(room==='wheel87'?wheelPos.x+.72:s.cartX+.82,0,room==='wheel87'?wheelPos.z-.91:s.cartZ-.55);
    turner.arms.forEach(a=>a.rotation.x=-1.18+s.brake*.81);
  }
  function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
    if(!root.visible)return null;
    for(const [actor,id,height] of [[lastri,'lastri',1.48],[gatherer,'gatherer',.64],[turner,'turner',1.48]] as const){
      if(!actor.g.visible)continue;actor.g.getWorldPosition(target);target.y+=height;
      if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,maxDistance:7.2,ndcMargin:.71}).captured)return {id:'pottery87_'+id,title:line(id),category:'horror' as const};
    }return null;
  }
  return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
