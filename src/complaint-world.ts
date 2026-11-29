import * as THREE from 'three';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {advanceTypist,complaintAvailable,complaintAreas,complaintStations,lineSeconds,retrievalSeconds,
  type ComplaintCommand,type ComplaintStation} from './complaint-case';

interface Tools {
  scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{mesh:THREE.Mesh;draw:(lines:string[])=>void};
  cue:(sound:'typekey'|'margin'|'traySlide',p:{x:number;y:number;z:number})=>void;
  action:(c:ComplaintCommand)=>void;
}
export function buildComplaint({scene,box,label,colliders,interactables,action,cue}:Tools){
  const plaster=0x6d7063,ink=0x34393a,wood=0x725642,brass=0xb59864,paper=0xe3d6af;
  const wallX=(x:number,a:number,b:number)=>box(plaster,x,1.6,(a+b)/2,.18,3.2,b-a,true);
  const wallZ=(z:number,a:number,b:number)=>box(plaster,(a+b)/2,1.6,z,b-a,3.2,.18,true);
  for(const [name,b] of Object.entries(complaintAreas))
    box(name==='waiting'?0x7c7c70:0x696858,(b.minX+b.maxX)/2,-.1,(b.minZ+b.maxZ)/2,b.maxX-b.minX,.2,b.maxZ-b.minZ);
  wallX(370,566,585);wallX(391,566,585);wallZ(585,370,370.9);wallZ(585,373.6,382);wallZ(585,385.2,391);wallX(383,566,577);
  box(0x555b50,380.5,3.23,575.5,21,.1,19);
  const tubeMaterial=new THREE.MeshBasicMaterial({color:0xd3d7bd});
  for(const [x,z] of [[387,575],[377.5,578.5],[377.5,570]]){
    box(ink,x,3.13,z,1.75,.1,.31);
    box(paper,x,3.065,z,1.53,.043,.13).material=tubeMaterial;
  }
  for(const x of [374,381])wallX(x,566,572.3);
  box(wood,377.5,.46,572.3,7,.92,.18,true);
  box(ink,377.5,2.9,572.3,7,.22,.18);
  for(let i=0;i<8;i++)box(ink,374.44+i*.875,1.91,572.3,.055,1.91,.085);
  function door(x:number,width:number){
    const mesh=box(wood,x,1.56,566,width,3.12,.2);
    const bounds=new THREE.Box3(),low=new THREE.Vector3(x-width/2,0,565.9),high=new THREE.Vector3(x+width/2,3.12,566.1);
    colliders.push(bounds);
    return (open:boolean)=>{mesh.visible=!open;if(open)bounds.makeEmpty();else bounds.set(low,high);};
  }
  const entry=door(387,3.4),shortcut=door(371.8,2.9);
  label(['BIRO PENGADUAN','Selasar · ruang tunggu'],387,2.55,565.86,3.4,.75,Math.PI);
  label(['KANTOR KAS MALAM','Aula pengambilan upah'],387,2.55,566.14,3.4,.75);
  label(['← RUANG TUNGGU','Ambil tempat di depan kisi'],387.2,2.22,584.82,3.7,.78,Math.PI);
  label(['PENGEMBALIAN BERKAS','Pintas ke aula kas'],371.9,2.55,566.13,2.9,.68);
  label(['PINTU PENGEMBALIAN','Grendel di dalam biro'],371.9,2.55,565.86,2.9,.68,Math.PI);
  label(['BIRO PENGADUAN SHIFT MALAM','Bilik pengetikan'],377.5,2.87,572.43,5,.65);
  label(['ARSIP TANDA TERIMA'],374.9,2.12,567,1.7,.53);
  // Ticket dispenser and benches both face the open grille.
  box(ink,382.55,.78,580.9,.57,1.56,.56,true);box(brass,382.55,1.55,580.9,.73,.45,.72);
  box(paper,382.55,1.52,581.3,.24,.06,.2);
  for(const x of [374.1,377.4]){
    box(wood,x,.48,581.5,2.5,.15,.72,true);box(wood,x,.87,581.83,2.5,.66,.12);
    for(const dx of [-.92,.92])box(ink,x+dx,.24,581.5,.13,.48,.43);
  }
  const lamp=complaintStations.pad,desk=complaintStations.desk;
  for(const p of [lamp,desk]){box(wood,p.x,.5,p.z,1.65,1,.83,true);box(paper,p.x,1.025,p.z,.86,.035,.59);}
  const arm=new THREE.Group();arm.position.set(lamp.x,1.08,lamp.z);scene.add(arm);
  box(brass,.56,.24,0,.075,.48,.075,false,arm);box(ink,.4,.48,0,.44,.14,.28,false,arm);
  const bulb=box(0xffdd8f,.36,.393,0,.29,.035,.21,false,arm);
  bulb.material=new THREE.MeshBasicMaterial({color:0xffe5a5});
  label(['MEJA LAMPU','Lembar alas formulir'],381,2.17,578.05,2.7,.59);
  label(['MEJA PENGADUAN','Pencatatan perkara'],372.25,2.15,576.12,2.8,.59);
  const targets=Object.entries(complaintStations).map(([key,p])=>{
    const id=key as ComplaintStation;
    const target:Interactable={id:'complaint_'+key,label:p.title,shortLabel:p.title,hint:'E / Interaksi',
      position:new THREE.Vector3(p.x,1.13,p.z),radius:1.85,enabled:false,onInteract:()=>action({kind:'complaint',action:id})};
    interactables.push(target);return target;
  });
  box(brass,371.8,1.04,566.35,.53,.11,.15);
  // The same carriage, sheet and hands can be seen from the bench and the lever.
  box(wood,377.4,.58,571.2,2.6,1.16,1.2,true);
  box(ink,377.4,1.28,571.32,1.69,.24,.68);
  const keys:THREE.Mesh[]=[];
  for(let row=0;row<2;row++)for(let k=0;k<7;k++)
    keys.push(box(brass,376.96+k*.145,1.422,571.48+row*.13,.095,.052,.07));
  box(brass,377.4,1.55,571.13,1.97,.055,.12);
  box(0xb25841,378.3,1.64,571.13,.08,.22,.15);
  const carriage=new THREE.Group();scene.add(carriage);
  box(ink,0,0,0,.69,.14,.21,false,carriage);
  const sheet=box(paper,0,.26,0,.56,.46,.035,false,carriage);
  const fold=box(0xa47353,0,.46,.024,.55,.033,.045,false,carriage);
  const lever=box(brass,378.7,1.1,572.7,.15,.19,.82);
  box(wood,374.9,.68,569.6,.84,1.36,.8,true);
  const drawer=box(wood,374.92,1.03,570.04,.71,.4,.22);
  box(ink,375.1,1.12,572.3,1.15,.08,1.45);
  const tray=box(brass,375.1,1.22,571.45,.92,.085,.67);
  const stub=box(paper,375.1,1.28,571.45,.48,.035,.4);
  const clerk=new THREE.Group();scene.add(clerk);
  box(0x323b3c,0,1.02,0,.65,1.34,.39,false,clerk);
  box(0xb2aa91,0,1.75,0,.21,.24,.25,false,clerk);
  box(0xa2a194,0,1.65,.1,.41,.085,.23,false,clerk);
  const head=new THREE.Group();head.position.y=2.04;clerk.add(head);
  box(0xcec4a2,0,0,0,.43,.44,.38,false,head);box(0x313232,0,.19,-.015,.46,.16,.41,false,head);
  for(const dx of [-.103,.103])box(ink,dx,.034,.196,.085,.035,.012,false,head);
  box(0x4b463e,0,-.105,.196,.11,.018,.012,false,head);
  const hands=[-.27,.27].map(dx=>{
    const hand=new THREE.Group();hand.position.set(dx,1.16,.32);clerk.add(hand);
    box(0x495153,0,.02,0,.18,.22,.49,false,hand);box(0xc6b99c,0,-.014,.3,.16,.072,.2,false,hand);
    for(const finger of [-.055,-.018,.018,.055])box(0xb4a182,finger,-.043,.414,.024,.051,.09,false,hand);
    return hand;
  });
  // A label made of geometry and ink is readable even with lighting effects disabled.
  const status=label(['KERETA','Awal baris'],379.7,1.97,572.43,2.25,.67);
  let lastStatus='',clock=0;
  const clamp=(v:number)=>Math.min(1,Math.max(0,v));
  function sync(s:HotelState|null,active:boolean){
    const c=s?.complaint,available=!!s&&complaintAvailable(s);
    entry(available||!!s?.queue.reference);shortcut(available&&!!c?.shortcut);
    targets.forEach(t=>t.enabled=active&&available);
    clerk.visible=active&&available;stub.visible=false;
    if(!c||!active||!available)return;
    arm.rotation.y=[Math.PI/2,0,-Math.PI/2,Math.PI][c.direction];
    const progress=c.typing/lineSeconds,atMargin=c.typing===lineSeconds,r=c.retrieval;
    carriage.position.set(376.67+progress*1.35,1.58,571.12);
    sheet.scale.y=.29+c.line*.087;fold.position.y=sheet.position.y+sheet.scale.y/2;
    fold.rotation.x=atMargin?.48:0;
    lever.rotation.x=atMargin&&r===0?-.68:.1;
    lever.position.y=atMargin&&r===0?1.33:1.1;
    const walkOut=clamp(r/1.25),walkBack=clamp((r-1.95)/1.35);
    clerk.position.set(377.4-2.02*walkOut,0,570.72-1.07*walkOut+1.76*walkBack);
    clerk.rotation.y=r>0&&r<1.95?-Math.PI/2:0;
    head.rotation.y=atMargin&&r===0?.34+.33*Math.sin(clock*1.4):0;
    const stroke=Math.floor(clock*5);
    const key=atMargin?6:stroke%keys.length;
    const hand=key%7>=3?1:0;
    const depth=r===0?.5-.5*Math.cos(clock*Math.PI*10):0;
    keys.forEach((k,i)=>k.position.y=1.422-(i===key?.032*depth:0));
    for(let i=0;i<2;i++){
      const pressing=i===hand&&r===0;
      hands[i].position.set(pressing?keys[key].position.x-377.4:i===0?-.27:.27,
        r>0?1.29:1.55-(pressing?.105*depth:0),r>1.25?.47:pressing&&key>=7?.47:.34);
    }
    drawer.position.z=570.04+.4*clamp((r-1.15)/.45);
    tray.position.z=571.55+1.32*clamp((r-3.1)/.9);
    stub.visible=r>=1.6&&!c.receipt;
    stub.position.set(r<3.1?clerk.position.x-.23:375.1,r<3.1?1.28:1.29,r<3.1?clerk.position.z+.57:tray.position.z);
    const message=r>=retrievalSeconds?(c.receipt?'Baki kosong':'Tanda terima siap'):r>0?'Membuka arsip':atMargin?'Ujung rel · tarik tuas':'Kereta bergerak';
    const statusKey=c.line+message;
    if(statusKey!==lastStatus){lastStatus=statusKey;status.draw(['BARIS '+(c.line+1)+' / 3',message]);}
  }
  function tick(s:HotelState,dt:number,p:{x:number;z:number}){
    if(!complaintAvailable(s)||p.x<370||p.x>391||p.z<=566||p.z>585)return;
    const stroke=Math.floor(clock*5);
    clock=(clock+dt)%600;
    if(!s.complaint.started){s.complaint.started=true;s.focus='complaint';}
    const c=s.complaint,previousTyping=c.typing,previousRetrieval=c.retrieval;
    advanceTypist(c,Math.min(.25,dt));
    const machine={x:377.4,y:1.5,z:571.38};
    if(previousTyping<lineSeconds&&c.typing===lineSeconds)cue('margin',machine);
    else if(!c.retrieval&&stroke!==Math.floor(clock*5))cue('typekey',machine);
    if(previousRetrieval<3.1&&c.retrieval>=3.1)cue('traySlide',{x:375.1,y:1.25,z:572.3});
  }
  return {apparition:clerk,sync,tick};
}
