import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import type {Interactable} from './types';
import {available, hook, mayaReady, steamClear, type IceState} from './ice-case';
import {iceDoors, iceRooms, inIce, railTrack, sites, steamTrack, studyTrack, yardTrack, type Site} from './ice-layout';
import {paint, word} from './ice-art';
import {line} from './ice-script';
import {displayText} from './language';

const iron=0x314654, tile=0x4f6973, silver=0xa4b5b7, frost=0xb1eff6, paper=0xf2d6a1, amber=0xd4a364;
const smallCrystal=new THREE.ConeGeometry(1,1,4), barrelGeometry=new THREE.CylinderGeometry(1,1,1,12), hookGeo=new THREE.TorusGeometry(.21,.049,5,12,Math.PI*1.45);
const crystalMat=new THREE.MeshLambertMaterial({color:frost,emissive:0x2b869b,emissiveIntensity:.29});
const barrelMat=new THREE.MeshLambertMaterial({color:tile});
const hookMat=new THREE.MeshLambertMaterial({color:amber,emissive:0xb15c24,emissiveIntensity:.23});

export function buildIce(scene:THREE.Scene,use:(id:Site)=>void){
  const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
  const k=createRoomScenery(root),o=createRoomScenery(office),{box,part}=k;
  function group(x:number,y:number,z:number,parent=root){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function shape(parent:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  function desk(id:Site,width=2,depth=.65){
    const {x,z}=sites[id];box(iron,x,.48,z-.55,width,.96,depth,true);
    box(silver,x,1.0,z-.55,width+.12,.10,depth+.12);
  }
  function palm(parent:THREE.Group,x:number,y:number,z:number,color:number,side=1){
    const g=group(x,y,z,parent);g.scale.x=side;
    part(g,color,0,0,0,.19,.22,.038);
    for(let i=0;i<4;i++)part(g,color,(i-1.5)*.052,.145+(.025*(1-Math.abs(i-1.5))),0,.035,.16,.037);
    part(g,color,-.11,.02,0,.055,.13,.037).rotation.z=.58;
    return g;
  }
  function scenePanel(id:Site,y=1.67,w=1.65,zOffset=-.85){
    const site=sites[id],canvas=document.createElement('canvas');canvas.width=440;canvas.height=146;
    const ctx=canvas.getContext('2d')!,tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,w*146/440),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
    plane.position.set(site.x,y,site.z+zOffset);root.add(plane);return {id,ctx,tex};
  }
  root.add(new THREE.HemisphereLight(0xcdedf9,0x65727b,1.60));
  const key=new THREE.DirectionalLight(0xdff2fc,1.19);
  key.position.set(-4,14,-245);key.target.position.set(-10,0,-229);root.add(key,key.target);
  for(const r of iceRooms){
    const b=r.bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    box(r.color,x,-.08,z,w,.16,d);
    box(r.id==='yard84'?0x59656c:iron,x,3.88,z,w,.24,d);
    for(let dx=b.minX+1;dx<b.maxX;dx+=2){
      box(tile,dx,.004,z,.025,.009,d);
      box(iron,dx,3.65,z,.075,.22,d);
    }
    for(let dz=b.minZ+1;dz<b.maxZ;dz+=2)box(tile,x,.005,dz,w,.009,.026);
    for(const [axis,n,lo,hi] of [['x',b.minX,b.minZ,b.maxZ],['x',b.maxX,b.minZ,b.maxZ],['z',b.minZ,b.minX,b.maxX],['z',b.maxZ,b.minX,b.maxX]] as const){
      const other=axis==='x'?'z':'x';
      const cuts=iceDoors.filter(v=>(v.from===r.id||v.to===r.id)&&v.axis===axis&&v.position[axis]===n)
        .map(v=>v.position[other]).sort((a,b)=>a-b);
      let start:number=lo;
      for(const center of [...cuts,hi+1.5]){
        const end=center-1.5;
        if(end>start+.005){
          if(axis==='x')k.wallX(n,start,end,r.color);
          else k.wallZ(n,start,end,r.color);
          const middle=(start+end)/2;
          box(iron,axis==='x'?n:middle,.34,axis==='z'?n:middle,axis==='x'?.21:end-start,.34,axis==='z'?.21:end-start);
        }
        start=center+1.5;
      }
    }
    k.sign(displayText(r.name),word('short'),x,2.92,b.minZ+.17,0,3.9);
    for(const dx of [-3.8,3.8])box(0xa3dadf,x+dx,3.48,z,1.6,.08,.24);
  }

  const dock=sites.entry;
  o.box(iron,dock.x,.37,dock.z+.48,1.72,.73,.85,true);
  o.box(silver,dock.x,.8,dock.z+.46,1.22,.13,.83);
  o.box(tile,dock.x,.88,dock.z+.46,1.04,.038,.66);
  o.box(paper,dock.x+.31,.92,dock.z+.21,.34,.019,.22);
  o.sign(word('short'),word('slip'),dock.x,1.48,dock.z+.9,Math.PI,2.1);
  const wet=palm(office,dock.x,1.004,dock.z+.45,frost);wet.rotation.x=-Math.PI/2;
  const drops=Array.from({length:4},(_,i)=>shape(office,smallCrystal,crystalMat,dock.x-.34+i*.12,.6-i*.08,dock.z-.02,.025,.11,.029));

  for(const id of ['intakeDesk','moldDesk','returns','branch','inspection','glass','report'] as const)desk(id,id==='moldDesk'?3:2.2);
  const panels=(['intakeDesk','moldDesk','returns','branch','inspection','glass','report'] as const).map(id=>scenePanel(id,1.68,id==='glass'?2.8:2));
  const intakeHand=palm(root,-25.5,1.18,-246.33,frost);
  const pilot=part(root,0x8bc8a9,-20.13,2.58,-243.5,.14,.22,.28);
  for(const x of [-16,-14.43]){
    box(tile,x,.95,-246.7,1.15,.90,.83);box(silver,x,1.41,-246.62,1,.1,.62);
  }
  const practiceHandle=part(root,amber,-15.96,1.62,-246.55,.58,.12,.22);
  const practiceFrost=[-16,-14.44].map(x=>shape(root,smallCrystal,crystalMat,x,1.60,-246.53,.29,.43,.24));
  const blank=part(root,silver,-10.5,1.10,-246.75,.68,.21,.58);
  const hands=group(-10.5,1.55,-247.58);
  palm(hands,-.36,0,0,0xe0c4ab);palm(hands,.33,.04,0,0xe0c4ab,-1);
  const stockHands=group(8.3,1.43,-235.28);
  palm(stockHands,-.40,0,0,0xe0c4ab);palm(stockHands,.39,.04,0,0xe0c4ab,-1);

  for(let x=-4.95;x<=3.55;x+=.45)box(silver,x,.78,-246.7,.043,1.55,.06,true);
  box(iron,-.7,1.14,-246.71,8.7,.08,.08);
  for(const x of [-2.1,.0,2.4])box(amber,x,.035,-247.23,.07,.02,.42);
  function pipes(x:number,z:number){
    const g=group(x,1.39,z);
    part(g,iron,0,0,0,2.4,.18,.24);
    const teeth=[0,1].map(i=>group(i?0.32:-.93,.15,.015,g));
    for(const tooth of teeth)for(let i=0;i<5;i++)shape(tooth,smallCrystal,crystalMat,i*.155,0,0,.06,.18,.065);
    const needle=group(0,.3,.20,g);part(needle,amber,0,.15,0,.045,.32,.05);
    return {teeth,needle};
  }
  const selectors=[pipes(-15.2,-247.2),pipes(-1.2,-246.29),pipes(12.3,-231.6),pipes(17.7,-222.1)];
  function crust(start:number,end:number,z:number){
    return Array.from({length:Math.ceil(Math.abs(end-start)/.32)},(_,i)=>{
      const x=start+Math.sign(end-start)*i*.32;
      const mesh=shape(root,smallCrystal,crystalMat,x,.081+(i%3)*.018,z+(i%3-1)*.17,.105+(i%4)*.022,.15+(i%4)*.027,.17);
      mesh.rotation.y=i*.87;return mesh;
    });
  }
  const studyCrust=crust(studyTrack.start,studyTrack.end,studyTrack.z),railCrust=crust(railTrack.start,railTrack.end,railTrack.z);
  const coldGrate=crust(steamTrack.start,steamTrack.end,steamTrack.z),yardCrust=crust(yardTrack.start,yardTrack.end,yardTrack.z);
  for(let x=4.8;x<15.5;x+=.5)box(iron,x,.038,railTrack.z,.12,.075,1.2);
  for(const z of [railTrack.z-.52,railTrack.z+.52])box(silver,10.3,.09,z,10.9,.066,.078);
  for(const id of ['alcoveA','alcoveB'] as const){
    const {x,z}=sites[id];
    box(iron,x,.012,z,2.09,.024,1.46);
    box(tile,x,.66,z+(id==='alcoveA'?1:-1),2.19,1.30,.16,true);
    k.sign(displayText(sites[id].label),word('short'),x,1.54,z+(id==='alcoveA'?.91:-.91),id==='alcoveA'?Math.PI:0,1.58);
  }
  const trolley=group(sites.trolley.x,0,railTrack.z);
  part(trolley,iron,0,.26,0,1.36,.23,1.12);
  part(trolley,frost,0,.62,0,1.04,.58,.89);
  for(const dx of [-.47,.47])for(const dz of [-.49,.49]){
    const wheel=shape(trolley,barrelGeometry,barrelMat,dx,.15,dz,.16,.12,.16);
    wheel.rotation.x=Math.PI/2;
  }
  const wedge=shape(root,smallCrystal,hookMat,railTrack.gap,.225,railTrack.z,.38,.37,.35);wedge.rotation.z=Math.PI/2;
  const chip=part(root,paper,13.54,.78,-246.31,.37,.07,.25);chip.rotation.y=.31;
  box(iron,13.56,.34,-246.8,1.44,.67,.62,true);

  const vent=group(-4.5,1.18,-230.92);
  for(let i=0;i<6;i++)part(vent,silver,(i%3-1)*.4,(i<3?.29:-.13),0,.37,.26,.065);
  const leaves=[0,1].map(i=>{
    const leaf=group(-.88+i*1.17,1.59,-230.94);
    for(let j=0;j<6;j++)part(leaf,tile,0,j*.12,0,1.08,.079,.068);
    return leaf;
  });
  const pendulum=group(-.32,2.72,-230.94);
  part(pendulum,amber,0,-.33,0,.025,.67,.025);part(pendulum,paper,0,-.66,0,.14,.15,.09);
  const vapour=new THREE.MeshBasicMaterial({color:0xc2e9ef,opacity:.25,transparent:true,depthWrite:false});
  const steamSheets=Array.from({length:6},(_,i)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.35),vapour);
    m.position.set(-1.55+i*.55,1.04,-230.4+i%2*.22);root.add(m);return m;
  });
  const crate=scenePanel('steamProof',1.09,1.46,-.57);
  box(iron,1.7,.44,-230.15,1.63,.87,.75,true);

  for(const x of [6,13.7])for(const z of [-236.9,-227.65])box(iron,x,.75,z,1.26,1.52,.8,true);
  box(iron,12.3,.46,-231.53,1.9,.92,1.1,true);
  const block=group(12.3,1.08,-231.38);
  part(block,0x7db9c7,0,0,0,1.08,.52,.71);
  const print=palm(block,0,0,-.365,frost);print.rotation.y=Math.PI;
  part(block,paper,0,0,.37,.43,.38,.022);part(block,iron,.19,.04,.386,.065,.062,.019);
  const blockPanel=scenePanel('block',1.72,1.55,-.62);
  const mayaGlass=palm(root,12.7,1.64,-231.61,0xd6efeb);
  box(iron,22.0,.13,-221.86,1.65,.06,1.05);
  const lid=part(root,silver,21.1,.15,-221.90,.76,.05,.87);
  for(let i=0;i<5;i++)box(amber,20.68+i*.19,.079,-222.47,.11,.04,.11);
  for(const x of [17.8,19.1])box(tile,x,1.07,-223.0,.12,2.15,1.22,true);
  for(const y of [.52,1.38,2.04])box(iron,18.45,y,-223.0,1.55,.10,1.23);
  for(const id of ['back','yardLink','shortcut'] as const){
    const q=sites[id];box(iron,q.x,1.16,q.z-.62,1.20,2.31,.18,true);
    k.sign(displayText(q.label),word('short'),q.x,2.36,q.z-.5,0,1.57);
  }
  for(const dx of [-1.56,1.56])box(iron,24.6+dx,1.48,-219.42,.20,2.96,.29,true);
  box(iron,24.6,3.06,-219.42,3.36,.19,.29);
  box(0x88a09a,24.58,.004,-220.33,2.86,.022,1.76);
  const loadingDoor=k.bounds(24.6,1.46,-219.27,3.0,2.92,.17);
  const doorBounds=loadingDoor.clone();k.colliders.push(loadingDoor);
  const hinge=group(23.05,0,-219.28);
  part(hinge,tile,1.53,1.49,0,2.92,2.98,.14);
  const coldLatch=shape(hinge,smallCrystal,crystalMat,2.63,1.31,.093,.21,.39,.21);
  const outerHandle=part(hinge,amber,2.38,1.31,.13,.62,.12,.11);
  const daylight=new THREE.Mesh(new THREE.PlaneGeometry(2.85,2.85),
    new THREE.MeshBasicMaterial({color:0xffdbab,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}));
  daylight.position.set(24.6,1.44,-220.15);root.add(daylight);
  const insideHand=palm(root,24.62,1.48,-219.15,0xd8efe8);
  const slip=part(root,paper,25.38,1.10,-223.57,.43,.025,.21);
  const tray=part(root,silver,26.0,.96,-216.45,.92,.14,.67);
  box(iron,26.04,.45,-216.53,1.17,.90,.69,true);
  const maya=group(26,0,-217.4);
  part(maya,0x80a9a4,0,.85,0,.56,1.2,.36);part(maya,0xc8c5ae,0,1.58,0,.30,.35,.27);
  part(maya,iron,0,1.72,-.015,.35,.14,.29);
  const mayaArms=[-.36,.36].map(x=>part(maya,0x94b7b0,x,1.06,0,.14,.59,.16));

  const ghost=group(0,0,0),body=group(0,0,0,ghost);
  part(body,0x394b54,0,.84,0,.61,1.3,.43);part(body,0x82998c,0,1.65,0,.32,.36,.28);
  part(body,iron,0,1.83,0,.48,.15,.37);
  for(const dx of [-.16,.16])part(body,iron,dx,.28,0,.19,.55,.27);
  const hookArm=group(.37,1.17,.06,ghost);part(hookArm,tile,0,-.32,0,.14,.65,.15);
  const hookMesh=shape(hookArm,hookGeo,hookMat,0,-.78,.08);
  hookMesh.rotation.z=Math.PI*.1;
  const sparks=Array.from({length:5},(_,i)=>shape(ghost,smallCrystal,crystalMat,(i-2)*.12,.10,0,.048,.18,.058));
  const ids=Object.keys(sites) as Site[];
  const interactables:Interactable[]=ids.map(id=>{
    const p=sites[id];
    return {id:'ice84_'+id,label:p.label,shortLabel:p.label,hint:line('use'),position:new THREE.Vector3(p.x,p.y,p.z),radius:1.86,enabled:false,onInteract:()=>use(id)};
  });
  k.finish();o.finish();
  const target=new THREE.Vector3();let playTime=0,nextPaint=0,previousRoom='',release=0;
  function update(active:boolean,s:IceState,room:string,dt:number,calm:boolean,explore:boolean){
    root.visible=active&&inIce(room);office.visible=active&&room==='loading';
    interactables.forEach((item,i)=>{const id=ids[i];item.enabled=active&&sites[id].room===room&&available(s,id);});
    if(!root.visible&&!office.visible)return;
    playTime+=dt;
    wet.visible=s.slip;drops.forEach((d,i)=>{d.visible=!s.slip;d.position.y=calm?.66-i*.07:.8-((playTime*.72+i*.18)%1)*.65;});
    if(!root.visible)return;
    intakeHand.visible=s.entered;pilot.visible=s.step>=1;
    practiceHandle.rotation.x=s.freed?-.60:0;
    practiceFrost[0].scale.y=.42*s.handle;practiceFrost[1].scale.y=.42*s.stamp;
    selectors.forEach(p=>{
      p.teeth[0].visible=s.flow==='left';p.teeth[1].visible=s.flow==='right';p.needle.rotation.z=s.flow==='left'?.68:s.flow==='right'?-.68:0;
    });
    hands.visible=s.returns===1&&s.returnTime>.44;
    blank.position.z=-246.85+(s.returns===1?(s.returnTime<1?s.returnTime*.35:(2.3-s.returnTime)*.34):0);
    stockHands.visible=s.rejectedSix>0&&s.rejectedSix<2.5;
    studyCrust.forEach(m=>m.visible=!!s.study&&(s.study!==2||Math.abs(m.position.x-studyTrack.gap)>.39));
    railCrust.forEach(m=>m.visible=!s.wedge||Math.abs(m.position.x-railTrack.gap)>.52);
    coldGrate.forEach(m=>m.visible=s.steamCold);
    yardCrust.forEach(m=>m.visible=s.diverted?m.position.x<=yardTrack.gap+.4&&(!s.isolated||Math.abs(m.position.x-yardTrack.gap)>.49):m.position.x>=yardTrack.gap);
    trolley.position.x=s.pushed?railTrack.gap:sites.trolley.x;
    wedge.visible=s.wedge;chip.visible=!(s.proof&1);
    leaves.forEach((m,i)=>m.rotation.y=s.louvers&(1<<i)?(i?1.15:-1.15):0);
    pendulum.rotation.z=steamClear(s)?0:Math.cos(s.steamTime*Math.PI/3)*.67;
    vapour.opacity=steamClear(s)?.045:.26;
    steamSheets.forEach((m,i)=>{m.position.y=1.15+(calm?0:Math.sin(playTime*.7+i)*.22);});
    block.position.z=s.rejectedSix>.25?-231.83:-231.38;
    block.rotation.y=s.angle*Math.PI;print.visible=s.stamp>.22;
    mayaGlass.visible=s.step===7&&s.angle===1;mayaGlass.position.y=1.62+(calm?0:Math.sin(playTime*5)*.044);
    lid.rotation.z=s.isolated?0:.48;
    coldLatch.scale.y=.39*Math.max(.02,1-s.thawTime/1.7);coldLatch.visible=s.step<11;
    outerHandle.rotation.z=s.step>=11?-.45:0;hinge.rotation.y=s.step>=11?-.95:0;daylight.visible=s.step>=11;
    if(s.step>=11)loadingDoor.makeEmpty();else loadingDoor.copy(doorBounds);
    insideHand.visible=s.step===10&&mayaReady(s,explore);insideHand.rotation.z=insideHand.visible?-.57:0;
    slip.visible=s.posted;tray.visible=s.choice==='escort'&&s.given&&s.tray===0;
    if(s.step<12)release=0;
    else if(room==='yard84'&&dt>0)release=Math.min(3.4,release+dt);
    maya.visible=room==='yard84'&&s.step>=11&&release<3.4;
    const progress=calm&&release>0?Math.floor(release*1.4)/1.4:release;
    const approach=Math.min(1,progress/1.15);
    maya.position.set(26.04-approach*1.32,0,-217.32-approach*.74-Math.max(0,progress-1.15)*1.02);
    mayaArms.forEach((m,i)=>m.rotation.x=calm?0:release>0?Math.sin(release*7+i*Math.PI)*.31:0);
    const threat=hook(s,room);
    ghost.visible=!!threat;
    if(threat){
      ghost.position.set(threat.x,0,threat.z);
      body.visible=!threat.warning;hookArm.rotation.z=calm?0:threat.stopped?-.24:Math.sin(playTime*6)*.18;
      sparks.forEach((m,i)=>{m.visible=threat.warning;m.position.y=calm?.18+(i%2)*.09:.09+((playTime*1.8+i*.17)%1)*.41;});
    }
    if(room!==previousRoom||playTime>=nextPaint){
      nextPaint=playTime+.13;previousRoom=room;
      for(const panel of [...panels,crate,blockPanel]){
        if(sites[panel.id].room!==room)continue;paint(panel.ctx,panel.id,s,explore);panel.tex.needsUpdate=true;
      }
    }
  }
  function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
    if(!root.visible&&!office.visible)return null;
    const spots = office.visible?[[wet,'maya',0] as const]:
      [[ghost,'foreman',body.visible?1.27:.41],[hands,'clerk',0],[stockHands,'clerk',0],
        [mayaGlass,'maya',0],[insideHand,'maya',0],[maya,'maya',1.46],[intakeHand,'maya',0]] as const;
    for(const [actor,id,dy] of spots){
      if(!actor.visible)continue;actor.getWorldPosition(target);target.y+=dy;
      if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,maxDistance:7,ndcMargin:.71}).captured)
        return {id:'ice84_'+id,title:line(id),category:'horror' as const};
    }
    return null;
  }
  return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
