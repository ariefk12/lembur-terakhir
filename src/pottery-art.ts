import {displayText} from './language';
import {line,type Copy} from './pottery-script';
import {tiltCue,type PotteryState} from './pottery-case';
import type {Site} from './pottery-layout';
export const word=(key:Copy)=>displayText(line(key));

export function paint(ctx:CanvasRenderingContext2D,id:Site,s:PotteryState){
  const w=ctx.canvas.width,h=ctx.canvas.height,ink='#372c28',paper='#e5d2ad';
  ctx.fillStyle='#46362f';ctx.fillRect(0,0,w,h);ctx.fillStyle=paper;ctx.fillRect(8,8,w-16,h-16);
  ctx.lineWidth=3;ctx.strokeStyle=ink;
  function stroke(points:number[][],color=ink){
    ctx.strokeStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  }
  function print(x:number,y:number){for(let i=0;i<3;i++){ctx.beginPath();ctx.strokeStyle=ink;ctx.ellipse(x+i*8,y-i*2,2.4,9,.55,0,2*Math.PI);ctx.stroke();}}
  let caption:Copy|null=null;
  if(id==='cart'||id==='jointA'||id==='jointB'){
    stroke([[100,76],[340,76]]);for(const x of [145,220,295])stroke([[x,70],[x,84]]);
    for(const x of [175,253]){ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,87,10,0,2*Math.PI);ctx.fill();}
    ctx.fillStyle='#976246';ctx.fillRect(195+s.load*31,40,41,32);caption=s.atMark?'shoulder':s.load===0?'straight':s.load<0?'leftLean':'rightLean';
  }else if(['lamp','bench','mark','display','waterTable'].includes(id)){
    ctx.fillStyle='#aa7152';ctx.beginPath();ctx.moveTo(185,29);ctx.lineTo(244,29);ctx.bezierCurveTo(228,54,287,63,255,91);ctx.quadraticCurveTo(213,113,174,91);ctx.bezierCurveTo(145,66,201,52,185,29);ctx.fill();
    ctx.beginPath();ctx.strokeStyle=ink;ctx.ellipse(251,57,17,23,.54,0,Math.PI*2);ctx.stroke();
    stroke([[177,76],[192,67],[211,72],[226,66],[247,74]],'#e4cc99');
    if(s.angle!==2||s.step>=7)print(207,72);
    if(id==='bench'){
      stroke([[105,42],[139,50],[116,76],[105,42]],s.parts[0]===1?'#30715a':ink);
      stroke([[294,66],[315,49],[341,55],[320,80],[294,66]],s.parts[1]===2?'#30715a':ink);
      caption=s.tested?'fitOK':'dryFit';
    }else if(id==='lamp')caption=s.angle===2?'lookRim':'lookHandle';
  }else if(id==='wheel'||id==='safeMat'){
    ctx.beginPath();ctx.ellipse(220,73,77,25,0,0,Math.PI*2);ctx.stroke();const a=s.wheelTime*3;
    stroke([[220,73],[220+72*Math.cos(a),73+22*Math.sin(a)]]);stroke([[280,85],[301,96]]);
    caption=s.observed?'shoulder':'watch';
  }else if(['entry','rack','saucer','tag','weight'].includes(id)){
    ctx.beginPath();ctx.ellipse(217,68,75,31,-.08,0,Math.PI*2);ctx.stroke();print(201,65);
    caption=id==='tag'?'dateClue':id==='weight'?'weightClue':null;
  }else{
    ctx.save();ctx.translate(220,69);ctx.rotate(s.tilt*.20);stroke([[-107,-11],[-94,10],[94,10],[107,-11]]);
    ctx.fillStyle='#995a43';ctx.fillRect(s.tilt*77-14,-14,28,22);ctx.restore();
    stroke([[220,87],[220,96]]);caption=tiltCue(s);
  }
  if(caption){ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='600 17px system-ui,sans-serif';ctx.fillText(word(caption),w/2,h-20,w-35);}
}
