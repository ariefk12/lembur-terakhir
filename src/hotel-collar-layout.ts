export interface CollarPoint{x:number;z:number}
export interface CollarPlayer extends CollarPoint{yaw?:number;y?:number}
export interface CollarRect{minX:number;maxX:number;minZ:number;maxZ:number}
export const COLLAR_AREAS={connector:{minX:188,maxX:192,minZ:377.5,maxZ:384.2},house:{minX:180,maxX:220,minZ:384,maxZ:418.2},court:{minX:208,maxX:220,minZ:418,maxZ:426},shortcut:{minX:204,maxX:208,minZ:376,maxZ:384.2},returnHall:{minX:192,maxX:208,minZ:374,maxZ:378}} satisfies Record<string,CollarRect>;
export const COLLAR_BOOTH={minX:194,maxX:202,minZ:389,maxZ:398};
export const COLLAR_HOME={x:210,z:390};
export const COLLAR_STOP={x:210,z:399.8};
export const COLLAR_LOCKER_STAND={x:213.3,z:409.1};
export const COLLAR_QUEUE={x:210,z:402};
export const COLLAR_SAMPLE={x:210,z:402};
export const COLLAR_POINTS={entry:{x:190,z:381,yaw:Math.PI},briefing:{x:190,z:385},instructions:{x:184,z:388},work:{x:184,z:391},repair:{x:184,z:394},rackA:{x:186,z:400},rackB:{x:186,z:404},rackC:{x:186,z:408},booth:{x:197,z:394},label:{x:198,z:391},demo:{x:206,z:402},demoAim:COLLAR_HOME,inspect:{x:210,z:402},call:COLLAR_QUEUE,cancel:COLLAR_QUEUE,locker:{x:213,z:410},receipt:{x:213,z:410},register:{x:214,z:415},exit:{x:214,z:417},report:{x:214,z:424},shortcut:{x:206,z:385},recovery:{x:197,z:394,yaw:Math.PI/2}};
export const COLLAR_RACKS={A:{x:184.7,y:1.4,z:400},B:{x:184.7,y:1.4,z:404},C:{x:184.7,y:1.4,z:408}};
export const COLLAR_LABEL_SOURCE={x:199.5,y:1.12,z:391};
export const COLLAR_RECEIPT_BASE={x:214.5,y:1.18,z:410};
export const COLLAR_REGISTER_BASE={x:215,y:1.12,z:415};
export function collarInside(p:CollarPoint,r:CollarRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function collarHeight(p:CollarPoint):number|null{return Object.values(COLLAR_AREAS).some(r=>collarInside(p,r))?0:null;}
export function collarLocation(p:CollarPoint):string|null{if(collarInside(p,COLLAR_AREAS.court))return'Halaman Rumah Seragam · Laporan 09.00';if(collarInside(p,COLLAR_AREAS.house))return collarInside(p,COLLAR_BOOTH)?'Bilik Ganti · Rumah Seragam':p.x<190?'Lorong Rak · Pemeriksaan Pakaian':p.z<388?'Pos Penerimaan · Rumah Seragam':p.x>=207&&p.z<408?'Bilik Pemeriksa Kerah':p.z>=408?'Loker Penebusan dan Pencatatan':'Selasar Rumah Seragam';if(collarInside(p,COLLAR_AREAS.connector))return'Gang Rumah Seragam';return collarInside(p,COLLAR_AREAS.shortcut)||collarInside(p,COLLAR_AREAS.returnHall)?'Pintas Rumah Seragam · Kembali ke Kantin':null;}
