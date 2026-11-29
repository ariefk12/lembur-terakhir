export interface ShadePoint { x:number; z:number }
export interface ShadeRect { minX:number;maxX:number;minZ:number;maxZ:number }
export type ShadeDestination=1|2|3;
export type ShadeCanopy='a'|'b';
export const SHADE_AREAS={
 connector:{minX:92,maxX:97,minZ:82.5,maxZ:86},
 west:{minX:90,maxX:99,minZ:84,maxZ:112},
 yard:{minX:99,maxX:118,minZ:84,maxZ:110},
 bays:{minX:118,maxX:124,minZ:88,maxZ:110},
 courtyard:{minX:90,maxX:118,minZ:110,maxZ:116},
 shortcut:{minX:97.3,maxX:99.7,minZ:82.5,maxZ:86},
} satisfies Record<string,ShadeRect>;
export const SHADE_SUN_OFFSET={x:2,z:1};
export const SHADE_CANOPY_SIZE={width:6,depth:10,height:3.2};
export const SHADE_CANOPY_Z={a:94,b:103};
export const SHADE_CANOPY_STOPS=[100,106,112] as const;
export const SHADE_SOURCE:ShadeRect={minX:105,maxX:111,minZ:85,maxZ:92};
export const SHADE_GATE:ShadeRect={minX:105,maxX:111,minZ:108,maxZ:113.3};
export const SHADE_ORIGIN={x:108,z:88};
export const SHADE_DEMO_TARGET={x:108,z:104};
export const SHADE_DEPARTURE={x:108,z:112.5};
export const SHADE_POINTS={
 entry:{x:94.5,z:84.5,yaw:Math.PI},briefing:{x:95,z:86},demo:{x:94.5,z:83.5},demoAim:{x:108,z:90.2},recovery:{x:95,z:88,yaw:-Math.PI/2},
 ticket:{x:95,z:91},book:{x:95,z:92.5},
 aLeft:{x:97.5,z:93},aRight:{x:97.5,z:94},aLock:{x:97.5,z:95},
 bLeft:{x:97.5,z:102},bRight:{x:97.5,z:103},bLock:{x:97.5,z:104},
 reset:{x:95,z:97},call:{x:95,z:100},
 inspect1:{x:102,z:114.2},inspect2:{x:108,z:114.2},inspect3:{x:114,z:114.2},
 choose1:{x:95,z:106},choose2:{x:95,z:106},choose3:{x:95,z:106},
 token:{x:108,z:114.3},record:{x:95,z:109},exit:{x:94.5,z:111.4},report:{x:94.5,z:114.5},shortcut:{x:98.5,z:84.5},
};
export const SHADE_DESTINATIONS:readonly {id:ShadeDestination;number:string;holes:string;seal:string}[]=[
 {id:1,number:'21',holes:'● ○ ●',seal:'SEGITIGA'},
 {id:2,number:'22',holes:'● ○ ●',seal:'BELAH KETUPAT'},
 {id:3,number:'23',holes:'● ● ○',seal:'BELAH KETUPAT'},
];
export function shadeInside(p:ShadePoint,r:ShadeRect,margin=0){return p.x>=r.minX+margin&&p.x<=r.maxX-margin&&p.z>=r.minZ+margin&&p.z<=r.maxZ-margin;}
export function shadeHeight(p:ShadePoint):number|null{return Object.values(SHADE_AREAS).some(r=>shadeInside(p,r))?0:null;}
export function shadeLocation(p:ShadePoint):string|null{
 if(shadeInside(p,SHADE_AREAS.shortcut))return 'Jalan Pintas · Rumah Troli';
 if(shadeInside(p,SHADE_AREAS.courtyard))return p.x<99?'Pos Gerbang · Laporan 07.15':'Tempat Penjemputan · Tiga Segel';
 if(shadeInside(p,SHADE_AREAS.west))return p.z<90?'Pos Kanopi · Bayangan Kedua':'Selasar Terang · Engkol Kanopi';
 if(shadeInside(p,SHADE_AREAS.yard)||shadeInside(p,SHADE_AREAS.bays))return 'Halaman Penjemputan · Bidang Teduh';
 return shadeInside(p,SHADE_AREAS.connector)?'Masuk Halaman Penjemputan':null;
}
