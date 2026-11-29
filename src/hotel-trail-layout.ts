export interface TrailPoint {x:number;z:number}
export interface TrailRect {minX:number;maxX:number;minZ:number;maxZ:number}
export const TRAIL_AREAS={connector:{minX:148,maxX:152,minZ:237.5,maxZ:244.2},house:{minX:138,maxX:166,minZ:244,maxZ:276.2},porch:{minX:150,maxX:166,minZ:276,maxZ:284}} satisfies Record<string,TrailRect>;
export const TRAIL_WET_FLOOR:TrailRect={minX:143,maxX:160,minZ:250,maxZ:272};
export const TRAIL_DRY_GRATES:TrailRect[]=[{minX:158,maxX:161,minZ:264,maxZ:272}];
export const TRAIL_GHOST_START={x:144,z:254};
export const TRAIL_DEMO_PATH:TrailPoint[]=[TRAIL_GHOST_START,{x:150,z:254}];
export const TRAIL_DEPARTURE_PATH:TrailPoint[]=[{x:156,z:268},{x:159,z:268},{x:159,z:274},{x:158,z:278},{x:163,z:282}];
export const TRAIL_POINTS={entry:{x:150,z:241,yaw:Math.PI},briefing:{x:150,z:245.5},instructions:{x:140,z:248},recovery:{x:140,z:246,yaw:Math.PI},demo:{x:140.5,z:254},demoAim:{x:146,z:254},inspect:{x:140.5,z:256},soles:{x:162,z:253},repair:{x:162,z:256},shoeA:{x:162,z:259},shoeB:{x:162,z:261.5},shoeC:{x:162,z:264},takeA:{x:162,z:259},takeB:{x:162,z:261.5},takeC:{x:162,z:264},wet:{x:145,z:249},mop:{x:140.5,z:260},bench:{x:156,z:268},shortcut:{x:162,z:250.8},exit:{x:158,z:275},report:{x:160,z:282}};
export const TRAIL_GRID=.5,TRAIL_MAX_PRINTS=1600,TRAIL_LINK_DISTANCE=1.35,TRAIL_GHOST_SPEED=1.05;
export function trailInside(p:TrailPoint,r:TrailRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function trailIsDry(p:TrailPoint){return TRAIL_DRY_GRATES.some(r=>trailInside(p,r));}
export function trailIsStampFloor(p:TrailPoint){return trailInside(p,TRAIL_WET_FLOOR)&&!trailIsDry(p);}
export function trailHeight(p:TrailPoint):number|null{return Object.values(TRAIL_AREAS).some(r=>trailInside(p,r))?0:null;}
export function trailLocation(p:TrailPoint):string|null{if(trailInside(p,TRAIL_AREAS.porch))return'Serambi Pulang · Laporan 08.15';if(trailInside(p,TRAIL_AREAS.house))return p.z<250?'Pos Penitipan · Rumah Cuci Sepatu':p.x>160?'Rak Sepatu · Lorong Pengering':p.x<143?'Pagar Pengamatan · Pemungut Jejak':p.z>265?'Bangku Pengembalian':'Ruang Bilas · Jejak Basah';return trailInside(p,TRAIL_AREAS.connector)?'Gang Rumah Cuci Sepatu':null;}
