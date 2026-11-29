export type Language = 'id' | 'en';
const LANGUAGE_KEY = 'lt_language_preference_v1';
export const language: Language = (() => {
  const query = typeof location==='undefined'?null:new URLSearchParams(location.search).get('lang');
  if (query === 'en' || query === 'id') {
    try { localStorage.setItem(LANGUAGE_KEY,query); } catch { /* URL still works without storage. */ }
    return query;
  }
  try { return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'id'; } catch { return 'id'; }
})();
export const displayLocale=language==='en'?'en-GB':'id-ID';
export const text = (id: string, en: string): string => language === 'en' ? en : id;
export function changeLanguage(value: Language): void {
  try { localStorage.setItem(LANGUAGE_KEY, value); } catch { /* Optional preference. */ }
  const url = new URL(location.href); url.searchParams.set('lang', value); location.assign(url.href);
}

let displayTranslation:(value:string)=>string=value=>value;
export function setDisplayTranslation(fn:(value:string)=>string){displayTranslation=fn;}
export const displayText=(value:string):string=>displayTranslation(value);

export function languagePicker():HTMLLabelElement {
  const label=document.createElement('label');label.className='lt-language-picker';label.translate=false;
  const caption=document.createElement('span');caption.textContent=text('Bahasa','Language');
  const select=document.createElement('select');select.setAttribute('aria-label','Bahasa / Language');
  for(const [value,title] of [['id','Bahasa Indonesia'],['en','English']]){
    const option=new Option(title,value);option.lang=value;select.add(option);
  }
  select.value=language;
  select.addEventListener('change',()=>changeLanguage(select.value==='en'?'en':'id'));
  label.append(caption,select);return label;
}

// Translated environmental text retains Indonesian character names and place names.
const officeEnglish: Record<string, string> = {
  'LEMBUR':'OVERTIME','DARURAT':'EXIT','KEAMANAN':'SECURITY',
  'PUTAR BALIK /':'TURN BACK /','LAPOR ANOMALI HRD':'REPORT ANOMALIES TO HR',
  'GUNAKAN HANYA JIKA':'USE ONLY IF','ADA KEJANGGALAN!':'SOMETHING IS WRONG!',
  '🏆 KARYAWAN TERBAIK 🏆':'EMPLOYEE OF THE MONTH',
  'Divisi Revisi & Lembur Abadi':'Eternal Revisions Department','Rekor: 320 Jam Lembur / Bln':'Record: 320 overtime hours/month',
  'Hadiah: Voucher Makan Rp 25rb':'Prize: a Rp25,000 meal voucher','GORENG SPECIAL - ISI 40':'FRIED NOODLES — PACK OF 40',
  'LOGISTIK LEMBUR DIVISI IT':'IT OVERTIME SUPPLIES','KLAIM +Rp 25.000':'CLAIM +Rp25,000',
  'DIVISI PANTRY & TIKUS':'PANTRY & MOUSE DEPARTMENT','GAJI: 3x WHISKAS':'SALARY: 3 CAT MEALS',
  '⚠️ PERINGATAN IT ⚠️':'IT WARNING','JANGAN CABUT':'DO NOT UNPLUG','KABEL INI! - IT':'THIS CABLE! — IT',
  'SERVER PROD & GAJI KARYAWAN':'PRODUCTION & PAYROLL SERVER','(TTD: MAS DIKA)':'(SIGNED: MAS DIKA)',
  '📢 ATURAN KERAS PANTRY KANTOR':'STRICT PANTRY RULES','CUCI GELAS SENDIRI,':'WASH YOUR OWN CUP.',
  'ANDA BUKAN ANAK RAJA!':'YOU ARE NOT ROYALTY!', '☕ Ampas kopi dibiarkan mengeras =':'Leave dried coffee grounds behind =',
  'denda traktir gorengan 1 divisi! - OB & HRD':'buy snacks for the whole team! — HR',
  'WIFI KANTOR:':'OFFICE WI-FI:', '(Jgn share ke bos)':'(Do not tell the boss)', 'PERHATIAN!':'WARNING!',
  'LOKER 09 JANGAN':'DO NOT OPEN LOCKER 09', 'DIBUKA JAM 03:00!':'AT 03:00!', 'KASBON PANTRY':'PANTRY TAB',
  'Utang Gorengan':'Unpaid snack debt', 'Senter UV [U] buat':'UV flashlight [U] reveals', 'cek jejak rahasia!':'hidden traces!',
  'JANGAN PERCAYA':'DO NOT TRUST','PAK BOS !!':'THE BOSS!!','BONUS LEMBUR = DUSTA KORPORAT':'OVERTIME BONUS = CORPORATE LIES',
  'CEK LANTAI & FOTO BUKTI HRD ->':'CHECK FLOORS. KEEP THE EVIDENCE ->','JANGAN PERCAYA PAK BOS':'DO NOT TRUST THE BOSS',
  'DIA MENGAWASI DARI CCTV':'HE IS WATCHING THROUGH CCTV','ADA ANOMALI -> PINTU DARURAT!':'ANOMALY -> EMERGENCY EXIT!',
  'KRATINGDAENG • TOLAK ANGIN • KOPI':'ENERGY DRINKS • HERBAL TONIC • COFFEE','TOLAK ANGIN (ANTI-STRES)':'HERBAL TONIC (STRESS RELIEF)',
  'EXTRAJOSS ANGGUR SACHET':'GRAPE ENERGY DRINK SACHET',
  'SOP LEMBUR KANTOR':'OVERTIME PROCEDURE', '1. Cek Kerjaan di Laptop Meja':'1. Finish the laptop task if safe',
  '2. Amati Ruangan Kantor:':'2. Check the office for changes:', '• AMAN -> Masuk LIFT TURUN':'• NORMAL -> Take the ELEVATOR',
  '• ADA ANOMALI -> PINTU DARURAT':'• ANOMALY -> EMERGENCY EXIT', 'REVISI SELESAI ✅':'REVISION COMPLETE',
  'SILAKAN CEK RUANGAN':'CHECK THE OFFICE', 'LIFT: AMAN | DARURAT: ANOMALI':'LIFT: NORMAL | EXIT: ANOMALY',
  'LAPTOP KERJA // REVISI_FINAL.xlsx':'WORK LAPTOP // FINAL_REVISION.xlsx','⚠️ TUGAS REVISI TERAKHIR':'FINAL REVISION REQUIRED',
  'Status: MENUNGGU DIKERJAKAN':'Status: AWAITING YOUR WORK','[E / TAP] KERJAKAN REVISI':'[E / TAP] COMPLETE REVISION',
  'DITOLAK PAK BOS!':'REJECTED BY THE BOSS!','KERJAKAN ULANG!':'DO IT AGAIN!',
  'POCONG SENIOR (STAFF ABADI)':'STAFF POCONG (A SHROUDED GHOST)','"Izin share screen laporan kubur Pak..."':'"Let me share my screen, sir. It’s my burial report."',
  'DIVISI GAIB':'SPIRIT DIVISION','"KERJA IKHLAS, BONUS menyusul"':'"WORK WITH HEART. BONUS TO FOLLOW."',
  '"KERJA KERAS BAGAI KUDA, GAJI UMR"':'"WORK LIKE A HORSE. EARN MINIMUM WAGE."',
  'TARGET Q4: REVISI TANPA HENTI':'Q4 TARGET: ENDLESS REVISIONS','CATATAN MEETING:':'MEETING NOTES:',
  '2. Jangan pulang sebelum ACC':'2. Do not leave before approval','STATUS: NORMAL (AMAN)':'STATUS: NORMAL (SAFE)',
  'MBAK SINTA - HRD':'MS SINTA — HUMAN RESOURCES','"Jangan Lupa Absen':'"Remember to clock in',
  '& Lapor Anomali Ya!"':'& report anomalies!"','KANTIN KEJUJURAN 24 JAM':'24-HOUR SELF-SERVICE CANTEEN',
  'AMBIL GRATIS':'HELP YOURSELF','(Jatah Lembur)':'(Overtime allowance)','ABSENSI LEMBUR HRD':'HR OVERTIME ATTENDANCE',
  'TEMPEL JARI [E / TAP]':'PLACE FINGER [E / TAP]','KARYAWAN TERBAIK BULAN INI':'EMPLOYEE OF THE MONTH',
  'PINTU DARURAT':'EMERGENCY EXIT','LIFT TURUN':'ELEVATOR DOWN','RUANG MEETING':'MEETING ROOM',
  'KANTOR UTAMA':'MAIN OFFICE','PANTRY KARYAWAN':'STAFF PANTRY','REVISI FINAL':'FINAL REVISION',
  'GAJI  UMR      TETAP':'PAY   MINIMUM  UNCHANGED','KPI   TARGET   REALISASI':'KPI   TARGET   ACTUAL',
  'KERJA KERAS':'WORK HARD','JANGAN PULANG':'DO NOT LEAVE','SELAMAT DATANG':'WELCOME',
  'TIDAK ADA BONUS':'NO BONUS','SELESAI':'COMPLETE','AMAN':'NORMAL','ANOMALI':'ANOMALY',
};
export function translateOfficeText(value: string): string {
  if (language !== 'en') return value;
  if (officeEnglish[value]) return officeEnglish[value];
  return displayText(value.replace(/^LANTAI\s+(\d+)/,'FLOOR $1').replace(/LIFT NORMAL/g,'ELEVATOR NORMAL')
    .replace(/^DITOLAK OLEH /,'REJECTED BY ').replace(/\bREVISI_FINAL/g,'FINAL_REVISION').replace(/\bLaporan_Lembur/g,'Overtime_Report'));
}
/** Canvas signs are produced by shared world code, before scene textures are uploaded. */
export function localizeWorldCanvas(): void {
  document.documentElement.lang = language;
  if (language !== 'en') return;
  const original = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function(value, x, y, maxWidth) {
    const translated = translateOfficeText(String(value));
    if (maxWidth === undefined && translated !== String(value)) original.call(this, translated, x, y, Math.max(1, this.measureText(String(value)).width));
    else if (maxWidth === undefined) original.call(this, translated, x, y);
    else original.call(this, translated, x, y, maxWidth);
  };
}
