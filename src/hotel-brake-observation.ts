import * as THREE from 'three';
import {brakeCanObserve, type BrakeState} from './hotel-brake-case';
import {BRAKE_CART_X, brakeCartHeight, type BrakePoint} from './hotel-brake-layout';

/** An explicit one-shot look followed by a passive edge cue. Manual look cancels it. */
export class BrakeObservation {
  private requested=false;
  private lookSerial=0;
  private marker:HTMLOutputElement|null=null;
  private cancelButton:HTMLButtonElement|null=null;
  private projected=new THREE.Vector3();
  constructor(private camera:THREE.Camera,private onAim:(point:BrakePoint)=>void){}
  request(value:BrakeState,player:BrakePoint,manualLook=0,reduced=false):boolean {
    if(!value.briefed||!brakeCanObserve(player))return false;
    this.ensure();this.requested=true;this.lookSerial=manualLook;
    if(!reduced)this.onAim({x:BRAKE_CART_X,z:value.cart.z});
    this.update(value,player,true,reduced,manualLook);return true;
  }
  update(value:BrakeState,player:BrakePoint,active:boolean,_reduced=false,manualLook=0):void {
    if(!this.requested)return;
    if(!active||!value.briefed||!brakeCanObserve(player)||manualLook!==this.lookSerial){this.cancel();return;}
    this.camera.updateMatrixWorld(true);
    this.projected.set(BRAKE_CART_X,brakeCartHeight(value.cart.z)+1.45,value.cart.z).project(this.camera);
    const visible=this.projected.z>=-1&&this.projected.z<=1&&Math.abs(this.projected.x)<.9&&Math.abs(this.projected.y)<.82;
    this.marker!.hidden=visible;
    this.cancelButton!.hidden=false;
    if(!visible){
      const behind=this.projected.z>1;
      const x=behind?-this.projected.x:this.projected.x,y=behind?-this.projected.y:this.projected.y;
      const right=x>=0;
      this.marker!.textContent=(right?'Troli →':'← Troli');
      this.marker!.style.left=(right?innerWidth-66:66)+'px';
      this.marker!.style.top=Math.max(126,Math.min(innerHeight-196,(1-Math.max(-1,Math.min(1,y)))*innerHeight/2))+'px';
    }
  }
  cancel():void {this.requested=false;if(this.marker)this.marker.hidden=true;if(this.cancelButton)this.cancelButton.hidden=true;}
  isWatching():boolean{return this.requested;}
  private ensure():void {
    if(this.marker)return;
    const marker=document.createElement('output');marker.id='lt37-brake-edge';marker.hidden=true;
    marker.setAttribute('aria-label','Arah troli di luar layar');
    marker.style.cssText='position:fixed;z-index:46;transform:translate(-50%,-50%);pointer-events:none;color:#ffe8a2;text-shadow:0 1px 4px #000;font:bold 12px monospace;background:#142e24b0;padding:4px;border-radius:4px';
    document.body.append(marker);this.marker=marker;
    const button=document.createElement('button');button.id='lt37-brake-watch-cancel';button.type='button';button.hidden=true;
    button.textContent='× Lihat troli';button.setAttribute('aria-label','Hentikan bantuan melihat troli');
    button.style.cssText='position:fixed;z-index:47;left:12px;top:126px;min-height:44px;padding:7px 10px;border:1px solid #a89b6a;border-radius:5px;background:#19382de8;color:#f1deb1;font:11px monospace;touch-action:manipulation;cursor:pointer';
    button.addEventListener('pointerdown',e=>e.stopPropagation());button.addEventListener('click',e=>{e.stopPropagation();this.cancel();});
    document.body.append(button);this.cancelButton=button;
  }
}
