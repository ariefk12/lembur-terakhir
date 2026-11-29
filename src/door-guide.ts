import * as THREE from 'three';
import { ROOM_DOORS, type RoomDoorStatus } from './rooms';
import type { Waypoint } from './episode-wayfinding';

/** A player-requested, temporary guide to the next physical doorway. */
export class DoorGuide {
  private panel:HTMLElement|null=null;
  private direction:HTMLElement|null=null;
  private frame:THREE.LineSegments;
  private waypoint:Waypoint|null=null;
  private active=false;
  private remaining=0;
  private lastTime=performance.now();
  private lastLabel='';
  private expanded=false;

  constructor(scene:THREE.Scene,private camera:THREE.PerspectiveCamera) {
    const geometry=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1));
    this.frame=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffe9a5,depthTest:false,toneMapped:false}));
    this.frame.name='doorGuide25';this.frame.renderOrder=120;this.frame.visible=false;scene.add(this.frame);
    document.addEventListener('keydown',event=>{
      if(!this.active||event.repeat||event.code!=='KeyN'||event.ctrlKey||event.metaKey||event.altKey)return;
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
      event.preventDefault();this.request();
    });
  }

  request():void {
    if(!this.active||!this.waypoint)return;
    this.remaining=7;
    this.lastTime=performance.now();
    this.render();
    this.panel?.scrollIntoView({block:'nearest'});
  }

  update(active:boolean,waypoint:Waypoint|null,_doors:RoomDoorStatus[]=[],tutorial=false):void {
    const now=performance.now();
    const dt=Math.min(.2,Math.max(0,(now-this.lastTime)/1000));this.lastTime=now;
    this.active=active;this.waypoint=waypoint;
    if(!active)this.remaining=0;
    else if(tutorial)this.remaining=.01;
    else this.remaining=Math.max(0,this.remaining-dt);
    this.ensureUI();
    this.panel!.hidden=!active;
    this.render();
  }

  private ensureUI():void {
    if(this.panel?.isConnected)return;
    this.direction?.remove();
    if(!document.getElementById('lt25-door-guide-style')){
      const style=document.createElement('style');style.id='lt25-door-guide-style';style.textContent=`
        #lt25-door-guide{position:fixed;z-index:40;left:50%;top:60px;transform:translateX(-50%);width:min(390px,calc(100vw - 24px));font:11px/1.5 monospace;pointer-events:auto}
        #lt25-door-guide[hidden],#lt25-door-direction[hidden]{display:none!important}
        #lt25-door-guide button{color:#efe1b5;background:#15352ded;border:1px solid #a7bb90;border-radius:5px;padding:7px 11px;min-height:34px;font:inherit;touch-action:manipulation;cursor:pointer}
        #lt25-door-guide button:focus-visible{outline:2px solid #ffe9a5;outline-offset:3px}
        #lt25-door-guide p{margin:5px 0;background:#10251ef2;color:#f1e4bc;padding:7px 10px;border:1px solid #a7bb90;border-radius:5px;overflow-wrap:anywhere}
        #lt25-door-guide p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
        #lt25-door-guide.lt26-guide-expanded p{display:block;-webkit-line-clamp:unset}
        #lt25-door-direction{display:block;margin:5px 0;padding:4px 8px;color:#fff1b4;background:#10251ef2;border:1px solid #d4cc9a;border-radius:5px;font:bold 10px/1.5 monospace}
      `;document.head.append(style);
    }
    this.panel=document.createElement('aside');this.panel.id='lt25-door-guide';this.panel.className='interactive-ui';
    this.lastLabel='';
    this.panel.innerHTML='<button type="button" data-door-guide>Tunjukkan pintu [N]</button><p hidden role="status" aria-live="polite"></p><button type="button" data-door-more hidden aria-expanded="false">Rincian pintu</button>';
    this.panel.addEventListener('pointerdown',event=>event.stopPropagation());
    this.panel.querySelector('[data-door-guide]')!.addEventListener('click',event=>{event.stopPropagation();this.request();});
    this.panel.querySelector('[data-door-more]')!.addEventListener('click',()=>{
      this.expanded=!this.expanded;
      this.panel!.classList.toggle('lt26-guide-expanded',this.expanded);
      const button=this.panel!.querySelector('[data-door-more]')!;
      button.setAttribute('aria-expanded',String(this.expanded));
      button.textContent=this.expanded?'Ringkas rincian':'Rincian pintu';
    });
    document.body.append(this.panel);
    this.direction=document.createElement('div');this.direction.id='lt25-door-direction';this.direction.hidden=true;this.panel.append(this.direction);
  }

  private render():void {
    this.frame.visible=false;
    if(!this.panel||!this.direction)return;
    const showing=this.active&&this.remaining>0&&!!this.waypoint;
    this.direction.hidden=!showing;
    const message=this.panel.querySelector('p')!;message.hidden=!showing;
    const more=this.panel.querySelector<HTMLButtonElement>('[data-door-more]')!;
    more.hidden=true;
    if(!showing)return;
    const target=this.waypoint!;
    const label=target.label+(/^(Akses terkunci|Prasyarat)/.test(target.label)?' · '+target.detail:'');
    if(label!==this.lastLabel){message.textContent=label;this.lastLabel=label;this.expanded=false;this.panel.classList.remove('lt26-guide-expanded');more.setAttribute('aria-expanded','false');more.textContent='Rincian pintu';}
    more.hidden=label.length<=85;
    const door=ROOM_DOORS.find(value=>'room_door_'+value.id===target.stationId);
    if(door){
      this.frame.position.set(door.position.x,1.35,door.position.z);
      this.frame.scale.set(door.axis==='x'?.28:door.width+.12,2.7,door.axis==='x'?door.width+.12:.28);
      this.frame.visible=true;
    }else if(target.stationId==='register'){
      this.frame.position.set(target.x,1.05,target.z);
      this.frame.scale.set(.8,.42,.65);this.frame.visible=true;
    }
    const position=new THREE.Vector3(target.x,1.35,target.z),delta=position.clone().sub(this.camera.position);
    const local=delta.clone().applyQuaternion(this.camera.quaternion.clone().invert());
    const point=position.project(this.camera);
    const inFront=local.z<0;
    const visible=inFront&&Math.abs(point.x)<.85&&Math.abs(point.y)<.75;
    this.direction.hidden=visible;
    this.direction.textContent=inFront?(local.x>=0?'→ Ke kanan':'← Ke kiri'):(local.x>=0?'↻ Putar ke kanan':'↺ Putar ke kiri');
  }
}
