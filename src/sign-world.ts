import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {displayText} from './language';
import type {Interactable} from './types';
import {available,directionStations,headingFor,isReadingDirection,latchCue,type Pos,type SignState} from './sign-case';
import {galleryBoards,inSign,passageNodes,relayPath,signDoors,signRooms,sites,trialStart,trialStops,type Site} from './sign-layout';
import {arrow,paint,word} from './sign-art';
import {line} from './sign-script';

const iron=0x445057,timber=0x7a604b,cream=0xe5c895,blue=0x526f70,gold=0xc89756,red=0xa45743,paintGreen=0x7b9570;
const wheelGeo=new THREE.CylinderGeometry(1,1,1,18),eyeGeo=new THREE.SphereGeometry(1,9,7);
const steel=new THREE.MeshLambertMaterial({color:iron}),brass=new THREE.MeshLambertMaterial({color:gold});

export function buildSign(scene:THREE.Scene,use:(id:Site)=>void){
  const root=new THREE.Group(),office=new THREE.Group();scene.add(root,office);root.visible=office.visible=false;
  const k=createRoomScenery(root),o=createRoomScenery(office),{box,part,sign}=k;
  function group(x:number,y:number,z:number,parent=root){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function shape(parent:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function desk(id:Site,w=1.85){
    const p=sites[id];box(timber,p.x,.46,p.z-.58,w,.93,.69,true);box(cream,p.x,.96,p.z-.58,w+.11,.085,.83);
  }
  function plate(parent:THREE.Group,w:number,h:number){
    const cv=document.createElement('canvas');cv.width=440;cv.height=146;
    const ctx=cv.getContext('2d')!,tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
    tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));
    parent.add(mesh);return {mesh,ctx,tex};
  }
  function panel(id:Site,y=1.58,w=1.75,shift=-.84){
    const q=sites[id],b=plate(root,w,w*146/440);b.mesh.position.set(q.x,y,q.z+shift);
    return {id,...b};
  }
  function staticArrow(parent:THREE.Group,style:number,w=1.32,h=.49){
    const b=plate(parent,w,h);b.ctx.fillStyle='#d8c791';b.ctx.fillRect(0,0,440,146);
    b.ctx.strokeStyle='#5d6255';b.ctx.lineWidth=7;b.ctx.strokeRect(7,7,426,132);
    arrow(b.ctx,220,72,style,3.45);b.tex.needsUpdate=true;return b.mesh;
  }
  function floorMark(p:Pos,double=false){
    if(double){for(const x of [-.24,.24])box(cream,p.x+x,.017,p.z,.1,.019,.69);}
    else{
      for(const x of [-.34,.34])box(cream,p.x+x,.017,p.z,.065,.019,.70);
      for(const z of [-.34,.34])box(cream,p.x,.017,p.z+z,.73,.019,.065);
    }
  }
  root.add(new THREE.HemisphereLight(0xffe9cf,0x697e77,1.55));
  const light=new THREE.DirectionalLight(0xd2f3e9,1.23);
  light.position.set(12,13,-312);light.target.position.set(2,0,-299);root.add(light,light.target);
  for(const r of signRooms){
    const b=r.bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    box(r.color,x,-.07,z,w,.14,d);
    if(r.id!=='yard86')box(iron,x,3.66,z,w,.22,d);
    for(let i=b.minX+1.4;i<b.maxX;i+=2)box(0x4f605a,i,.009,z,.022,.014,d);
    for(let i=b.minZ+1.15;i<b.maxZ;i+=2)box(0x626855,x,.009,i,w,.014,.024);
    for(const [axis,n,lo,hi] of [['x',b.minX,b.minZ,b.maxZ],['x',b.maxX,b.minZ,b.maxZ],['z',b.minZ,b.minX,b.maxX],['z',b.maxZ,b.minX,b.maxX]] as const){
      const tangential=axis==='x'?'z':'x';
      const separators=signDoors.filter(v=>(v.from===r.id||v.to===r.id)&&v.axis===axis&&v.position[axis]===n)
        .map(v=>v.position[tangential]).sort((a,b)=>a-b);
      let start:number=lo;
      for(const center of [...separators,hi+1.5]){
        const end=center-1.5;
        if(end>start+.01){
          if(r.id==='yard86'){
            const mid=(start+end)/2;
            box(r.color,axis==='x'?n:mid,.78,axis==='z'?n:mid,axis==='x'?.18:end-start,1.56,axis==='z'?.18:end-start,true);
            for(let q=start+.33;q<end;q+=.65)box(iron,axis==='x'?n:q,1.83,axis==='z'?n:q,.09,.63,.09);
          }else if(axis==='x')k.wallX(n,start,end,r.color);
          else k.wallZ(n,start,end,r.color);
        }
        start=center+1.5;
      }
    }
    sign(displayText(r.name),word('short'),x,2.98,b.minZ+.18,0,3.72);
    for(const dx of [-3.1,3.1])box(cream,x+dx,3.42,z,1.42,.07,.21);
  }
  const e=sites.entry;
  o.box(iron,9.85,.73,e.z,.17,1.44,.79,true);
  o.box(timber,9.77,1.02,e.z,.22,.095,.83);
  const stencil=group(9.65,1.2,e.z,office);stencil.rotation.y=-Math.PI/2;
  staticArrow(stencil,2,.46,.235);
  o.sign(word('short'),word('entry'),9.87,1.66,e.z,-Math.PI/2,1.37);
  const officeShadow=staticArrow(office,2,.86,.35);
  officeShadow.position.set(9.17,.019,e.z-.28);officeShadow.rotation.x=-Math.PI/2;
  o.finish();

  for(const id of ['loan','diagram','bench','viewDesk','name'] as const)desk(id,id==='bench'?3.15:1.78);
  const sheets=(['loan','trial','diagram','signA','signB','bench','viewDesk','hinge','relayA','relayB','name'] as const)
    .map(id=>panel(id,1.77,id==='bench'||id==='diagram'?2.55:1.44));
  for(const id of ['back','yardLink','shortcut'] as const){
    const q=sites[id];box(timber,q.x,1.03,q.z-.60,1.18,2.05,.14,true);
    sign(displayText(q.label),word('short'),q.x,2.34,q.z-.51,0,1.44);
  }
  floorMark(sites.watchMat);floorMark(sites.floor,true);
  for(const x of [trialStart.x,...trialStops,...trialStops.map(x=>(x+trialStart.x)*.5)])box(cream,x,.018,trialStart.z,.12,.03,.85);
  for(const x of [-18.4,-16.4,-13.9])box(blue,x,.045,-311.28,.29,.07,.35);
  const mini=staticArrow(root,2,.46,.2);mini.position.set(-5.77,1.04,-315.99);mini.rotation.x=-Math.PI/2;
  for(let i=0;i<5;i++)box(gold,-4.77+i*.48,.024,-314.02+i*.28,.19,.024,.055);
  const brushTrail=group(-2.65,.037,-312.88);
  for(let i=0;i<6;i++)part(brushTrail,red,-.36+i*.11,0,-.12+i*.043,.18,.021,.05);

  const poles=directionStations.map(id=>{
    const q=sites[id],g=group(q.x,1.32,q.z-.58);
    box(iron,q.x,.68,q.z-.68,.12,1.36,.14);
    box(iron,q.x,.09,q.z-.68,.42,.17,.36,true);
    return {id,g,faces:[0,1,2].map(v=>staticArrow(g,v))};
  });
  for(const [i,id] of (['nearNook','farNook'] as const).entries()){
    const p=sites[id];box(blue,p.x,.024,p.z,1.63,.025,1.54);
    box(iron,p.x,.69,p.z+.97,1.72,1.38,.17,true);
    sign(displayText(p.label),word('short'),p.x,1.80,p.z+.86,Math.PI,1.48);
    floorMark(p,!!i);
  }
  for(let x=4.8;x<22.5;x+=.84){
    box(gold,x,.021,-312.2,.28,.023,.055);
    box(cream,x,.021,-316.08,.14,.023,.026);
  }
  box(blue,passageNodes.bay.x,.03,passageNodes.bay.z,3.22,.039,1.43);
  const evidencePlate=part(root,gold,sites.plate.x,.84,sites.plate.z-.52,.43,.31,.076);
  box(iron,sites.plate.x,.38,sites.plate.z-.69,1.21,.76,.68,true);
  const floorArrows=[['signA',9.6,-313.75],['signB',17.2,-315.05],['relayA',30.6,-297.44],['relayB',32.15,-290.6]] as const;
  const floorSigns=floorArrows.map(([id,x,z])=>({id,faces:[1,2].map(v=>{
    const q=staticArrow(root,v,1.13,.46);q.position.set(x,.030,z);q.rotation.x=-Math.PI/2;return q;
  })}));

  const hanging=galleryBoards.map((p,i)=>{
    const g=group(p.x,3.05,p.z),arm=group(0,0,0,g);
    for(const x of [-1.1,1.1])for(let j=0;j<6;j++)part(arm,iron,x,-.19-j*.16,0,j%2?.09:.065,.12,.077);
    part(arm,woodColor(i),0,-1.42,0,3.08,.90,.16);
    const face=staticArrow(arm,i?2:1,2.92,.79);face.position.set(0,-1.42,.095);
    const clamp=part(root,gold,p.x+1.46,1.51,p.z-.14,.17,.34,.19);
    const barrier=k.bounds(-4,1.43,p.z,11.8,2.86,.19),closed=barrier.clone();
    k.colliders.push(barrier);
    for(let x=-9.23;x<1.95;x+=.61)box(gold,x,.016,p.z-.81,.29,.021,.055);
    return {arm,clamp,barrier,closed};
  });
  function woodColor(index:number){return index?0xb19976:0x9e866b;}
  floorMark(sites.pillar);box(timber,-5.35,1.32,-302.45,.25,2.63,.26,true);
  const boltFace=part(root,timber,sites.bolts.x,1.18,sites.bolts.z-.52,.57,.45,.10);
  for(const x of [-.18,0,.18])shape(root,wheelGeo,steel,sites.bolts.x+x,1.22,sites.bolts.z-.454,.034,.028,.034).rotation.x=Math.PI/2;

  const palette=[0x706458,0xc7b17e,0x9f7158];
  for(const x of [7.2,10.4,17.5,21.1]){
    box(iron,x,1.23,-306.67,1.31,2.46,.63,true);
    for(let i=0;i<5;i++)box(palette[i%3],x+.32-i*.16,.43+i*.35,-306.31,.24,.31,.095);
  }
  const letterBlocks=[0,1,2].map(i=>part(root,cream,13.61+i*.66,1.09,-304.91,.59,.10,.31));
  floorMark(sites.angleBench);floorMark(sites.anglePath,true);
  const demo=group(30.12,1.52,-303.65);
  part(demo,timber,0,0,0,.14,.71,1.87);
  const road=staticArrow(demo,1,1.84,.64),shop=staticArrow(demo,2,1.84,.64);
  road.rotation.y=Math.PI/2;road.position.x=.081;
  shop.rotation.y=-Math.PI/2;shop.position.x=-.081;
  box(iron,30.12,.62,-303.65,.18,1.24,.26,true);
  const inscription=group(30.0,1.55,-301.91);
  const original=staticArrow(inscription,1,1.34,.43);
  const nameBack=plate(inscription,1.34,.43);nameBack.mesh.rotation.y=Math.PI;nameBack.mesh.position.z=-.016;
  nameBack.ctx.fillStyle='#e4cea3';nameBack.ctx.fillRect(0,0,440,146);nameBack.ctx.fillStyle='#304542';nameBack.ctx.textAlign='center';
  nameBack.ctx.font='italic bold 56px Georgia,serif';nameBack.ctx.fillText('LINA  ·  M-17',220,94);nameBack.tex.needsUpdate=true;

  const gateSite=sites.gate,gateZ=-286.36;
  for(const x of [30.44,33.86])box(iron,x,1.44,gateZ,.22,2.88,.29,true);
  box(iron,32.15,2.77,gateZ,3.62,.14,.28);
  const gateClash=k.bounds(32.15,1.30,gateZ,3.22,2.59,.19),closedGate=gateClash.clone();k.colliders.push(gateClash);
  const leaf=group(30.60,0,gateZ);part(leaf,blue,1.55,1.16,0,3.1,2.32,.16);
  for(let i=0;i<7;i++)part(leaf,iron,.17+i*.45,1.14,.106,.039,2.20,.037);
  const gateBoard=group(gateSite.x,2.46,gateZ+.11);
  const exitArrow=staticArrow(gateBoard,2,1.54,.42);
  floorMark(relayPath[2],true);
  const canvas=part(root,cream,sites.name.x,1.33,sites.name.z-.72,1.25,.54,.15);
  const signature=plate(root,1.15,.37);signature.mesh.position.set(sites.name.x,1.33,sites.name.z-.631);
  signature.ctx.fillStyle='#e6cf9a';signature.ctx.fillRect(0,0,440,146);signature.ctx.fillStyle='#334543';
  signature.ctx.font='italic 75px Georgia,serif';signature.ctx.textAlign='center';signature.ctx.fillText('Lina',220,96);signature.tex.needsUpdate=true;
  const brassPlate=part(root,gold,sites.name.x,1.01,sites.name.z-.55,.79,.15,.085);
  const wetStroke=part(root,red,sites.name.x-.37,1.35,sites.name.z-.615,.74,.045,.011);

  function person(skin:number,coat:number,parent=root){
    const b=group(0,0,0,parent);part(b,coat,0,.90,0,.52,1.14,.35);
    const head=group(0,1.59,.035,b);part(head,skin,0,0,0,.283,.34,.26);part(head,iron,0,.15,-.019,.35,.13,.31);
    for(const x of [-.06,.06])part(head,0xebe0ac,x,.01,.134,.03,.022,.012);
    const legs=[-.135,.135].map(x=>{const leg=group(x,.56,0,b);part(leg,iron,0,-.29,0,.155,.56,.20);return leg;});
    const arms=[-.345,.345].map(x=>{const arm=group(x,1.34,0,b);part(arm,coat,0,-.32,0,.139,.58,.15);return arm;});
    return {b,head,legs,arms};
  }
  const follower=person(0xb8b29b,0x777669);
  const painter=person(0xc2a577,0x425d5b);
  const brush=part(painter.arms[1],gold,.042,-.65,.065,.066,.29,.061);brush.rotation.x=-.16;
  const lifter=person(0xc7b381,0x71634e);
  lifter.arms.forEach((arm,i)=>{part(arm,0xbcad79,0,-.64,.1,.107,.38,.138);arm.rotation.x=i?.62:.8;});

  const ids=Object.keys(sites) as Site[];
  const interactables:Interactable[]=ids.map(id=>{
    const p=sites[id];return {id:'sign86_'+id,label:p.label,shortLabel:p.label,hint:line('use'),
      position:new THREE.Vector3(p.x,p.y,p.z),radius:1.86,enabled:false,onInteract:()=>use(id)};
  });
  k.finish();
  const target=new THREE.Vector3();
  let time=0,frame=0,previousRoom='',previousX=0,previousZ=0;
  function update(active:boolean,s:SignState,room:string,dt:number,calm:boolean,explore:boolean){
    root.visible=active&&inSign(room);office.visible=active&&room==='storage';
    interactables.forEach((i,n)=>{const id=ids[n];i.enabled=active&&sites[id].room===room&&available(s,id);});
    time+=dt;
    officeShadow.visible=!s.stencil;stencil.rotation.z=s.stencil?0:calm?-.13:Math.sin(time*1.1)*.055;
    hanging.forEach((value,i)=>{
      if(s.locks&(1<<i))value.barrier.makeEmpty();else value.barrier.copy(value.closed);
    });
    if(s.gateOpen)gateClash.makeEmpty();else gateClash.copy(closedGate);
    if(!root.visible)return;
    mini.position.x=s.mapSet?-4.68:-5.77;brushTrail.visible=s.mapSet;
    poles.forEach(p=>{
      const d=headingFor(s,p.id);
      p.faces.forEach((face,i)=>face.visible=d===i);p.g.rotation.y=d===1?-.29:d===2?.29:0;
    });
    floorSigns.forEach(q=>q.faces.forEach((f,i)=>{f.visible=headingFor(s,q.id)===i+1;}));
    evidencePlate.visible=!(s.evidence&1);boltFace.visible=!(s.evidence&2);
    hanging.forEach(({arm,clamp},i)=>{
      const cue=latchCue(s,i,explore),t=s.swingTime[i];
      const a=cue==='ready'||cue==='locked'?0:cue==='lean'?.29:calm?.46:Math.cos(t*3.6)*.53;
      arm.rotation.x=a;clamp.rotation.z=cue==='locked'?-.53:0;
    });
    letterBlocks.forEach((m,i)=>{m.visible=!!s.parts[i];m.rotation.y=s.parts[i]*.09;});
    inscription.rotation.y=s.turned?Math.PI:0;original.visible=!s.turned;
    leaf.rotation.y=s.gateOpen?-.96:0;
    exitArrow.visible=s.relay>=3||s.nameFit;
    brassPlate.visible=s.nameFit;signature.mesh.visible=s.step===12&&s.choice==='lina';
    wetStroke.visible=s.paintTime>0&&s.step<12;wetStroke.scale.x=Math.min(.69,s.paintTime*.21);
    canvas.visible=true;

    const practice=room==='trial86'&&s.study>0,pass=room==='passage86'&&(s.opened&1||s.step===12)&&s.evidence!==3,
      final=(room==='angles86'||room==='yard86')&&s.step>=9&&s.relay<4;
    follower.b.visible=!!(practice||pass||final);
    const x=practice?s.trialX:pass?s.passX:s.finalX,z=practice?trialStart.z:pass?s.passZ:s.finalZ;
    let yaw=follower.b.rotation.y;
    const walk=room===previousRoom&&Math.hypot(x-previousX,z-previousZ)>.005;
    if(walk)yaw=Math.atan2(x-previousX,z-previousZ);
    if(isReadingDirection(s,room)){
      if(practice)follower.head.rotation.y=Math.atan2(trialStops[Math.max(0,s.trialFacing-1)]-x,0)-yaw;
      else if(pass){
        const t=Object.values(passageNodes)[s.passTarget];
        follower.head.rotation.y=Math.atan2(t.x-x,t.z-z)-yaw;
      }else follower.head.rotation.y=.64;
    }else follower.head.rotation.y=0;
    follower.b.position.set(x,0,z);follower.b.rotation.y=yaw;
    follower.legs.forEach((g,i)=>g.rotation.x=walk&&!calm?Math.sin(time*10+i*Math.PI)*.33:0);
    if(follower.b.visible){previousX=x;previousZ=z;}
    const hangingIdx=s.locks&1?1:0,board=galleryBoards[hangingIdx];
    lifter.b.visible=room==='gallery86'&&s.locks!==3&&s.swingTime[hangingIdx]>=.65;
    lifter.b.position.set(board.x+.91,0,board.z+.34);
    lifter.arms.forEach((arm,i)=>arm.rotation.x=-1.77+(calm?0:Math.sin(time*4+i)*.24));
    painter.b.visible=room==='plans86'&&s.mapSet||room==='angles86'&&s.turned||room==='yard86'&&s.choice==='lina';
    if(room==='plans86')painter.b.position.set(-1.94,0,-313.82);
    if(room==='angles86')painter.b.position.set(30.93,0,-301.88);
    if(room==='yard86')painter.b.position.set(35.53,0,-291.68);
    painter.arms[1].rotation.x=s.paintTime>0?-.89+(calm?0:Math.sin(time*5)*.46):-.32;

    if(previousRoom!==room||time>=frame){
      frame=time+.14;
      for(const sheet of sheets)if(sites[sheet.id].room===room){paint(sheet.ctx,sheet.id,s,explore);sheet.tex.needsUpdate=true;}
    }
    previousRoom=room;
  }
  function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
    if(!root.visible)return null;
    for(const [actor,id] of [[painter.b,'lina'],[lifter.b,'lifter'],[follower.b,'follower']] as const){
      if(!actor.visible)continue;actor.getWorldPosition(target);target.y+=1.42;
      if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,maxDistance:7.2,ndcMargin:.71}).captured)
        return {id:'sign86_'+id,title:line(id),category:'horror' as const};
    }
    return null;
  }
  return {update,photoSubject,interactables,colliders:[...k.colliders,...o.colliders]};
}
