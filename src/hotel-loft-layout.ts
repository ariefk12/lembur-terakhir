export interface LoftPoint { x:number; z:number }
export interface LoftXYZ extends LoftPoint { y:number }
export interface LoftPlayer extends LoftPoint { y?:number; yaw?:number }
export interface LoftRect { minX:number; maxX:number; minZ:number; maxZ:number }
export type LoftLadderId='A'|'B';
export const LOFT_UPPER_Y=4.8;
export const LOFT_AREAS={connector:{minX:212,maxX:216,minZ:425.5,maxZ:432.2},house:{minX:200,maxX:244,minZ:432,maxZ:474.2},court:{minX:232,maxX:244,minZ:474,maxZ:482}} satisfies Record<string,LoftRect>;
export const LOFT_UPPER_AREAS={west:{minX:202,maxX:220,minZ:450,maxZ:470},east:{minX:224,maxX:242,minZ:450,maxZ:470}} satisfies Record<string,LoftRect>;
export const LOFT_BRIDGE_AREA={minX:220,maxX:224,minZ:456,maxZ:460};
export const LOFT_PEN={minX:230,maxX:242,minZ:434,maxZ:452};
export const LOFT_LADDERS={
 A:{bottom:{x:208,y:0,z:439.45},top:{x:208,y:LOFT_UPPER_Y,z:450.55},lowerControl:{x:206,y:0,z:440},upperControl:{x:206,y:LOFT_UPPER_Y,z:451.5}},
 B:{bottom:{x:236,y:0,z:439.45},top:{x:236,y:LOFT_UPPER_Y,z:450.55},lowerControl:{x:228,y:0,z:440},lowerInsideControl:{x:234,y:0,z:442},upperControl:{x:234,y:LOFT_UPPER_Y,z:451.5}},
} satisfies Record<LoftLadderId,{bottom:LoftXYZ;top:LoftXYZ;lowerControl:LoftXYZ;lowerInsideControl?:LoftXYZ;upperControl:LoftXYZ}>;
export const LOFT_GHOST_HOME={x:236,y:LOFT_UPPER_Y,z:451.8};
export const LOFT_GHOST_PEN={x:236,y:0,z:437};
export const LOFT_POINTS={entry:{x:214,y:0,z:429,yaw:Math.PI},briefing:{x:214,y:0,z:433.5},instructions:{x:204,y:0,z:435},maintenance:{x:204,y:0,z:455},underside:{x:226,y:0,z:459},upper:{x:228,y:LOFT_UPPER_Y,z:461},inspect:{x:226,y:0,z:440},demo:{x:226,y:0,z:440},demoAim:LOFT_GHOST_HOME,call:{x:228,y:0,z:443},cancel:{x:228,y:0,z:443},ladderA:LOFT_LADDERS.A.lowerControl,ladderB:LOFT_LADDERS.B.lowerControl,bridgeWest:{x:218.5,y:LOFT_UPPER_Y,z:458},bridgeEast:{x:225.5,y:LOFT_UPPER_Y,z:458},compartment:{x:236,y:LOFT_UPPER_Y,z:454},archive:{x:236,y:LOFT_UPPER_Y,z:454},register:{x:237,y:0,z:470.5},exit:{x:238,y:0,z:473},report:{x:238,y:0,z:480},recovery:{x:225,y:0,z:438,yaw:-Math.PI/2}};
export const LOFT_GRID=Array.from({length:3},(_,r)=>Array.from({length:4},(_,c)=>({row:r+1,col:c+1,id:`${'UTS'[r]}${c+1}`,number:[[11,14,17,20],[12,7,18,21],[13,16,19,22]][r][c],x:228+c*4,z:454+r*6,y:LOFT_UPPER_Y}))).flat();
export const LOFT_JOINTS=[{from:'T2',to:'U2',kind:'siku'},{from:'U2',to:'U3',kind:'ganda'},{from:'T2',to:'T3',kind:'lurus'},{from:'T3',to:'S3',kind:'ganda'},{from:'S1',to:'S2',kind:'siku'},{from:'U3',to:'U4',kind:'lurus'}]as const;
export function loftInside(p:LoftPoint,r:LoftRect,margin=0){return p.x>=r.minX+margin&&p.x<=r.maxX-margin&&p.z>=r.minZ+margin&&p.z<=r.maxZ-margin;}
export function loftHeight(p:LoftPoint):number|null{return Object.values(LOFT_AREAS).some(r=>loftInside(p,r))?0:null;}
export function loftLocation(p:LoftPlayer):string|null{if(loftInside(p,LOFT_AREAS.court))return'Halaman Bengkel · Laporan 09.15';if(loftInside(p,LOFT_AREAS.connector))return'Gang Loteng Arsip · Dari Rumah Seragam';if(!loftInside(p,LOFT_AREAS.house))return null;if((p.y??0)>2)return loftInside(p,LOFT_BRIDGE_AREA)?'Penghubung Loteng · Lantai Atas':p.x<222?'Loteng Barat · Tangga A':'Balkon Arsip Timur · Tangga B';return loftInside(p,LOFT_PEN)?'Pos B Berpagar · Lantai Bawah':p.x<220?'Bengkel Bawah · Balok Perawatan':'Pos Pengamatan · Lantai Bawah';}
export function loftLadderPoint(id:LoftLadderId,progress:number):LoftXYZ{const{bottom,top}=LOFT_LADDERS[id],p=Math.max(0,Math.min(1,progress));if(p<=.04){const t=p/.04;return{x:bottom.x,y:0,z:bottom.z+(440-bottom.z)*t};}if(p<=.92){const t=(p-.04)/.88;return{x:bottom.x,y:LOFT_UPPER_Y*t,z:440+(449.35-440)*t};}const t=(p-.92)/.08;return{x:top.x,y:LOFT_UPPER_Y,z:449.35+(top.z-449.35)*t};}
