import type { GhostBrain } from './ghost-brain';

// Frames in the Blender take: crouch 0–10, airborne 10–22, recover 22–30.
export class ParkingHop {
  frame=0;
  private airborne=false;
  private settling=false;
  private classicPhase=0;
  reset(){this.frame=0;this.airborne=false;this.settling=false;this.classicPhase=0;}
  update(dt:number,brain:GhostBrain|null,moving:boolean,warningScale:number){
    let target=0;
    if(brain?.mode==='telegraph')target=10*Math.min(1,brain.timer/(1.25*warningScale));
    if(brain?.mode==='hop')target=10+12*(1-Math.max(0,Math.min(1,brain.hopLeft/.38)));
    if(!brain){
      this.classicPhase=moving?(this.classicPhase+dt/.84)%1:0;
      target=30*this.classicPhase;
    }
    if(target>10&&target<22&&brain?.mode!=='telegraph'){
      this.frame=target;
      this.airborne=true;this.settling=false;
      return false;
    }
    if(this.airborne){
      // On interruption descend from the matching height on the downward half.
      this.frame=Math.min(22,Math.max(this.frame,32-this.frame)+dt*100);
      if(this.frame<22)return false;
      this.airborne=false;this.settling=true;return true;
    }
    if(this.settling){
      this.frame=Math.min(30,this.frame+dt*28);
      if(this.frame===30)this.settling=false;
    }else if(target===22&&brain){this.frame=0;}
    else if(target===0&&this.frame<10)this.frame=Math.max(0,this.frame-dt*60);
    else this.frame=target;
    return false;
  }
}
