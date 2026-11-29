import * as THREE from 'three';
import { isEpisodeOpeningActive,tickEpisodeOpening,type EpisodeOpeningState,type OpeningInput } from './episode-opening';

/** Signs are lit textures so the exit remains readable when the office is dim. */
export function buildEpisodeOpeningWorld(root:THREE.Object3D,colliders:readonly THREE.Box3[]=[]) {
  const group=new THREE.Group();group.name='episode_opening23';root.add(group);
  const textures:THREE.Texture[]=[],materials:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[];
  const sign=(lines:string[],x:number,y:number,z:number,width:number,height:number,yaw=0,color='#dce9ba')=>{
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
    const context=canvas.getContext('2d')!;
    context.fillStyle='#142b27';context.fillRect(0,0,1024,384);
    context.strokeStyle=color;context.lineWidth=10;context.strokeRect(10,10,1004,364);
    lines.forEach((line,index)=>{context.fillStyle=index?'#dbe4c9':color;context.textAlign='center';
      context.font=`${index?'':'bold '}${index?48:80}px monospace`;context.fillText(line,512,115+index*100,964);});
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false});materials.push(material);
    const geometry=new THREE.PlaneGeometry(width,height);geometries.push(geometry);
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);return mesh;
  };
  sign(['ATRIUM','TAMAN · RESEPSIONIS','BERJALAN LEWAT PINTU'],3.3,2.5,9.34,2.5,.93,Math.PI);
  sign(['KANTOR UTAMA','← KEMBALI KE KANTOR'],3.3,2.72,13.78,2.4,.75);
  sign(['RESEPSIONIS →','▣ BUKU ABSEN JAM NOL'],8.1,2.55,14.1,4.6,.85,Math.PI);
  sign(['RESEPSIONIS','▣ BUKU ABSEN','E / INTERAKSI'],13.58,2.62,17.6,2.65,.9,-Math.PI/2);
  sign(['← ATRIUM','KANTOR LEWAT TAMAN'],14.05,2.65,17.6,2.4,.75,Math.PI/2);
  sign(['LAPOR ANOMALI','PINTU DARURAT'],6.5,2.85,9.32,2.4,.72,Math.PI,'#efbf83');
  sign(['▣ ABSEN','E / INTERAKSI'],20.1,2.1,17.2,1.25,.6,-Math.PI/2);
  const glassGeometry=new THREE.PlaneGeometry(2.8,2.45);geometries.push(glassGeometry);
  const glassMaterial=new THREE.MeshPhysicalMaterial({color:0x9db9b0,transparent:true,opacity:.13,roughness:.2,side:THREE.DoubleSide,depthWrite:false});materials.push(glassMaterial);
  const glass=new THREE.Mesh(glassGeometry,glassMaterial);glass.position.set(18.25,1.55,17.6);glass.rotation.y=Math.PI/2;glass.name='opening_reception_glass';group.add(glass);
  // The visible glass partition is passable at its edges and keeps the desk path clear.
  const frameMaterial=new THREE.MeshStandardMaterial({color:0x4e6c62,roughness:.8});materials.push(frameMaterial);
  const frameGeometry=new THREE.BoxGeometry(.045,2.5,.045);geometries.push(frameGeometry);
  for(const z of [16.2,19]){const frame=new THREE.Mesh(frameGeometry,frameMaterial);frame.position.set(18.25,1.55,z);group.add(frame);}
  const lamp=new THREE.PointLight(0xffe1a0,0,12,1.5);lamp.position.set(20,2.7,17.2);group.add(lamp);
  const direction=new THREE.Vector3(),toward=new THREE.Vector3(),eye=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray();
  let owned:THREE.Object3D|undefined;
  const release=()=>{if(owned){owned.userData.openingOwned=false;owned=undefined;}};
  return {
    group,glass,lamp,
    update(s:EpisodeOpeningState,dt:number,input:Omit<OpeningInput,'looking'>&{camera:THREE.PerspectiveCamera;ghost?:THREE.Object3D}) {
      group.visible=input.enabled;
      const actor=input.ghost;
      input.camera.getWorldDirection(direction);eye.set(s.position.x,1.5,s.position.z);
      toward.copy(eye).sub(input.camera.position);const distance=toward.length();toward.normalize();
      let looking=distance<23&&direction.dot(toward)>.72;
      ray.set(input.camera.position,toward);
      if(looking)for(const box of colliders){if(box.isEmpty())continue;if(ray.intersectBox(box,hit)&&hit.distanceTo(input.camera.position)<distance-.25){looking=false;break;}}
      const effect=tickEpisodeOpening(s,dt,{...input,looking});
      const active=input.enabled&&isEpisodeOpeningActive(s);
      lamp.intensity=input.enabled&&s.phase!=='idle'?24:0;
      if(owned!==actor)release();
      if(actor&&active){
        owned=actor;actor.userData.openingOwned=true;actor.visible=true;
        actor.userData.photoVisible=true;actor.userData.ghostMode='opening';actor.userData.isThreatActive=false;
        actor.userData.phaseHint=s.phase==='door'?'Menunggu pintu resepsionis terbuka':s.phase==='glass'?'Berdiri di balik kaca resepsionis':'Melintasi taman menuju resepsionis';
        actor.position.set(s.position.x,1.08,s.position.z);
        const bearing=Math.atan2(input.camera.position.x-s.position.x,input.camera.position.z-s.position.z);
        const turn=Math.atan2(Math.sin(bearing-actor.rotation.y),Math.cos(bearing-actor.rotation.y));
        actor.rotation.y+=turn*(1-Math.exp(-3*dt));
      }else release();
      return effect;
    },
    release,
    dispose(){release();group.removeFromParent();textures.forEach(texture=>texture.dispose());materials.forEach(material=>material.dispose());geometries.forEach(geometry=>geometry.dispose());},
  };
}
