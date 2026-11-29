import * as THREE from 'three';
import {createRoomScenery} from './room-scenery';
import {checkAnomalyPhotoFraming} from './scanner-logic';
import {displayText} from './language';
import type {Interactable} from './types';
import {available,monitorWarning,turnReady,type CreatureMotion,type LibraryState} from './library-case';
import {foldHomes,foldup,inLibrary,libraryDoors,libraryRooms,monitorHomes,porchTables,rackZ,sites,type Site} from './library-layout';
import {paint,word} from './library-art';
import {line} from './library-script';

const wood=0x7e6450,dark=0x443f37,brass=0xb58d58,cream=0xe3d5a7,green=0x49675a,ink=0x444756,rust=0xa55e48,paper=0xe0cda3;
const inkPalette=[0x856249,0x726965,0x5b7567,0x946e4f,0x9e8360,0x6c665b];
const cone=new THREE.ConeGeometry(1,1,4),cylinder=new THREE.CylinderGeometry(1,1,1,14),disc=new THREE.CylinderGeometry(1,1,1,26);
const darkMat=new THREE.MeshLambertMaterial({color:dark}),brassMat=new THREE.MeshLambertMaterial({color:brass,emissive:0x3a2110}),paperMat=new THREE.MeshLambertMaterial({color:paper,emissive:0x3f3730});

export function buildLibrary(scene:THREE.Scene,use:(id:Site)=>void){
  const root=new THREE.Group(),clinic=new THREE.Group();scene.add(root,clinic);root.visible=clinic.visible=false;
  const k=createRoomScenery(root),c=createRoomScenery(clinic),{box,part,sign}=k;
  function group(x:number,y:number,z:number,parent=root){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function shape(parent:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function table(id:Site,w=1.7,d=.72){
    const q=sites[id],z=q.z-.58;
    for(const e of [-1,1])box(wood,q.x+e*(w*.40),.49,z,.13,.98,d,true);
    box(wood,q.x,.91,z,w,.16,d+.12,true);box(brass,q.x,1.005,z,w+.09,.033,d+.16);
  }
  function openBook(x:number,y:number,z:number,parent=root){
    const book=group(x,y,z,parent);
    part(book,green,0,0,0,.79,.058,.52);
    const leaves=[-1,1].map(side=>{
      const leaf=group(0,.035,0,book);part(leaf,paper,side*.187,.012,0,.369,.032,.477);
      for(let j=0;j<3;j++)part(leaf,dark,side*.178,.031,-.115+j*.095,.25-j*.02,.006,.009);
      return leaf;
    });
    const marker=part(book,rust,.247,.058,.12,.064,.014,.44);
    return {book,leaves,marker};
  }
  function panel(id:Site,y=1.62,w=1.75,zOffset=-.91){
    const q=sites[id],canvas=document.createElement('canvas');canvas.width=440;canvas.height=146;
    const ctx=canvas.getContext('2d')!,texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,w*146/440),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    mesh.position.set(q.x,y,q.z+zOffset);root.add(mesh);return {id,texture,ctx};
  }
  root.add(new THREE.HemisphereLight(0xffffe2,0x817768,1.46));
  const direct=new THREE.DirectionalLight(0xffe8c4,1.24);
  direct.position.set(-14,14,-279);direct.target.position.set(-2,0,-268);root.add(direct,direct.target);
  for(const r of libraryRooms){
    const b=r.bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    box(r.color,x,-.08,z,w,.16,d);
    if(r.id!=='terrace85')box(0x5a574b,x,3.74,z,w,.16,d);
    for(let q=b.minX+.45;q<b.maxX;q+=1.15)box(0x675945,q,.006,z,.019,.011,d);
    for(let q=b.minZ+.66;q<b.maxZ;q+=5)box(0x5d574a,x,.01,q,w,.013,.03);
    for(const [axis,n,lo,hi] of [['x',b.minX,b.minZ,b.maxZ],['x',b.maxX,b.minZ,b.maxZ],['z',b.minZ,b.minX,b.maxX],['z',b.maxZ,b.minX,b.maxX]] as const){
      const other=axis==='x'?'z':'x';
      const cuts=libraryDoors.filter(v=>(v.from===r.id||v.to===r.id)&&v.axis===axis&&v.position[axis]===n)
        .map(v=>v.position[other]).sort((a,b)=>a-b);
      let start:number=lo;
      for(const center of [...cuts,hi+1.5]){
        const end=center-1.5;
        if(end>start+.01){
          if(r.id==='terrace85'||r.id==='porch85'){
            const mid=(start+end)/2;box(r.color,axis==='x'?n:mid,.72,axis==='z'?n:mid,axis==='x'?.16:end-start,1.44,axis==='z'?.16:end-start,true);
            for(let p=start+.11;p<end;p+=.68)box(wood,axis==='x'?n:p,2.15,axis==='z'?n:p,.095,1.43,.095);
          }else if(axis==='x')k.wallX(n,start,end,r.color);
          else k.wallZ(n,start,end,r.color);
          const mid=(start+end)/2;
          box(wood,axis==='x'?n:mid,.23,axis==='z'?n:mid,axis==='x'?.21:end-start,.15,axis==='z'?.21:end-start);
        }
        start=center+1.5;
      }
    }
    sign(displayText(r.name),word('short'),x,2.94,b.minZ+.23,0,3.65);
    for(const a of [-3.4,3.4])box(cream,x+a,3.46,z,1.42,.07,.23);
  }

  c.box(wood,-4.23,.45,-16.84,.43,.9,1.18,true);c.box(green,-4.24,.95,-16.84,.49,.065,1.19);
  c.sign(word('short'),word('entry'),-4.42,1.58,-16.84,Math.PI/2,1.64);
  const waitingBook=openBook(-4.12,1.01,-16.84,clinic);waitingBook.book.rotation.y=Math.PI/2;

  const van=group(-26,0,-283.14);
  part(van,green,-.42,1.23,0,3.83,1.62,1.75);part(van,cream,-.41,2.04,0,3.92,.13,1.78);
  part(van,green,1.62,1.0,0,.82,1.16,1.60);
  for(const x of [-1.77,-.68,.41]){part(van,dark,x,1.60,.89,.86,.65,.043);part(van,0x95b3aa,x,1.60,.92,.73,.54,.025);}
  for(const dx of [-1.56,1.26])for(const dz of [-.85,.85]){
    const wheel=shape(van,disc,darkMat,dx,.35,dz,.39,.18,.39);wheel.rotation.x=Math.PI/2;
    const hub=shape(van,disc,brassMat,dx,.35,dz*1.12,.15,.035,.15);hub.rotation.x=Math.PI/2;
  }
  k.colliders.push(k.bounds(-26,.91,-283.14,4.75,1.82,1.90));
  const glove=part(van,wood,1.6,1.045,.895,.63,.28,.047);
  const offBook=openBook(-26,1.12,-281.68);
  for(const id of ['exit','garageShortcut','shortcut'] as const){
    const q=sites[id];box(wood,q.x,1.1,q.z-.64,1.2,2.2,.16,true);sign(displayText(q.label),word('short'),q.x,2.32,q.z-.54,0,1.5);
  }

  function shelves(x:number,z:number,w=1.84,parent=root,alongZ=false){
    const shelf=group(x,0,z,parent);
    if(alongZ)shelf.rotation.y=Math.PI/2;
    for(const a of [-1,1])part(shelf,wood,a*w*.5,1.24,0,.11,2.48,.62);
    part(shelf,dark,0,1.23,-.23,w,2.44,.072);
    for(let level=0;level<4;level++){
      const y=.13+level*.58;part(shelf,wood,0,y,0,w,.079,.61);
      for(let i=0;i<Math.round(w*4);i++){
        const px=-w*.43+i*.235,height=.25+((i+level)%3)*.066;
        part(shelf,inkPalette[(i+level)%inkPalette.length],px,y+height*.50+.045,.01,.16,height,.30);
        part(shelf,cream,px,y+.14,.17,.11,.02,.014);
      }
    }
    return shelf;
  }
  for(const x of [-18,-13,-10]){
    shelves(x,-285.15,1.96);k.colliders.push(k.bounds(x,1.25,-285.15,2.06,2.5,.73));
    box(cream,x,.03,-282.75,1.54,.04,.17);
  }
  for(const id of ['practice','lesson',...porchTables,'porchProof','binding','pocket','question','lastDesk','choice','publicTable'] as const)
    table(id,id==='binding'||id==='pocket'?2.7:1.62,id==='binding'?.86:.71);
  const draw=(['practice','lesson','wheel',...porchTables,'binding','pocket','question','bench'] as const).map(id=>panel(id,1.62,id==='binding'||id==='pocket'?2.55:1.54));
  const stationBooks=(['practice','lesson','question','publicTable'] as const).map(id=>{
    const q=sites[id];return {id,...openBook(q.x,1.047,q.z-.58)};
  });
  for(const dx of [-.09,.09]){
    const finger=shape(root,cone,paperMat,foldup.x+dx,1.21,foldup.z,.050,.29,.058);
    finger.name='library-practice-finger';finger.rotation.x=Math.PI/2;
  }
  const practiceFingers=root.children.filter(child=>child.name==='library-practice-finger');
  box(green,-2.7,.52,-283.35,.59,.105,.62);
  box(green,-2.7,1.02,-283.66,.57,.86,.095);
  for(const x of [-3,-2.4])box(wood,x,.25,-283.36,.11,.51,.12,true);

  const rack=shelves(9.13,rackZ[0],3.68,root,true);
  const rackCollider=k.bounds(9.13,1.25,rackZ[0],.68,2.5,3.68);
  k.colliders.push(rackCollider);
  for(const z of [-285.45,-274.67])box(wood,9.13,1.25,z,.67,2.5,z<-280?1.1:1.32,true);
  for(const x of [8.78,9.48])box(brass,x,.028,-280.1,.045,.045,10.4);
  for(const [i,z] of rackZ.entries())k.sign(['━','○','△'][i],word('wheel'),8.39,1.0,z,-Math.PI/2,.54);
  const wheel=group(6.4,1.14,-281.02);
  shape(wheel,disc,brassMat,0,0,0,.25,.055,.25).rotation.x=Math.PI/2;
  const pointer=part(wheel,dark,0,.13,.054,.034,.26,.027);
  for(const id of ['nookNear','nookFar'] as const){
    const q=sites[id];
    box(green,q.x,.035,q.z,1.56,.045,1.73);
    box(wood,q.x,.64,q.z+1,1.84,1.28,.16,true);
    sign(displayText(q.label),word('short'),q.x,1.72,q.z+.93,Math.PI,1.5);
  }
  shelves(14.85,-282.35,1.86,root,true);k.colliders.push(k.bounds(14.85,1.25,-282.35,.67,2.5,1.86));
  const card=part(root,cream,13.75,1.15,-281.53,.28,.29,.07);box(wood,13.72,.51,-281.77,1.31,1.02,.61,true);

  for(const [i,id] of porchTables.entries()){
    const q=sites[id];box(cream,q.x+.67,1.11,q.z-.55,.14,.17,.15);
    for(let j=0;j<3;j++)box(i%2?brass:wood,q.x-.39+j*.39,.032,q.z+.69,.29,.04,.19);
  }
  for(const x of [-7.15,-.88,3.56])for(const z of [-273.5,-262.56])box(green,x,1.25,z,.15,2.5,.15,true);
  const guide=part(root,cream,-5.75,1.07,-270.82,.53,.033,.48);
  const coverA=openBook(8.97,1.05,-270.14),coverB=openBook(10.18,1.05,-270.14);
  coverA.book.rotation.y=.2;coverB.book.rotation.y=-.12;
  shelves(9.1,-273.18,2.7);k.colliders.push(k.bounds(9.1,1.25,-273.18,2.8,2.5,.67));
  box(brass,20.0,.018,-270,2.04,.02,1.6);
  const pencils=[-.21,0,.2].map((x,i)=>part(root,[rust,brass,green][i],19.4+x,1.06,-271.48,.045,.035,.31));
  const lastShelf=shelves(26.1,-263.65,1.24,root,true);
  k.colliders.push(k.bounds(26.1,1.24,-263.65,.60,2.48,1.24));
  box(brass,24.6,.022,-264.3,1.48,.038,1.38);
  const b=sites.bench;
  box(wood,b.x,.50,b.z-.64,1.65,.16,.82,true);box(green,b.x,1.0,b.z-.99,1.65,.73,.18,true);
  for(const x of [-.63,.62])box(wood,b.x+x,.267,b.z-.64,.15,.52,.65,true);
  const benchBook=openBook(b.x-.13,.605,b.z-.63);
  box(green,22.5,.046,-254.3,4.2,.07,.35);

  function actor(skin:number,cloth:number){
    const g=group(0,0,0);
    part(g,cloth,0,.84,0,.58,1.12,.34);
    for(const dx of [-.14,.14])part(g,dark,dx,.29,0,.15,.58,.20);
    const head=group(0,1.53,.015,g);part(head,skin,0,0,0,.31,.35,.25);
    const mouth=part(head,dark,0,-.068,.14,.084,.026,.013);
    for(const dx of [-.32,.32])part(g,cloth,dx,1.08,0,.13,.58,.15);
    return {g,head,mouth};
  }
  const ratna=actor(0xc9b499,0x766784);
  part(ratna.head,0x574e62,0,.15,0,.39,.18,.31);
  const folded=actor(cream,0x9a856a);
  for(let i=0;i<5;i++){
    const face=part(folded.head,i%2?paper:0xba9d77,(i-2)*.083,0,.141,.083,.36,.064);
    face.rotation.y=(i-2)*.22;
  }
  const track=Array.from({length:6},(_,i)=>shape(root,cone,paperMat,0,.032,0,.082,.057,.18));
  const warden=actor(dark,0x4b5e51);
  const clock=shape(warden.head,disc,brassMat,0,0,.132,.158,.042,.158);clock.rotation.x=Math.PI/2;
  const hand=part(warden.head,dark,0,.046,.16,.019,.113,.021);
  part(warden.g,rust,.37,.88,.15,.16,.14,.18);
  const stamps=Array.from({length:5},()=>part(root,rust,0,.027,0,.29,.024,.25));

  const ids=Object.keys(sites) as Site[];
  const interactables:Interactable[]=ids.map(id=>{
    const p=sites[id];return {id:'library85_'+id,label:p.label,shortLabel:p.label,hint:line('use'),
      position:new THREE.Vector3(p.x,p.y,p.z),radius:1.85,enabled:false,onInteract:()=>use(id)};
  });
  k.finish();c.finish();
  let time=0,nextPaint=0,lastRoom='',rackPosition:number=rackZ[0];
  const target=new THREE.Vector3();
  function update(active:boolean,s:LibraryState,motion:CreatureMotion,room:string,p:{x:number;z:number},dt:number,calm:boolean,explore:boolean){
    root.visible=active&&inLibrary(room);clinic.visible=active&&room==='clinic';
    interactables.forEach((item,i)=>{const id=ids[i];item.enabled=active&&sites[id].room===room&&available(s,id);});
    time+=dt;
    waitingBook.leaves[1].rotation.z=s.inspected?0:calm?-.29:Math.sin(time*2.2)*.7;
    glove.rotation.z=s.matched?-.43:0;offBook.marker.visible=s.step===0;
    const dest=rackZ[s.rack];
    if(room!=='stacks85'||lastRoom!==room||dt<=0||calm)rackPosition=dest;
    else{
      const shift=dest-rackPosition;
      const playerNear=Math.abs(p.x-9.13)<.61&&Math.abs(p.z-rackPosition)<2.30;
      if(!playerNear)rackPosition+=Math.sign(shift)*Math.min(Math.abs(shift),3.4*dt);
    }
    rack.position.z=rackPosition;
    rackCollider.min.z=rackPosition-1.84;rackCollider.max.z=rackPosition+1.84;
    if(!root.visible)return;
    pointer.rotation.z=(1-s.rack)*.53;
    card.visible=!(s.evidence&1)&&s.rack===2;
    guide.visible=s.guide;
    coverB.leaves[1].rotation.z=s.flipped?-1.02:-.13;
    pencils.forEach((m,i)=>m.rotation.y=s.picture[i]*.27);
    lastShelf.rotation.y=Math.PI/2;
    benchBook.book.visible=s.step>=11&&s.choice==='nala'&&(s.reply>0||s.step===12);
    benchBook.leaves[1].rotation.z=s.tucked?-Math.PI:0;
    benchBook.marker.visible=s.step===12;
    for(const item of stationBooks){
      const focus=sites[item.id].room===room;
      const showing=item.id==='publicTable'&&s.step===12&&s.choice==='shared';
      item.book.visible=showing||focus&&s.step<12;
      item.leaves[1].rotation.z=(showing||s.open)?0:-Math.PI;
      item.marker.visible=s.markerPage===s.page;
      item.marker.position.z=.08+(s.markerRow-2)*.097;
    }

    const study=room==='covers85'&&s.study>0&&s.step<=3;
    const home=foldHomes[room as keyof typeof foldHomes];
    folded.g.visible=study&&(s.study!==1||s.studyTime>=.86)||!!home&&s.step>=4&&(s.step<12||room==='stacks85'&&s.evidence!==3);
    const practiceDist=s.study===1?Math.min(1.65,s.studyTime*.89):s.study===2?Math.max(0,1.65-s.studyTime*1.8):0;
    const fx=study?foldup.x-practiceDist:motion.fold.x,fz=study?foldup.z+.34:motion.fold.z;
    folded.g.position.set(fx,0,fz);folded.g.rotation.y=Math.atan2(p.x-fx,p.z-fz);
    folded.head.scale.x=study&&s.study===1?Math.min(1,.19+s.studyTime*.48):s.open?1:.53;
    practiceFingers.forEach(m=>{m.visible=study&&s.study===1&&s.studyTime<1.1;});
    track.forEach((mark,i)=>{
      const origin=study?foldup:home;const part=(i+1)/7;
      mark.visible=!!origin&&folded.g.visible;
      if(origin){mark.position.set(fx+(origin.x-fx)*part+i*.041,.028,fz+(origin.z-fz)*part+(i%2-.5)*.29);mark.rotation.y=(s.open?1:-1)*.9;}
    });

    const monitorTarget=s.monitorSite&&sites[s.monitorSite],monitorHome=monitorHomes[room as keyof typeof monitorHomes],warn=monitorWarning(s,room);
    const monitorLive=!!monitorTarget&&monitorTarget.room===room;
    warden.g.visible=monitorLive&&(!warn||s.monitorTime>.72);
    warden.g.position.set(motion.monitor.x,0,motion.monitor.z);
    if(monitorTarget)warden.g.rotation.y=Math.atan2(monitorTarget.x-motion.monitor.x,monitorTarget.z-motion.monitor.z);
    hand.rotation.z=calm?-.35:-s.monitorTime*4;
    stamps.forEach((st,i)=>{
      st.visible=!!monitorHome&&monitorLive&&(i+1)*.26<s.monitorTime;
      if(st.visible&&monitorHome&&monitorTarget){
        const t=(i+1)/6;
        st.position.set(monitorHome.x+(monitorTarget.x-monitorHome.x)*t+(i%2-.5)*.32,.032,monitorHome.z+(monitorTarget.z-monitorHome.z)*t);
        st.rotation.y=i%2?.35:-.27;
      }
    });

    const ratnaDesk=room==='booth85'?'lesson':room==='pictures85'?'question':room==='terrace85'?'publicTable':
      s.turnSite&&porchTables.includes(s.turnSite as typeof porchTables[number])?s.turnSite:null;
    const activeRatna=!!ratnaDesk&&sites[ratnaDesk].room===room&&(room!=='terrace85'||s.choice==='shared');
    ratna.g.visible=activeRatna&&(room==='booth85'||room==='pictures85'||turnReady(s,explore)||s.sharedRead);
    if(ratnaDesk){
      const q=sites[ratnaDesk];ratna.g.position.set(q.x-.45,0,q.z-1.46);ratna.g.rotation.y=.13;
      ratna.mouth.scale.y=.02*(calm||!turnReady(s,explore)?1:.7+Math.abs(Math.sin(time*13))*1.9);
    }
    if(lastRoom!==room||time>=nextPaint){
      nextPaint=time+.14;lastRoom=room;
      for(const board of draw)if(sites[board.id].room===room){paint(board.ctx,board.id,s,explore);board.texture.needsUpdate=true;}
    }
  }
  function photoSubject(camera:THREE.PerspectiveCamera,colliders:THREE.Box3[]){
    if(!root.visible)return null;
    for(const [g,id] of [[ratna.g,'ratna'],[folded.g,'fold'],[warden.g,'warden']] as const){
      if(!g.visible)continue;
      g.getWorldPosition(target);target.y+=1.36;
      if(checkAnomalyPhotoFraming({camera,target,colliders,hasAnomaly:true,ndcMargin:.71,maxDistance:7.2}).captured)
        return {id:'library85_'+id,title:line(id),category:'horror' as const};
    }
    return null;
  }
  return {update,photoSubject,interactables,colliders:[...k.colliders,...c.colliders]};
}
