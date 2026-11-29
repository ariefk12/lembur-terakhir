import * as THREE from 'three';
import { ROOM_DEFINITIONS, ROOM_DOORS } from './rooms';
import { CAMPUS_STATIONS, type CampusStationId } from './campus';
import type { GraphicsQuality, Interactable, WorldCallbacks } from './types';

/** Continuous south complex. Every doorway is cut from the same metadata used by the map. */
export function buildCampusWorld(root: THREE.Group, callbacks: WorldCallbacks, lights: Record<string, THREE.Light>) {
  const group = new THREE.Group(); group.name = 'southCampus'; root.add(group);
  const props: Record<string, THREE.Object3D> = { southCampus: group };
  const colliders: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const batches = new Map<THREE.Material, THREE.Matrix4[]>();
  const material = (color: number, roughness = .85, metalness = .05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const concrete = material(0x626e70), ivory = material(0xb6c4b4), dark = material(0x233337),
    wood = material(0x836447), brass = material(0xb49254, .5, .5), green = material(0x345e4b),
    asphalt = material(0x37454e), red = material(0x984c40), white = material(0xc2c4b3), blue = material(0x46647c, .5, .3);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd998, toneMapped: false });
  const coolGlow = new THREE.MeshBasicMaterial({ color: 0x8bcfc4, toneMapped: false });
  const box = (mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, solid = false) => {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat)!.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z), new THREE.Quaternion(), new THREE.Vector3(w,h,d)));
    if (solid) colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2, 0, z-d/2), new THREE.Vector3(x+w/2, h, z+d/2)));
  };
  const wall = (x: number, z: number, w: number, d: number, h = 3.6, mat: THREE.Material = ivory) => {
    box(mat,x,h/2,z,w,h,d,true);
    box(dark,x,.09,z,w+.015,.18,d+.015);
  };
  // Split boundaries around the registered door spans, including headers above them.
  const boundary = (axis: 'x'|'z', fixed: number, min: number, max: number, height = 3.6) => {
    const doors = ROOM_DOORS.filter(door => door.axis === axis && Math.abs(door.position[axis]-fixed)<.01
      && door.position[axis==='x'?'z':'x'] > min && door.position[axis==='x'?'z':'x'] < max)
      .sort((a,b)=>a.position[axis==='x'?'z':'x']-b.position[axis==='x'?'z':'x']);
    const segment = (a: number,b: number) => { if(b-a<.001)return;
      axis==='x' ? wall(fixed,(a+b)/2,.18,b-a,height) : wall((a+b)/2,fixed,b-a,.18,height); };
    let cursor=min;
    for(const door of doors){const center=door.position[axis==='x'?'z':'x'];
      segment(cursor,center-door.width/2); cursor=center+door.width/2;
      if(height>2.8) axis==='x' ? box(ivory,fixed,3.15,center,.18,.9,door.width) : box(ivory,center,3.15,fixed,door.width,.9,.18);
    }
    segment(cursor,max);
  };
  const areas = ROOM_DEFINITIONS.filter(r=>['south_link','service_link','atrium','reception','canteen','guard_post','parking','loading'].includes(r.id));
  for(const area of areas){const b=area.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    box(area.id==='parking'?asphalt:area.id==='loading'?concrete:material(area.color), (b.minX+b.maxX)/2,-.07,(b.minZ+b.maxZ)/2,w,.14,d);
    if(!['atrium','parking'].includes(area.id)) box(dark,(b.minX+b.maxX)/2,3.67,(b.minZ+b.maxZ)/2,w,.14,d);
  }
  // Two routes form a loop: office → garden → reception → genset → office.
  for(const [a,b] of [[2.2,4.4],[17.4,19.8]]){
    boundary('x',a,9.6,13.6); boundary('x',b,9.6,13.6);
  }
  boundary('z',13.6,-21.6,23.4); // North facades and corridor exits.
  boundary('x',-21.6,13.6,23.6); boundary('z',23.6,-21.6,-9.6);
  boundary('x',-9.6,13.6,29.6);
  boundary('x',13.8,13.6,45.6);
  boundary('x',23.4,13.6,29.6); boundary('z',21.6,13.8,23.4);
  boundary('z',29.6,-21.6,31.8,3.6);
  boundary('x',-21.6,29.6,45.6); boundary('x',31.8,29.6,45.6);
  boundary('z',45.6,-21.6,31.8);

  const makeSign = (lines: string[], x: number,y: number,z: number,w=3.2,h=1.2,yaw=0) => {
    const canvas=document.createElement('canvas'); canvas.width=768; canvas.height=384;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);
    const back=mesh.clone();back.rotation.y=yaw+Math.PI;group.add(back);
    const draw=(content: string[],active=false)=>{const c=canvas.getContext('2d')!;
      c.fillStyle='#152a2b';c.fillRect(0,0,768,384);c.strokeStyle=active?'#97d9b6':'#c7ad79';c.lineWidth=5;c.strokeRect(12,12,744,360);
      content.forEach((line,i)=>{c.fillStyle=i===0?'#ecd4a1':'#b9d1c8';c.font=`${i===0?'bold ':''}${content.length>5?30:i===0?48:35}px monospace`;c.textAlign='center';c.fillText(line,384,65+i*(280/Math.max(2,content.length)),720)});texture.needsUpdate=true;};
    draw(lines); return draw;
  };
  makeSign(['KANTOR UTAMA','Kembali melalui lorong','Lift & pintu darurat di kantor'],3.3,2.5,13.71,2.1,.8);
  makeSign(['KANTIN SHIFT MALAM','TEH HANGAT  •  BUKA 24 JAM','Masuk dari taman atrium'],-15.6,2.6,13.72,5.5,.85);
  makeSign(['RESEPSIONIS','Buku tamu & akses genset'],18.6,2.6,13.72,4.8,.8);
  makeSign(['POS SATPAM','Radio Pak Slamet'],18.6,2.6,21.72,4.4,.8);
  makeSign(['PARKIR KARYAWAN','PULANG SETELAH SHIFT SELESAI'],0,3,45.48,6,1,Math.PI);
  makeSign(['LOADING DOCK  /  02','JANGAN TERIMA PAKET JAM NOL'],26.5,2.7,29.72,6,1);
  makeSign(['AREA PARKIR →','← KANTIN    RESEPSIONIS →'],3.3,2.9,24.6,4.4,.95,Math.PI);

  // Covered colonnade around a large open-air garden; no ceiling over the atrium.
  for(const x of [-8.5,12.7])for(const z of [14.6,21.6,28.6]){
    box(concrete,x,1.8,z,.38,3.6,.38,true);box(glow,x,3.23,z,.48,.12,.48);
  }
  box(dark,2.1,3.65,14.7,23.4,.2,2.2);box(dark,2.1,3.65,28.5,23.4,.2,2.2);
  for(const x of [-8.5,12.7])box(dark,x,3.65,21.6,2.2,.2,16);
  // Fountain and planters leave wide paths on both sides.
  box(concrete,2, .28,21.6,5.6,.56,5,true);
  box(dark,2,.57,21.6,5.1,.04,4.5);
  const waterMat=new THREE.MeshStandardMaterial({color:0x467f83,roughness:.2,metalness:.4,transparent:true,opacity:.85});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(4.9,4.3),waterMat);water.rotation.x=-Math.PI/2;water.position.set(2,.6,21.6);group.add(water);
  box(concrete,2,1.25,21.6,.7,1.4,.7);box(coolGlow,2,1.98,21.6,.9,.06,.9);
  const leaves: THREE.Matrix4[]=[];
  for(const [x,z] of [[-5.4,16.5],[9,16.5],[-5.4,26.2],[9,26.2]]){
    box(concrete,x,.3,z,2.1,.6,2.1,true);box(green,x,.61,z,1.9,.06,1.9);
    box(wood,x,1.65,z,.24,2.1,.24);
    for(let i=0;i<4;i++)leaves.push(new THREE.Matrix4().compose(new THREE.Vector3(x+Math.cos(i*2)*.55,2.4+(i%2)*.6,z+Math.sin(i*2)*.55),new THREE.Quaternion(),new THREE.Vector3(.95,.8,.95)));
  }
  const canopy=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),green,leaves.length);
  leaves.forEach((m,i)=>canopy.setMatrixAt(i,m));group.add(canopy);
  for(const x of [-4,8]){box(wood,x,.48,21.6,1.4,.18,3.6,true);box(dark,x,.22,20.3,1.2,.44,.15);box(dark,x,.22,22.9,1.2,.44,.15);}
  // Tile seams and warm pools of light establish the paths across the garden.
  for(let z=14;z<29;z+=1.2)for(const x of [-1.8,5.8])box(ivory,x,.015,z,1.3,.025,.95);

  // Reception counter, visitor chairs and pigeonholes.
  box(wood,21.2,.58,17.2,2.2,1.16,3.6,true);box(ivory,21.2,1.2,17.2,2.35,.12,3.7);
  box(dark,21,1.6,17.2,.16,.64,.85);box(coolGlow,20.9,1.6,17.2,.02,.5,.7);
  for(const z of [15.6,19.6]){box(blue,15.7,.5,z,1,.28,1,true);box(blue,15.7,.92,z+.43,1,.75,.12);}
  for(let z=15;z<21;z+=.7){
    const withinDoorway=ROOM_DOORS.some(door=>door.axis==='x'&&Math.abs(door.position.x-23.4)<.01&&Math.abs(z-door.position.z)<door.width/2+.35);
    if(withinDoorway)continue;
    box(wood,23.15,1.4,z,.3,1.1,.6);box(white,22.94,1.42,z,.09,.12,.4);
  }
  // Canteen: tiled serving counter, stools, tables, cooker and glowing menu.
  box(wood,-19.5,.56,16,3.2,1.12,1.4,true);box(white,-19.5,1.16,16,3.4,.12,1.6);
  box(brass,-18.8,1.45,16.1,.38,.55,.38);box(dark,-20.3,1.28,16,.7,.12,.65);
  makeSign(['MENU LEMBUR','TEH HANGAT  +15 KAFEIN','BON REVISI: DITANGGUNG KANTOR'],-19,2.4,13.72,4.4,1.3);
  for(const x of [-17.5,-12.5])for(const z of [19.6,22]){
    box(wood,x,.85,z,2,.14,1.1,true);box(dark,x,.42,z,.16,.84,.16);
    for(const dz of [-.8,.8])box(red,x,.45,z+dz,1.3,.22,.45,true);
  }
  // Night guard's cabin and radio equipment. Glass is decorative, doorways remain clear.
  box(wood,21,.6,25,2.3,1.2,2.5,true);box(dark,20.8,1.4,25,.6,.4,.8);
  box(coolGlow,20.47,1.4,25,.03,.26,.65);box(dark,21.9,1.8,24.9,.04,.8,.04);
  makeSign(['PAK SLAMET / SHIFT MALAM','4 TITIK RONDA → Rp 20.000','Buku tamu • Kantin • Radio • Manifest'],18.8,2.5,21.72,5,1.3);
  // Parking bays, cars and motorbikes, with a clear central driving/walking lane.
  for(let x=-19;x<12;x+=4.2){for(const z of [32.6,42.2]){
    box(white,x,.015,z,.07,.03,4.3);box(white,x+2,.015,z+2.1,4,.03,.07);
  }}
  for(const [x,z,color] of [[-16,32.6,0x657c86],[-7.5,32.6,0x66555e],[5,42.2,0xb4b6a6],[-12,42.2,0x315466]]){
    const car=material(color,.4,.35);
    box(car,x,.65,z,2.1,.7,4,true);box(car,x,1.23,z+.1,1.8,.7,2.1);
    box(dark,x,1.4,z-.98,1.7,.4,.04);box(dark,x,1.4,z+1.18,1.7,.4,.04);
    for(const dx of [-1.02,1.02])for(const dz of [-1.2,1.2])box(dark,x+dx,.37,z+dz,.23,.6,.6);
    for(const dx of [-.7,.7]){box(glow,x+dx,.7,z-2.02,.5,.16,.03);box(red,x+dx,.7,z+2.02,.4,.16,.03);}
  }
  for(const x of [-1,1,3]){box(dark,x,.45,32.3,.45,.65,1.65,true);box(red,x,.85,32.2,.55,.3,.7);box(brass,x,1.05,31.7,.8,.08,.08);}
  for(let x=-19;x<12;x+=4)box(brass,x,.02,37.5,2,.035,.12);
  // Pallet bays, delivery van and warehouse shelves leave the gate and east route free.
  for(const x of [25,28.7])for(const z of [40.5,43.5]){
    box(wood,x,.12,z,2.6,.24,2.2,true);
    for(const dx of [-.65,.65]){box(material(0x9f8865),x+dx,.8,z,1.15,1.35,1.9,true);box(brass,x+dx,1.49,z,.14,.03,1.9);}
  }
  box(white,19,1.2,42,2.7,2.1,4.6,true);box(blue,19,.9,38.9,2.7,1.6,1.8,true);box(dark,19,1.35,37.98,2.4,.65,.04);
  box(wood,28.7,.6,33,2.1,1.2,1.3,true);box(white,28.6,1.24,33,1.2,.05,.8);
  for(let x=24;x<31;x+=.65)box(brass,x,.015,36, .3,.03,1.5);

  const board = makeSign([],8.8,1.9,13.73,5.6,2.1);
  const stationSigns = new Map<CampusStationId, ReturnType<typeof makeSign>>();
  for(const station of CAMPUS_STATIONS){
    const draw=makeSign(['TITIK RONDA',station.name,'E / INTERAKSI'],station.x,1.8,station.z-.45,1.8,.65,Math.PI);
    stationSigns.set(station.id,draw);
    interactables.push({id:`campus_${station.id}`,label:station.name,hint:'Periksa titik ronda kompleks (1x/lantai)',
      position:new THREE.Vector3(station.x,1.3,station.z),radius:2.5,onInteract:()=>callbacks.onCampusAction?.(station.id)});
  }
  interactables.push({id:'campus_directory',label:'Baca Papan Ronda Kompleks',hint:'Lihat rute & progres ronda opsional',
    position:new THREE.Vector3(8.8,1.8,14),radius:2.6,onInteract:()=>callbacks.onCampusAction?.('directory')});
  const setPatrol = (completed: readonly CampusStationId[]) => {
    board(['RONDA KOMPLEKS / OPSIONAL',...CAMPUS_STATIONS.map(s=>`${completed.includes(s.id)?'[OK]':'[  ]'} ${s.name}`),`${completed.length}/4 TITIK  •  BONUS Rp 20.000`],completed.length===4);
    for(const station of CAMPUS_STATIONS)stationSigns.get(station.id)!([completed.includes(station.id)?'RONDA TERCATAT':'TITIK RONDA',station.name,'E / INTERAKSI'],completed.includes(station.id));
  };
  setPatrol([]);
  const circuit: THREE.PointLight[]=[];
  for(const [name,x,z,color,power,range] of [
    ['entry',3.3,11.5,0x92d5c5,9,7],['garden',2,21.6,0x8dc0bd,25,25],
    ['canteen',-15.5,18.5,0xffc88c,20,17],['reception',18.6,17.6,0xffddaa,13,13],
    ['guard',18.6,25.6,0xa2c6d5,13,13],['parking',-5,37.6,0xa1b8d3,26,30],
    ['loading',25,35.5,0xffcf92,22,22],['service',18.6,11.5,0xffd39c,7,6],
  ] as const){const light=new THREE.PointLight(color,power,range,1.5);light.position.set(x,3.15,z);root.parent!.add(light);lights[`campus_${name}`]=light;circuit.push(light);
    box(name==='garden'||name==='parking'?coolGlow:glow,x,3.5,z,1.4,.08,.35);
  }
  // A distant skyline surrounds the open air spaces without extending the collision envelope.
  const skyline = material(0x15232e), skylineZ = 76;
  for(let i=0;i<18;i++){const x=-34+i*4.5,h=5+(i*7%13);
    box(skyline,x,h/2,skylineZ,3.5,h,4);
    for(let y=2;y<h;y+=2.1)for(const dx of [-.8,.8])box(i%3===0?glow:coolGlow,x+dx,y,skylineZ-2.03,.4,.65,.03);
  }
  for(const [mat,transforms] of batches){const mesh=new THREE.InstancedMesh(unitBox,mat,transforms.length);
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);}
  return {props,interactables,colliders,setPatrol,reset:()=>setPatrol([]),
    update:(_dt:number,elapsed:number)=>{water.position.y=.6+Math.sin(elapsed*.6)*.007;},
    setQuality:(_quality:GraphicsQuality)=>{canopy.castShadow=false;circuit.forEach(light=>light.castShadow=false);}};
}
