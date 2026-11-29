export interface TurnPoint { x:number;z:number }
export interface TurnRect { minX:number;maxX:number;minZ:number;maxZ:number }
export type TurnSector=0|1|2|3;
export const TURN_CENTER={x:108,z:130};
export const TURN_RADIUS=5.4;
export const TURN_RIDER_RADIUS={min:.85,max:4.95};
export const TURN_QUARTER=Math.PI/2;
export const TURN_GHOST_SECTOR:TurnSector=2;
export const TURN_TRAY_SECTOR:TurnSector=1;
export const TURN_GHOST_RADIUS=3.15;
export const TURN_TRAY_RADIUS=3.2;
export const TURN_AREAS={
 connector:{minX:92,maxX:97,minZ:115.5,maxZ:121},
 west:{minX:88,maxX:103,minZ:121,maxZ:140},
 rotor:{minX:102.5,maxX:113.5,minZ:124.5,maxZ:135.5},
 east:{minX:113,maxX:124,minZ:121,maxZ:140},
 north:{minX:92,maxX:124,minZ:118,maxZ:121.2},
 courtyard:{minX:113,maxX:124,minZ:140,maxZ:148},
} satisfies Record<string,TurnRect>;
export const TURN_POINTS={
 entry:{x:94.5,z:119.4,yaw:Math.PI},briefing:{x:95,z:122},demo:{x:90.5,z:138.3},demoAim:{x:109.5,z:131.7},recovery:{x:96,z:125,yaw:-Math.PI/2},
 instructions:{x:95,z:125},blank:{x:95,z:127},
 cw:{x:101.1,z:129},ccw:{x:101.1,z:130},stop:{x:101.1,z:131},resume:{x:101.1,z:132},lock:{x:101.1,z:133},inspect:{x:101.1,z:134},
 eastControl:{x:114.9,z:130},load:{x:101.5,z:127},take:{x:101.5,z:127.8},stamp:{x:101.5,z:128},emboss:{x:114.5,z:128},check:{x:101.5,z:135},
 release:{x:101.5,z:136.5},token:{x:119,z:138.7},record:{x:119,z:139.5},exit:{x:119,z:140.6},report:{x:119,z:145.5},shortcut:{x:109.3,z:119.5},
};
export const TURN_EXIT_PATH:TurnPoint[]=[{x:111.15,z:130},{x:114.3,z:130},{x:119,z:130},{x:119,z:138.5}];
export const TURN_SECTOR_LABELS=['I · PENUMPANG','III · BAKI BERKAS','II · PENUNGGU','IV · PENUMPANG'] as const;
export const TURN_SECTOR_NAMES=TURN_SECTOR_LABELS;
export function turnInside(p:TurnPoint,r:TurnRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function turnHeight(p:TurnPoint):number|null{return Object.values(TURN_AREAS).some(r=>turnInside(p,r))?0:null;}
export function turnLocation(p:TurnPoint):string|null{
 if(turnInside(p,TURN_AREAS.courtyard))return 'Gerbang Pulang · Laporan 07.30';
 if(Math.hypot(p.x-TURN_CENTER.x,p.z-TURN_CENTER.z)<=TURN_RADIUS)return 'Pintu Putar · Empat Kompartemen';
 if(turnInside(p,TURN_AREAS.east))return 'Penerimaan Timur · Bilik Embos';
 if(turnInside(p,TURN_AREAS.west))return p.z<126?'Lobi Barat · Putaran Terakhir':'Bilik Cap · Kendali Poros';
 if(turnInside(p,TURN_AREAS.north))return 'Pintu Pintas Paviliun';
 return turnInside(p,TURN_AREAS.connector)?'Masuk Paviliun Gerbang':null;
}
