import {buildSignal} from './signal-world';
import {signalStationFor} from './signal-case';
import * as THREE from 'three';
import type {HotelState} from './hotel-case';
import type {Interactable} from './types';
import {boatZ,berth,dockAvailable,dockStations,dockHeight,type DockAction,type DockCommand} from './dock-case';
export type DockTools={
 scene:THREE.Scene;colliders:THREE.Box3[];interactables:Interactable[];
 box:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid?:boolean,parent?:THREE.Object3D)=>THREE.Mesh;
 label:(lines:string[],x:number,y:number,z:number,w?:number,h?:number,yaw?:number)=>unknown;
 plaque:DockTools['label'];
 action:(cmd:DockCommand)=>void;
};
export function buildDock({scene,colliders,interactables,box,label,plaque,action}:DockTools){
 const root=new THREE.Group();scene.add(root);
 const wood=0x856b4e,wet=0x514e44,brass=0xc1a167,iron=0x384d50,cream=0xf1dfad;
 const slab=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>box(c,x,y,z,w,h,d,solid,root);
 function gate(x:number,y:number,z:number,w:number,acrossX:boolean){
   const sizes=acrossX?[.15,2.3,w]:[w,2.3,.15];
   const m=slab(iron,x,y+1.15,z,sizes[0],sizes[1],sizes[2]);const bounds=new THREE.Box3().setFromObject(m),block=bounds.clone();colliders.push(block);
   return(open:boolean)=>{m.visible=!open;if(open)block.makeEmpty();else block.copy(bounds);};
 }
 const signalSync=buildSignal(root,{box,label:plaque});
 const sideGate=gate(368.18,0,620.65,1.83,true);
 const stairGate=gate(359,-2.4,626,3.94,false),returnGate=gate(364.5,-2.4,643,3.43,true),latch=gate(366.8,0,624,3.55,false);
 for(let i=0;i<14;i++){const z=625.75-i*.5;slab(i%2?0x818780:0x6d736c,359,(dockHeight({x:359,z})??0)-.12,z,4,.24,.5);}
 for(const x of [357.1,360.9]){
   slab(iron,x,-.18,622.5,.065,.065,7.39).rotation.x=.33;
   for(const z of [619.4,622.5,625.6])slab(iron,x,(dockHeight({x,z})??0)+.5,z,.08,1,.08);
 }
 label(['TANGGA DERMAGA','Pos tambat barat'],359,.4,626.08,2.9,.6);
 slab(0x264e54,359,-.78,605,24,.15,16);
 // Flood wall and lamp reflections outline the far bank when the flashlight is off.
 slab(0x526361,359,.05,597,24,1.75,.38);
 for(const x of [350,357,364,370]){
   slab(iron,x,1.72,597,.12,3.44,.14);slab(iron,x,3.4,597.3,.12,.11,.7);
   const lamp=slab(cream,x,3.29,597.58,.42,.19,.36);lamp.material=new THREE.MeshBasicMaterial({color:0xffda9d});
   for(let i=0;i<5;i++)slab(0xa99f75,x+.12*Math.sin(i),-.689,598+i*.58,.62-i*.07,.012,.052);
 }
 for(const [x,h,w] of [[349,4,4.2],[355.2,3.1,5],[365,4.5,6]]){
   slab(0x314444,x,h/2,595.2,w,h,2.8);slab(0x253739,x,h+.08,595.2,w+.3,.16,3.2);
   for(const side of [-1,1])slab(0xb5a475,x+side*w*.24,h*.69,596.62,.42,.49,.05);
 }
 for(let i=0;i<27;i++){const x=349.2+(i*13%24)*.85,z=598+(i*7%15)*.89;slab(0x749495,x,-.696,z,.7+(i%4)*.21,.015,.035);}
 for(const [a,b,z1,z2] of [[349,361,611,619],[363.7,369,611,624]]){
   for(let z=z1;z<z2;z+=.5)slab(z%1?wood:wet,(a+b)/2,-.1,z+.25,b-a,.2,.48);
   for(const x of [a+.2,b-.2])for(const z of [z1+.2,z2-.2])slab(wet,x,-.58,z,.25,1.6,.26);
 }
 for(let z=624.25;z<644.7;z+=.5)slab(0x767a70,366.8,(dockHeight({x:366.8,z})??0)-.12,z,3.6,.24,.5);
 slab(0x717a70,365.25,-2.53,643,1.5,.26,3.3);
 slab(0x324442,366.35,3.05,619.9,5.5,.26,6.5);
 for(const x of [363.95,368.13])for(const z of [617,622.8])slab(wood,x,1.5,z,.16,3,.16,true);
 slab(0x50675d,368.18,1.48,618.56,.12,2.96,2.34,true);
 slab(0x50675d,368.18,1.48,622.2,.12,2.96,1.29,true);
 label(['RUMAH JAGA','Catatan dermaga'],366.4,2.57,616.89,3,.55,Math.PI);
 label(['POS BARAT','Perahu inspeksi P-03'],352,2,611.65,2.9,.57);
 for(const x of [357,366]){slab(wet,x,.36,611.12,.26,1.2,.3);slab(brass,x,.76,611.12,.36,.12,.4);slab(0xfff2c5,x,.78,610.9,.075,.28,.045);}
 slab(brass,361.5,.57,608.95,11,.046,.046);
 for(const x of [356,367])slab(wood,x,.1,608.95,.16,1.6,.16);
 // The tapered hull, bench and rubber strips share the moving boat transform.
 const boat=new THREE.Group();root.add(boat);boat.position.set(357,0,boatZ);
 const plank=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,boat);
 const outline=new THREE.Shape();outline.moveTo(-2.55,0);outline.lineTo(-1.5,-.77);outline.lineTo(1.6,-.77);outline.lineTo(2.18,-.45);outline.lineTo(2.18,.45);outline.lineTo(1.6,.77);outline.lineTo(-1.5,.77);outline.closePath();
 const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.42,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0x566e64}));shell.rotation.x=-Math.PI/2;shell.position.y=-.46;boat.add(shell);
 for(const side of [-1,1]){plank(wood,.05,.14,side*.74,3.15,.32,.10);plank(wood,-1.96,.14,side*.37,1.37,.32,.10).rotation.y=side*-.63;}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.028,6,16),new THREE.MeshStandardMaterial({color:brass}));ring.position.set(0,.61,.72);boat.add(ring);
 plank(0xfff2c5,0,.76,.72,.073,.13,.061);
 plank(wood,.56,.2,0,.35,.12,1.52);plank(brass,-.68,.32,-.58,.33,.09,.22);
 for(const z of [.31,.51]){plank(iron,-1.96,.22,z,.41,.07,.08);if(z===.31)plank(iron,-1.65,.22,z,.16,.07,.08);}
 slab(cream,367.4,.86,612.8,.83,.95,.15,true);
 for(const [x,h,length]of [[367.16,.85,.68],[367.57,.72,.42],[367.57,1.17,.12]])slab(wet,x,h,612.7,.045,length,.04);
 for(const [x,z]of [[365,618.2],[367.6,618.2],[365,621.3]]){slab(wood,x,.49,z,.95,.98,.58,true);slab(cream,x,1.005,z,.64,.032,.42);}
 label(['BANTALAN TIMUR'],367.35,1.76,612.85,1.86,.39,Math.PI);
 // A second board outside the deck edge lifts as wet palms cross its underside.
 const haunted=new THREE.Group();haunted.position.set(367.35,0,610.79);root.add(haunted);
 const board=box(wood,0,-.075,-.24,2.1,.15,.43,false,haunted);
 const palms=Array.from({length:4},(_,i)=>{const g=new THREE.Group();g.position.set(-.75+i*.35,.029,-.24);haunted.add(g);box(0x617b74,0,0,0,.15,.018,.17,false,g);for(let j=0;j<4;j++)box(0x617b74,-.056+j*.04,0,-.115,.022,.021,.08,false,g);return g;});
 const keeper=new THREE.Group();keeper.position.set(368.32,-.62,610.18);keeper.rotation.y=-1.78;root.add(keeper);
 const part=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>box(c,x,y,z,w,h,d,false,keeper);
 part(0x53665c,0,-.12,0,.58,.56,.31);part(0xb2b6a0,0,.28,0,.36,.42,.25);part(iron,0,.51,0,.5,.075,.32);part(0x89927e,0,.24,.15,.076,.12,.075);
 for(const x of [-.10,.10]){part(0x242d29,x,.33,-.134,.065,.043,.025);part(0x242d29,x,.34,.136,.082,.059,.03);}
 part(0x485045,0,.19,-.134,.13,.023,.02);part(0x485045,0,.19,.134,.13,.023,.02);
 for(const side of [-1,1])part(0xa5afa0,side*.34,.03,-.03,.15,.46,.13).rotation.z=side*-.42;
 const targets=Object.entries(dockStations).map(([key,p])=>{const id=key as keyof typeof dockStations;
   const t:Interactable={id:'dock_'+id,label:p.title,shortLabel:p.title,hint:'E / Interaksi',position:new THREE.Vector3(p.x,(dockHeight(p)??0)+1,p.z),radius:1.95,enabled:false,onInteract:()=>action({kind:'dock',action:id})};interactables.push(t);return {id,t};});
 const panel=document.createElement('div');panel.id='lt62-boat';panel.className='interactive-ui';panel.hidden=true;panel.setAttribute('aria-label','Tali pemandu perahu');
 const style=document.createElement('style');style.textContent='#lt62-boat:not([hidden]){display:flex;position:fixed;z-index:49;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 94px);gap:3px;align-items:center;background:#172d2bea;padding:4px;border-radius:5px;max-width:97vw}#lt62-boat button{min-height:44px;min-width:44px;font:600 12px monospace;color:#fff1ca;background:#344d46;border:1px solid #a19470;border-radius:3px}';style.textContent+='@media(pointer:fine){#lt62-boat button::after{content:attr(data-key);display:block;font-size:10px;color:#cfbc94}}';document.head.append(style);
 panel.innerHTML='<button data-sail="west" data-key="←" aria-keyshortcuts="ArrowLeft" aria-label="Tarik ke barat">◀ Barat</button><button data-sail="stop" data-key="Spasi" aria-keyshortcuts="Space">Stop</button><button data-sail="east" data-key="→" aria-keyshortcuts="ArrowRight" aria-label="Tarik ke timur">Timur ▶</button><button data-sail="tie" data-key="T" aria-keyshortcuts="T">Tambatkan</button>';
 panel.addEventListener('pointerdown',e=>e.stopPropagation());
 panel.addEventListener('click',e=>{const op=(e.target as HTMLElement).closest<HTMLElement>('[data-sail]')?.dataset.sail;if(op){e.stopPropagation();action({kind:'dock',action:op as DockAction});}});document.body.append(panel);
 const keys:Record<string,DockAction>={ArrowLeft:'west',ArrowRight:'east',Space:'stop',KeyT:'tie',KeyE:'land'};
 document.addEventListener('keydown',e=>{if(panel.hidden||!keys[e.code]||e.target instanceof HTMLButtonElement&&e.code==='Space')return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)action({kind:'dock',action:keys[e.code]});},true);
 const moor=panel.querySelector<HTMLButtonElement>('[data-sail=tie]')!;
 const cue=document.createElement('span');cue.className='lt62-notch';cue.setAttribute('aria-hidden','true');panel.prepend(cue);
 style.textContent+='#lt62-boat .lt62-notch{width:20px;height:14px;border-top:2px solid #ffdf9e;position:relative}#lt62-boat .lt62-notch:after,#lt62-boat .lt62-notch:before{content:"";position:absolute;width:3px;height:6px;background:#fff1c7;left:50%;top:0}#lt62-boat .lt62-notch:after{top:7px;left:var(--ring)}#lt62-boat button:disabled{opacity:.55}';

 return {apparition:keeper,signalApparition:signalSync.apparition,sync(s:HotelState|null,near:boolean,playing:boolean){
   const v=s?.dock;root.visible=near;stairGate(!!v?.entered);returnGate(!!v?.shortcut);latch(!!v?.shortcut);sideGate(!!v?.signal.entered);
   panel.hidden=!(near&&playing&&v?.aboard);if(!panel.hidden&&v){const aligned=berth(v.x)!==null,op=v.tied?'land':'tie',key=v.tied?'E':'T';
     if(moor.dataset.sail!==op||moor.disabled===aligned||!moor.title){
       moor.dataset.sail=op;moor.dataset.key=key;moor.setAttribute('aria-keyshortcuts',key);
       moor.textContent=v.tied?'Turun':aligned?'Tambatkan':'Sejajarkan';
       moor.disabled=!v.tied&&!aligned;moor.title=v.tied?'Turun ke titian':aligned?'Takik sejajar':'Tarik tali sampai dua takik sejajar';
     }
     const offset=aligned?0:v.x<361.5?Math.min(8,(v.x-357)*4):Math.max(-8,(v.x-366)*4);
     cue.style.setProperty('--ring','calc(50% + '+offset.toFixed(1)+'px)');}
   for(const {id,t} of targets){t.enabled=!!s&&near&&dockAvailable(s)&&!v?.aboard&&(id==='gate'?!v?.entered:!!v?.entered)&&(id!=='shortcut'||!v?.shortcut);
     if(signalStationFor(id)&&v)t.enabled&&=id==='signalGate'?v.reported&&!v.signal.entered:v.signal.entered;
     if(id==='board'&&v)t.position.x=v.x;if(id==='hull'&&v)t.enabled&&=v.x===357;}
   if(!v||!near)return;
   signalSync(v.signal);boat.position.x=v.x;const clock=v.apparition;
   boat.rotation.z=clock>=0&&clock<.85?Math.sin(clock*15)*.035*(1-clock/.85):0;
   board.rotation.x=clock<1?0:-.33*Math.min(1,(clock-1)*2);board.position.y=clock<1?-.075:0;
   palms.forEach((m,i)=>{m.visible=clock>1.25+i*.34;m.position.y=.082;});
   keeper.visible=clock>=2.3;keeper.position.y=-.62+.37*Math.max(0,Math.min(1,clock-2.3));
 }};
}
