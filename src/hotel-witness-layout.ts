export interface WitnessPoint {x:number;z:number}
export interface WitnessRect {minX:number;maxX:number;minZ:number;maxZ:number}
export const WITNESS_AREAS={connector:{minX:158,maxX:162,minZ:283.5,maxZ:290.2},hall:{minX:148,maxX:180,minZ:290,maxZ:322.2},court:{minX:164,maxX:180,minZ:322,maxZ:330}} satisfies Record<string,WitnessRect>;
export const WITNESS_ACTOR={x:157,z:304,yaw:-Math.PI/2};
export const WITNESS_COPY_ORIGIN={x:157.8,z:304};
export const WITNESS_COPY_TRAY={x:160.3,z:304};
export const WITNESS_POINTS={entry:{x:160,z:287,yaw:Math.PI},briefing:{x:160,z:292},instructions:{x:152,z:294},demo:{x:161,z:302},demoAim:{x:157,z:304},interview:{x:161,z:304},inspect:{x:161,z:306},transcript:{x:161,z:304},access:{x:174,z:300},handover:{x:174,z:307},photo:{x:174,z:313},board:{x:170,z:316},shortcut:{x:174,z:297},sign:{x:161,z:304},takeCopy:{x:161,z:304},register:{x:170,z:320},exit:{x:170,z:321},report:{x:170,z:328}};
export const WITNESS_CARD_POINTS={tray:{A:{x:171.5,z:315.45},B:{x:171.5,z:316},C:{x:171.5,z:316.55}},slot1:{x:171.5,z:315.2},slot2:{x:171.5,z:316},slot3:{x:171.5,z:316.8}};
export function witnessInside(p:WitnessPoint,r:WitnessRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function witnessHeight(p:WitnessPoint):number|null{return Object.values(WITNESS_AREAS).some(r=>witnessInside(p,r))?0:null;}
export function witnessLocation(p:WitnessPoint):string|null{if(witnessInside(p,WITNESS_AREAS.court))return'Halaman Kesaksian · Laporan 08.30';if(witnessInside(p,WITNESS_AREAS.hall))return p.z<296?'Pos Penerimaan · Balai Kesaksian':p.x<164?'Bilik Saksi Pucat':p.z<304?'Ruang Log Akses':p.z<311?'Arsip Serah Terima':p.z<315?'Arsip Foto':'Meja Rekonstruksi dan Pencatatan';return witnessInside(p,WITNESS_AREAS.connector)?'Gang Balai Kesaksian':null;}
