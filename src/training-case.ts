import {sites,type Station} from './training-layout';
import {line,type TrainingLine} from './training-script';

export interface TrainingState {
  step:number; classroomSheet:boolean; labSheet:boolean; listened:boolean; lockerNote:boolean;
  sequence:number; passenger:'fina'|'idris'|null;
}
export function newTraining():TrainingState {
  return {step:0,classroomSheet:false,labSheet:false,listened:false,lockerNote:false,sequence:0,passenger:null};
}
export function readTraining(raw:unknown):TrainingState {
  const s=newTraining();
  if(!raw||typeof raw!=='object')return s;
  const v=raw as Partial<TrainingState>;
  s.step=Number.isInteger(v.step)?Math.max(0,Math.min(10,v.step!)):0;
  s.passenger=s.step>=9&&(v.passenger==='fina'||v.passenger==='idris')?v.passenger:null;
  if(s.step>=9&&!s.passenger)s.step=8;
  s.classroomSheet=s.step>=3||(s.step===2&&v.classroomSheet===true);
  s.labSheet=s.step>=3||(s.step===2&&v.labSheet===true);
  s.listened=s.step>=5||(s.step===4&&v.listened===true);
  s.lockerNote=s.step>=8||(s.step===7&&v.lockerNote===true);
  s.sequence=s.step>=8?3:s.lockerNote&&Number.isInteger(v.sequence)?Math.max(0,Math.min(2,v.sequence!)):0;
  return s;
}
export const trainingEnding=(s:TrainingState)=>s.step===10?line(s.passenger==='idris'?'endI':'endF'):'';
export function objective(s:TrainingState){
  const events=['dark','call','latch'] as const;
  const steps:[Station,TrainingLine,TrainingLine][]=[
    ['invite','m1','h1'],['seat','m2','h2'],[s.classroomSheet?'rosterB':'rosterA','m3','h3'],
    ['pc2','m4','h4'],[s.listened?'green':'listen','m5','h5'],['stripe','m6','h6'],['plate','m7','h7'],
    [s.lockerNote?events[Math.min(2,s.sequence)]:'witness','m8','h8'],['fina','m9','h9'],['exit','m10',s.passenger==='idris'?'h10i':'h10f'],
  ];
  const [id,title,hint]=steps[Math.min(9,s.step)];
  return {...sites[id],stationId:'training73_'+id,title:line(title),detail:line(hint)};
}
export function liftWaypoint(id:'ride'|'back'|'shortcut'|'exit'){
  return {...sites[id],stationId:'training73_'+id,detail:sites[id].label};
}
export function doorHint(s:TrainingState,id:string):string{
  if(id==='classSim73'&&s.step<6)return line('lockedSim');
  if(id==='simSuper73'&&s.step<7)return line('lockedControl');
  if(id==='superBridge73'&&s.step<9)return line('lockedBridge');
  return '';
}
export interface TrainingSenses {crossed:boolean;echo:boolean;bridgeCrossed:boolean}
type Travel='office'|'reg73';
export function trainingAction(s:TrainingState,id:Station,senses:TrainingSenses){
  const before=JSON.stringify(s),start=s.step;
  let message=objective(s).detail,travel:Travel|undefined;
  function advance(key:TrainingLine){s.step++;message=line(key);}
  if(id==='ride'&&s.step>0){travel='reg73';message=line('arrived');}
  else if(id==='back'||(id==='shortcut'&&s.lockerNote)){travel='office';message=line('left');}
  else if(id==='exit'&&s.step===10){travel='office';message=trainingEnding(s);}
  else if(id==='invite'){
    if(!s.step)advance('invited');else message=line('invited');
  }else if(id==='seat'&&s.step===1)advance('seated');
  else if(id==='otherSeat')message=line('wrongSeat');
  else if((id==='rosterA'||id==='rosterB')&&s.step>=2){
    if(id==='rosterA')s.classroomSheet=true;else s.labSheet=true;
    message=line(id==='rosterA'?'sheetA':'sheetB');
    if(s.step===2&&s.classroomSheet&&s.labSheet)s.step++;
  }else if(s.step>=3&&(id==='pc1'||id==='pc2'||id==='pc3')){
    if(id==='pc2'&&s.step===3)advance('lastLog');else message=line(id==='pc2'?'lastLog':'coldPC');
  }else if(s.step>=4&&id==='listen'){s.listened=true;message=line('playback');}
  else if(s.step===4&&(id==='green'||id==='red')){
    if(!s.listened)message=line('needListen');else if(id==='green')advance('real');else message=line('fake');
  }else if(s.step===5&&id==='stripe'){if(senses.crossed)advance('stamped');else message=line('needCross');}
  else if(s.step===6&&id==='lever'){if(senses.echo)advance('opened');else message=line('needEcho');}
  else if(s.step>=7&&id==='witness'){s.lockerNote=true;message=line('note');}
  else if(s.step===7&&s.lockerNote&&['dark','call','latch'].includes(id)){
    if(id===['dark','call','latch'][s.sequence]){
      if(++s.sequence===3)advance('ordered');else message=line('orderNext');
    }else{s.sequence=0;message=line('orderBad');}
  }else if(s.step===8&&(id==='fina'||id==='idris')){s.passenger=id;advance(id==='fina'?'choseF':'choseI');}
  else if(s.step===9&&id==='exit'&&senses.bridgeCrossed){travel='office';advance(s.passenger==='fina'?'endF':'endI');}
  return {message,travel,changed:before!==JSON.stringify(s),milestone:s.step>start};
}
