export interface ShredPoint{x:number;z:number}
export interface ShredXYZ extends ShredPoint{y:number}
export interface ShredPlayer extends ShredPoint{y?:number;yaw?:number}
export interface ShredRect{minX:number;maxX:number;minZ:number;maxZ:number}
export type ShredFragmentId='A'|'B'|'C'|'D'|'E'|'F';
export const SHRED_DRAWER_ORDER:ShredFragmentId[]=['B','E','D','F','A','C'];
export interface ShredPaperPoint{x:number;y:number}
export const SHRED_AREAS={connector:{minX:236,maxX:240,minZ:481.5,maxZ:490.2},house:{minX:224,maxX:274,minZ:490,maxZ:534.2},court:{minX:262,maxX:274,minZ:534,maxZ:542},returnWay:{minX:220,maxX:224.2,minZ:486,maxZ:532},returnNorth:{minX:220,maxX:240,minZ:486,maxZ:490}}satisfies Record<string,ShredRect>;
export const SHRED_YARD={minX:260,maxX:270,minZ:494,maxZ:520};
export const SHRED_BELT={from:{x:242,y:1.05,z:500},to:{x:262,y:1.05,z:500},speed:2,jog:.1,dock:1};
export const SHRED_GHOST_HOME={x:261.3,y:0,z:514};
export const SHRED_GHOST_SERVICE={x:263.7,y:0,z:500};
export const SHRED_GHOST_PATH=[SHRED_GHOST_HOME,{x:264,y:0,z:514},{x:264,y:0,z:500},SHRED_GHOST_SERVICE];
export const SHRED_POINTS={entry:{x:238,y:0,z:486,yaw:Math.PI},briefing:{x:238,y:0,z:492},instructions:{x:228,y:0,z:494},inspect:{x:256,y:0,z:497},demo:{x:256,y:0,z:497},demoAim:SHRED_GHOST_SERVICE,motor:{x:248,y:0,z:502.8},trayLock:{x:258.4,y:0,z:502.8},service:{x:258.4,y:0,z:497},gate:{x:258.4,y:0,z:506},drawer:{x:258.4,y:0,z:514},fragments:{x:258.4,y:0,z:514},board:{x:240,y:0,z:528},paper:{x:240,y:0,z:528},register:{x:264.5,y:0,z:531},exit:{x:268,y:0,z:533},report:{x:268,y:0,z:540},shortcut:{x:225.5,y:0,z:530},recovery:{x:256,y:0,z:497,yaw:-Math.PI/2}};
export const SHRED_GATE_Z=506;
export const SHRED_BOARD={width:6,height:4,minX:-1,maxX:7,minY:-1,maxY:5,scale:.35,center:{x:240,y:1.12,z:526.5}};
export const SHRED_PAPER_LINES=[{x:.2,y:.42,text:'PERINTAH PENYUSUTAN ARSIP',size:.27},{x:.25,y:1.05,text:'DARMAN — PETUGAS PERAWATAN',size:.23},{x:.25,y:1.72,text:'Nama di daftar shift dihapus dari salinan.',size:.19},{x:.25,y:2.4,text:'Atas instruksi Kepala Administrasi:',size:.23},{x:.25,y:3.05,text:'R. ADIWANGSA',size:.3},{x:.25,y:3.65,text:'Catatan kerja asli wajib tetap disimpan.',size:.19}]as const;
const corners:ShredPaperPoint[][]=[[{x:0,y:0},{x:2,y:0},{x:4,y:0},{x:6,y:0}],[{x:0,y:2},{x:2.12,y:1.92},{x:3.88,y:2.12},{x:6,y:2}],[{x:0,y:4},{x:2,y:4},{x:4,y:4},{x:6,y:4}]];
function seam(a:ShredPaperPoint,b:ShredPaperPoint,key:number,outer:boolean){if(outer)return[a,b];const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),sign=key%2?1:-1;return[a,...[.25,.5,.75].map((t,i)=>({x:a.x+dx*t-dy/len*sign*[.12,-.09,.07][i],y:a.y+dy*t+dx/len*sign*[.12,-.09,.07][i]})),b];}
export const SHRED_FRAGMENTS=Array.from({length:6},(_,i)=>{const r=Math.floor(i/3),c=i%3,center={x:1+c*2,y:1+r*2};const top=seam(corners[r][c],corners[r][c+1],10+r*3+c,r===0),right=seam(corners[r][c+1],corners[r+1][c+1],20+r*4+c,c===2),bottom=seam(corners[r+1][c],corners[r+1][c+1],10+(r+1)*3+c,r===1).reverse(),left=seam(corners[r][c],corners[r+1][c],20+r*4+c-1,c===0).reverse();return{id:('DAFCEB'[i])as ShredFragmentId,polygon:[...top.slice(0,-1),...right.slice(0,-1),...bottom.slice(0,-1),...left.slice(0,-1)].map(p=>({x:p.x-center.x,y:p.y-center.y})),solution:{...center,rotation:0 as const}};});
export function shredFragment(id:ShredFragmentId){return SHRED_FRAGMENTS.find(p=>p.id===id)!;}
export function shredPolygonAt(id:ShredFragmentId,x:number,y:number,rotation:number){const a=rotation*Math.PI/2,c=Math.cos(a),s=Math.sin(a);return shredFragment(id).polygon.map(p=>({x:x+p.x*c-p.y*s,y:y+p.x*s+p.y*c}));}
export function shredTrayPoint(position:number):ShredXYZ{const t=Math.max(0,Math.min(1,position));return{x:SHRED_BELT.from.x+(SHRED_BELT.to.x-SHRED_BELT.from.x)*t,y:SHRED_BELT.from.y,z:SHRED_BELT.from.z};}
export function shredInside(p:ShredPoint,r:ShredRect,margin=0){return p.x>=r.minX+margin&&p.x<=r.maxX-margin&&p.z>=r.minZ+margin&&p.z<=r.maxZ-margin;}
export function shredHeight(p:ShredPoint):number|null{return Object.values(SHRED_AREAS).some(r=>shredInside(p,r))?0:null;}
export function shredLocation(p:ShredPoint):string|null{if(shredInside(p,SHRED_AREAS.court))return'Halaman Pemusnahan · Laporan 09.30';if(shredInside(p,SHRED_AREAS.returnWay)||shredInside(p,SHRED_AREAS.returnNorth))return'Gang Pulang Rumah Pemusnahan';if(shredInside(p,SHRED_AREAS.connector))return'Gang dari Loteng · Laporan 09.15';if(!shredInside(p,SHRED_AREAS.house))return null;if(shredInside(p,SHRED_YARD))return'Lorong Penjaga Mesin Cacah';return p.z>521?'Meja Penyambung · Sobekan yang Kembali':p.z>509?'Laci Pemulihan · Rumah Pemusnahan':'Konveyor Servis · Rumah Pemusnahan';}
