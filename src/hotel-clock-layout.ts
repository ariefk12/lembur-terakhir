export interface ClockPoint {x:number;z:number}
export interface ClockRect {minX:number;maxX:number;minZ:number;maxZ:number}
export const CLOCK_AREAS={
 connector:{minX:117,maxX:121,minZ:147.5,maxZ:153.2},
 west:{minX:112,maxX:128,minZ:153,maxZ:183},
 workshop:{minX:128,maxX:143,minZ:153,maxZ:168},
 gallery:{minX:128,maxX:143,minZ:168,maxZ:183},
 court:{minX:128,maxX:143,minZ:183,maxZ:193},
} satisfies Record<string,ClockRect>;
export const CLOCK_POINTS={
 entry:{x:119,z:151.8,yaw:Math.PI},briefing:{x:119,z:154.5},recovery:{x:120,z:157,yaw:-Math.PI/2},
 demo:{x:122.2,z:164},demoAim:{x:136,z:164},instructions:{x:121,z:157.5},inspect:{x:126,z:162},
 run:{x:126,z:162},hold:{x:126,z:162},beat:{x:126,z:162},westControl:{x:126,z:162},eastControl:{x:130,z:162},galleryControl:{x:132,z:171},
 small:{x:140,z:155.5},medium:{x:140,z:158},large:{x:140,z:160.5},
 slotA:{x:131.95,z:159},slotB:{x:133.525,z:159},slotC:{x:134.65,z:159},
 removeA:{x:131.95,z:159},removeB:{x:133.525,z:159},removeC:{x:134.65,z:159},
 clutch:{x:138,z:161.5},crank:{x:136,z:161.5},gears:{x:134,z:159},trial:{x:124.5,z:160},reset:{x:124.5,z:160},
 shortcut:{x:129.2,z:176},token:{x:138,z:181},record:{x:138,z:182},exit:{x:136,z:181.8},report:{x:136,z:190},
};
export const CLOCK_GRATES=[{x:128,z:164,axis:'z',span:3.6},{x:136,z:168,axis:'x',span:3.6}] as const;
export const CLOCK_PATROL:ClockPoint[]=[{x:130.5,z:164},{x:133.2,z:164},{x:136,z:164},{x:138.8,z:164},{x:136,z:164},{x:133.2,z:164}];
export const CLOCK_TRIAL_PATH:ClockPoint[]=[{x:136,z:165.5},{x:136,z:173},{x:136,z:180}];
export const CLOCK_GEAR_INPUT={x:130.6,y:1.7,z:156.8,radius:.45,teeth:12};
export const CLOCK_GEAR_SLOTS=[{x:131.95,y:1.7,z:156.8},{x:133.525,y:1.7,z:156.8},{x:134.65,y:1.7,z:156.8}] as const;
export const CLOCK_GEAR_SPECS={small:{radius:.45,teeth:12,label:'Kecil · 12 gigi'},medium:{radius:.675,teeth:18,label:'Sedang · 18 gigi'},large:{radius:.9,teeth:24,label:'Besar · 24 gigi'}} as const;
export const CLOCK_BEAT_SECONDS=5;
export function clockInside(p:ClockPoint,r:ClockRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function clockHeight(p:ClockPoint):number|null{return Object.values(CLOCK_AREAS).some(r=>clockInside(p,r))?0:null;}
export function clockLocation(p:ClockPoint):string|null{
 if(clockInside(p,CLOCK_AREAS.court))return'Halaman Jam · Laporan 07.45';
 if(clockInside(p,CLOCK_AREAS.gallery))return'Galeri Mesin · Kisi Selatan';
 if(clockInside(p,CLOCK_AREAS.workshop))return'Bengkel Roda Gigi · Rumah Jam';
 if(clockInside(p,CLOCK_AREAS.west))return'Pos Jam · Ceruk Pendulum';
 return clockInside(p,CLOCK_AREAS.connector)?'Masuk Rumah Jam Gerbang':null;
}
