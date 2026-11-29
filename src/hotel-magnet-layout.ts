export interface MagnetPoint {x:number;z:number}
export interface MagnetRect {minX:number;maxX:number;minZ:number;maxZ:number}
export type MagnetBodyId='plateA'|'plateB'|'ghost';
export const MAGNET_AREAS={connector:{minX:134,maxX:138,minZ:192.5,maxZ:198.2},yard:{minX:126,maxX:158,minZ:198,maxZ:228},court:{minX:142,maxX:158,minZ:228,maxZ:238}} satisfies Record<string,MagnetRect>;
export const MAGNET_COILS={a:{x:132,z:212.5},b:{x:155,z:212.5}};
export const MAGNET_RANGE=25;
export const MAGNET_RAILS={plateA:{minX:136,maxX:151,z:206,pole:'N',socketX:151},plateB:{minX:136,maxX:151,z:211,pole:'S',socketX:151},ghost:{minX:136,maxX:151,z:217,pole:'N',socketX:151}} as const;
export const MAGNET_BAY={minX:148.5,maxX:154,minZ:214.8,maxZ:219.2};
export const MAGNET_GATE={x:148.5,z:217,span:4};
export const MAGNET_POINTS={
 entry:{x:136,z:196.6,yaw:Math.PI},briefing:{x:136,z:200.5},instructions:{x:129,z:202.5},inspect:{x:130,z:214},
 recovery:{x:129,z:201,yaw:Math.PI},demo:{x:130,z:217},demoAim:{x:144,z:217},eastView:{x:156,z:217},
 westControl:{x:130,z:214},eastControl:{x:156,z:214},southControl:{x:145,z:223},
 aOff:{x:130,z:214},aN:{x:130,z:214},aS:{x:130,z:214},bOff:{x:130,z:214},bN:{x:130,z:214},bS:{x:130,z:214},off:{x:130,z:214},
 plates:{x:151,z:204.8},pinA:{x:151,z:204.8},pinB:{x:151,z:209.8},gate:{x:147,z:220.5},check:{x:147,z:222},
 shortcut:{x:142.2,z:200},token:{x:152,z:224.5},record:{x:152,z:226.5},exit:{x:150,z:227.1},report:{x:150,z:235},
};
export function magnetInside(p:MagnetPoint,r:MagnetRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function magnetHeight(p:MagnetPoint):number|null{return Object.values(MAGNET_AREAS).some(r=>magnetInside(p,r))?0:null;}
export function magnetLocation(p:MagnetPoint):string|null{
 if(magnetInside(p,MAGNET_AREAS.court))return'Jalan Pagi · Laporan 08.00';
 if(magnetInside(p,MAGNET_AREAS.yard)){if(magnetInside(p,MAGNET_BAY))return'Bilik Isolasi · Penunggu Serpih Besi';return p.z<204?'Pos Kumparan · Halaman Dinamo':p.z<214?'Ruang Pelat · Dua Rel Servis':'Lapangan Uji · Isolasi Dinamo';}
 return magnetInside(p,MAGNET_AREAS.connector)?'Masuk Halaman Dinamo':null;
}
