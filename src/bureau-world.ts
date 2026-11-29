import * as THREE from 'three';
import type {Interactable} from './types';
import type {HotelState} from './hotel-case';
import {destination,stations,type BureauCommand,type BureauStation} from './bureau-case';

interface Tools {
  scene:THREE.Scene; colliders:THREE.Box3[]; interactables:Interactable[];
  box:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
  label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>{draw(lines:string[]):void};
  action:(command:BureauCommand)=>void;
}
const steel=0x415b58,wood=0x664d39,brass=0xb88c52;
export function buildBureau({scene,colliders,interactables,box,label,action}:Tools){
  const wallX=(x:number,a:number,b:number)=>box(steel,x,1.7,(a+b)/2,.16,3.4,b-a,true);
  const wallZ=(z:number,a:number,b:number)=>box(steel,(a+b)/2,1.7,z,b-a,3.4,.16,true);
  box(0x8b9686,301,-.12,615,26,.24,26);
  wallX(288,602,628);wallX(314,602,605.4);wallX(314,608.6,621.9);wallX(314,625.1,628);wallZ(628,288,314);
  wallZ(602,288,290);wallZ(602,302,304.65);wallZ(602,307.35,310.65);wallZ(602,313.75,314);
  wallZ(611,288,294);wallZ(611,298,309.5);wallZ(611,312.5,314);
  wallX(308.5,611,622);wallZ(622,288,297);wallZ(622,301,308.5);
  const door=(x:number,z:number,w:number)=>{const mesh=box(0x6e7364,x,1.65,z,w,3.3,.18);const block=new THREE.Box3();colliders.push(block);
    return(open:boolean)=>{mesh.visible=!open;if(open)block.makeEmpty();else block.set(new THREE.Vector3(x-w/2,0,z-.09),new THREE.Vector3(x+w/2,3.3,z+.09));};};
  const entrance=door(296,602,4),shortcut=door(311,611,3);
  label(['BIRO ARSIP PUSAT','Pintu belakang · laporan 09.45'],296,2.85,601.88,5,.8,Math.PI);
  label(['PENERIMAAN','Salinan register dan meja pencatatan'],296,3.1,610.85,6,.7,Math.PI);
  label(['GALERI PIPA','Kiri / kanan → lurus / silang'],293,2.45,611.12,5,.72);
  label(['RUANG RETUR','Bel dan lampu menunjukkan baki tujuan'],299,3.18,621.85,6,.7,Math.PI);
  label(['PINTAS KE LOKET','Kait di ruang retur'],311,2.75,622.8,4,.65);
  const targets: Array<[BureauStation,Interactable]>=[];
  for(const [id,s] of Object.entries(stations) as Array<[BureauStation,typeof stations[BureauStation]]>){
    const item:Interactable={id:'bureau_'+id,label:s.title,shortLabel:s.title,hint:'Biro Arsip Pusat · E / Interaksi',position:new THREE.Vector3(s.x,1.2,s.z),radius:1.95,enabled:false,onInteract:()=>action({kind:'bureau',action:id})};
    interactables.push(item);targets.push([id,item]);
    const tray=id==='trayA'||id==='trayB';
    box(tray?steel:wood,s.x,.48,s.z,1,.96,.68,true);
    box(tray?brass:0xe5dec7,s.x,1.01,s.z,.68,.075,.42);
    label([tray?'BAKI '+id.slice(-1):s.title.toUpperCase()],s.x,1.57,s.z+.31,2.35,.43,Math.PI);
  }
  const indicator=label(['KONSOL PIPA','○ Ambil tabung di loket'],297,1.9,612.95,2.6,.64,Math.PI);
  const reverseIndicator=label(['KONSOL PIPA','○ Ambil tabung di loket'],297,1.9,613.05,2.6,.64);
  let lastStatus='';
  const lever=(x:number,z:number)=>box(brass,x,1.24,z,.10,.48,.12);
  const firstLever=lever(stations.first.x,stations.first.z),crossLever=lever(stations.second.x,stations.second.z);
  const lampA=box(brass,292,2.27,625,.7,.3,.32),lampB=box(brass,304,2.27,625,.7,.3,.32);
  const lit=new THREE.MeshBasicMaterial({color:0xffe6a3}),unlit=lampA.material;
  const ghost=new THREE.Group();ghost.position.set(305,0,626.55);scene.add(ghost);
  box(0x35483e,0,1.05,0,.74,1.62,.42,false,ghost);box(0xc3c7ad,0,2,0,.48,.48,.4,false,ghost);
  box(0x20322e,0,2.27,0,.65,.12,.52,false,ghost);box(0x957b4a,-.20,1.61,-.224,.14,.1,.02,false,ghost);
  for(const side of [-1,1]){box(0xa9c3a8,side*.44,.95,0,.16,.85,.16,false,ghost);box(0xf4d48a,side*.12,2.03,-.21,.08,.045,.035,false,ghost);}
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  const paths:THREE.CurvePath<THREE.Vector3>[]=[];
  const seen=new Set<string>(),up=v(0,1,0);
  const glass=new THREE.MeshStandardMaterial({color:0xafd4bb,transparent:true,opacity:.20,depthWrite:false});
  const fittings=new THREE.MeshStandardMaterial({color:brass});
  for(const first of [false,true])for(const cross of [false,true]){
    const x=first?302:292, dest=destination(first,cross)==='A'?292:304;
    const y=first?2.95:2.55;
    const points=[v(297,1.15,613),v(297,2.7,613),v(x,y,615),v(x,y,618),v(dest,y,621),v(dest,2.65,625),v(dest,1.12,625)];
    const path=new THREE.CurvePath<THREE.Vector3>();paths.push(path);
    for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];path.add(new THREE.LineCurve3(a,b));
      const key=a.toArray()+'|'+b.toArray();if(seen.has(key))continue;seen.add(key);
      const dir=b.clone().sub(a),length=dir.length();dir.normalize();
      for(const [mat,h,t,r] of [[glass,length,.5,.145],[fittings,.09,.08,.174],[fittings,.09,.92,.174]] as const){
        const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10,1,true),mat);
        m.position.copy(a).lerp(b,t);m.quaternion.setFromUnitVectors(up,dir);scene.add(m);
      }
    }
  }
  const tube=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.28,3,8),new THREE.MeshStandardMaterial({color:0xe4a549,emissive:0x6d3613}));scene.add(tube);
  const slip=box(0xf9edba,stations.slip.x,1.09,stations.slip.z,.46,.035,.27);
  function sync(state:HotelState|null,active:boolean,player?:{x:number;z:number;yaw?:number}){
    const b=state?.bureau;entrance(!!(b?.started||state?.print.reportRead));shortcut(!!b?.shortcut);
    for(const [id,item] of targets)item.enabled=!!state?.active&&active&&(id==='register'?!!(b?.started||state.print.reportRead):!!b?.register);
    ghost.visible=!!b?.register;tube.visible=!!(b?.started||state?.print.reportRead);slip.visible=!!b?.deliveredB&&!b.slip;
    if(!b||!active)return;
    const status=!b.register?'○ Ambil tabung di loket':b.tube==='held'?'▣ Siap dikirim':b.tube==='flight'?'▸ Tabung di pipa':'▤ Tiba di baki '+b.tube;
    if(status!==lastStatus){lastStatus=status;indicator.draw(['KONSOL PIPA',status]);reverseIndicator.draw(['KONSOL PIPA',status]);}
    ghost.position.x=b.ghostX;ghost.rotation.y=b.bell==='A'?-.45:.45;
    firstLever.rotation.z=b.first?-.6:.6;crossLever.rotation.z=b.second?-.6:.6;
    const blink=b.flash>0&&Math.floor(b.flash*5)%2===0;
    lampA.material=blink&&b.bell==='A'?lit:unlit;lampB.material=blink&&b.bell==='B'?lit:unlit;
    if(b.tube==='flight'){const path=paths[Number(b.pathFirst)*2+Number(b.pathCross)];tube.position.copy(path.getPoint(b.travel));tube.quaternion.setFromUnitVectors(up,path.getTangent(b.travel));}
    else if(b.tube==='held'&&b.register&&player){
      const yaw=player.yaw??0;tube.position.set(player.x-.56*Math.sin(yaw)+.31*Math.cos(yaw),1.18,player.z-.56*Math.cos(yaw)-.31*Math.sin(yaw));tube.rotation.set(.24,yaw,.8,'YXZ');
    }else{const s=b.tube==='held'?stations.register:stations[b.tube==='A'?'trayA':'trayB'];tube.position.set(s.x,1.20,s.z);tube.rotation.set(0,0,Math.PI/2);}
  };
  return Object.assign(sync,{apparition:ghost});
}
