import {displayText} from './language';
import {flowCue, hook, mayaReady, steamClear, type IceState} from './ice-case';
import {line, type Copy} from './ice-script';
import type {Site} from './ice-layout';

export const word=(key:Copy)=>displayText(line(key));

export function paint(ctx:CanvasRenderingContext2D,id:Site,s:IceState,explore:boolean) {
  const {width:w,height:h}=ctx.canvas;
  const back=ctx.createLinearGradient(0,0,w,h);back.addColorStop(0,'#244656');back.addColorStop(1,'#121e29');
  ctx.fillStyle=back;ctx.fillRect(0,0,w,h);ctx.strokeStyle='#3b5d69';ctx.lineWidth=1;
  for(let i=0;i<w;i+=22){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.stroke();}
  for(let i=0;i<h;i+=22){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke();}
  ctx.textAlign='center';ctx.font='bold 17px monospace';
  function text(key:Copy,x:number,y:number,color='#d9f5f4'){ctx.fillStyle=color;ctx.fillText(word(key),x,y,w-18);}
  function rect(x:number,y:number,width:number,height:number,fill:string){ctx.fillStyle=fill;ctx.fillRect(x,y,width,height);}
  function print(x:number,y:number,side=1){ctx.save();ctx.translate(x,y);ctx.scale(side,1);ctx.rotate(-.12);ctx.fillStyle='#dff9f080';ctx.beginPath();ctx.ellipse(0,12,16,21,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<4;i++)rect(-15+i*8,-35+Math.abs(i-1)*4,6,35,'#dff9f099');ctx.rotate(-.6);rect(-25,-6,9,22,'#dff9f099');ctx.restore();}
  function stamp(x:number,y:number){ctx.strokeStyle='#ecd1a0';ctx.lineWidth=3;ctx.strokeRect(x-23,y-22,46,44);ctx.lineWidth=1;ctx.strokeRect(x-19,y-18,38,36);
    ctx.fillStyle='#ecd1a0';ctx.fillText('06',x,y+6);rect(x+17,y-5,9,8,'#365467');}
  if(id==='entry'||id==='intakeDesk'){
    rect(w*.25,30,w*.5,h*.55,'#708e98');print(w*.5,67);text('slip',w/2,h-16,'#ffe4ad');
  }else if(id==='returns'||id==='inspection'){
    rect(w*.18,26,w*.64,93,'#245064');
    if(s.returns===1&&s.returnTime>=.44||s.rejectedSix>0){print(w*.38,65);print(w*.63,67,-1);}
    if(s.returns===3||s.stamped)stamp(w/2,74);text(id==='inspection'?'log':'flowLabel',w/2,h-16);
  }else if(id==='glass'||id==='block'){
    rect(w*.18,22,w*.64,97,'#41687b');
    if(id==='glass'){
      if(s.clipped){print(w*.43,64);stamp(s.aligned?w*.51:w*.68,69);}
      if(s.aligned){rect(w*.25,68,w*.5,1,'#f2c87f');rect(w*.5,27,1,95,'#f2c87f');}
      text(s.aligned?'handAngle':'h9',w/2,h-16);
    }else{
      if(s.angle===1&&s.stamp>.38)print(w*.5,70);
      if(s.angle===0)stamp(w*.5,70);
      text(flowCue(s),w/2,h-16);
    }
  }else if(id==='louvers'||id==='steamProof'){
    stamp(w/2,68);
    for(let i=0;i<2;i++)if(!(s.louvers&(1<<i))||!steamClear(s)){rect(w*.18+i*w*.32,22,w*.32,96,'#b5ccd5b8');}
    ctx.strokeStyle='#ffe1ae';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w/2,12);ctx.lineTo(w/2+Math.cos(s.steamTime*Math.PI/3)*31,52);ctx.stroke();
    text(steamClear(s)?'steamClear':'steamClosed',w/2,h-16);
  }else if(id==='latch'||id==='report'||id==='handoff'){
    rect(w*.29,22,w*.42,95,'#486676');rect(w*.5-2,22,4,95,s.step>=11?'#ffe2a8':'#263e4c');rect(w*.5+21,59,28,5,'#d6af80');
    if(mayaReady(s,explore)||s.posted||s.given)print(w*.5-34,69);
    if(s.posted)stamp(w*.5+56,68);
    if(s.step===12&&s.choice==='witness'){
      ctx.fillStyle='#f2d8a3';ctx.font='italic bold 18px serif';ctx.fillText('Maya',w*.55,110);ctx.font='bold 17px monospace';
    }
    text(s.step>=11?'ajar':mayaReady(s,explore)?'readyMaya':'waitingMaya',w/2,h-16);
  }else{
    const ice='#a8e4eb',left=s.flow==='left',right=s.flow==='right';
    rect(w*.23,69,w*.54,7,'#688c9e');
    for(let i=0;i<8;i++){
      const x=w*.24+i*w*.07;
      if(id==='branch'&&s.study===2&&i===4)continue;
      if(i<4&&left||i>=4&&right||id==='branch'&&s.study>0)rect(x,59,7,22,ice);
    }
    ctx.strokeStyle='#ffdf9c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w*.5,95);ctx.lineTo(w*(left?.36:right?.64:.5),45);ctx.stroke();
    if(id==='moldDesk'){rect(w*.21,36,12,38*s.handle,ice);rect(w*.76,36,12,38*s.stamp,ice);}
    const hock=id==='branch'?hook(s,'valve84'):null;
    if(hock){ctx.strokeStyle='#f3cca1';ctx.lineWidth=4;ctx.beginPath();ctx.arc(w*.46+hock.x*25,48,11,.18,2.6);ctx.stroke();}
    text(id==='branch'&&s.study===2?'stopped':flowCue(s),w/2,h-16);
  }
}
