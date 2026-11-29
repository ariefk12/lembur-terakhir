import {spots,type Spot,type ExhibitDoor} from './exhibit-layout';
import {line,type Copy} from './exhibit-script';
export type Ending='gallery'|'staff';
export interface ExhibitState {
 step:number; tiny:boolean; planX:number;planZ:number; module:number;preview:number;undo:number|null;
 rail:number;side:boolean;braked:boolean;rub:number;twin:number;twinPreview:number;twinUndo:number|null;tested:boolean;
 trail:number;bench:number;table:number;flask:number;photo:boolean;evidence:number;choice:Ending|null;landing:boolean;hinge:Ending|null;
}
export function newExhibit():ExhibitState {
 return {step:0,tiny:false,planX:0,planZ:0,module:0,preview:0,undo:null,rail:0,side:false,braked:false,rub:0,
   twin:1,twinPreview:1,twinUndo:null,tested:false,trail:0,bench:0,table:0,flask:0,photo:false,evidence:0,choice:null,hinge:null,landing:false};
}
export function readExhibit(raw:unknown):ExhibitState {
 const s=newExhibit();if(!raw||typeof raw!=='object')return s;
 const v=raw as Partial<ExhibitState>;
 const num=(n:unknown,max:number,base=0)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=max?n:base;
 s.step=num(v.step,12);s.tiny=s.step>0||v.tiny===true;
 for(const k of ['planX','planZ','module','preview','rail','twin','twinPreview','bench','table','flask','trail'] as const)s[k]=num(v[k],2,s[k]);
 for(const k of ['undo','twinUndo'] as const)s[k]=v[k]==null?null:num(v[k],2);
 s.rub=num(v.rub,4);s.evidence=num(v.evidence,7);
 for(const k of ['side','braked','tested','photo','landing'] as const)s[k]=v[k]===true;
 for(const k of ['choice','hinge'] as const)s[k]=v[k]==='gallery'||v[k]==='staff'?v[k]:null;
 if(s.step>=11&&!s.choice)s.step=10;
 if(s.step<11){s.choice=null;s.landing=false;}
 return s;
}
export const goalFurniture={bench:2,table:1,flask:2} as const;
export const exhibitEnding=(s:ExhibitState)=>s.step===12?line(s.choice==='staff'?'endB':'endA'):'';
export const stationPoint=(id:Spot)=>({...spots[id],stationId:'exhibit74_'+id,detail:spots[id].label});
export function objective(s:ExhibitState,behindRack=false){
 const goals:[Spot,Copy,Copy][]=[
  [s.tiny?'enter':'tiny','m1','h1'],['plans','m2','h2'],['model','m3','h3'],['rack','m4','h4'],[behindRack?'clear':'cover','m5','h5'],['plate','m6','h6'],
  ['model','m7','h7'],[s.trail===0?'pipe':s.trail===1?'tile':'hook','m8','h8'],['furniture','m9','h9'],
  [s.photo?'ledger':'photo','m10','h10'],['hinges','m11','h11'],
  [s.landing?(s.choice==='staff'?'worker':'visitor'):(s.choice==='staff'?'staffStair':'publicStair'),'m12',s.choice==='staff'?'h12b':'h12a'],
 ];
 const [id,title,hint]=s.step>=3&&s.step<=5&&s.module!==1?goals[2]:goals[Math.min(11,s.step)];return {...stationPoint(id),title:line(title),detail:line(hint)};
}
export function gate(s:ExhibitState,id:ExhibitDoor):boolean {
 switch(id){
  case 'studioStore74':return s.module===1;
  case 'storePress74':return s.step>=5;
  case 'foyerFold74':return s.step>=7;
  case 'foldStudio74':case 'foldRest74':return s.step>=8;
  case 'restBalcony74':return s.step>=10;
  default:return true;
 }
}
export type Act=Copy|'use'|'pass';
export const consoles=['plans','model','rack','pullHandle','plate','furniture','ledger','hinges'] as const;
export type Console=typeof consoles[number];
export function buttons(s:ExhibitState,id:Spot):Copy[]{
 switch(id){
 case 'plans':return s.step===1?['slideX','slideZ','trace']:[];
 case 'model':return s.step>=6?['shift','apply',...(s.twinUndo===null?[]:['undo' as const])]:s.step>=2?['turn','apply',...(s.undo===null?[]:['undo' as const])]:[];
 case 'rack':case 'pullHandle':return s.step===3?['switch','push','pull','brake']:[];
 case 'plate':return s.step===5?['rub']:[];
 case 'furniture':return s.step===8?['bench','table','flask','check']:[];
 case 'ledger':return s.step===9&&s.photo?['print','name','ticket','pair']:[];
 case 'hinges':return s.step===10?['gallerySide','serviceSide',...(s.hinge?['pin' as const]:[])]:[];
 default:return [];
 }
}
export type Travel='foyer'|'atrium'|'gallery'|'staff';
export function act(s:ExhibitState,id:Spot,a:Act,passenger:'fina'|'idris'|null=null){
 const before=JSON.stringify(s),old=s.step;let msg:Copy|null=null,travel:Travel|undefined;
 const advance=(k:Copy)=>{s.step++;msg=k;};
 if(a==='use'){
   if(id==='tiny'){s.tiny=true;msg='opened';}
   else if(id==='enter'&&s.tiny){travel='foyer';if(!s.step)advance('entered');else msg='entered';}
   else if(id==='back'){travel='atrium';msg='left';}
   else if(id==='guest')msg=passenger==='fina'?'signF':passenger==='idris'?'signI':'entered';
   else if(id==='pipe'&&s.step===7){s.trail=Math.max(s.trail,1);msg='pipeMark';}
   else if(id==='tile'&&s.step===7&&s.trail>=1){s.trail=2;msg='tileMark';}
   else if(id==='hook'&&s.step===7&&s.trail===2)advance('shortcut');
   else if(id==='photo'&&s.step>=9){s.photo=true;msg='signed';}
   else if(s.step>=11&&((id==='publicStair'&&s.choice==='gallery')||(id==='staffStair'&&s.choice==='staff'))){s.landing=true;travel=s.choice;msg=s.choice==='gallery'?'h12a':'h12b';}
   else if(s.step===11&&s.landing&&((id==='visitor'&&s.choice==='gallery')||(id==='worker'&&s.choice==='staff'))){advance(s.choice==='gallery'?'endA':'endB');travel='atrium';}
   else if(id==='plate'&&s.rub===4)msg='rubbing';
 }else if(a==='pass'&&id==='clear'&&s.step===4)advance('crossed');
 else if(buttons(s,id).includes(a as Copy)){
   switch(a){
   case 'slideX':s.planX=(s.planX+1)%3;break;
   case 'slideZ':s.planZ=(s.planZ+1)%3;break;
   case 'trace':if(s.planX===2&&s.planZ===1)advance('aligned');else msg='offPlan';break;
   case 'turn':s.preview=(s.preview+1)%3;break;
   case 'shift':s.twinPreview=(s.twinPreview+1)%3;break;
   case 'apply':
    if(s.step>=6){
      if(s.twinPreview!==s.twin){s.twinUndo=s.twin;s.twin=s.twinPreview;
        if(s.step===6&&s.tested&&s.twin===0)advance('latched');else{s.tested=true;msg=s.step===6?'tested':'applied';}}
    }else if(s.preview!==s.module){
      s.undo=s.module;s.module=s.preview;
      if(s.step===2&&s.module===1)advance('moving');else msg='applied';
    }break;
   case 'undo':
    if(s.step>=6&&s.twinUndo!==null){s.twin=s.twinPreview=s.twinUndo;s.twinUndo=null;msg='undone';}
    else if(s.step<6&&s.undo!==null){s.module=s.preview=s.undo;s.undo=null;msg='undone';}break;
   case 'switch':if(s.rail===0)s.side=!s.side;else msg='badPark';break;
   case 'push':case 'pull':{
     const forward=(id==='rack')===(a==='push');s.rail=Math.max(0,Math.min(2,s.rail+(forward?1:-1)));break;}
   case 'brake':if(s.side&&s.rail===2){s.braked=true;advance('parked');}else msg='badPark';break;
   case 'rub':if(++s.rub>=4)advance('rubbing');break;
   case 'bench':case 'table':case 'flask':s[a]=(s[a]+1)%3;break;
   case 'check':if(s.bench!==goalFurniture.bench)msg='tapBench';else if(s.table!==goalFurniture.table)msg='tapTable';else if(s.flask!==goalFurniture.flask)msg='tapFlask';else advance('settled');break;
   case 'print':case 'name':case 'ticket':s.evidence^=a==='print'?1:a==='name'?2:4;break;
   case 'pair':if(s.evidence===3)advance('credited');else msg='badProof';break;
   case 'gallerySide':case 'serviceSide':s.hinge=a==='gallerySide'?'gallery':'staff';break;
   case 'pin':if(s.hinge){s.choice=s.hinge;advance(s.hinge==='gallery'?'memorial':'staff');}break;
   }
 }
 return {message:msg?line(msg):'',changed:before!==JSON.stringify(s),milestone:s.step>old,travel};
}
