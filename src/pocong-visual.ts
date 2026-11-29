// Loaded on approach. The ordinary apparition remains available while loading or offline.
import { AnimationMixer, LoopOnce, type Material, type Mesh } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import parkingAsset from './assets/pocong-parking.glb?url';
let template:Promise<GLTF>|undefined;
export async function createParkingVisual() {
  template??=new GLTFLoader().loadAsync(parkingAsset).catch(error=>{template=undefined;throw error;});
  const gltf=await template;
  const object=gltf.scene.clone(true);
  object.name='Parking shroud';
  object.position.y=-1.08;
  const materials=new Map<Material,Material>();
  object.traverse(part=>{
    const mesh=part as Mesh;
    if(!mesh.isMesh)return;
    const copy=(original:Material)=>{
      let m=materials.get(original);
      if(!m){m=original.clone();materials.set(original,m);}
      return m;
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(copy):copy(mesh.material);
  });
  const mixer=new AnimationMixer(object);
  const actions=gltf.animations.map(clip=>{
    const a=mixer.clipAction(clip);a.setLoop(LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true;return a;
  });
  let previous=-1,opaque=true;
  return {object,pose(frame:number,opacity:number){
    // Sample Blender's sheet and knot tracks together, even when a gaze interrupts the take.
    if(frame!==previous){for(const a of actions)a.time=frame/24;mixer.update(0);previous=frame;}
    const solid=opacity>=.995;
    for(const m of materials.values()){
      if(solid!==opaque){m.transparent=!solid;m.depthWrite=solid;m.needsUpdate=true;}
      m.opacity=opacity;
    }
    opaque=solid;
  }};
}
