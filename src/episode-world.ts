import * as THREE from 'three';
import { EPISODE_STATIONS, episodeVariant,episodePressureReading,episodeAntennaReading,episodeCrewSpeed,episodeCrewRole,episodeCrewCanMove,episodeCasePerks,episodeFinaleReady,tickEpisodeFinale,receiveEpisodeFinaleNoise, type EpisodeState, type EpisodeCrewId } from './episode';
import { ROOM_DOORS,getRoomAt } from './rooms';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

/** Authored B2 and rooftop islands are connected by the service lift, not invisible corridors. */
export function buildEpisodeWorld(root:THREE.Group,callbacks:WorldCallbacks,lights:Record<string,THREE.Light>,sharedColliders:THREE.Box3[]){
  const group=new THREE.Group();group.name='episode_world';root.add(group);
  const props:Record<string,THREE.Object3D>={episode_world:group};
  const colliders:THREE.Box3[]=[],interactables:Interactable[]=[];
  const cube=new THREE.BoxGeometry(1,1,1),batches=new Map<THREE.Material,THREE.Matrix4[]>();
  const mat=(color:number,roughness=.85,metalness=.08)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const concrete=mat(0x63716e),dark=mat(0x253638),steel=mat(0x788d8a,.45,.6),rust=mat(0x805e45),cream=mat(0xc1c9b0),yellow=mat(0xc8a14b),teal=mat(0x456f66),wood=mat(0x73583e);
  const glow=new THREE.MeshBasicMaterial({color:0x9edbd0}),amber=new THREE.MeshBasicMaterial({color:0xffcf8c});
  const box=(material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>{
    if(!batches.has(material))batches.set(material,[]);
    batches.get(material)!.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(w,h,d)));
    if(solid)colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));
  };
  const wall=(axis:'x'|'z',fixed:number,low:number,high:number,height=3.5)=>{
    const doors=ROOM_DOORS.filter(d=>d.axis===axis&&Math.abs(d.position[axis]-fixed)<.01&&d.position[axis==='x'?'z':'x']>low&&d.position[axis==='x'?'z':'x']<high)
      .sort((a,b)=>a.position[axis==='x'?'z':'x']-b.position[axis==='x'?'z':'x']);
    let cursor=low;const segment=(a:number,b:number)=>{if(b<=a)return;axis==='x'?box(concrete,fixed,height/2,(a+b)/2,.2,height,b-a,true):box(concrete,(a+b)/2,height/2,fixed,b-a,height,.2,true);};
    for(const door of doors){const c=door.position[axis==='x'?'z':'x'];segment(cursor,c-door.width/2);cursor=c+door.width/2;
      if(height>2.8)axis==='x'?box(concrete,fixed,3.12,c,.2,.76,door.width):box(concrete,c,3.12,fixed,door.width,.76,.2);
    }segment(cursor,high);
  };
  const sign=(lines:string[],x:number,y:number,z:number,w=2.6,h=.9,yaw=0)=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;const context=canvas.getContext('2d')!;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
    const panel=new THREE.Group();panel.position.set(x,y,z);panel.rotation.y=yaw;group.add(panel);
    const front=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material),back=front.clone();back.rotation.y=Math.PI;panel.add(front,back);
    const draw=(text:string[])=>{context.fillStyle='#14292a';context.fillRect(0,0,768,384);context.strokeStyle='#b3b989';context.lineWidth=6;context.strokeRect(10,10,748,364);
      text.forEach((line,i)=>{context.fillStyle=i===0?'#f0d59f':'#c0d3c4';context.font=`${i===0?'bold ':''}${text.length>4?32:42}px monospace`;context.textAlign='center';context.fillText(line,384,72+i*(260/Math.max(2,text.length)),724)});texture.needsUpdate=true;};draw(lines);return {panel,draw};
  };
  // Basement architecture, pipework, pressure room, and a physically enclosed archive.
  box(concrete,49.9,-.1,23.6,23.8,.2,20);box(dark,49.9,3.6,23.6,23.8,.2,20);
  wall('x',38,13.6,33.6);wall('x',61.8,13.6,33.6);wall('z',13.6,38,61.8);wall('z',33.6,38,61.8);
  wall('z',18.6,38,61.8);wall('x',49.8,18.6,33.6);
  for(let z=15;z<33;z+=2.3){box(rust,38.3,2.7,z,.22,.22,2.4);box(steel,61.5,2.95,z,.15,.15,2.4);}
  for(const x of [40,47,54,60]){box(yellow,x,3.32,16,.07,.07,4.4);box(glow,x,3.4,16,1.4,.06,.25);}
  for(let i=0;i<4;i++){
    const x=40+i*2.3;box(steel,x,.8,32.6,1.6,1.6,.7,true);box(dark,x,1.2,32.19,1.3,.7,.05);
    for(let j=0;j<5;j++)box(glow,x-.4+j*.2,1.27,32.14,.055,.06,.025);
  }
  for(const x of [51.2,60.6])for(const z of [22,26.4,31]){
    box(steel,x,1.1,z,.7,2.2,2.6,true);for(const y of [.45,1.1,1.75])box(wood,x,y,z,.74,.1,2.65);
    for(let i=0;i<4;i++)box(cream,x,1.4,z-.9+i*.55,.55,.5,.42);
  }
  sign(['BASEMENT B2','ARSIP JAM NOL','← LIFT KEMBALI KE KOMPLEKS'],49.9,2.7,13.74,6.2,1);
  sign(['KONTROL TEKANAN','COCOKKAN DIAGRAM ALIRAN'],43.8,2.95,18.46,3.7,.75,Math.PI);
  sign(['ARSIP TERSEGEL','Buka setelah tekanan turun'],55.8,2.95,18.46,3.7,.75,Math.PI);
  // Rooftop: open city-facing parapets, lift cabin and fenced helipad.
  box(concrete,52,-.12,-4,28,.24,22);
  wall('x',38,-15,7,1.15);wall('x',66,-15,7,1.15);wall('z',-15,38,66,1.15);wall('z',7,38,66,1.15);
  wall('x',48,-15,7,3.5);wall('z',-6,38,48);box(dark,43,3.6,-10.5,10,.2,9);
  box(teal,43,.01,.5,8,.03,10);box(cream,43,.04,.5,.25,.04,5);box(cream,41.5,.04,.5,.2,.04,5);box(cream,44.5,.04,.5,.2,.04,5);box(cream,43,.04,.5,3.2,.04,.25);
  for(const x of [39,47])for(const z of [-4.6,5.5]){box(steel,x,.8,z,.12,1.6,.12);box(amber,x,1.62,z,.2,.1,.2);}
  box(steel,64,.4,-12,2.5,.8,3.5,true);for(let y=1;y<7;y+=.6)box(steel,64,y,-12,.12,.16,1.4);
  box(steel,64,3.7,-12,.16,7.4,.16,true);box(steel,64,6.5,-12,4,.1,.1);box(steel,64,5.9,-12,3,.1,.1);
  for(const [x,z] of [[52,-12.5],[52,4.7],[62,4.7]]){box(steel,x,.8,z,3,1.6,1.6,true);for(let i=0;i<9;i++)box(dark,x-1.2+i*.3,.95,z-.82,.12,1,.04);}
  for(let i=0;i<15;i++){const x=35+i*2.6,h=6+i*7%15;box(dark,x,h/2,13,1.8,h,2);for(let y=1.8;y<h;y+=2)box(i%2?glow:amber,x,y,11.98,.55,.65,.03);}
  sign(['ROOFTOP / +68 M','ANTENA  →','← LIFT KE RUANG GENSET'],43,2.4,-14.84,5.7,1.2);
  sign(['HELIPAD EVAKUASI','TUNGGU REKAN TIBA','PAGI MENUNGGU'],43,2.5,6.84,5,1.2,Math.PI);
  sign(['RADIO SERAH TERIMA','PILIHANMU MENENTUKAN SIAPA','YANG BISA PULANG'],56,2.6,-5.3,7,1.15);
  // Elevator panels communicate the floor transition explicitly.
  for(const [x,z,yaw,title] of [[15.5,7.4,Math.PI/2,'LIFT SERVIS'],[40.5,13.85,0,'LIFT B2'],[40.5,-14.8,0,'LIFT ROOFTOP']] as const){
    sign([title,'E / Interaksi pada tombol','Kompleks • B2 • Rooftop'],x,2.5,z,2.2,1,yaw);
  }
  // Pressure valve actually turns; the dial values are displayed in the world.
  const valve=new THREE.Group();valve.position.set(42.2,1.4,29.4);group.add(valve);props.episode_valve=valve;
  valve.add(new THREE.Mesh(new THREE.TorusGeometry(.4,.055,8,24),rust));
  for(let i=0;i<3;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.72,.045,.06),rust);spoke.rotation.z=i*Math.PI/3;valve.add(spoke);}
  const valveMarker=new THREE.Mesh(new THREE.BoxGeometry(.12,.09,.08),yellow);valveMarker.position.set(.34,0,.03);valve.add(valveMarker);
  box(steel,42.2,.65,29.7,.6,1.3,.6,true);
  const valveSign=sign(['KATUP TEKANAN','0 / 3 PUTARAN'],42.2,2.3,29.65,2.5,.8,Math.PI);
  const outlet=new THREE.Group();outlet.position.set(44,1.4,29.4);group.add(outlet);
  outlet.add(new THREE.Mesh(new THREE.TorusGeometry(.4,.055,8,24),steel));
  for(let i=0;i<3;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.72,.045,.06),yellow);spoke.rotation.z=i*Math.PI/3;outlet.add(spoke);}
  box(steel,44,.65,29.7,.6,1.3,.6,true);box(steel,45.8,.65,29.7,.7,1.3,.6,true);box(glow,45.8,1.3,29.36,.35,.3,.05);
  const pressureClue=sign(['DIAGRAM ALIRAN','MASUK × 12 − BUANG × 7'],43.8,2,24,3,.9);
  const antennaSign=sign(['KANAL ANTENA','A 1  ·  B 1  ·  C 1','Tekan VERIFIKASI setelah cocok'],59.5,2.1,-10.65,6,.95);
  const lampMaterials:THREE.MeshBasicMaterial[]=[];const dialPointers:THREE.Group[]=[];
  for(const [i,x] of [57,58.6,60.2,62.3].entries()){
    box(steel,x,.65,-10.45,1.2,1.3,.8,true);const m=new THREE.MeshBasicMaterial({color:i===3?0xd4b876:0x9edbd0});lampMaterials.push(m);
    const knob=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.1,12),m);knob.rotation.x=Math.PI/2;knob.position.set(x,1.33,-9.99);group.add(knob);
    if(i<3){const pointer=new THREE.Group();pointer.position.set(x,1.33,-9.92);const mark=new THREE.Mesh(new THREE.BoxGeometry(.035,.13,.025),cream);mark.position.y=.07;pointer.add(mark);group.add(pointer);dialPointers.push(pointer);}
  }
  // Real cabinets, report desk, and physical buttons for narrative choices.
  box(wood,-1.2,.45,6.65,1.6,.9,.75,true);box(cream,-1.2,.94,6.65,1.7,.08,.85);
  box(dark,-1.2,1.3,6.7,1,.6,.08);box(glow,-1.2,1.3,6.65,.9,.5,.02);
  sign(['LAPORAN JAM NOL','Absensi + Rekaman B2'], -1.2,2.1,6.9,2.5,.8,Math.PI);
  box(steel,57.6,.5,29.1,2,1,.9,true);box(dark,57.6,1.05,29,1.4,.25,.6);
  for(const [x,label] of [[52,'LINDUNGI TIM'],[55,'SIARKAN BUKTI'],[58,'BEBASKAN LARAS']] as const){box(steel,x,.6,-4.9,1.6,1.2,.6,true);sign([label,'E / Pilih keputusan'],x,1.6,-4.55,2,.72,Math.PI);}
  for(const [x,z] of [[6.05,-21],[6.05,-17.1]]){box(teal,x,.8,z,.65,1.6,.7,true);box(steel,x,1,z-.37,.45,.7,.03);}
  for(const [x,z] of [[10.5,40],[-18,39.4]]){box(wood,x,.28,z,1,.56,.65,true);box(yellow,x,.59,z,.15,.04,.5);}
  box(cream,3.3,.13,18.55,.55,.26,.4,true);
  for(const station of EPISODE_STATIONS.filter(s=>s.room==='genset')){box(steel,15.48,1.05,station.z,.15,.8,.55);box(glow,15.57,1.08,station.z,.02,.18,.22);}
  // Three cover booths with solid backs and side panels; the entrance remains clear.
  for(const s of EPISODE_STATIONS.filter(s=>s.action==='hide')){
    box(teal,s.x,1.1,s.z+.5,1.3,2.2,.12,true);box(teal,s.x-.63,1.1,s.z,.12,2.2,1.1,true);box(teal,s.x+.63,1.1,s.z,.12,2.2,1.1,true);
    sign(['BILIK BERLINDUNG','E: masuk / tombol Keluar'],s.x,2.4,s.z+.48,1.6,.65,Math.PI);
  }
  const stationSigns=new Map<string,ReturnType<typeof sign>>();
  for(const station of EPISODE_STATIONS){
    // Existing counter stations keep their established interaction target.
    if(!['register','rest','hide'].includes(station.action)){
      const label=sign([station.label,'E / INTERAKSI'],station.x,station.action==='name'?.55:station.room==='genset'?1.75:1.85,station.z+(station.room==='genset'?0:.12),station.action.startsWith('dial')?1.4:station.room==='genset'?.75:1.9,.55,station.room==='genset'?Math.PI/2:Math.PI);stationSigns.set(station.id,label);
    }
    if(!['rescue_mira','rescue_anton','rescue_tia','register','rest','valve','pressure_outlet','pressure_check','name'].includes(station.id)&&!station.id.startsWith('hide_')){box(steel,station.x,.8,station.z+.3,.5,.8,.35);box(glow,station.x,1.3,station.z+.3,.35,.3,.04);}
    const target:Interactable={id:`episode_${station.id}`,label:station.label,hint:'Episode Penunggu Jam Nol · E / Interaksi',position:new THREE.Vector3(station.x,1.3,station.z),radius:station.action.startsWith('dial')?1.6:2.1,onInteract:()=>callbacks.onEpisodeAction?.(station.id)};
    if(station.action==='register'||station.action==='rest'||station.action==='name')target.enabled=false;
    if(station.action==='name')stationSigns.get(station.id)!.panel.visible=false;
    interactables.push(target);
  }
  // Physical investigation surfaces: matching tokens, reel machine, UV message and personal items.
  const caseBoard=sign(['PAPAN DEDUKSI','0 / 3 KESIMPULAN','I: tautkan bukti yang ditemukan'], -3.8,2.4,6.4,2.7,1,Math.PI);
  for(const [x,z] of [[-4,-21.4],[-.4,-17.2],[-2.2,-22.4],[1,-18.2],[4.3,-22.1],[24.6,-10.8],[26.8,-5.4],[40.6,-9.4],[45.4,4.2]]){
    box(wood,x,.65,z+.25,1.1,.12,.6);box(cream,x,.74,z+.18,.65,.04,.4);
  }
  const clinicPointer=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,8,20),yellow);clinicPointer.position.set(-2.2,1,-22.25);clinicPointer.rotation.x=Math.PI/2;group.add(clinicPointer);
  const clinicSign=sign(['PASIEN: GELANG ?','PUTAR PENANDA A / B / C'],-2.2,2.4,-22.2,2.4,.8,Math.PI);
  for(const [i,x] of [3.95,4.3,4.65].entries()){box(steel,x,.9,-21.95,.25,.15,.3);box(amber,x,1.01,-21.95,.15,.03,.15);}
  const reels:THREE.Mesh[]=[];for(const x of [.75,1.25]){const reel=new THREE.Mesh(new THREE.TorusGeometry(.22,.05,8,20),steel);reel.position.set(x,1,-18.05);group.add(reel);reels.push(reel);}
  const studioSign=sign(['PEMISAH SUARA','KEYPAD 1 / 2 / 3','KONSOL · INTERAKSI'],4.3,2.35,-21.95,2.4,.9,Math.PI);
  const uvMessage=sign(['UNTUK TIA','BUKAN UNTUK MESIN ABSEN'],26.8,1.08,-5.15,1.5,.55,Math.PI);uvMessage.panel.visible=false;
  const uvLight=new THREE.PointLight(0xa85cff,0,4,2);uvLight.position.set(26.8,1.7,-5.4);group.add(uvLight);
  const beaconMaterial=new THREE.MeshBasicMaterial({color:0x263e31}),routeLights:THREE.Mesh[]=[];
  for(const [x,z] of [[49.5,2.5],[48.8,.6],[47.2,.6],[45.6,.6],[44,.6],[42.4,.6]]){const strip=new THREE.Mesh(new THREE.BoxGeometry(.8,.035,.15),beaconMaterial);strip.position.set(x,.07,z);group.add(strip);routeLights.push(strip);}
  const uplinkSign=sign(['UPLINK AUDIT','0 / 12 DETIK','RELAY A: OFF · B: OFF'],61.7,2.5,-5.8,2.9,1,Math.PI);
  for(const [x,z] of [[49.5,4.3],[10.7,25.6]]){const bell=new THREE.Mesh(new THREE.ConeGeometry(.23,.38,12,1,true),yellow);bell.position.set(x,1.3,z+.3);group.add(bell);box(wood,x,1.6,z+.3,.7,.08,.14);}
  const trays:THREE.Mesh[]=[];for(const [i,st] of EPISODE_STATIONS.filter(x=>x.action.startsWith('finale_return_')).entries()){
    const tray=new THREE.Mesh(new THREE.BoxGeometry(.65,.06,.45),steel);tray.position.set(st.x,.55,st.z+.25);group.add(tray);const token=new THREE.Mesh(new THREE.BoxGeometry(.32,.035,.24),cream);token.position.set(st.x,.61,st.z+.25);token.visible=false;group.add(token);trays[i]=token;
  }
  const shade=new THREE.Group();shade.name='episode_branch_shade';group.add(shade);props.episode_branch_shade=shade;
  const shadeMaterial=new THREE.MeshStandardMaterial({color:0x111c20,transparent:true,opacity:.86,roughness:1});
  const robe=new THREE.Mesh(new THREE.ConeGeometry(.4,1.65,9),shadeMaterial);robe.position.y=.9;shade.add(robe);
  const shadeHead=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),shadeMaterial);shadeHead.position.y=1.85;shade.add(shadeHead);
  const shadeEyes=new THREE.Mesh(new THREE.BoxGeometry(.19,.035,.08),amber);shadeEyes.position.set(0,1.85,.18);shade.add(shadeEyes);
  const shadeWarning=sign(['BAYANGAN MENGAMATI','GUNAKAN LONCENG · ALIHKAN'],0,2.3,0,2.6,.65);shadeWarning.panel.removeFromParent();shade.add(shadeWarning.panel);
  const crew=new Map<EpisodeCrewId,{root:THREE.Group;legs:THREE.Mesh[];target:Interactable;path:GroundPoint[];replan:number}>();
  for(const [i,id] of (['mira','anton','tia'] as const).entries()){
    const actor=new THREE.Group();actor.name=`episode_crew_${id}`;group.add(actor);props[actor.name]=actor;
    const clothing=mat([0x7c5965,0x526e87,0x779073][i]),skin=mat(0xb99c82),legs:THREE.Mesh[]=[];
    const part=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{const p=new THREE.Mesh(cube,m);p.position.set(x,y,z);p.scale.set(w,h,d);actor.add(p);return p;};
    part(clothing,0,1.15,0,.46,.62,.24);part(skin,0,1.68,0,.28,.33,.25);part(dark,0,1.85,0,.3,.08,.27);
    for(const side of [-1,1]){legs.push(part(dark,side*.13,.45,0,.15,.9,.18));part(clothing,side*.3,1.13,0,.12,.65,.15);}
    const target=interactables.find(t=>t.id===`episode_rescue_${id}`)!;crew.set(id,{root:actor,legs,target,path:[],replan:0});
    const tag=sign([id==='mira'?'MIRA':id==='anton'?'ANTON':'TIA / T-03','E: ajak ke helipad'],0,2.1,0,1.3,.42);tag.panel.removeFromParent();actor.add(tag.panel);
  }
  for(const [key,x,z,color,intensity,range] of [
    ['b2_hall',49.8,16,0xa0c6ae,20,19],['b2_control',43,26,0x9bb4a3,18,18],['b2_archive',55.5,26.5,0xe3c699,15,18],
    ['roof_cabin',43,-11,0xc7d3bd,13,14],['roof_moon',58,-3,0x9db8d4,35,33],['helipad',43,2,0xd4d7af,16,17],
  ] as const){const light=new THREE.PointLight(color,intensity,range,1.5);light.position.set(x,3.1,z);root.parent!.add(light);lights[`episode_${key}`]=light;}
  for(const [material,transforms] of batches){const batch=new THREE.InstancedMesh(cube,material,transforms.length);transforms.forEach((m,i)=>batch.setMatrixAt(i,m));batch.computeBoundingSphere();batch.receiveShadow=true;group.add(batch);}
  const navigator=new GroundNavigator(sharedColliders);let state:EpisodeState|undefined,lastKey='',shadePath:GroundPoint[]=[],shadeReplan=0;
  const setState=(next:EpisodeState)=>{state=next;
    for(const id of ['mira','anton','tia'] as const){const p=next.crewPositions[id];if(next.enabled&&!navigator.free(p.x,p.z)){
      let fixed=false;for(let r=.25;r<=2&&!fixed;r+=.25)for(let i=0;i<16;i++){const x=p.x+Math.cos(i*Math.PI/8)*r,z=p.z+Math.sin(i*Math.PI/8)*r;
        if(x>=38.3&&x<=65.7&&z>=-14.7&&z<=6.7&&navigator.free(x,z)){p.x=x;p.z=z;fixed=true;break;}}
      if(!fixed){p.x={mira:51.2,anton:56,tia:61}[id];p.z=-.8;next.crew[id]='waiting';next.depth.crewCommands[id]='wait';}
    }}
    for(const station of EPISODE_STATIONS){
      const target=interactables.find(t=>t.id===`episode_${station.id}`)!;
      target.enabled=next.enabled&&!['register','rest'].includes(station.action)&&(!station.id.startsWith('rescue_')||next.report);
      if(station.action==='name'){
        target.enabled=next.enabled && next.tape;
        stationSigns.get(station.id)!.panel.visible=target.enabled;
      }
    }};
  const update=(dt:number,elapsed:number)=>{
    if(!state)return;const senses=callbacks.getOutdoorSenses?.(),live=!!senses?.active&&dt>0,step=live?Math.min(.1,dt):0,c=state.casework,f=c.finale;
    const activeBranch=state.enabled&&!c.legacyFinale&&!!state.choice&&!state.finished&&!episodeFinaleReady(state)&&(state.choice!=='protect'||f.beacon);
    const roof=getRoomAt(senses?.player.x??0,senses?.player.z??0),sameZone=state.choice==='release'?roof==='atrium':['rooftop','helipad','roof_cabin'].includes(roof??'');
    if(activeBranch&&step&&senses?.noiseEvent){const noise=senses.noiseEvent,room=getRoomAt(noise.x,noise.z);receiveEpisodeFinaleNoise(state,noise,state.choice==='release'?room==='atrium':['rooftop','helipad','roof_cabin'].includes(room??''));}
    const simulationZone=sameZone||state.elapsed<Math.max(f.lureUntil,f.noiseLure?.until??-100);
    if(activeBranch&&!simulationZone&&step){f.shade.mode='idle';f.shade.warning=0;shadePath=[];shadeReplan=0;}
    if(activeBranch&&simulationZone&&step&&senses){
      const p=f.shade,home=state.choice==='release'?{x:5.8,z:27.2}:{x:64,z:-3};
      let goal=senses.player;if(p.mode==='lured')goal=f.noiseLure&&state.elapsed<f.noiseLure.until&&f.noiseLure.at>f.lureUntil-20?f.noiseLure:state.choice==='release'?{x:10.7,z:25.6}:{x:49.5,z:4.3};else if(p.mode==='return'||p.mode==='idle')goal=home;
      else if(state.choice==='protect'){const nearest=(['mira','anton','tia'] as const).filter(id=>state!.crew[id]!=='safe').sort((a,b)=>Math.hypot(state!.crewPositions[a].x-p.x,state!.crewPositions[a].z-p.z)-Math.hypot(state!.crewPositions[b].x-p.x,state!.crewPositions[b].z-p.z))[0];if(nearest)goal=state.crewPositions[nearest];}
      const repelled=state.choice==='protect'&&senses.flashlight&&Math.hypot(senses.player.x-p.x,senses.player.z-p.z)<9;
      if(p.mode!=='warn'&&!repelled){shadeReplan-=step;if(shadeReplan<=0||!shadePath.length){shadePath=navigator.path(p,goal);shadeReplan=.7;}while(shadePath.length&&Math.hypot(shadePath[0].x-p.x,shadePath[0].z-p.z)<.18)shadePath.shift();const next=shadePath[0];if(next){const dx=next.x-p.x,dz=next.z-p.z,d=Math.hypot(dx,dz),speed=p.mode==='lured'?2.4:p.mode==='return'?2:state.choice==='release'?1.15:1.5,walk=Math.min(d,step*speed);if(d>0&&navigator.free(p.x+dx/d*walk,p.z+dz/d*walk)){p.x+=dx/d*walk;p.z+=dz/d*walk;shade.rotation.y=Math.atan2(dx,dz);}else {shadePath=[];shadeReplan=0;}}}
      const contact=!repelled&&(Math.hypot(p.x-senses.player.x,p.z-senses.player.z)<1.15||(state.choice==='protect'&&(['mira','anton','tia'] as const).some(id=>state!.crew[id]!=='safe'&&Math.hypot(p.x-state!.crewPositions[id].x,p.z-state!.crewPositions[id].z)<1.15))); 
      tickEpisodeFinale(state,step,{active:true,player:senses.player,sameZone:simulationZone,contact});
    }
    shade.visible=activeBranch;shade.position.set(f.shade.x,senses?.reduced?0:Math.sin(elapsed*2)*.04,f.shade.z);shadeWarning.panel.visible=['warn','chase'].includes(f.shade.mode);shadeMaterial.opacity=f.shade.mode==='warn'?.55:.86;
    uvMessage.panel.visible=state.enabled&&c.pantry.lamp;uvLight.intensity=c.pantry.lamp?2:0;beaconMaterial.color.setHex(f.beacon?0x87edaf:0x263e31);trays.forEach((t,i)=>t.visible=state!.enabled&&f.returned[i]);
    clinicPointer.rotation.z=c.clinic.pair*Math.PI*2/3;reels.forEach((r,i)=>{if(live&&c.studio.heard&&!c.studio.choice)r.rotation.z+=step*(i?1:-1);});
    const v=episodeVariant(state.seed),key=[state.enabled,state.valveTurns,state.dials.join(''),state.antenna,state.powered,state.choice,state.report,JSON.stringify(state.depth),JSON.stringify([c.deductions,c.clinic,c.studio,c.pantry,c.arcs.anton.setting,f.beacon,f.relays,Math.floor(f.progress),f.complete,f.interruptions])].join('|');
    if(key!==lastKey){lastKey=key;caseBoard.draw(['PAPAN DEDUKSI',Object.values(c.deductions).filter(x=>x.confirmed).length+' / 3 KESIMPULAN','I: tautkan bukti perjalanan']);clinicSign.draw(['PASIEN: GELANG '+['A','B','C'][c.clinic.pair],c.clinic.matched?'PASANGAN COCOK':'BANDINGKAN DUA SUMBER']);studioSign.draw(['PEMISAH SUARA',c.studio.solved?'SALINAN TERVERIFIKASI':c.studio.input.join(' – ')||'KEYPAD 1 / 2 / 3','KONSOL · INTERAKSI']);uplinkSign.draw(['UPLINK '+(f.complete?'SELESAI':f.transmitting?'AKTIF':'TERPUTUS'),Math.floor(f.progress)+' / '+(episodeCasePerks(state).transmitBackup?8:12)+' DETIK','RELAY A: '+(f.relays[0]?'ON':'OFF')+' · B: '+(f.relays[1]?'ON':'OFF'),f.interruptions?'GANGGUAN '+f.interruptions+' · NYALAKAN ULANG':'LONCENG MENGALIHKAN BAYANGAN']);stationSigns.get('arc_anton_dial')?.draw(['RADIO PRIBADI ANTON','KANAL '+(c.arcs.anton.setting+1)]);const reading=episodePressureReading(state);valve.rotation.z=reading.values[0]*Math.PI*.4;outlet.rotation.z=reading.values[1]*Math.PI*.4;valveSign.draw(['TEKANAN B2',`MASUK ${reading.values[0]} • BUANG ${reading.values[1]}`,`${reading.current} kPa • ${reading.status}`]);pressureClue.draw(['DIAGRAM ALIRAN',reading.relation,`TARGET ${reading.goal} kPa • POSISI 0–4`]);
      antennaSign.draw(['KANAL ANTENA',`A ${state.dials[0]} · B ${state.dials[1]} · C ${state.dials[2]}`,state.antenna?'SINYAL STABIL':episodeAntennaReading(state).transcript.join(' · ')||'Pindai penerima sinyal']);
      dialPointers.forEach((pointer,i)=>pointer.rotation.z=-(state!.dials[i]-1)*Math.PI/2);
      stationSigns.get('install')?.draw(['JALUR KOMPLEKS',state.powered?'PULIH':'PASANG SEKRING']);
      lampMaterials[3].color.setHex(state.antenna?0x8bdbac:0xd4b876);
      stationSigns.get('fuse_a')?.draw(['LOKER A',v.fuseId==='fuse_a'?'CADANGAN JALUR KOMPLEKS':'BAUT & PERLENGKAPAN']);stationSigns.get('fuse_b')?.draw(['LOKER B',v.fuseId==='fuse_b'?'CADANGAN JALUR KOMPLEKS':'BAUT & PERLENGKAPAN']);
    }
    for(const [id,actor] of crew){actor.root.visible=state.enabled&&state.report;actor.target.enabled=state.enabled&&state.report;
      const p=state.crewPositions[id];if(state.crew[id]==='following'&&state.depth.crewCommands[id]==='follow'&&episodeCrewCanMove(state,id)&&step>0){
        const index=['mira','anton','tia'].indexOf(id),player=callbacks.getOutdoorSenses?.().player;
        const escort=!state.depth.legacy&&!!player&&getRoomAt(player.x,player.z)!=='helipad';
        const safeGoal={x:41.2+index*1.6,z:2.1},goal=escort?{x:player!.x+(index-1)*.5,z:player!.z+.9}:safeGoal;
        if(escort&&Math.hypot(p.x-player!.x,p.z-player!.z)<2){actor.path=[];actor.replan=0;actor.legs.forEach(leg=>leg.rotation.x=0);actor.root.position.set(p.x,0,p.z);actor.target.position.set(p.x,1.3,p.z);actor.target.label=`${id.toUpperCase()} · Mengikutimu`;actor.target.hint=episodeCrewRole(id).detail;continue;}
        actor.replan-=dt;if(actor.replan<=0||!actor.path.length){actor.path=navigator.path(p,goal);actor.replan=1.2;}
        while(actor.path.length&&Math.hypot(actor.path[0].x-p.x,actor.path[0].z-p.z)<.18)actor.path.shift();
        const next=actor.path[0];if(next){const dx=next.x-p.x,dz=next.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,Math.min(.1,dt)*episodeCrewSpeed(state,id)),x=p.x+dx/d*step,z=p.z+dz/d*step;
          if(navigator.free(x,z)){p.x=x;p.z=z;actor.root.rotation.y=Math.atan2(dx,dz);}else {actor.path=[];actor.replan=0;}
        }
        if(!escort&&Math.hypot(p.x-safeGoal.x,p.z-safeGoal.z)<.45)callbacks.onEpisodeCrewSafe?.(id);
        actor.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(elapsed*6+i*Math.PI)*.25);
      }else actor.legs.forEach(leg=>leg.rotation.x=0);
      actor.root.position.set(p.x,state.depth.crewCommands[id]==='hide'?-.5:0,p.z);actor.target.position.set(p.x,1.3,p.z);
      actor.target.hint=episodeCrewRole(id).detail;
      actor.root.rotation.z=state.casework.arcs[id].panic>=70?Math.sin(elapsed*5)*.035:0;actor.target.label=state.casework.arcs[id].panic>=70?`${id.toUpperCase()} · Panik! I: Tenangkan`:state.crew[id]==='safe'?`${id.toUpperCase()} · Aman di helipad`:state.crew[id]==='following'?`${id.toUpperCase()} · Menuju helipad`:`${id.toUpperCase()} · Ajak ke helipad`;
    }
  };
  return {props,colliders,interactables,setState,update,reset:()=>{lastKey='';shadePath=[];shadeReplan=0;crew.forEach(a=>{a.path=[];a.replan=0;});},setQuality:(_q:GraphicsQuality)=>{}};
}
