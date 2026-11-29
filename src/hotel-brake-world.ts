import * as THREE from 'three';
import type { HotelState } from './hotel-case';
import type { Interactable } from './types';
import { BRAKE_POINTS as P, BRAKE_CART_X, BRAKE_START_Z, BRAKE_LINE_Z, BRAKE_WHEELS, brakeHeight, brakeCartHeight, type BrakePoint } from './hotel-brake-layout';
import { tickBrake, brakeActionPoint, brakePassengerPoint, brakeDeparted, brakePrintMarks, brakeInspection, brakePrimaryAction, type BrakeAction, type BrakeCommand } from './hotel-brake-case';

interface Tools {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; colliders: THREE.Box3[];
  interactables: Interactable[]; props: Record<string, THREE.Object3D>;
  box(color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid?: boolean, parent?: THREE.Object3D): THREE.Mesh;
  label(lines: string[], x: number, y: number, z: number, width?: number, height?: number, yaw?: number): { mesh: THREE.Mesh; draw(lines: string[]): void };
  action(command: BrakeCommand): void;
}
const WALL = 0x697e73, STEEL = 0x344f48, WOOD = 0x927748, BRASS = 0xd1b56a, PAPER = 0xf0e2b9;
const WEST = -Math.PI / 2;

/** A physically continuous wing. The public controls use these same meshes and colliders. */
export function buildBrakeWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function named<T extends THREE.Object3D>(object: T, id: string): T {
    object.name = 'hotel_brake_' + id + '36'; props[object.name] = object; return object;
  }
  function group(id: string, x: number, y: number, z: number) {
    const object = named(new THREE.Group(), id); object.position.set(x, y, z); scene.add(object); return object;
  }
  function wallX(x: number, z0: number, z1: number, height = 4.2) { return box(WALL, x, height / 2, (z0 + z1) / 2, .16, height, z1 - z0, true); }
  function wallZ(z: number, x0: number, x1: number, height = 4.2) { return box(WALL, (x0 + x1) / 2, height / 2, z, x1 - x0, height, .16, true); }
  function sign(lines: string[], x: number, y: number, z: number, width = 2.8, height = .65, yaw = Math.PI) {
    return label(lines, x, y, z, width, height, yaw);
  }
  function floor(x0: number, x1: number, z0: number, z1: number, color = 0x738174) { box(color, (x0 + x1) / 2, -.1, (z0 + z1) / 2, x1 - x0, .2, z1 - z0); }
  function outline(mesh: THREE.Mesh) {
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xffe69c, toneMapped: false }));
    edge.scale.setScalar(1.1); edge.visible = false; mesh.add(edge); return (visible: boolean) => { edge.visible = visible; };
  }
  function lamp(x: number, z: number) {
    box(0xc8dfb2, x, 3.8, z, 1.5, .07, .36);
    const light = new THREE.PointLight(0xd9eac3, 9, 11, 2); light.position.set(x, 3.25, z); scene.add(light);
  }
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x94c0a9, transparent: true, opacity: .11, roughness: .2, depthWrite: false });
  function windowWall(x: number,z: number,width: number,depth: number){
    const pane=new THREE.Mesh(new THREE.BoxGeometry(width,3.8,depth),glassMaterial);pane.position.set(x,2.1,z);scene.add(pane);
    colliders.push(new THREE.Box3(new THREE.Vector3(x-width/2,0,z-depth/2),new THREE.Vector3(x+width/2,4.2,z+depth/2)));
    box(STEEL,x,.2,z,width,.4,depth);
    box(BRASS,x,3.95,z,width,.07,depth+.025);
    for(const side of [-1,1])box(BRASS,x+side*(width/2-.025),2.1,z+side*(depth/2-.025),.07,3.8,.07);
  }

  // Only add new floor outside the old hall, so its southern strip remains usable.
  floor(82, 90, 56.08, 58); floor(90, 94, 56.08, 58);
  floor(90, 100, 58, 79); floor(100, 108, 77, 79);
  box(0x788173,104,brakeCartHeight(62)-.1,60,8,.2,4);
  floor(100, 103, 56.08, 58); floor(90, 100, 79, 83, 0x95a591);
  const laneFloor = named(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x788173, roughness: .96, side: THREE.DoubleSide })), 'sloped_lane');
  const h0 = brakeCartHeight(62), h1 = brakeCartHeight(77);
  laneFloor.geometry.setAttribute('position', new THREE.Float32BufferAttribute([100,h0,62, 108,h0,62, 108,h1,77, 100,h0,62, 108,h1,77, 100,h1,77], 3));
  laneFloor.geometry.computeVertexNormals(); scene.add(laneFloor);
  box(0x354f47, 99, 4.4, 68.5, 18, .2, 21);
  wallX(90, 58, 83); wallX(108, 58, 79);
  windowWall(96.5,58,7,.045); wallZ(58, 103, 108);
  wallX(90.2, 56.08, 58); windowWall(93,57.04,.045,1.92);
  wallX(100, 56.08, 58); wallX(103, 56.08, 58);
  wallZ(79, 90, 93.05); wallZ(79, 95.95, 108);
  // Two approaches continue into the morning yard; the second is latched from inside.
  wallZ(83, 90, 92, 1.3); wallZ(83, 97, 97.3, 1.3); wallZ(83, 99.7, 100, 1.3); wallX(100, 79, 83, 1.3);
  for (const z of [60, 68, 76]) lamp(95, z);
  lamp(104, 69);
  sign(['RUMAH TROLI', 'REM TERAKHIR · 06.45 → 07.00'], 91.5, 3.25, 57.95, 3.1, .7);
  sign(['DARI HALAMAN 06.45 →', 'IKUTI JEJAK RODA'], 83.5, 1.8, 56.2, 3.2, .6);
  sign(['BENGKEL REM', 'BUKU · JEJAK · RODA UJI'], 94.5, 3.35, 69.1, 5.8, .7);
  sign(['LINTASAN TURUN', 'JANGAN BERDIRI DI DEPAN TROLI'], 107.85, 2.7, 64, 4.1, .65, WEST);
  sign(['GARIS LARANGAN', 'RODA HARUS BERHENTI SEBELUMNYA'], 107.85, 2.4, BRAKE_LINE_Z, 3.8, .7, WEST);
  for (const x of [103.1, 104.9]) {
    const track = box(0x273f39, x, .025, 69.5, .09, .03, 15);
    track.rotation.x = Math.atan2(h0 - h1, 15); track.position.y = (h0 + h1) / 2 + .025;
    for (let i = 0; i < 8; i++) {
      const z = 60 - i * .55, xx = i < 4 ? 91.6 + i * .68 : 94.0 + (i - 4) * .65;
      box(0x445e4a, xx + (x - 104) * .35, .012, z + 1.2, .11, .02, .3);
    }
  }
  // A diagonal wheel trail joins the old courtyard to the new entrance.
  for (let i = 0; i < 13; i++) for (const dz of [-.3,.3]) box(0x405a48, 82.8 + i * .64, .013, 55.4 + dz, .32, .026, .08);
  const line = named(box(0xb78d59, 104, brakeCartHeight(BRAKE_LINE_Z) + .025, BRAKE_LINE_Z, 7.8, .045, .15), 'forbidden_line');
  for (let i = 0; i < 13; i++) {
    const stripe = box(i % 2 ? 0xd4b765 : 0x344a3d, 100.4 + i * .6, line.position.y + .025, BRAKE_LINE_Z, .36, .025, .25);
    stripe.rotation.y = -.55;
  }

  // Two glazed refuges make the windup and locked travel direction visible with audio off.
  for (const [z0,z1] of [[58.2,61.05],[66.5,68.5]]) {
    const pane = named(new THREE.Mesh(new THREE.BoxGeometry(.045,2.5,z1-z0),glassMaterial), 'glass_' + z0);
    pane.position.set(100,2.0,(z0+z1)/2); scene.add(pane);
    colliders.push(new THREE.Box3(new THREE.Vector3(99.96,0,z0),new THREE.Vector3(100.04,3.6,z1)));
    for (const z of [z0,z1]) box(BRASS,100,1.7,z,.08,3.4,.065);
    box(STEEL,100,.3,(z0+z1)/2,.12,.6,z1-z0,true);
  }
  sign(['POS KACA', 'AMATI DARI TANDA KAKI'], 91.5, 2.95, 56.6, 2.5, .66);
  sign(['CERUK AMAN', 'DI LUAR LINTASAN'], 99.85,2.55,67.6,2.2,.6,WEST);
  for (const point of [P.demo,{x:98.4,z:67.5}]) {
    box(0xabc099,point.x,.018,point.z,1.1,.03,1.2);
    for (const dx of [-.19,.19]) box(BRASS,point.x+dx,.04,point.z,.14,.03,.38);
  }

  const briefing = named(box(WOOD,P.briefing.x,1.45,P.briefing.z,1.6,.9,.08),'briefing');
  sign(['BACA TUGAS PORTER', 'HENTIKAN · GANJAL · PERIKSA'],P.briefing.x,1.48,P.briefing.z-.06,1.55,.7);
  const demoMark = named(box(BRASS,P.demo.x,.075,P.demo.z,.42,.06,.4),'demo');
  const knobs = new Map<BrakeAction,THREE.Mesh>();
  for (const [operation,title,color] of [
    ['brakeDown','LONGGARKAN REM',0x92b395], ['brakeUp','TEKAN REM',BRASS],
    ['resetTest','SIAPKAN ULANG',0xc8bb8a], ['test','MULAI UJI REM',0xc48a67],
  ] as ['brakeDown'|'brakeUp'|'resetTest'|'test',string,number][]) {
    const point=P[operation],knob=named(box(color,point.x,1.1,point.z,.23,.25,.22),operation);
    box(STEEL,point.x+.28,.45,point.z,.15,.9,.22);
    sign([title],point.x+.03,.76,point.z,.82,.28,WEST);knobs.set(operation,knob);
  }
  const pressureBoard=sign(['TEKANAN REM 0%', 'TROLI MENUNGGU'],99.83,2.65,63.5,3.0,.78,WEST);
  const pressureNeedle=named(box(BRASS,99.82,2.0,63.5,.04,.055,.85),'pressure_needle');
  const pads = [-1,1].map(side=>{
    const object=named(box(0x665644,104+side*1.02,.19,69.5,.28,.24,13.8),'pad_'+side);
    object.rotation.x=Math.atan2(h0-h1,15); object.position.y=(h0+h1)/2+.19; return object;
  });
  for(const side of [-1,1])box(STEEL,104+side*1.38,.12+(h0+h1)/2,69.5,.16,.18,14.5).rotation.x=Math.atan2(h0-h1,15);

  // Cart wheels turn by distance / radius; direction is never inferred from the player.
  const cart=group('cart',BRAKE_CART_X,brakeCartHeight(BRAKE_START_Z),BRAKE_START_Z);
  const cartBody=named(box(0x805d3d,0,.65,0,1.6,.16,1.75,false,cart),'cart_body');
  for(const x of [-.74,.74]){
    box(STEEL,x,.82,0,.08,.36,1.8,false,cart);
    box(STEEL,x,1.23,.73,.07,1.0,.08,false,cart);
  }
  box(STEEL,0,1.7,.73,1.58,.07,.09,false,cart);
  const wheels:THREE.Group[]=[];
  for(const x of [-.86,.86])for(const z of [-.65,.65]){
    const spindle=new THREE.Group();spindle.position.set(x,.32,z);cart.add(spindle);
    const tread=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.17,16),new THREE.MeshStandardMaterial({color:0x263c35,roughness:.88}));
    tread.rotation.z=Math.PI/2;spindle.add(tread);
    box(BRASS,0,0,0,.2,.05,.56,false,spindle);wheels.push(spindle);
  }
  const directionArrow=group('direction_arrow',104,.035,64);
  for(const side of [-1,1]){const part=box(BRASS,side*.23,0,0,.1,.04,.62,false,directionArrow);part.rotation.y=side*.64;}
  const chock=named(new THREE.Mesh(new THREE.CylinderGeometry(.16,.3,.28,3),new THREE.MeshStandardMaterial({color:0xd4b66e})),'chock');scene.add(chock);
  chock.rotation.z=Math.PI/2;
  const inspectHandle=named(box(BRASS,102.3,1.0,BRAKE_START_Z,.14,.38,.22),'inspection_handle');
  const installedShoe=named(box(0xcca778,-.82,.32,.65,.18,.24,.34,false,cart),'installed_shoe');
  const cartBlock=new THREE.Box3();colliders.push(cartBlock);

  const passenger=group('passenger',104,.72,62), passengerTorso=group('passenger_torso',0,0,0);
  cart.add(passenger);passenger.position.set(0,.74,0);passenger.add(passengerTorso);passengerTorso.position.set(0,.58,0);
  box(0x41534b,0,0,0,.58,.86,.35,false,passengerTorso);
  const arms=[-.4,.4].map(x=>box(0xa6b8a4,x,-.08,.08,.17,.75,.2,false,passengerTorso));
  const head=named(box(0xd8dabb,0,.7,.03,.4,.46,.34,false,passengerTorso),'head');
  for(const x of [-.09,.09])box(0x26392f,x,.73,.21,.045,.04,.016,false,passengerTorso);
  box(0x5b473e,0,.96,.03,.5,.16,.42,false,passengerTorso);
  const boots=[-.16,.16].map(x=>box(0x263b32,x,.23,.12,.23,.46,.35,false,passenger));
  const passengerBlock=new THREE.Box3();colliders.push(passengerBlock);
  const passengerGate=group('passenger_gate',107.2,0,76.5);
  const passengerGateLeaf=box(STEEL,0,1.35,1.25,.11,2.7,2.5,false,passengerGate);
  for(const z of [.3,.7,1.1,1.5,1.9,2.3])box(BRASS,-.02,1.35,z,.05,2.6,.045,false,passengerGate);
  const passengerGateBlock=new THREE.Box3();colliders.push(passengerGateBlock);
  sign(['PENUMPANG KELUAR', '07.00'],107.05,3.1,77.75,2.0,.55,WEST);

  // Documents sit behind their interaction points, leaving the front aisle clear.
  for(const x of [94,96])box(WOOD,x,.76,70.7,1.6,.15,.5,true);
  const book=named(box(PAPER,94,1.2,70,.8,.5,.075),'book');
  const trace=named(box(0xd8c69c,96,1.2,70,1.1,.52,.045),'trace');
  sign(['BUKU KELUAR'],94,1.6,70.65,1.4,.36);
  sign(['JEJAK KEJADIAN', 'JARAK + CELAH TAPAK'],96,1.65,70.65,1.7,.58);
  // The half-turn contact is absent; broad crossbars repeat every full 1.60 m turn.
  const incident=group('incident_trace',100.45,0,71.7);
  for(let cycle=0;cycle<3;cycle++)for(let slot=0;slot<4;slot++)if(slot!==2){
    const z=cycle*1.6+slot*.4;box(0x2e4737,0,brakeCartHeight(71.7+z)+.02,z,slot===0?.42:.22,.025,.13,false,incident);
  }
  const candidateWheels:THREE.Group[]=[];
  for(const spec of BRAKE_WHEELS){
    const point=P[('wheel'+spec.id) as 'wheel1'|'wheel2'|'wheel3'];
    box(WOOD,point.x,.78,73.7,1.4,.14,.52,true);
    const object=group('wheel'+spec.id,point.x,1.2,73.3);
    const radius=spec.period/(Math.PI*2);
    const tire=new THREE.Mesh(new THREE.TorusGeometry(radius*.82,radius*.18,8,20),new THREE.MeshStandardMaterial({color:0x263b30}));object.add(tire);
    for(let slot=0;slot<4;slot++)if(slot!==spec.missing){const lug=box(BRASS,Math.cos(slot*Math.PI/2)*radius,Math.sin(slot*Math.PI/2)*radius,.05,.07,.07,.04,false,object);lug.rotation.z=slot*Math.PI/2;}
    named(tire,'wheel'+spec.id+'_tread');candidateWheels.push(object);
    sign(['RODA '+spec.number],point.x,1.95,73.7,1.2,.35);
  }
  box(WOOD,95,.75,75.9,6.0,.15,.8,true);
  const paper=named(box(PAPER,95,.85,75.86,5.8,.035,.64),'paper');
  const benchWheel=group('bench_wheel',92.4,1.22,75.86);
  const benchTire=new THREE.Mesh(new THREE.TorusGeometry(.27,.05,8,20),new THREE.MeshStandardMaterial({color:0x263b30}));benchWheel.add(benchTire);
  box(BRASS,0,0,0,.06,.56,.06,false,benchWheel);
  const printMarks=Array.from({length:32},(_,i)=>{const mesh=named(box(0x304f39,92.4,.88,75.86,.075,.018,.43),'print_mark_'+i);mesh.visible=false;return mesh;});
  const rollHandle=named(box(BRASS,P.roll.x,1.1,P.roll.z,.2,.3,.2),'roll');
  const printTag=named(box(PAPER,P.print.x+.42,.97,P.print.z,.32,.035,.28),'print');
  sign(['MEJA RODA UJI', 'GULIRKAN DI ATAS KERTAS'],95,2.55,76.35,4.8,.65);
  const identify=named(box(WOOD,95,1.25,77.35,1.4,.65,.08),'identify');
  sign(['TETAPKAN GEROBAK', '11  ·  12  ·  13'],95,1.28,77.29,1.32,.54);
  const locker=named(box(STEEL,97,1.2,77.85,1.15,2.4,.5,true),'locker');
  const lockerShoe=named(box(0xc8a06b,97,1.3,77.5,.5,.26,.32),'replacement_shoe');
  const lockerSign=sign(['LOKER SEPATU REM', 'BUKTIKAN NOMOR GEROBAK'],97,2.75,77.49,1.8,.6);
  const record=named(box(PAPER,96,1.2,78,.65,.4,.05),'record');
  box(WOOD,96,.78,78.7,1.35,.15,.25,true);
  const card=named(box(0xe6d799,102.3,1.1,62,.36,.035,.45),'card');
  sign(['POS PORTER', 'KARTU KELUAR + SALINAN SENO'],96,2.8,78.8,3.2,.65);
  const exit=group('exit',93.05,0,79);
  const exitLeaf=box(0x4b7161,1.45,1.4,0,2.9,2.8,.13,false,exit);
  const exitHandle=named(box(BRASS,2.55,1.15,-.12,.22,.11,.1,false,exit),'exit_handle');
  const exitBlock=new THREE.Box3();colliders.push(exitBlock);
  sign(['PINTU PAGI', 'CATAT KARTU SEBELUM KELUAR'],94.5,3.25,78.84,3.0,.65);
  const shortcut=group('shortcut',100,0,57);
  const shortcutLeaf=box(0x517563,1.5,1.4,0,3,2.8,.13,false,shortcut);
  const shortcutHandle=named(box(BRASS,2.55,1.15,.12,.22,.12,.1,false,shortcut),'shortcut_handle');
  const shortcutBlock=new THREE.Box3();colliders.push(shortcutBlock);
  sign(['JALAN PINTAS', 'KEMBALI KE BALAI MUAT'],101.5,3.2,57.15,2.8,.65,0);
  const report=named(box(PAPER,94.5,1.2,81.5,.75,.5,.06),'report');
  box(WOOD,94.5,.82,82.25,1.85,.2,.5,true);
  sign(['LAPORAN 07.00', 'PEMERIKSAAN SHIFT SELESAI'],94.5,2.8,82.65,3.8,.75);

  const itemProps:Partial<Record<BrakeAction,THREE.Mesh>>={inspect:cartBody,briefing,demo:demoMark,brakeUp:knobs.get('brakeUp'),brakeDown:knobs.get('brakeDown'),resetTest:knobs.get('resetTest'),test:knobs.get('test'),chock:inspectHandle,install:inspectHandle,book,trace,wheel1:candidateWheels[0].children[0] as THREE.Mesh,wheel2:candidateWheels[1].children[0] as THREE.Mesh,wheel3:candidateWheels[2].children[0] as THREE.Mesh,roll:rollHandle,print:printTag,identify1:identify,identify2:identify,identify3:identify,locker,card,record,exit:exitHandle,shortcut:shortcutHandle,report};
  const definitions:[BrakeAction,string,string][]=[
    ['briefing','Baca Tugas Rumah Troli','Baca tugas'],['demo','Amati Penumpang Troli','Amati troli'],
    ['brakeDown','Longgarkan Rem Lintasan','Longgarkan rem'],['brakeUp','Tambah Tekanan Rem','Tekan rem'],
    ['chock','Pasang atau Ambil Ganjal Roda','Ganjal roda'],['inspect','Periksa Kondisi Troli','Periksa troli'],['book','Baca Buku Keluar','Buku keluar'],['trace','Periksa Jejak Kejadian','Jejak roda'],
    ['wheel1','Pilih Roda Gerobak 11','Roda 11'],['wheel2','Pilih Roda Gerobak 12','Roda 12'],['wheel3','Pilih Roda Gerobak 13','Roda 13'],
    ['roll','Gulirkan Roda di Kertas','Gulir roda'],['print','Perbesar Cetakan Roda','Lihat cetakan'],
    ['identify1','Tetapkan Gerobak 11','Gerobak 11'],['identify2','Tetapkan Gerobak 12','Gerobak 12'],['identify3','Tetapkan Gerobak 13','Gerobak 13'],
    ['locker','Ambil Sepatu Rem Pengganti','Sepatu rem'],['install','Pasang Sepatu Rem','Pasang sepatu'],
    ['resetTest','Siapkan Ulang Uji Rem','Siapkan ulang'],['test','Mulai Uji Rem dari Pos','Mulai uji'],
    ['card','Ambil Kartu Keluar Penumpang','Ambil kartu'],['record','Catat Kartu dan Salinan Seno','Catat kartu'],
    ['exit','Buka Pintu Pagi','Pintu pagi'],['shortcut','Buka Kait Jalan Pintas','Jalan pintas'],['report','Baca Laporan 07.00','Laporan 07.00'],
  ];
  const items=new Map<BrakeAction,Interactable>();
  for(const [operation,title,shortLabel] of definitions){
    const point=operation==='inspect'?{x:102.3,z:BRAKE_START_Z}:P[operation];
    const item:Interactable={id:'hotel_brake_'+operation,label:title,shortLabel,hint:'Rem Terakhir · E / Interaksi',radius:operation==='demo'?1.2:1.5,position:new THREE.Vector3(point.x,1.2,point.z),enabled:false,onInteract:()=>action({kind:'brake',action:operation})};
    const prop=itemProps[operation];if(prop)item.setTargetOutline=outline(prop);items.set(operation,item);interactables.push(item);
  }
  let current:HotelState|null=null,player:BrakePoint=P.entry,live=false,boardKey='',lockerKey=false;
  function sync(state:HotelState|null,position:BrakePoint,active:boolean){
    current=state;player=position;live=active;
    const value=state?.brake,z=value?.cart.z??62,pressure=value?.pressure.value??0;
    cart.position.set(104,brakeCartHeight(z),z);
    wheels.forEach(wheel=>wheel.rotation.x=value?.cart.wheelAngle??0);
    const direction=value?.cart.direction??1;
    directionArrow.position.set(104,brakeCartHeight(Math.max(62,Math.min(77,z+direction*1.8)))+.04,z+direction*1.8);
    directionArrow.rotation.y=direction>0?0:Math.PI;
    directionArrow.visible=!!value?.briefed&&value.test!=='passed';
    const windup=value?.cart.phase==='windup',moving=!!value&&Math.abs(value.cart.speed)>.02;
    passengerTorso.rotation.x=windup ? -.5 : moving ? -.18 : 0;
    passengerTorso.position.y=windup?.42:.58;
    passenger.visible=!!value?.briefed;
    const leaving=!!value&&value.test==='passed';
    if(leaving)passengerTorso.position.y=1.1;
    if(leaving){
      const p=brakePassengerPoint(value);scene.attach(passenger);passenger.position.set(p.x,(brakeHeight(p)??0),p.z);passenger.rotation.y=p.yaw;
    }else{cart.attach(passenger);passenger.position.set(0,.74,0);passenger.rotation.set(0,direction>0?0:Math.PI,0);}
    const walking=leaving&&!brakeDeparted(value!);
    boots.forEach((boot,i)=>boot.rotation.x=walking?Math.sin((state?.elapsed??0)*7+i*Math.PI)*.25:0);
    arms.forEach((arm,i)=>arm.rotation.x=windup?-.6:walking?-Math.sin((state?.elapsed??0)*7+i*Math.PI)*.16:0);
    cart.updateMatrixWorld(true);cartBlock.setFromObject(cartBody);cartBlock.min.y=brakeCartHeight(z);cartBlock.max.y=brakeCartHeight(z)+1.8;
    passenger.updateMatrixWorld(true);
    if(leaving&&passenger.visible&&!brakeDeparted(value!)){passengerBlock.setFromObject(passenger);passengerBlock.min.y=passenger.position.y;passengerBlock.max.y=passenger.position.y+2.2;}else passengerBlock.makeEmpty();
    pads.forEach((pad,i)=>pad.position.x=104+(i===0?-1:1)*(1.14-pressure*.28));
    pressureNeedle.rotation.x=pressure*1.4;
    chock.visible=!!value?.chocked;chock.position.set(103.13,brakeCartHeight(z)+.14,z+(direction>0?.99:-.99));
    installedShoe.visible=!!value?.installed;
    inspectHandle.position.set(102.3,brakeCartHeight(z)+1.0,z);
    card.position.set(102.3,brakeCartHeight(z)+1.05,z);card.visible=!!value&&brakeDeparted(value)&&!value.cardTaken;
    lockerShoe.visible=!!value?.identified&&!value.shoeOwned;
    if(lockerKey!==!!value?.identified){lockerKey=!!value?.identified;lockerSign.draw(['LOKER SEPATU REM',lockerKey?'GEROBAK 12 · TERBUKA':'BUKTIKAN NOMOR GEROBAK']);}
    const selected=value?.bench.selected??1,travel=value?.bench.travel??0;
    const radius=BRAKE_WHEELS[selected-1].period/(Math.PI*2);
    benchWheel.position.set(92.4+travel,.87+radius,75.86);benchWheel.scale.setScalar(radius/.32);benchWheel.rotation.z=-travel/radius;
    const marks=brakePrintMarks(selected,travel);
    printMarks.forEach((mark,i)=>{mark.visible=i<marks.length;if(i<marks.length){mark.position.x=92.4+marks[i].at;mark.scale.z=marks[i].palang?1:.48;}});
    candidateWheels.forEach((wheel,i)=>wheel.scale.setScalar(selected===i+1?1.12:1));
    exit.rotation.y=value?.exitOpen?-Math.PI/2:0;exit.updateMatrixWorld(true);exitBlock.setFromObject(exitLeaf);
    shortcut.rotation.y=value?.shortcutOpen?-Math.PI/2:0;shortcut.updateMatrixWorld(true);shortcutBlock.setFromObject(shortcutLeaf);
    // This grille lifts overhead: a swinging leaf would cross the departing actor's route.
    passengerGate.position.y=leaving?2.9:0;passengerGate.updateMatrixWorld(true);passengerGateBlock.setFromObject(passengerGateLeaf);
    const reading=value?brakeInspection(value):null;
    const key=[value?.cart.blocked,Math.round(pressure*100),value?.pressure.target,value?.cart.phase,Math.round((value?.cart.speed??0)*10),value?.test,value?.chocked,windup,direction].join('|');
    if(key!==boardKey){boardKey=key;pressureBoard.draw(['REM '+Math.round(pressure*100)+'% → '+Math.round((value?.pressure.target??0)*100)+'%',windup?'ANCANG-ANCANG '+(direction>0?'↓ SELATAN':'↑ UTARA'):value?.test==='passed'?'UJI LULUS · PENUMPANG TURUN':moving?(reading?.phase.toUpperCase()??'MELUNCUR')+' '+(value?.cart.speed??0).toFixed(1)+' m/s':value?.chocked?'RODA DIAM · DIGANJAL':'RODA DIAM · AMAN DIGANJAL']);}
    for(const [operation,item]of items){
      if(value){const p=brakeActionPoint(value,operation);const x=operation==='inspect'?(position.x>BRAKE_CART_X?105.7:102.3):p.x;item.position.set(x,(brakeHeight(p)??0)+1.2,p.z);}
      if(operation==='chock'&&value){item.shortLabel=value.chocked?'Ambil ganjal':moving||windup?'Tunggu roda diam':'Pasang ganjal';item.label=item.shortLabel;}
      let available=!!value&&active&&!!state?.active&&(value.started||(operation==='briefing'&&!!state?.rope.copyTaken));
      if(value)switch(operation){
        case'briefing':available&&=!value.briefed;break;
        case'demo':available&&=value.briefed&&value.demo!=='watch'&&value.test!=='passed'&&value.test!=='running'&&value.test!=='resetting';break;
        case'brakeUp':case'brakeDown':available&&=value.demo==='done'&&value.test!=='passed';break;
        case'chock':available&&=value.demo==='done'&&value.test!=='passed';break;
        case'inspect':available&&=value.briefed;break;
        case'book':case'trace':available&&=value.demo==='done';break;
        case'wheel1':case'wheel2':case'wheel3':available&&=value.bookRead&&value.traceRead&&!value.bench.moving;break;
        case'roll':available&&=value.bookRead&&value.traceRead&&!value.bench.moving;break;
        case'print':available&&=value.printWheel!==0;break;
        case'identify1':case'identify2':case'identify3':available&&=value.bookRead&&value.traceRead&&value.samples.some(Boolean)&&!value.identified;break;
        case'locker':available&&=value.identified===2&&!value.shoeOwned;break;
        case'install':available&&=value.shoeOwned&&!value.installed;break;
        case'resetTest':available&&=value.demo==='done'&&value.test!=='passed'&&value.test!=='resetting'&&value.test!=='running';break;
        case'test':available&&=value.test==='ready';break;
        case'card':available&&=brakeDeparted(value)&&!value.cardTaken;break;
        case'record':available&&=value.cardTaken&&!value.recorded;break;
        case'exit':available&&=value.recorded&&!value.exitOpen;break;
        case'shortcut':available&&=value.briefed&&!value.shortcutOpen&&position.z>57;break;
        case'report':available&&=value.exitOpen;break;
      }
      item.enabled=available;
    }
    const install=items.get('install')!,ganjal=items.get('chock')!,inspectItem=items.get('inspect')!,cardItem=items.get('card')!;
    const primary=cardItem.enabled?cardItem:value&&brakePrimaryAction(value)==='install'&&install.enabled?install:ganjal;
    cardItem.prioritizeOverSecondary=primary===cardItem;
    install.prioritizeOverSecondary=primary===install;ganjal.prioritizeOverSecondary=primary===ganjal;
    install.secondaryTo=primary===ganjal?ganjal.id:undefined;ganjal.secondaryTo=primary===install?install.id:undefined;
    inspectItem.secondaryTo=primary.enabled?primary.id:undefined;
  }
  function can(operation:BrakeAction){const item=items.get(operation);return!!(current?.active&&live&&item?.enabled&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);}
  const ray=new THREE.Raycaster(),target=new THREE.Vector3(),direction=new THREE.Vector3();
  function ghostPhoto(){
    if(!live||!passenger.visible)return false;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    head.getWorldPosition(target);direction.copy(target).project(camera);
    if(Math.abs(direction.x)>.8||Math.abs(direction.y)>.85||direction.z< -1||direction.z>1||target.distanceTo(camera.position)>24)return false;
    ray.set(camera.position,direction.copy(target).sub(camera.position).normalize());ray.far=target.distanceTo(camera.position)+.3;
    const hit=ray.intersectObjects(scene.children.filter(object=>object.visible),true).find(intersection=>{const mesh=intersection.object as THREE.Mesh;return mesh.isMesh&&mesh.visible&&!(mesh.material instanceof THREE.MeshStandardMaterial&&mesh.material.transparent&&mesh.material.opacity<.3);});
    let ancestor:THREE.Object3D|null=hit?.object??null;while(ancestor){if(ancestor===passenger)return true;ancestor=ancestor.parent;}return false;
  }
  sync(null,P.entry,false);
  return{sync,can,tick:(state:HotelState,dt:number,position:BrakePoint)=>tickBrake(state,dt,position,point=>{
    const height=brakeHeight(point)??0;return !colliders.some(c=>c!==cartBlock&&c!==passengerBlock&&!c.isEmpty()&&c.max.y>height+.05&&c.min.y<height+2.2&&point.x+.34>c.min.x&&point.x-.34<c.max.x&&point.z+.34>c.min.z&&point.z-.34<c.max.z);
  }),ghostPhoto,isWatching:()=>!!(live&&current?.brake.demo==='watch'),groundHeightAt:brakeHeight};
}
