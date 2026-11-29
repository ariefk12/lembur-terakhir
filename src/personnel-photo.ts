export type PrintVersion = 'original' | 'redacted';
export interface PersonnelPhoto {
  slip:boolean; timer:boolean; pedal:boolean; solved:boolean;
  haunt:'idle'|'unplugged'|'mirror'|'imprint'; version:PrintVersion|null;
}
export const newPersonnelPhoto=():PersonnelPhoto=>({slip:false,timer:false,pedal:false,solved:false,haunt:'idle',version:null});
export function readPersonnelPhoto(raw:unknown):PersonnelPhoto {
  const s=raw as PersonnelPhoto;
  if(!s||![s.slip,s.timer,s.pedal,s.solved].every(v=>typeof v==='boolean')||
     !['idle','unplugged','mirror','imprint'].includes(s.haunt)||![null,'redacted','original'].includes(s.version)||
     (!s.slip&&(s.timer||s.pedal))||((s.solved||s.haunt!=='idle')&&!(s.timer&&s.pedal))||(s.version&&!s.solved))return newPersonnelPhoto();
  return {...s};
}
export type PhotoAction='slip'|'timer'|'pedal'|'unplug'|'answerTimer'|'answerPedal'|'original'|'redacted';
export function photoAction(s:PersonnelPhoto,action:PhotoAction):string {
  if(action==='slip'){s.slip=true;return 'Daftar studio hanya memuat tiga potret resmi. Cetakan IV memperlihatkan latar kosong. Apa yang memicu rana?';}
  if(!s.slip)return 'Periksa slip dan cetakan IV di meja cetak dahulu.';
  if(action==='timer'){s.timer=true;return 'Timer bekerja tanpa injakan. Hasil latihan memiliki tiga titik di tepi cetakan.';}
  if(action==='pedal'){s.pedal=true;return 'Saat pedal ditekan, rana terbuka. Hasil latihan memiliki dua garis sejajar di tepinya.';}
  if(!s.timer||!s.pedal)return 'Buat dua cetakan latihan dengan timer dan pedal untuk membandingkan tepinya.';
  if(action==='unplug'){if(s.haunt==='idle')s.haunt='unplugged';return 'Kabel sudah lepas. Pedal masih turun sendiri. Periksa kaca rias di dinding timur.';}
  if(action==='answerTimer')return 'Tiga titik pada cetakan timer berbeda dari tanda pada cetakan IV. Bandingkan kembali kedua contoh.';
  if(action==='answerPedal'){s.solved=true;return 'Dua garis membuktikan rana dipicu lewat pedal ketika studio tercatat kosong. Pilih versi cetakan untuk dibawa pulang.';}
  if(!s.solved)return 'Identifikasi pemicu rana di meja cetak sebelum menyiapkan lampiran.';
  if(!s.version)s.version=action;
  return s.version==='original'?'Cetakan asli disimpan. Nama pegawai di tepinya masih terbaca.':'Nama pegawai ditutup pada salinan. Dua garis pemicu pedal tetap terbaca.';
}
export function photoNext(s:PersonnelPhoto):string {
  if(!s.slip)return 'Temukan slip dan cetakan IV di meja cetak Studio Foto, melalui bilik operator di sebelah resepsionis.';
  if(!s.timer)return 'Gunakan timer di belakang tripod untuk membuat cetakan latihan.';
  if(!s.pedal)return 'Tekan pedal rana untuk membuat cetakan pembanding.';
  if(!s.solved)return 'Bandingkan ketiga cetakan di meja. Kabel pedal juga bisa dicabut untuk memeriksa apa yang tertinggal.';
  if(!s.version)return 'Di meja cetak, pilih foto asli atau tutupi nama pegawai.';
  return s.haunt==='imprint'?'Lampiran tersimpan dan jejak sepatu sudah terlihat.':'Lampiran tersimpan. Selidiki kabel pedal dan kaca rias bila ingin mencari Si Pemotret.';
}
export function photoEnding(version:PrintVersion|null|undefined,choice:string|null):string {
  if(!version)return '';
  const copy=version==='original'?'cetakan asli dengan nama pegawai terbaca':'salinan dengan nama pegawai ditutup';
  if(choice==='protect')return 'Mira memeriksa '+copy+'. '+(version==='original'?'Ia mengenali tulisan adiknya dan membawa amplop itu sendiri.':'Ia mengucapkan terima kasih karena nama keluarganya tetap terlindungi.');
  if(choice==='expose')return 'Tanda terima audit mencatat '+copy+' sebagai bukti pemicu rana.';
  if(choice==='release')return 'Di dalam amplop identitas Laras tersimpan '+copy+'.';
  return '';
}
