import {clips,lightAt,labelVisible,moment,SHIPMENT_BOX,type Channel,type RecordingState,type RecordingStep} from './recording-case';
import {text} from './language';

export const recordingChannels:readonly Channel[]=['A','B'];
export const recordingStep=(channel:Channel,back=false):RecordingStep=>back?`back${channel}`:`next${channel}`;
const frameOf=(r:RecordingState,channel:Channel)=>channel==='A'?r.a:r.b;
export function clipAtEnd(r:RecordingState,channel:Channel){
  return frameOf(r,channel)===clips[channel].last;
}

function cameraTime(channel:Channel,frame:number){
  const n=frame+(channel==='B'?8:0), whole=String(Math.floor(n/4)).padStart(2,'0');
  return '10.08.'+whole+','+String((n%4)*25).padStart(2,'0');
}

function playbackControls(r: RecordingState, channel: Channel, playing: Channel | null): string {
  const isPlaying = playing === channel;
  const action = isPlaying ? text('Jeda', 'Pause') : text('Putar', 'Play');
  const cameras = r.synced ? text('Kamera A dan B', 'Cameras A and B') : text(`Kamera ${channel}`, `Camera ${channel}`);
  const back = text(`Mundurkan ${cameras}`, `Step ${cameras} back one frame`);
  const forward = text(`Majukan ${cameras}`, `Step ${cameras} forward one frame`);
  return `<div class="rec52-player" translate="no">
    <button type="button" data-recording="${recordingStep(channel, true)}" aria-label="${back}">◀</button>
    <button type="button" data-recording-play="${channel}" aria-label="${action} ${cameras}"${clipAtEnd(r, channel) && !isPlaying ? ' disabled' : ''}>${action}</button>
    <button type="button" data-recording="${recordingStep(channel)}" aria-label="${forward}">▶</button>
  </div>`;
}

export function recordingPanel(r:RecordingState,atDeck:boolean,playing:Channel|null){
  const content='<div class="rec52-clips">'+recordingChannels.map(channel=>{
    const frame=frameOf(r,channel);
    const visible=labelVisible(channel,frame);
    return '<section class="rec52-clip" data-channel="'+channel+'"><h3>Kamera '+channel+' · '+clips[channel].name+'</h3>'+
      '<canvas data-recording-clip="'+channel+'" width="380" height="170" aria-hidden="true"></canvas>'+
      '<p class="rec52-time">Jam '+cameraTime(channel,frame)+' · Bingkai '+String(frame+1).padStart(2,'0')+'</p>'+
      '<p class="rec52-marker">'+(lightAt(channel,frame)?'● Lampu pintu menyala':'○ Lampu pintu padam')+'</p>'+
      (visible?'<p class="rec52-code">Label kotak · <b>'+SHIPMENT_BOX+'</b></p>':'')+
      (atDeck&&(!r.synced||channel==='A')?playbackControls(r,channel,playing):'')+'</section>';
  }).join('')+'</div>'+
  (r.synced?'<p>Waktu sejajar · kedua rekaman bergerak bersama</p>':'<p>Jeda pada saat lampu pintu menyala di kedua kamera.</p>');
  let buttons='';
  if(atDeck&&!r.synced)buttons='<button type="button" data-recording="sync">Sejajarkan waktu</button>';
  if(atDeck&&r.synced&&!r.label&&labelVisible('B',r.b))buttons='<button type="button" data-recording="label">Catat label kotak</button>';
  return {content,buttons};
}

export function drawRecordingClips(modal:HTMLElement,r:RecordingState) {
  for(const channel of recordingChannels){
    const canvas=modal.querySelector<HTMLCanvasElement>('[data-recording-clip="'+channel+'"]');
    const c=canvas?.getContext('2d');if(!c)continue;
    const frame=frameOf(r,channel),current=moment(channel,frame),atDoor=channel==='A';
    c.fillStyle='#152726';c.fillRect(0,0,380,170);
    c.fillStyle='#273e37';c.fillRect(0,14,380,99);
    c.fillStyle='#49574b';c.fillRect(0,113,380,57);
    c.strokeStyle='#628273';c.lineWidth=1;
    for(let x=-20;x<430;x+=52){c.beginPath();c.moveTo(x,113);c.lineTo(x*1.22-38,170);c.stroke();}
    c.strokeRect(16,17,348,137);
    c.fillStyle='#142a2b';c.fillRect(atDoor?48:231,37,atDoor?80:101,78);
    c.fillStyle='#688779';c.fillRect(atDoor?47:231,35,atDoor?82:101,6);
    c.fillStyle='#aabaaa';c.font='bold 14px monospace';
    c.fillText(atDoor?'S-4':'PINTU S-4',atDoor?62:238,29);
    const lx=atDoor?142:220;
    c.fillStyle=lightAt(channel,frame)?'#ffe28d':'#526053';c.fillRect(lx,48,13,13);
    if(lightAt(channel,frame)){c.strokeStyle='#fff4bd';c.strokeRect(lx-5,43,23,23);}
    if(!atDoor){c.fillStyle='#6a6350';c.fillRect(88,119,163,20);c.fillRect(97,139,10,20);c.fillRect(232,139,10,20);}
    const present=atDoor?current>=0&&current<8:current>=4;
    if(present){
      const shift=atDoor?93+current*22:320-Math.min(current-4,7)*25;
      c.fillStyle='#bac3a8';c.fillRect(shift-6,69,18,16);
      c.fillStyle='#30383d';c.fillRect(shift-13,85,28,50);
      c.fillStyle='#a88f60';c.fillRect(shift+6,103,atDoor?38:53,26);
      c.strokeStyle='#d2b78b';c.strokeRect(shift+6,103,atDoor?38:53,26);
      if(labelVisible(channel,frame)){
        c.fillStyle='#f4e5b9';c.fillRect(shift+7,107,48,19);c.fillStyle='#253631';
        c.font='bold 16px monospace';c.fillText(SHIPMENT_BOX,shift+10,122);
      }
    }
  }
}
