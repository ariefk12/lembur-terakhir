import type { Box3 } from 'three';
import { OFFICE_BOUNDS, isWalkableFootprint, getRoomAt } from './rooms';
export interface GroundPoint {x:number;z:number}
export interface GroundNavigationArea {
  bounds: {minX:number;maxX:number;minZ:number;maxZ:number};
  isWalkable(x:number,z:number,radius?:number):boolean;
}

/** Shared collision navigation for spirits and rooftop escorts. Closed doors remain solid. */
export class GroundNavigator {
  private readonly step=.4;
  private readonly minX:number;
  private readonly minZ:number;
  private readonly nx:number;
  private readonly nz:number;
  private readonly blocked:Uint8Array;
  private readonly footprint:Uint8Array;
  private signature='';
  private isWalkable:(x:number,z:number,radius?:number)=>boolean;
  constructor(private colliders:readonly Box3[],private radius=.3,private area?:GroundNavigationArea){
    const bounds=area?.bounds??OFFICE_BOUNDS;
    this.isWalkable=area?.isWalkable??isWalkableFootprint;
    this.minX=bounds.minX+.31;this.minZ=bounds.minZ+.31;
    this.nx=Math.floor((bounds.maxX-.31-this.minX)/this.step)+1;
    this.nz=Math.floor((bounds.maxZ-.31-this.minZ)/this.step)+1;
    this.blocked=new Uint8Array(this.nx*this.nz);this.footprint=new Uint8Array(this.nx*this.nz);
    for(let i=0;i<this.footprint.length;i++){const p=this.point(i);this.footprint[i]=this.isWalkable(p.x,p.z,this.radius)?0:1;}
  }
  free(x:number,z:number,r=this.radius):boolean {
    return this.isWalkable(x,z,r)&&!this.colliders.some(b=>!b.isEmpty()&&x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z);
  }
  clear(from:GroundPoint,to:GroundPoint):boolean {
    const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.2));
    for(let i=0;i<=n;i++){
      const x=from.x+(to.x-from.x)*i/n,z=from.z+(to.z-from.z)*i/n;
      // A player can stand 2 cm inside the planning margin next to a moving coworker.
      // Permit leaving that margin while retaining the actual control collision radius.
      const r=this.radius>=.39&&Math.hypot(x-from.x,z-from.z)<.5?.38:this.radius;
      if(!this.free(x,z,r))return false;
    }
    return true;
  }
  private point(i:number):GroundPoint{return {x:this.minX+i%this.nx*this.step,z:this.minZ+Math.floor(i/this.nx)*this.step};}
  private refresh(){
    const key=this.colliders.map(b=>b.isEmpty()?'e':`${b.min.x.toFixed(2)},${b.max.x.toFixed(2)},${b.min.z.toFixed(2)},${b.max.z.toFixed(2)}`).join(';');
    if(key===this.signature)return;this.signature=key;this.blocked.set(this.footprint);
    for(const b of this.colliders){if(b.isEmpty())continue;
      const left=Math.max(0,Math.ceil((b.min.x-this.radius-this.minX+.0001)/this.step)),right=Math.min(this.nx-1,Math.floor((b.max.x+this.radius-this.minX-.0001)/this.step));
      const top=Math.max(0,Math.ceil((b.min.z-this.radius-this.minZ+.0001)/this.step)),bottom=Math.min(this.nz-1,Math.floor((b.max.z+this.radius-this.minZ-.0001)/this.step));
      for(let z=top;z<=bottom;z++)if(right>=left)this.blocked.fill(1,z*this.nx+left,z*this.nx+right+1);
    }
  }
  private closest(p:GroundPoint,strict=true):number {
    const cx=Math.round((p.x-this.minX)/this.step),cz=Math.round((p.z-this.minZ)/this.step);let best=-1,dist=Infinity;
    for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
      const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=this.nx||z>=this.nz)continue;const i=z*this.nx+x;if(this.blocked[i])continue;
      const point=this.point(i),d=Math.hypot(point.x-p.x,point.z-p.z);if(d<dist&&(strict?this.clear(p,point):!!this.area||getRoomAt(point.x,point.z)===getRoomAt(p.x,p.z))){dist=d;best=i;}
    }return best;
  }
  path(from:GroundPoint,to:GroundPoint):GroundPoint[]{
    if(this.clear(from,to))return [{...to}];this.refresh();const start=this.closest(from),goal=this.closest(to,false);
    if(start<0||goal<0)return [];
    const parent=new Int32Array(this.blocked.length).fill(-1),g=new Float32Array(parent.length).fill(Infinity),closed=new Uint8Array(parent.length);
    const heap:Array<{i:number;f:number}>=[],h=(i:number)=>Math.abs(i%this.nx-goal%this.nx)+Math.abs(Math.floor(i/this.nx)-Math.floor(goal/this.nx));
    const push=(i:number,f:number)=>{heap.push({i,f});let n=heap.length-1;while(n>0){const p=(n-1)>>1;if(heap[p].f<=f)break;[heap[n],heap[p]]=[heap[p],heap[n]];n=p;}};
    const pop=()=>{const first=heap[0],last=heap.pop()!;if(heap.length){heap[0]=last;let n=0;while(true){let c=n*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[n].f<=heap[c].f)break;[heap[n],heap[c]]=[heap[c],heap[n]];n=c;}}return first.i;};
    g[start]=0;push(start,h(start));let found=false;
    while(heap.length){const i=pop();if(closed[i])continue;closed[i]=1;if(i===goal){found=true;break;}
      for(const j of [i-1,i+1,i-this.nx,i+this.nx]){
        if(j<0||j>=g.length||Math.abs(j%this.nx-i%this.nx)>1||this.blocked[j]||closed[j]||g[i]+1>=g[j])continue;
        g[j]=g[i]+1;parent[j]=i;push(j,g[j]+h(j));
      }
    }
    if(!found)return [];const raw:GroundPoint[]=[];for(let i=goal;i!==start&&i>=0;i=parent[i])raw.push(this.point(i));raw.reverse();
    if(this.clear(raw[raw.length-1]||from,to))raw.push({...to});
    const smooth:GroundPoint[]=[];let origin=from;
    for(let i=0;i<raw.length;){let j=i;while(j+1<raw.length&&this.clear(origin,raw[j+1]))j++;smooth.push(raw[j]);origin=raw[j];i=j+1;}
    return smooth;
  }
}
