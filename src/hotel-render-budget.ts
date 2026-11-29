import * as THREE from 'three';

interface Cell { root:THREE.Group; x:number; z:number; radius:number }
interface Entry { object:THREE.Object3D; cell:Cell; offset:THREE.Vector3; radius:number }
export interface AreaRenderStats { enabled:boolean; objects:number; cells:number; activeCells:number; activeObjects:number }

/** Identity parents only: state, object identities, collision and local transforms are retained. */
export class HotelRenderBudget {
  private cells=new Map<string,Cell>();
  private entries=new Map<THREE.Object3D,Entry>();
  private lastUpdate=-Infinity;
  private center=new THREE.Vector3();
  private box=new THREE.Box3();
  private size=new THREE.Vector3();
  private enabled=true;
  private readonly cellSize=24;
  private readonly range=76;
  constructor(private scene:THREE.Scene){
    scene.updateMatrixWorld(true);
    // The hotel scene itself never moves. Explicit physics/ray updates with force=true still work.
    scene.matrixAutoUpdate=false;
    scene.matrixWorldAutoUpdate=true;
    this.adopt();
  }
  setEnabled(value:boolean){this.enabled=value;this.lastUpdate=-Infinity;}
  private eligible(object:THREE.Object3D):boolean{
    if(object.userData.hotelRenderCell46||object instanceof THREE.Light)return false;
    // Legacy photo paths exclude these root panes/lines by identity, so preserve their scene parent.
    if((object as THREE.Line).isLine||(object as THREE.Sprite).isSprite)return false;
    if((object as THREE.Mesh).isMesh){const m=(object as THREE.Mesh).material;
      if((Array.isArray(m)?m:[m]).some(mat=>mat.transparent))return false;}
    let mesh=false;object.traverse(o=>{if((o as THREE.Mesh).isMesh)mesh=true;});return mesh;
  }
  private getCell(x:number,z:number):Cell{
    const cx=Math.floor(x/this.cellSize),cz=Math.floor(z/this.cellSize),key=cx+':'+cz;
    const old=this.cells.get(key);if(old)return old;
    const root=new THREE.Group();root.name='hotel_render_cell_'+key;root.userData.hotelRenderCell46=true;
    root.matrixAutoUpdate=false;root.matrixWorldAutoUpdate=false;
    const update=root.updateMatrixWorld;
    root.updateMatrixWorld=function(force?:boolean){if(this.visible||force)update.call(this,force);};
    const cell={root,x:(cx+.5)*this.cellSize,z:(cz+.5)*this.cellSize,radius:0};
    this.scene.add(root);this.cells.set(key,cell);return cell;
  }
  private adopt(){
    for(const object of [...this.scene.children]){
      if(this.entries.has(object)||!this.eligible(object))continue;
      this.box.setFromObject(object);if(this.box.isEmpty())continue;
      this.box.getCenter(this.center);this.box.getSize(this.size);
      const radius=Math.hypot(this.size.x,this.size.z)/2+4;
      // Global scenery stays global; grouping it would keep an entire cell alive everywhere.
      if(radius>100)continue;
      const cell=this.getCell(this.center.x,this.center.z);
      const entry={object,cell,offset:this.center.clone().sub(object.position),radius};
      cell.root.add(object);cell.radius=Math.max(cell.radius,radius);this.entries.set(object,entry);
    }
  }
  update(point:{x:number;z:number},now=performance.now(),force=false){
    if(!force&&now-this.lastUpdate<150)return;this.lastUpdate=now;this.adopt();
    for(const[object,e]of this.entries){
      if(object.parent!==e.cell.root&&object.parent!==this.scene){this.entries.delete(object);continue;}
      this.center.copy(object.position).add(e.offset);
      const cell=this.getCell(this.center.x,this.center.z);
      if(cell!==e.cell){cell.root.add(object);cell.radius=Math.max(cell.radius,e.radius);e.cell=cell;}
    }
    for(const cell of this.cells.values()){
      const visible=!this.enabled||Math.hypot(point.x-cell.x,point.z-cell.z)<=this.range+cell.radius+17;
      const entering=visible&&!cell.root.visible;cell.root.visible=visible;
      if(entering)cell.root.updateMatrixWorld(true);
    }
  }
  getStats():AreaRenderStats{
    let activeCells=0,activeObjects=0;for(const c of this.cells.values())if(c.root.visible){activeCells++;activeObjects+=c.root.children.length;}
    return{enabled:this.enabled,objects:this.entries.size,cells:this.cells.size,activeCells,activeObjects};
  }
}

export function nearHotelAreas(point:{x:number;z:number},areas:Record<string,{minX:number;maxX:number;minZ:number;maxZ:number}>,margin=76):boolean{
  return Object.values(areas).some(a=>Math.hypot(Math.max(a.minX-point.x,0,point.x-a.maxX),Math.max(a.minZ-point.z,0,point.z-a.maxZ))<=margin);
}
