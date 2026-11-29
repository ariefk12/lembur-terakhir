import * as THREE from 'three';
import type { AnomalyDef, OfficeContext } from './types';

/** All extra meshes belong to anomalyContainer, whose normal lifecycle disposes them. */
function sceneProp(ctx: OfficeContext, x: number, y: number, z: number) {
  const group=new THREE.Group();group.position.set(x,y,z);
  ctx.props.anomalyContainer.add(group);
  ctx.setAnomalyFocusPoint?.(group.position.clone());
  return group;
}
function cube(group: THREE.Group, color: number, x:number,y:number,z:number,w:number,h:number,d:number) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.3,roughness:.6}));
  mesh.position.set(x,y,z);group.add(mesh);return mesh;
}
function writing(group: THREE.Group, text: string, color='#ff9d8c', w=4,h=1) {
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
  const c=canvas.getContext('2d')!;c.fillStyle='#281b22';c.fillRect(0,0,768,192);
  c.strokeStyle=color;c.lineWidth=6;c.strokeRect(8,8,752,176);c.fillStyle=color;c.textAlign='center';c.font='bold 58px monospace';c.fillText(text,384,115,720);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Group();
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));
  const back=mesh.clone();back.rotation.y=Math.PI;sign.add(mesh,back);group.add(sign);return sign;
}

export const CAMPUS_ANOMALIES: AnomalyDef[] = [
  { id:'campus_atrium_air_mengambang',title:'Air Atrium Menolak Gravitasi',category:'visual',
    description:'Air mancur di taman atrium membentuk bola merah yang melayang di atas kolam.',apply:ctx=>{
      const group=sceneProp(ctx,2,2.4,21.6);
      const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.85,2),new THREE.MeshStandardMaterial({color:0xbb2847,emissive:0xee3344,emissiveIntensity:.85,roughness:.15,metalness:.4}));group.add(orb);
      ctx.onUpdate((_dt,t)=>{orb.position.y=Math.sin(t*1.2)*.18;orb.rotation.y=t*.3;});
    }},
  { id:'campus_resepsionis_antrean_bayangan',title:'Antrean Tamu Tanpa Wajah',category:'horror',
    description:'Tiga tamu tanpa wajah berdiri mengantre di depan resepsionis yang kosong.',apply:ctx=>{
      const group=sceneProp(ctx,17,1.25,18);
      for(let i=0;i<3;i++){cube(group,0x25333a,i*.85,-.15,0,.44,1.25,.3);cube(group,0x999a8e,i*.85,.73,0,.3,.36,.3);
        cube(group,0xb82f42,i*.85,.15,-.17,.065,.45,.03);}
    }},
  { id:'campus_kantin_piring_melayang',title:'Pesanan untuk Kursi Kosong',category:'visual',
    description:'Piring-piring kantin berputar di udara, sementara semua kursi tetap kosong.',apply:ctx=>{
      const group=sceneProp(ctx,-15.2,1.9,20.6);
      for(let i=0;i<5;i++){const plate=new THREE.Mesh(new THREE.CylinderGeometry(.32,.25,.06,20),new THREE.MeshStandardMaterial({color:0xe6d9b4,emissive:0xc99160,emissiveIntensity:.25}));group.add(plate);}
      ctx.onUpdate((_dt,t)=>group.children.forEach((plate,i)=>{const a=t*.5+i*Math.PI*2/5;plate.position.set(Math.cos(a)*1.4,Math.sin(t+i)*.2,Math.sin(a)*1.1);}));
    }},
  { id:'campus_satpam_shift_selamanya',title:'Piket Sampai Selamanya',category:'satire',
    description:'Papan jadwal pos satpam berubah menjadi pengumuman shift tanpa akhir.',apply:ctx=>{
      const group=sceneProp(ctx,18.6,1.9,27.6);writing(group,'SHIFT: SELAMANYA');
      writing(group,'TIDAK ADA PENGGANTI','#e8c99b',3.6,.6).position.y=-.9;
    }},
  { id:'campus_parkir_tamu_jam_nol',title:'Mobil dari Lantai yang Hilang',category:'horror',
    description:'Mobil merah tanpa roda muncul melayang di tengah jalur parkir karyawan.',apply:ctx=>{
      const group=sceneProp(ctx,-3,1.7,37.6);cube(group,0x943c46,0,0,0,2.1,.6,3.7);cube(group,0x422e43,0,.5,.1,1.8,.65,1.8);
      for(const x of [-.75,.75])cube(group,0xff5140,x,.1,-1.88,.4,.2,.04);
      writing(group,'B 0000 HRD','#ffbf9e',1.1,.26).position.set(0,-.15,-1.9);
      ctx.onUpdate((_dt,t)=>{group.position.y=1.7+Math.sin(t)*.16;});
    }},
  { id:'campus_loading_paket_bernapas',title:'Paket yang Masih Bernapas',category:'horror',
    description:'Sebuah peti ekspedisi merah di loading dock membesar dan mengecil seperti sedang bernapas.',apply:ctx=>{
      const group=sceneProp(ctx,24,1.1,33.5);cube(group,0x733e42,0,0,0,1.7,2,1.5);
      writing(group,'JANGAN DIBUKA','#ffd0a1',1.5,.45).position.set(0,.3,-.76);
      ctx.onUpdate((_dt,t)=>{const pulse=1+Math.sin(t*2)*.09;group.scale.set(pulse,1/pulse,pulse);});
    }},
];
