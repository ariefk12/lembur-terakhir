import type { EpisodeAction } from './episode';
export type RoutingPreset='evacuation'|'observe'|'transmit';
export type RoutingCamera='atrium'|'reception'|'basement'|'roof';
export interface EpisodeRoutingState {version:1;preset:RoutingPreset;camera:RoutingCamera;calls:number;cooldown:number;switches:number}
export const ROUTING_PRESETS={
 evacuation:{name:'Jalur Pulang',circuits:['route','mission'],description:'Lampu jalur dan perangkat misi menyala. Jaringan kamera beristirahat.'},
 observe:{name:'Pantau Gedung',circuits:['route','watch'],description:'Lampu dan CCTV/speaker menyala. Lift keberangkatan dan verifikasi misi menunggu daya.'},
 transmit:{name:'Operasi Senyap',circuits:['watch','mission'],description:'CCTV dan perangkat misi menyala. Lampu umum diredupkan; lampu darurat tetap hidup.'},
} as const;
export const ROUTING_PANELS=[
 {id:'genset',name:'Pengalih Daya Genset',x:22.7,z:5.7,room:'genset'},
 {id:'basement',name:'Pengalih Daya B2',x:48.3,z:22.4,room:'basement_control'},
 {id:'roof',name:'Pengalih Daya Rooftop',x:64.6,z:-11.3,room:'rooftop'},
] as const;
export const ROUTING_CAMERAS=[
 {id:'atrium' as const,name:'Atrium · Penunggu Laras',x:-1,y:3.3,z:14,look:{x:4,y:1.1,z:20},speaker:{x:1.5,z:17}},
 {id:'reception' as const,name:'Resepsionis · Jalur Satpam',x:24,y:3.1,z:21.6,look:{x:17.5,y:1.1,z:18.6},speaker:{x:23,z:20.5}},
 {id:'basement' as const,name:'Basement · Panel Tekanan',x:48.8,y:3.1,z:30.2,look:{x:43,y:1,z:24},speaker:{x:47,z:27}},
 {id:'roof' as const,name:'Rooftop · Rekan Evakuasi',x:63.8,y:3.3,z:5.2,look:{x:53,y:1,z:-2},speaker:{x:60,z:3}},
] as const;
export const ROUTING_CONSOLE={x:18.5,z:26.8,room:'guard_post'} as const;
export const createEpisodeRouting=():EpisodeRoutingState=>({version:1,preset:'evacuation',camera:'atrium',calls:3,cooldown:0,switches:0});
export function normalizeEpisodeRouting(raw:unknown):EpisodeRoutingState{
 if(!raw||typeof raw!=='object')return createEpisodeRouting();const s=raw as EpisodeRoutingState;
 if(s.version!==1||!Object.prototype.hasOwnProperty.call(ROUTING_PRESETS,s.preset)||!ROUTING_CAMERAS.some(c=>c.id===s.camera)||!Number.isInteger(s.calls)||s.calls<0||s.calls>3||!Number.isFinite(s.cooldown)||s.cooldown<0||s.cooldown>12||!Number.isSafeInteger(s.switches)||s.switches<0)return createEpisodeRouting();
 return structuredClone(s);
}
export const routingPowered=(s:EpisodeRoutingState,circuit:'route'|'watch'|'mission')=>(ROUTING_PRESETS[s.preset].circuits as readonly string[]).includes(circuit);
export function selectRoutingPreset(s:EpisodeRoutingState,preset:RoutingPreset){if(!Object.prototype.hasOwnProperty.call(ROUTING_PRESETS,preset))return false;if(s.preset!==preset){s.preset=preset;s.switches++;}return true;}
export function routingMissionNeedsPower(action:EpisodeAction){return ['to_basement','to_roof','pressure_check','tune','report'].includes(action);}
export function routingBroadcast(s:EpisodeRoutingState){
 if(!routingPowered(s,'watch')||s.calls<=0||s.cooldown>0)return null;
 const camera=ROUTING_CAMERAS.find(c=>c.id===s.camera)!;s.calls--;s.cooldown=12;return camera.speaker;
}
