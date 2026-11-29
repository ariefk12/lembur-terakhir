import type {HotelEffect} from './hotel-case';

export const signalAreas = {
  gangway: {minX:368.18,maxX:369.94,minZ:603.2,maxZ:621.7},
  crosswalk: {minX:351.1,maxX:369.94,minZ:603.2,maxZ:605.5},
  westDeck: {minX:351.1,maxX:354,minZ:598.8,maxZ:603.3},
  lampDeck: {minX:357.8,maxX:360.6,minZ:598.8,maxZ:603.3},
  eastDeck: {minX:364.3,maxX:367.2,minZ:598.8,maxZ:603.3},
};
export const signalStations = {
  signalGate: {x:368.18,z:620.65,title:'Buka pintu samping Pos Sinyal'},
  signalLamp: {x:359.2,z:599.94,title:'Atur kap lentera'},
  signalWest: {x:352.55,z:600,title:'Amati dari pelataran barat'},
  signalEast: {x:365.75,z:600,title:'Amati dari pelataran timur'},
  signalBook: {x:365.4,z:605.14,title:'Periksa buku lapangan Pos Sinyal'},
};
export type SignalStation = keyof typeof signalStations;
const controls = {
  turnCap:'signalLamp', shutter:'signalLamp', readPrint:'signalBook',
  answerWest:'signalBook', answerEast:'signalBook',
} as const;
export type SignalAction = SignalStation | keyof typeof controls;
export const signalStationFor = (op:string):SignalStation|undefined =>
  Object.prototype.hasOwnProperty.call(signalStations,op) ? op as SignalStation : Object.prototype.hasOwnProperty.call(controls,op) ? controls[op as keyof typeof controls] : undefined;

export type SignalSide = 'west'|'east';
export type SignalNotch = 'triangle'|'square';
export type Observation = `${SignalNotch}-${SignalSide}`;
export const sideName = {west:'Barat',east:'Timur'};
export const notchName = {triangle:'△ Segitiga',square:'□ Persegi'};
export const newSignal = () => ({
  entered:false, notch:'square' as SignalNotch, open:false, observations:[] as Observation[],
  phantom:false, sawReflection:false, photo:false, filed:false,
});
export type SignalState = ReturnType<typeof newSignal>;
export const litSide = (notch:SignalNotch):SignalSide => notch==='triangle'?'west':'east';
export const reflectionNote='Air di depan lentera menghitam. Sebelah tangan masih terpantul di bawah pagar.';
export const signalPhoto = 'Foto perawatan 23.22. Ujung penunjuk menyentuh takik segitiga. Penutup jendela terangkat penuh.';
export const signalFinding = 'Pada posisi kap dalam foto 23.22, celah lentera menghadap pelataran barat. Dari timur terlihat punggung seng. Identitas penjaga malam itu masih terbuka.';
const observed = (v:SignalState,notch:SignalNotch,side:SignalSide) => v.observations.includes(`${notch}-${side}`);
const sawLight = (v:SignalState) => observed(v,'triangle','west')||observed(v,'square','east');
const canFile = (v:SignalState) => v.photo&&observed(v,'triangle','west')&&observed(v,'triangle','east');
export function validSignal(v:SignalState,reported:boolean) {
  if(!v || !['entered','open','phantom','sawReflection','photo','filed'].every(k=>typeof v[k as keyof SignalState]==='boolean')
    || !Object.prototype.hasOwnProperty.call(notchName,v.notch)||!Array.isArray(v.observations))return false;
  return v.observations.every(o=>['triangle-west','triangle-east','square-west','square-east'].includes(o))
    && new Set(v.observations).size===v.observations.length && (!v.phantom||!v.open&&sawLight(v))
    && (!v.sawReflection||sawLight(v)) && (!v.phantom||v.sawReflection) && (!v.filed||canFile(v)) && (!v.entered||reported)
    && (v.entered||(!v.photo&&!v.open&&!v.observations.length&&v.notch==='square'));
}
export function signalTarget(v:SignalState) {
  if(!v.entered)return signalStations.signalGate;
  if(!v.photo||v.filed)return signalStations.signalBook;
  if(canFile(v))return {...signalStations.signalBook,title:'Sahkan lampiran garis pandang'};
  if(!v.open||v.notch!=='triangle')return signalStations.signalLamp;
  return observed(v,'triangle','west')?signalStations.signalEast:signalStations.signalWest;
}
export function observeText(notch:SignalNotch,side:SignalSide) {
  return litSide(notch)===side?'Celah terang terlihat di kap lentera.':'Hanya punggung seng yang terlihat.';
}
export function operateSignal(v:SignalState,op:SignalAction,reported:boolean):HotelEffect {
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  if(!reported)return fail('Sahkan laporan benturan 13.15 di rumah jaga dahulu.');
  if(op==='signalGate'){v.entered=true;return ok('Ikuti titian ke buku lapangan Pos Sinyal.');}
  if(!v.entered)return fail('Masuk lewat pintu samping rumah jaga.');
  switch(op){
    case 'signalLamp':case 'signalBook':return ok();
    case 'turnCap':v.notch=v.notch==='triangle'?'square':'triangle';return ok();
    case 'shutter':
      v.open=!v.open;v.phantom=!v.open&&sawLight(v);if(v.phantom)v.sawReflection=true;
      return ok(v.open?'Penutup terangkat. Amati kap dari kedua pelataran.':v.phantom?reflectionNote:'Penutup lentera tertutup.');
    case 'signalWest':case 'signalEast':{
      if(!v.open)return fail('Penutup lentera masih tertutup. Buka di titian tengah.');
      const side=op==='signalWest'?'west':'east',id:Observation=`${v.notch}-${side}`;
      if(!v.observations.includes(id))v.observations.push(id);
      return ok(sideName[side]+' · '+observeText(v.notch,side)+' Tercatat di buku lapangan.');
    }
    case 'readPrint':v.photo=true;return ok();
    case 'answerEast':case 'answerWest':
      if(v.filed)return ok();
      if(!canFile(v))return fail('Periksa foto 23.22 dan catat pandangan kedua pelataran pada takik di foto.');
      if(op==='answerEast')return fail('Periksa lagi foto 23.22 dan catatan pelataran timur pada takik yang sama.');
      v.filed=true;return {ok:true,message:'Lampiran garis pandang tersimpan di Tas.',evidence:{id:'dock621_signal',title:'Lampiran 13.15 · Garis pandang',note:signalFinding}};
  }
}
