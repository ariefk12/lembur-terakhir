import * as THREE from 'three';
import type { HotelState } from './hotel-case';
import type { Interactable } from './types';
import { WATER_POINTS as P, WATER_RECTS, waterHeight, waterInside, waterCourierPoint } from './hotel-water-layout';
import { tickWater, waterGhostPoint, waterCourierWaitReason, type WaterAction, type WaterCommand } from './hotel-water-case';

type Point = { x: number; z: number };
type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
interface Tools {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: THREE.Box3[];
  interactables: Interactable[];
  props: Record<string, THREE.Object3D>;
  box(color: number, x: number, y: number, z: number, width: number, height: number, depth: number, solid?: boolean, parent?: THREE.Object3D): THREE.Mesh;
  label(lines: string[], x: number, y: number, z: number, width?: number, height?: number, yaw?: number): { mesh: THREE.Mesh; draw: (lines: string[]) => void };
  action(command: WaterCommand): void;
}

const DAWN = 0xffdda2, CONCRETE = 0x736e64, TEAL = 0x497e77;
const BRASS = 0xc49b54, STEEL = 0x485f65, RED = 0xb0644d;
const WEST = -Math.PI / 2;

export function buildWaterWing({ scene, camera, colliders, interactables, props, box, label, action }: Tools) {
  function mark<T extends THREE.Object3D>(object: T, name: string): T {
    object.name = 'hotel_water_' + name + '33';
    props[object.name] = object;
    return object;
  }
  function group(x: number, y: number, z: number, name: string) {
    const root = mark(new THREE.Group(), name);
    root.position.set(x, y, z);
    scene.add(root);
    return root;
  }
  function slab(x0: number, x1: number, z0: number, z1: number, top = 0, color = CONCRETE) {
    return box(color, (x0+x1)/2, top-.1, (z0+z1)/2, x1-x0,.2,z1-z0);
  }
  function wallX(x: number, z0: number, z1: number, h: number) {
    return box(STEEL,x,h/2,(z0+z1)/2,.14,h,z1-z0,true);
  }
  function wallZ(z: number, x0: number, x1: number, h: number) {
    return box(STEEL,(x0+x1)/2,h/2,z,x1-x0,h,.14,true);
  }
  function barrier(x0: number, x1: number, z0: number, z1: number) {
    const bounds = new THREE.Box3(new THREE.Vector3(x0, -1.8, z0), new THREE.Vector3(x1, 1.55, z1));
    colliders.push(bounds);
    return bounds;
  }
  function sign(lines: string[], x: number, y: number, z: number, width = 2.35, height = .62, yaw = 0) {
    return label(lines,x,y,z,width,height,yaw);
  }

  // Keep the basin open below ground so the raft is visibly afloat before docking.
  slab(76,82,-3,10); slab(82,88,-3,6); slab(82,88,9,10); slab(82,88,6,9,-1.33,0x3b5455); slab(88,106,-3,10);
  slab(50,54,10,11.9); slab(54,106,10,13);
  wallX(106,-3,13,2.8); wallZ(-3,76,106,1.35);
  wallZ(13,54,70,1.25); wallZ(13,73,77,1.25); wallZ(13,82,106,1.25);
  sign(['KANTOR DISTRIBUSI', 'SURAT SHIFT PAGI →'],79.5,2.35,12.85,3.65,.68,Math.PI);
  // Leave the B1 ramp landing and its old westbound crosswalk unobstructed.
  wallZ(11.9,53.45,54,1.2); wallX(54,11.9,13,1.2);
  wallZ(10,76,78.1,2.05); wallZ(10,80.9,106,2.05);
  sign(['JALUR KEMBALI','← PERON / BENGKEL'],73,1.4,12.85,2.65,.57,Math.PI);
  sign(['DRAINASE  →','POS PENERIMAAN'],75.65,1.8,6.97,1.75,.56,WEST);
  // Reception canopy and a second beacon on the courier's distant concrete island.
  const canopy = (x:number, z:number, w:number, d:number, color:number, frontPosts=true) => {
    box(color,x,3.15,z,w,.22,d);
    for(const dx of [-1,1])for(const dz of frontPosts?[-1,1]:[1])
      box(STEEL,x+dx*(w/2-.12),1.5,z+dz*(d/2-.12),.12,3,.12,true);
  };
  canopy(79.2,7.3,4.3,4.35,0x365e5e,false);
  sign(['POS PENERIMAAN','SHIFT PAGI'],77.05,2.78,7.35,3.45,.6,WEST);
  box(0xbbad79,78.7,.72,8.85,2.7,.17,.52);
  for(const x of [77.6,79.8]) box(0x666a5b,x,.34,8.85,.13,.68,.27);
  const bell = mark(box(BRASS,79,1.05,7.85,.32,.38,.27),'bell');
  box(STEEL,79,.49,7.85,.1,.95,.1);
  const courierBoard = sign(['BEL KURIR','PANGGIL LEWAT TITIAN'],79,1.82,8.87,2.75,.61,Math.PI);
  box(0x495f61,103.5,2.85,7.5,3.8,.18,3.7);
  box(0x485957,104.9,1.4,8.9,.12,2.8,.12);
  box(0x485957,104.9,1.4,6.1,.12,2.8,.12);
  sign(['KURIR SHIFT PAGI','TITIK TUNGGU'],103.9,2.12,7.55,2.7,.63,WEST);
  for(const x of [76.4,80.2,88,95,101]) {
    box(0x6b7472,x,2.2,-2.65,.09,4.4,.09);
    box(DAWN,x,4.4,-2.65,.32,.19,.26);
  }
  // Beyond the east parapet, low roofs silhouette against the courtyard's dawn sky.
  for(let i=0;i<8;i++)box(0x708783,105.9,1.1,(i-2)*2.7,.12,2.7+(i%3)*.42,1.8);
  const light = new THREE.PointLight(0xffe7c4,72,34,1.65);
  light.position.set(89,8,5);
  scene.add(light);

  // The pump is open on its south and east faces, so the wheel and moving spout can be inspected.
  canopy(85,0,4.7,3.5,0x4f6967);
  wallZ(-2.35,82.3,87.7,2.4);
  box(0x687770,84.8,.61,-.86,1.8,1.22,.74,true);
  const gutter = group(85,1.6,-.8,'gutter');
  box(0x929e91,1.1,0,0,2.3,.13,.36,false,gutter);
  for(const z of [-.19,.19])box(STEEL,1.1,.1,z,2.3,.19,.045,false,gutter);
  const wheel = mark(new THREE.Mesh(new THREE.TorusGeometry(.32,.045,7,18),new THREE.MeshStandardMaterial({color:BRASS,roughness:.58})),'wheel');
  wheel.position.set(85,.97,-.39);scene.add(wheel);
  for(const axis of [0,Math.PI/2]) {const spoke=box(BRASS,0,0,0,.055,.64,.05,false,wheel);spoke.rotation.z=axis;}
  const gutterBoard = sign(['TALANG','A • PARIT UTARA'],85.7,2.48,-2.25,2.65,.62);
  sign(['TITIAN INSPEKSI','AMATI AIR DARI TEPI'],89,1.68,.42,2.4,.51);
  for (const [x,z] of [[88.84,1.16],[89.16,1.16]]) {
    const footprint=box(0xd6bc75,x,.013,z,.13,.026,.38);
    footprint.rotation.y=x<89?-.09:.09;
  }
  // Dry deck, contrasting edge and open grate all read without using text overlays.
  for(let x=87.7;x<98;x+=.6)box(0xc6bc8b,x,.012,1.76,.32,.025,.12);
  for(const z of [1.95,4.07,5.95,9.06])box(0x424e4a,93,.004,z,10,.009,.06);
  for(const z of [1.95,5.95]) {
    box(STEEL,97.9,.43,z,.1,.86,.1);
    for (let i=0;i<5;i++)box(i%2?0xe5daba:RED,97.82,.07+i*.12,z,.05,.055,.2);
  }
  const screen = group(92,.12,5.73,'screen');
  for(let i=0;i<7;i++)box(STEEL,-.57+i*.19,0,0,.07,.065,.86,false,screen);
  for(const z of [-.42,.42])box(BRASS,0,0,z,1.27,.07,.065,false,screen);
  box(STEEL,0,.53,-.73,.065,1.06,.065,false,screen);
  box(STEEL,0,0,-.52,.065,.065,.47,false,screen);
  box(BRASS,0,1.06,-.73,.43,.075,.075,false,screen);
  const trash = group(92,.22,5.92,'screen_debris');
  for(let i=0;i<8;i++) {
    const scrap=box(i%2?0xb29160:0x5c6350,(i%4-.9)*.23,(i%3)*.03,(i%3-1)*.2,.32,.055,.13,false,trash);
    scrap.rotation.y=i*.81;
  }
  const screenBoard = sign(['SARINGAN PARIT B','TUNGGU ARUS SURUT'],92,1.63,5.96,2.52,.49,Math.PI);
  const screenReady = mark(box(BRASS,91.25,.49,5.76,.32,.18,.055),'screen_ready');

  const waterMat = new THREE.MeshStandardMaterial({color:0x348d86,roughness:.33,metalness:.18,transparent:true,opacity:.82,depthWrite:false});
  function surface(rect:Rect,name:string) {
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(rect.maxX-rect.minX,rect.maxZ-rect.minZ),waterMat);
    mesh.rotation.x=-Math.PI/2;mesh.position.set((rect.maxX+rect.minX)/2,.01,(rect.maxZ+rect.minZ)/2);
    scene.add(mesh);return mark(mesh,name);
  }
  const sheets = {a:surface(WATER_RECTS.a,'channel_a'),b:surface(WATER_RECTS.b,'channel_b'),
    north:surface(WATER_RECTS.northLink,'feed_north'),south:surface(WATER_RECTS.southLink,'feed_south'),
    pool:surface(WATER_RECTS.pool,'basin'),source:surface(WATER_RECTS.source,'spring')};
  const leaves = ['a','b'].flatMap((channel) => Array.from({length:6},(_,i)=>{
    const tile=box(i%2?0xd5b462:0xa1b46a,0,0,0,.23,.026,.095);
    tile.rotation.y=.23+i*.7;
    return {mesh:tile,channel:channel as 'a'|'b',i};
  }));
  slab(82,88,6,6.16,0,STEEL);slab(82,88,8.84,9,0,STEEL);
  const float = group(85,0,7.5,'pontoon');
  for(let i=0;i<13;i++)box(i%2?0x928868:0xb2a481,-2.78+i*.463,-.065,0,.445,.13,1.85,false,float);
  for(const z of [-.78,.78]) {
    box(0x59736c,0,-.27,z,5.8,.45,.44,false,float);
    box(STEEL,0,.7,z,5.85,.07,.065,false,float);
    for(const x of [-2.8,0,2.8])box(STEEL,x,.36,z,.065,.72,.065,false,float);
  }
  // Side rails separate the deep pool from the central dry inspection path.
  wallZ(6.01,82,88,.81);wallZ(8.99,82,88,.81);
  for (const edge of [6.72,8.28]) barrier(82,88,edge-.035,edge+.035);
  const dockGates=[82,88].map(x=>{
    const beam=mark(box(RED,x,.77,7.5,.1,.13,2.55),'dock_stop_'+x);
    const collider=barrier(x-.07,x+.07,6.05,8.95);return {beam,collider,x};
  });
  const latch=mark(box(BRASS,81.86,.65,6.22,.38,.11,.12),'hook');
  box(STEEL,81.8,.33,6.22,.14,.66,.18);
  const latchBoard = sign(['KAIT PONTON','TUNGGU JEMBATAN NAIK'],81.55,1.77,6.13,2.02,.46,WEST);
  const latchReady = mark(box(BRASS,81.55,.98,6.28,.32,.18,.055),'latch_ready');
  const gate = group(78.1,0,9.97,'return_gate');
  const gateLeaf=box(0x457568,1.4,1,0,2.8,2,.13,false,gate);
  const gateHandle = mark(box(BRASS,1.4,1.03,-.12,.37,.07,.07,false,gate),'gate_handle');
  for(let i=0;i<5;i++)box(BRASS,.25+i*.53,1.02,-.09,.06,1.84,.06,false,gate);
  const gateBlock = new THREE.Box3();colliders.push(gateBlock);
  box(BRASS,78.02,.025,9.96,5.85,.04,.09);
  sign(['PINTU PULANG','JALUR KE BENGKEL'],79.5,2.34,9.88,2.57,.54,Math.PI);
  const reportSheet = mark(box(0xf4dfa7,79,.86,8.78,.6,.035,.34),'letter');

  // The courier's satchel and yellow hood distinguish a person from the moving hand.
  const courier = group(102,0,7.5,'courier');
  const boots = [-.14,.14].map(x=>box(0x273c3a,x,.3,0,.18,.59,.22,false,courier));
  box(0xdfac54,0,1.03,0,.54,.87,.36,false,courier);
  box(0xc2a27c,0,1.66,.015,.33,.37,.29,false,courier);
  box(BRASS,0,1.84,.008,.42,.14,.35,false,courier);
  for(const x of [-.085,.085])box(0x283a38,x,1.68,.17,.042,.03,.02,false,courier);
  box(0xd9a356,-.33,1.01,0,.15,.65,.2,false,courier);
  const pointing = mark(new THREE.Group(),'courier_pointing');pointing.position.set(.33,1.28,0);courier.add(pointing);
  box(0xd9a356,0,-.26,0,.15,.65,.2,false,pointing);
  const carried = box(0xc4a475,.29,.84,.21,.32,.32,.24,false,courier);
  box(0xfcdf91,.29,.86,.34,.17,.12,.02,false,courier);
  const hand = group(99,0,5,'penunggu');
  box(0x8cafa5,0,.19,0,.27,.46,.23,false,hand);
  box(0xc1d0b5,-.035,.5,0,.47,.36,.16,false,hand);
  const fingers=[-.2,-.09,.025,.14].map((x,i)=>{
    const h=[.27,.39,.43,.32][i];
    const finger=box(0xd0ddc2,x,.65+h/2,.035,.078,h,.085,false,hand);
    finger.rotation.z=(1.5-i)*.08;
    return finger;
  });
  const thumb=box(0xc5d3bd,.245,.47,.02,.095,.31,.1,false,hand);
  thumb.rotation.z=-.78;
  const ripple = new THREE.Group();
  scene.add(ripple);mark(ripple,'ripples');
  const rings=Array.from({length:3},(_,i)=>{
    const mesh=new THREE.Mesh(new THREE.RingGeometry(.67,.7,28),new THREE.MeshBasicMaterial({color:i===1?0xa7d4bd:0xdfedcd,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));
    mesh.rotation.x=-Math.PI/2;
    ripple.add(mesh);return mesh;
  });
  const items = new Map<WaterAction,Interactable>();
  const selectable = new Map<WaterAction,THREE.Object3D>([
    ['divert',wheel],['screen',screen],['latch',latch],['bell',bell],
    ['letter',carried],['gate',gateHandle],['report',reportSheet],
  ]);
  const outlines = new Map<WaterAction,THREE.BoxHelper>();
  const targets: [WaterAction,string,Point][] = [
    ['briefing','Baca Papan Penerimaan',P.briefing], ['demo','Amati Penunggu Genangan',P.demo],
    ['divert','Putar Talang Pengalih',P.divert], ['screen','Bersihkan Saringan B',P.screen],
    ['latch','Kaitkan Jembatan Apung',P.latch], ['bell','Bunyikan Bel Kurir',P.bell],
    ['letter','Terima Surat Serah Terima',P.letter], ['gate','Buka Gerbang Penerimaan',P.gate],
    ['report','Catat Laporan 06.15',P.report],
  ];
  for(const [operation,title,point] of targets){
    const item: Interactable = { id:'hotel_water_'+operation,label:title,hint:'Genangan Terakhir · E / Interaksi',
      position:new THREE.Vector3(point.x,1.2,point.z),radius:1.65,enabled:false,
      onInteract:()=>action({kind:'water',action:operation}) };
    const object = selectable.get(operation);
    if(object){
      const outline = mark(new THREE.BoxHelper(object,0xffeca1),'outline_'+operation);
      outline.material.depthTest=false;outline.material.toneMapped=false;
      outline.visible=false;scene.add(outline);outlines.set(operation,outline);
      item.setTargetOutline = selected => { outline.userData.selected=selected;outline.visible=selected&&item.enabled!==false; };
    }
    items.set(operation,item);interactables.push(item);
  }
  sign(['GENANGAN TERAKHIR','BACA TUGAS • TITIAN →'],78.7,1.55,4.32,2.03,.55,WEST);
  let current:HotelState|null=null, live=false, player:Point=P.entry, boardKey='',readyKey='',courierKey='';
  function shallow(mesh:THREE.Mesh,level:number,link=false,side=1){
    mesh.visible=level>.015;
    mesh.position.y=.012+level*.20;
    // Below the concrete lip, residual pools visibly separate from the spring.
    if(link){
      const fraction=Math.min(1,level/.58);
      mesh.scale.y=.62+fraction*.38;
      const rect=side>0?WATER_RECTS.southLink:WATER_RECTS.northLink;
      mesh.position.z=(rect.minZ+rect.maxZ)/2 + side*(1-mesh.scale.y)*(rect.maxZ-rect.minZ)/2;
    }
  }
  function sync(state:HotelState|null,position:Point,active:boolean){
    current=state; player=position; live=active;
    const v=state?.water;
    const levelA=v?.a??1, levelB=v?.b??.3, levelPool=v?.pool??0;
    shallow(sheets.a,levelA);shallow(sheets.b,levelB);
    shallow(sheets.north,levelA,true,-1);shallow(sheets.south,levelB,true,1);
    sheets.source.position.y=.21;
    const deckHeight=v?.bridgeLatched?0:-1.02*(1-levelPool);
    float.position.y=deckHeight;sheets.pool.position.y=-1.2+levelPool*.97;
    for(const g of dockGates){
      g.beam.visible=!v?.bridgeLatched;
      if(v?.bridgeLatched)g.collider.makeEmpty();
      else g.collider.set(new THREE.Vector3(g.x-.07,-1.8,6.05),new THREE.Vector3(g.x+.07,1.55,8.95));
    }
    latch.rotation.y=v?.bridgeLatched?Math.PI/2:0;
    gutter.rotation.y=v?.gutter==='b'?-.85:.32;wheel.rotation.z=v?.gutter==='b'?1.25:0;
    screen.rotation.x=v?.screenClear?1.22:0;trash.visible=!v?.screenClear;
    gate.position.x=v?.gateOpen?75.27:78.1;
    gate.updateMatrixWorld(true);gateBlock.setFromObject(gateLeaf);
    const elapsed=state?.elapsed??0;
    for(const l of leaves){
      const level=l.channel==='a'?levelA:levelB;
      l.mesh.visible=level>.075;
      const receiving=v?.gutter===l.channel;
      const offset=receiving?elapsed*.66:0;
      l.mesh.position.set(97.78-(offset+l.i*1.58)%9.42,.05+level*.2,(l.channel==='a'?3:7.5)+Math.sin(l.i*2.5+offset)*.42);
    }
    const place=waterCourierPoint(v?.courierDistance??0);
    courier.position.set(place.x,0,place.z);courier.rotation.y=WEST;
    boots.forEach((b,i)=>b.rotation.x=v?.courier==='walking'?.27*Math.sin(elapsed*7+i*Math.PI):0);
    const reason=v?waterCourierWaitReason(v):null;
    const gestures=!!(v?.signalled&&v.courier==='waiting'&&reason);
    pointing.rotation.set(gestures?-Math.PI/2:0,gestures?Math.atan2(reason!.target.x-place.x,reason!.target.z-place.z)-WEST:0,0,'YXZ');
    carried.visible=!v?.letterReceived;reportSheet.visible=!!v?.letterReceived;
    const haunted=v?waterGhostPoint(v):null;
    hand.visible=ripple.visible=!!haunted;
    if(haunted){
      const inB=haunted.z>=5.5, inA=haunted.z<=4.5;
      const surfaceY=waterInside(haunted,WATER_RECTS.pool) ? sheets.pool.position.y+.012 : .025+.2*(inA?levelA:inB?levelB:1);
      hand.position.set(haunted.x,surfaceY+Math.sin(elapsed*3)*.02,haunted.z);
      hand.rotation.y=Math.atan2(player.x-haunted.x,player.z-haunted.z);
      ripple.position.set(haunted.x,surfaceY+.012,haunted.z);
      fingers.forEach((finger,i)=>finger.rotation.x=.13+.10*Math.sin(elapsed*3+i*.6));
      rings.forEach((ring,i)=>{
        const phase=(elapsed*.7+i/3)%1;ring.scale.setScalar(.35+.95*phase);
        ring.material.opacity=.63*(1-phase);
      });
    }
    bell.rotation.z=v?.courier==='walking'?.13*Math.sin(elapsed*8):0;
    const hintKey=[v?.gutter,v?.screenClear].join('|');
    if(hintKey!==boardKey){boardKey=hintKey;gutterBoard.draw(['TALANG → '+(v?.gutter==='b'?'B • KOLAM':'A • UTARA'),v?.screenClear?'SARINGAN B TERBUKA':'SARINGAN B TERSUMBAT']);}
    const latchIsReady=!!(v?.demo==='done'&&!v.bridgeLatched&&v.pool>=.96);
    const screenIsReady=!!(v?.demo==='done'&&!v.screenClear&&v.gutter==='a'&&v.b<=.45);
    latchReady.rotation.z=latchIsReady?0:Math.PI/2;
    screenReady.rotation.z=screenIsReady?0:Math.PI/2;
    latchReady.visible=!!v?.briefed&&!v.bridgeLatched;
    screenReady.visible=!!v?.briefed&&!v.screenClear;
    const nextReadyKey=[latchIsReady,screenIsReady,v?.bridgeLatched,v?.screenClear].join('|');
    if(nextReadyKey!==readyKey){
      readyKey=nextReadyKey;
      latchBoard.draw(['KAIT PONTON',v?.bridgeLatched?'KAIT TERPASANG':latchIsReady?'SEJAJAR • SIAP':'NAIKKAN KOLAM • TUNGGU']);
      screenBoard.draw(['SARINGAN PARIT B',v?.screenClear?'SARINGAN TERBUKA':screenIsReady?'ARUS SURUT • SIAP':'ARUS KUAT • TUNGGU']);
    }
    const courierMessage=!v?.signalled?'BUNYIKAN BEL KURIR'
      :v.letterReceived?'SURAT SUDAH DITERIMA'
        :v.courier==='arrived'?'KURIR TIBA • AMBIL SURAT'
          :reason?reason.label:'JALUR AMAN • KURIR BERJALAN';
    if(courierMessage!==courierKey){courierKey=courierMessage;courierBoard.draw(['BEL KURIR',courierMessage]);}
    for(const [op,item] of items){
      let available=!!state?.active&&active;
      if(v){
        switch(op){
          case 'briefing': available&&=!v.started||v.demo==='new';break;
          case 'demo': available&&=v.briefed&&v.demo==='new';break;
          case 'screen': available&&=v.demo==='done'&&!v.screenClear;break;
          case 'latch': available&&=v.demo==='done'&&!v.bridgeLatched;break;
          case 'divert': available&&=v.demo==='done'&&!v.reportRead;break;
          case 'bell': available&&=v.demo==='done'&&!v.letterReceived;break;
          case 'letter': available&&=v.courier==='arrived'&&!v.letterReceived;break;
          case 'gate': available&&=v.letterReceived&&!v.gateOpen;break;
          case 'report': available&&=v.gateOpen;break;
        }
      }
      item.enabled=available;
      if(v){
        switch(op){
          case 'divert':
            item.shortLabel=v.gutter==='a'?'Alih ke B':'Alih ke A';
            item.label='Putar Talang Pengalih · '+item.shortLabel;
            break;
          case 'screen':
            item.shortLabel=screenIsReady?'Angkat saringan':'Periksa arus';
            item.label=screenIsReady?'Angkat Saringan B':'Periksa Saringan B · Tunggu arus surut';
            break;
          case 'latch':
            item.shortLabel=latchIsReady?'Pasang kait':'Periksa kait';
            item.label=latchIsReady?'Pasang Kait Jembatan Apung':'Periksa Kait · Tunggu jembatan sejajar';
            break;
          case 'bell':
            item.shortLabel=v.signalled?'Periksa kurir':'Panggil kurir';
            item.label=v.signalled?'Bel Kurir · Periksa jalur':'Bunyikan Bel Kurir';
            break;
          case 'letter': item.shortLabel='Ambil surat';break;
          case 'gate': item.shortLabel='Buka gerendel';break;
          case 'report': item.shortLabel='Laporan 06.15';break;
        }
        item.hint=item.shortLabel?item.shortLabel+' · E / Interaksi':'Genangan Terakhir · E / Interaksi';
      }
      const outline=outlines.get(op);
      if(outline){outline.update();outline.visible=available&&outline.userData.selected===true;}
    }
  }
  function can(operation:WaterAction){
    const item=items.get(operation);
    return !!(current?.active&&live&&item?.enabled&&Math.hypot(player.x-item.position.x,player.z-item.position.z)<=item.radius+.18);
  }
  const sight=new THREE.Raycaster(),target=new THREE.Vector3(),dir=new THREE.Vector3();
  function ghostPhoto(){
    if(!live||!current?.active||!hand.visible)return false;
    camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    target.copy(hand.position).y+=.54;
    dir.copy(target).project(camera);
    if(Math.abs(dir.x)>.75||Math.abs(dir.y)>.8||dir.z< -1||dir.z>1||target.distanceTo(camera.position)>17)return false;
    sight.set(camera.position,dir.copy(target).sub(camera.position).normalize());sight.far=target.distanceTo(camera.position)+.22;
    const seen=sight.intersectObjects(scene.children.filter(o=>o.visible&&o!==ripple),true).find(hit=>hit.object.visible&&hit.object instanceof THREE.Mesh);
    return seen?.object.parent===hand;
  }
  function isWatching(){return !!(live&&current?.water.demo==='watch');}
  sync(null,P.entry,false);
  function groundHeightAt(point:Point) {
    if(waterInside(point,WATER_RECTS.pool)) return float.position.y;
    return waterHeight(point);
  }
  return {sync,can,tick:tickWater,ghostPhoto,isWatching,groundHeightAt};
}
