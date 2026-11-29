export interface PrintPoint{x:number;z:number}
export interface PrintXYZ extends PrintPoint{y:number}
export interface PrintPlayer extends PrintPoint{y?:number;yaw?:number}
export interface PrintVec{x:number;y:number}
export type PrintBlockId='J'|'M'|'R';
export const PRINT_AREAS={connector:{minX:266,maxX:270,minZ:541.5,maxZ:550.2},house:{minX:250,maxX:302,minZ:550,maxZ:594.2},court:{minX:290,maxX:302,minZ:594,maxZ:602},returnWay:{minX:246,maxX:250.2,minZ:546,maxZ:590},returnNorth:{minX:246,maxX:270,minZ:546,maxZ:550}}as const;
export const PRINT_POINTS={entry:{x:268,y:0,z:546,yaw:Math.PI},briefing:{x:268,y:0,z:552},instructions:{x:254,y:0,z:553},relief:{x:256,y:0,z:558},specimen:{x:262,y:0,z:562},blocks:{x:256,y:0,z:558},card:{x:273,y:0,z:574},load:{x:280,y:0,z:573.2},controls:{x:276.5,y:0,z:570},call:{x:276.5,y:0,z:567},demo:{x:276.5,y:0,z:567},inspection:{x:272,y:0,z:582},clean:{x:272,y:0,z:582},register:{x:294,y:0,z:586},record:{x:294,y:0,z:590},exit:{x:296,y:0,z:593},report:{x:296,y:0,z:600},shortcut:{x:251.5,y:0,z:588},recovery:{x:274,y:0,z:564,yaw:Math.PI}}as const;
export const PRINT_PRESS={center:{x:280,y:1.17,z:570.3},scale:.325,slotX:[279.35,280,280.65],cardY:1.17,travel:.65,crank:{x:279.6,y:1.5,z:567.93,radius:.25,handleZ:567.77},speed:Math.PI/3}as const;
export const PRINT_OPERATOR_HOME={x:286,y:0,z:580}as const,PRINT_OPERATOR_SERVICE={x:280,y:0,z:566.9}as const;
export const PRINT_OPERATOR_PATH=[PRINT_OPERATOR_HOME,{x:286,y:0,z:566.9},PRINT_OPERATOR_SERVICE]as const;
export const PRINT_BLOCKS:readonly{id:PrintBlockId;title:string;polygons:readonly(readonly PrintVec[])[]}[]=[
 {id:'J',title:'Relief kait bertakik',polygons:[[{x:-.65,y:-.9},{x:-.23,y:-.9},{x:-.23,y:.42},{x:.62,y:.42},{x:.62,y:.85},{x:-.65,y:.85}],[{x:.1,y:-.65},{x:.58,y:-.65},{x:.58,y:-.2},{x:.1,y:-.2}]]},
 {id:'M',title:'Relief panah berlubang',polygons:[[{x:-.7,y:-.25},{x:.05,y:-.25},{x:.05,y:-.8},{x:.72,y:0},{x:.05,y:.8},{x:.05,y:.25},{x:-.7,y:.25}],[{x:-.62,y:.5},{x:-.3,y:.5},{x:-.3,y:.86},{x:-.62,y:.86}]]},
 {id:'R',title:'Relief tangga satu titik',polygons:[[{x:-.65,y:-.85},{x:-.23,y:-.85},{x:-.23,y:-.15},{x:.2,y:-.15},{x:.2,y:.35},{x:.65,y:.35},{x:.65,y:.85},{x:-.65,y:.85}],[{x:.22,y:-.8},{x:.62,y:-.8},{x:.62,y:-.42},{x:.22,y:-.42}]]}
];
export const PRINT_SPECIMEN_CONFIG=[{id:'R' as const,slot:0 as const,rotation:2 as const,face:'relief' as const},{id:'J' as const,slot:1 as const,rotation:1 as const,face:'relief' as const},{id:'M' as const,slot:2 as const,rotation:3 as const,face:'relief' as const}];
export function printReliefPolygons(id:PrintBlockId,slot:number,rotation:number,face:'relief'|'back'='relief',mirror=false):PrintVec[][]{if(face==='back')return[];const shape=PRINT_BLOCKS.find(b=>b.id===id);if(!shape)return[];const r=rotation*Math.PI/2,c=Math.cos(r),s=Math.sin(r),origin=(slot-1)*2;return shape.polygons.map(poly=>poly.map(p=>({x:(origin+p.x*c-p.y*s)*(mirror?-1:1),y:p.x*s+p.y*c})));}
export const PRINT_SPECIMEN=PRINT_SPECIMEN_CONFIG.map(b=>({polygons:printReliefPolygons(b.id,b.slot,b.rotation,b.face,true)}));
export function printPlatenY(angle:number){return PRINT_PRESS.cardY+PRINT_PRESS.travel*(1+Math.cos(angle))/2;}
export function printCrankPoint(angle:number):PrintXYZ{return{x:PRINT_PRESS.crank.x+Math.cos(angle)*PRINT_PRESS.crank.radius,y:PRINT_PRESS.crank.y+Math.sin(angle)*PRINT_PRESS.crank.radius,z:PRINT_PRESS.crank.handleZ};}
export function printInside(p:PrintPoint,includeReturn=false){return Object.entries(PRINT_AREAS).some(([id,b])=>(includeReturn||!id.startsWith('return'))&&p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ);}
export function printLocation(p:PrintPoint){if(!printInside(p,true))return null;return p.z>=594?'Halaman09.45':p.z<550?'Gang Rumah Percetakan':'Rumah Percetakan';}
export function printHeight(p:PrintPoint){return printInside(p,true)?0:null;}

export const PRINT_ROLLER={fromX:278.7,toX:281.3,y:1.25,radius:.08,z:570.3,speed:1/3}as const;
