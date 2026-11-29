import {pieceName,turnReady,type LibraryState} from './library-case';
import {sites,type Site} from './library-layout';
import {line,type Copy} from './library-script';
import {displayText} from './language';

export const word=(key:Copy)=>displayText(line(key));

type Picture='bird'|'window'|'kite';
function glyph(ctx:CanvasRenderingContext2D,key:Picture,x:number,y:number,size:number,ink:string,dotted=false){
  ctx.save();ctx.translate(x,y);ctx.scale(size/40,size/40);
  ctx.strokeStyle=ink;ctx.lineWidth=1.7;if(dotted)ctx.setLineDash([2.7,3.5]);
  ctx.beginPath();
  if(key==='window'){
    ctx.rect(-16,-16,32,31);ctx.moveTo(0,-16);ctx.lineTo(0,15);ctx.moveTo(-16,0);ctx.lineTo(16,0);
  }else if(key==='bird'){
    ctx.moveTo(-18,-1);ctx.lineTo(-5,2);ctx.lineTo(9,-17);ctx.lineTo(9,-5);ctx.lineTo(19,0);ctx.lineTo(9,5);
    ctx.lineTo(2,12);ctx.lineTo(-7,12);ctx.closePath();
  }else{
    ctx.moveTo(0,-20);ctx.lineTo(14,-3);ctx.lineTo(0,11);ctx.lineTo(-14,-3);ctx.closePath();
    ctx.moveTo(0,11);ctx.bezierCurveTo(17,12,-11,24,4,26);ctx.moveTo(-14,-3);ctx.lineTo(14,-3);
  }
  ctx.stroke();ctx.restore();
}
function bus(ctx:CanvasRenderingContext2D,x:number,y:number){
  ctx.strokeStyle='#644d3e';ctx.lineWidth=3;ctx.strokeRect(x-50,y-22,101,51);ctx.strokeRect(x+35,y-18,25,45);
  for(const dx of [-39,-13,13])ctx.strokeRect(x+dx,y-14,20,17);
  ctx.fillStyle='#463a34';for(const dx of [-31,35]){ctx.beginPath();ctx.arc(x+dx,y+29,9,0,Math.PI*2);ctx.fill();}
}
export function paint(ctx:CanvasRenderingContext2D,id:Site,s:LibraryState,explore:boolean){
  const w=ctx.canvas.width,h=ctx.canvas.height;
  ctx.fillStyle='#302f2b';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#c9ae7d';ctx.fillRect(18,12,w-36,h-25);
  ctx.strokeStyle='#725b46';ctx.lineWidth=1.6;ctx.strokeRect(26,19,w-52,h-40);
  ctx.font='bold 15px Georgia, serif';ctx.textAlign='center';ctx.fillStyle='#39352c';
  const caption=(key:Copy,y=h-27)=>{ctx.fillStyle='#3b3229';ctx.fillText(word(key),w/2,y,w-58);};
  if(id==='entry'||id==='van'){
    bus(ctx,w/2,56);caption(id==='entry'?'short':s.matched?'matched':'van');
  }else if(id==='wheel'){
    for(const [i,mark] of ['━','○','△'].entries()){
      const x=122+i*88;ctx.fillStyle=i===s.rack?'#8c5241':'#463e34';ctx.font='bold 25px monospace';ctx.fillText(mark,x,67);
      ctx.fillRect(x-30,85,60,i===s.rack?7:2);
    }
    caption(s.rack===2?'railClear':'wheel');
  }else if(id==='pocket'){
    for(const [i,key] of (['window','bird','kite'] as const).entries()){
      const x=110+i*110,name=pieceName(s.picture[i]);
      ctx.strokeStyle='#9b7a54';ctx.strokeRect(x-46,31,92,90);glyph(ctx,key,x,69,72,'#7c6956',true);
      if(name!=='none')glyph(ctx,name,x,69,54,'#563c61');
      ctx.fillStyle='#3b3229';ctx.fillText(String(i+1)+' · '+word(name),x,112,86);
    }
  }else if(id==='binding'){
    for(let i=0;i<2;i++){
      const x=75+i*162;ctx.fillStyle=i?'#ede0b4':'#b6ad80';ctx.fillRect(x,28,126,84);
      ctx.strokeStyle='#544640';ctx.strokeRect(x,28,126,84);
      if(s.bindings&(1<<i)){
        if(i===0){for(let n=0;n<3;n++){ctx.beginPath();ctx.arc(x+8,43+n*25,2.3,0,Math.PI*2);ctx.fillStyle='#503e39';ctx.fill();}}
        else {ctx.fillStyle='#9c714e';ctx.fillRect(x+6,32,s.flipped?108:13,74);}
      }
      if(i&&s.flipped){ctx.fillStyle='#5b4043';ctx.font='bold 32px serif';ctx.fillText('?',x+65,83);}
    }
    caption(s.flipped?'glueUnder':'binding');
  }else if(id==='tableA'||id==='tableB'||id==='tableC'){
    const i=['tableA','tableB','tableC'].indexOf(id),p=(['window','bird','kite'] as const)[i];
    glyph(ctx,p,w/2,65,80,s.tableImages&(1<<i)?'#3b4c67':'#795c46',!(s.tableImages&(1<<i)));
    caption(turnReady(s,explore)&&s.turnSite===id?'pauseCue':id);
  }else if(id==='bench'){
    if(s.reply)glyph(ctx,pieceName(s.reply) as Picture,w/2,67,76,'#544969');
    caption(s.tucked?'replyTucked':s.reply?'replyDrawn':'personalReady');
  }else{
    if(!s.open&&id!=='choice'){
      ctx.fillStyle='#3f5145';ctx.fillRect(83,31,274,79);ctx.strokeStyle='#e2c18c';ctx.strokeRect(91,41,256,58);
      ctx.fillStyle='#eddab0';ctx.fillText(word('shutCue'),w/2,75);
      if(s.markerPage===s.page){ctx.fillStyle='#9a493e';ctx.fillRect(312,89,14,33);}
      return;
    }
    for(let i=1;i<=3;i++){
      const y=34+i*24;
      ctx.fillStyle=s.row===i?'#eadbaa':'#b99e72';ctx.fillRect(81,y-11,266,18);
      ctx.fillStyle='#46372e';ctx.textAlign='left';ctx.fillText(word((['line1','line2','line3'] as const)[i-1]),94,y+2,133);
      ctx.fillRect(242,y-1,73-i*6,1.8);
      if(id==='question'&&i===2)ctx.fillRect(242,y+3,61,1.6);
      if(s.markerPage===s.page&&s.markerRow===i){ctx.fillStyle='#9a493e';ctx.fillRect(322,y-8,20,13);}
    }
    ctx.textAlign='center';caption(s.turnSite===id&&turnReady(s,explore)?'pauseCue':id==='question'?'ratnaCue':id);
  }
}
