import * as THREE from 'three';

export function createRoomScenery(root:THREE.Group){
  const cube=new THREE.BoxGeometry(1,1,1),colliders:THREE.Box3[]=[];
  const staticBoxes:{matrix:THREE.Matrix4;color:number}[]=[];
  function bounds(x:number,y:number,z:number,w:number,h:number,d:number) {
    return new THREE.Box3(new THREE.Vector3(x-w/2,y-h/2,z-d/2),new THREE.Vector3(x+w/2,y+h/2,z+d/2));
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false) {
    staticBoxes.push({color,matrix:new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z)});
    if(solid)colliders.push(bounds(x,y,z,w,h,d));
  }
  const materials=new Map<number,THREE.MeshLambertMaterial>();
  function part(parent:THREE.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
    let material=materials.get(color);
    if(!material){material=new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.16});materials.set(color,material);}
    const mesh=new THREE.Mesh(cube,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  function sign(top:string,bottom:string,x:number,y:number,z:number,yaw=0,width=2.3){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#243630';ctx.fillRect(0,0,512,160);ctx.strokeStyle='#c5ad77';ctx.lineWidth=5;ctx.strokeRect(5,5,502,150);
    ctx.textAlign='center';ctx.fillStyle='#fff2ce';ctx.font='bold 41px monospace';ctx.fillText(top,256,68,480);
    ctx.fillStyle='#dbd7bc';ctx.font='bold 27px monospace';ctx.fillText(bottom,256,120,480);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*160/512),new THREE.MeshBasicMaterial({map:texture}));
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;root.add(mesh);return mesh;
  }
  function wallX(x:number,start:number,end:number,color:number){box(color,x,1.68,(start+end)/2,.18,3.36,end-start,true);}
  function wallZ(z:number,start:number,end:number,color:number){box(color,(start+end)/2,1.68,z,end-start,3.36,.18,true);}
  function finish(){
    const shell=new THREE.InstancedMesh(cube,new THREE.MeshLambertMaterial(),staticBoxes.length);
    staticBoxes.forEach(({matrix,color},i)=>{shell.setMatrixAt(i,matrix);shell.setColorAt(i,new THREE.Color(color));});root.add(shell);
  }
  return {colliders,bounds,box,part,sign,wallX,wallZ,finish};
}
