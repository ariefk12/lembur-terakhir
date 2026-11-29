import {displayText} from './language';
import {headingFor,isDirection,latchCue,type SignState} from './sign-case';
import {line,type Copy} from './sign-script';
import type {Site} from './sign-layout';

export const word=(key:Copy)=>displayText(line(key));
const ink='#364746',cream='#e5ce9e';

export function arrow(ctx:CanvasRenderingContext2D,x:number,y:number,sign:number,scale=1,color=ink){
  ctx.save();ctx.translate(x,y);ctx.scale((sign===1?-1:1)*scale,scale);
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();
  if(sign===0){ctx.moveTo(-17,0);ctx.lineTo(17,0);}
  else{ctx.moveTo(-24,0);ctx.lineTo(21,0);ctx.lineTo(9,-12);ctx.moveTo(21,0);ctx.lineTo(9,12);}
  ctx.stroke();ctx.restore();
}

export function paint(ctx:CanvasRenderingContext2D,id:Site,s:SignState,explore:boolean,draft=-1){
  const {width:w,height:h}=ctx.canvas;
  ctx.fillStyle='#253334';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#c0a575';ctx.fillRect(12,10,w-24,h-20);
  ctx.strokeStyle='#645a48';ctx.lineWidth=2;ctx.strokeRect(18,16,w-36,h-32);
  ctx.font='600 17px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const label=(key:Copy,x:number,y:number,limit=w-50)=>{ctx.fillStyle=ink;ctx.fillText(word(key),x,y,limit);};
  const rect=(x:number,y:number,a:number,b:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,a,b);};
  if(isDirection(id)){
    const published=headingFor(s,id),candidate=draft>=0?draft:published;
    ctx.strokeStyle='#615b4e';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(113,86);ctx.lineTo(210,86);ctx.lineTo(325,47);
    ctx.moveTo(210,86);ctx.lineTo(323,104);ctx.stroke();
    rect(189,54,34,66,'#756954');
    rect(175,47,62,31,cream);arrow(ctx,206,62,candidate,.78);
    const a=ctx.canvas.width*.25;
    if(id==='trial'){
      const x=a+(s.trialX+19.55)*22;
      ctx.fillStyle='#864f42';ctx.beginPath();ctx.arc(x,92,5,0,Math.PI*2);ctx.fill();
    }
    if(draft>=0){arrow(ctx,candidate===1?326:116,42,candidate,.64,'#74502f');label('preview',w/2,h-22);}
    else label('mounted',w/2,h-22);
  }else if(id==='loan'||id==='entry'){
    ctx.fillStyle='#e9d2a2';ctx.beginPath();ctx.moveTo(89,28);ctx.lineTo(343,28);ctx.lineTo(343,59);
    for(let i=0;i<3;i++){ctx.lineTo(334,i*9+61);ctx.lineTo(343,i*9+65);}
    ctx.lineTo(343,107);ctx.lineTo(89,107);ctx.closePath();ctx.fill();
    arrow(ctx,w/2,67,2,1.46);rect(111,85,63,2,'#766346');rect(111,91,88,2,'#766346');
    label(id==='entry'?'short':'loan',w/2,h-20);
  }else if(id==='diagram'){
    const cols=[105,208,303];
    for(const x of cols)rect(x-33,44,66,56,'#e1ca9c');
    for(const x of cols.slice(0,2))rect(x+36,67,31,4,'#746c52');
    arrow(ctx,s.mapSet?303:105,66,2,.73);label(s.route==='gallery'?'trainLatch':'diagram',w/2,h-22);
  }else if(id==='latchA'||id==='latchB'||id==='bolts'){
    const i=id==='latchB'?1:0,t=s.swingTime[i],cue=latchCue(s,i,explore);
    ctx.save();ctx.translate(w/2,32);ctx.rotate(cue==='ready'||cue==='locked'?0:cue==='lean'?.22:.36*Math.sin((t-1.2)*2.45));
    rect(-5,0,10,32,'#595650');rect(-86,34,172,39,cream);
    for(let j=0;j<3;j++){ctx.fillStyle='#514e44';ctx.beginPath();ctx.arc(-49+j*49,52,j===1?5:4,0,Math.PI*2);ctx.fill();}
    ctx.restore();label(id==='bolts'?'copyBolts':cue,w/2,h-23);
  }else if(id==='bench'){
    const plan=[3,1,2];
    for(let i=0;i<3;i++){
      const x=95+i*91,part=s.parts[i];
      ctx.strokeStyle='#847358';ctx.strokeRect(x,33,84,70);
      for(let j=0;j<plan[i];j++)rect(x+9+j*11,40,7,3,'#7e6a51');
      if(part){
        rect(x+7,52,70,35,part===plan[i]?'#ead4a9':'#aa8567');
        for(let j=0;j<part;j++)rect(x+18+j*11,70,8,3,ink);
      }
    }
    label(s.assembled?'goodLetters':'checkLetters',w/2,h-22);
  }else if(id==='viewDesk'||id==='hinge'){
    if(id==='hinge'&&s.turned){
      rect(88,32,266,66,cream);ctx.font='italic bold 19px Georgia,serif';ctx.fillStyle=ink;ctx.fillText('LINA  ·  M-17',w/2,65);
      label('linaWriting',w/2,h-22);
    }else{
      rect(80,43,116,39,cream);rect(245,43,116,39,cream);
      arrow(ctx,138,63,2,.8);arrow(ctx,302,63,1,.8);
      label('fromShop',139,104,134);label('fromPath',300,104,134);
    }
  }else{
    arrow(ctx,w/2,65,s.choice==='lina'?1:2,1.1);
    label(id==='name'?s.nameFit?'paintWait':'name':id==='plate'?'copyPlate':id,w/2,h-23);
  }
}
