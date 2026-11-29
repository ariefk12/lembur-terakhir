export interface MealPoint {x:number;z:number}
export interface MealPose extends MealPoint {y:number}
export interface MealRect {minX:number;maxX:number;minZ:number;maxZ:number}
export const MEAL_AREAS={connector:{minX:168,maxX:172,minZ:329.5,maxZ:336.2},hall:{minX:160,maxX:196,minZ:336,maxZ:370.2},court:{minX:184,maxX:196,minZ:370,maxZ:378}} satisfies Record<string,MealRect>;
export const MEAL_ACTOR={x:180,z:360,yaw:-Math.PI/2};
export const MEAL_REACH=2.6;
export const MEAL_SERVE_BASE={x:181.8,y:1.12,z:360};
export const MEAL_RECOVERY_BASE={x:182,y:1.12,z:361.5};
export const MEAL_PREP_BASE={x:166,y:1.12,z:346};
export const MEAL_WRAP_BASE={x:171,y:1.12,z:351};
export const MEAL_RACK_BASE={x:164,y:1.12,z:346};
export const MEAL_HAND_HOME={x:180.45,y:1.35,z:360};
export const MEAL_MOUTH={x:180.2,y:1.75,z:360};
export const MEAL_POINTS={entry:{x:170,z:333,yaw:Math.PI},briefing:{x:170,z:337},instructions:{x:164,z:340},coupon:{x:164,z:342},kitchen:{x:164,z:344},demo:{x:184,z:356.5},demoAim:{x:180,z:360},inspect:{x:184,z:358},takeContainer:{x:162.5,z:346},prep:{x:167.5,z:346},wrap:{x:172.5,z:351},ingredients:{x:188,z:348},supplyRice:{x:188,z:344},returnRice:{x:188,z:344},supplyTempe:{x:188,z:348},returnTempe:{x:188,z:348},supplyEgg:{x:188,z:352},returnEgg:{x:188,z:352},serve:{x:184,z:360},placeServe:{x:184,z:360},serveOpen:{x:184,z:360},recovery:{x:184,z:361.5},note:{x:184,z:360},shortcut:{x:188,z:339},register:{x:190,z:368},exit:{x:190,z:369},report:{x:190,z:376}};
export function mealInside(p:MealPoint,r:MealRect){return p.x>=r.minX&&p.x<=r.maxX&&p.z>=r.minZ&&p.z<=r.maxZ;}
export function mealHeight(p:MealPoint):number|null{return Object.values(MEAL_AREAS).some(r=>mealInside(p,r))?0:null;}
export function mealLocation(p:MealPoint):string|null{if(mealInside(p,MEAL_AREAS.court))return'Halaman Kantin · Laporan 08.45';if(mealInside(p,MEAL_AREAS.hall))return p.z<340?'Pos Kupon · Kantin Pagi':p.x<174?'Meja Persiapan dan Bungkus':p.x>186&&p.z<355?'Ruang Bahan · Takaran Bekal':p.z>365?'Pencatatan Kantin':p.x>181?'Selasar Pengantar · Meja Empat':'Meja Empat · Penunggu Bekal';return mealInside(p,MEAL_AREAS.connector)?'Gang Kantin Pagi':null;}
