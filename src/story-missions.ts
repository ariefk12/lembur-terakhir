import {ROOM_DEFINITIONS} from './rooms';
import {EPISODE_STATIONS} from './episode';
import {OUTDOOR_STATIONS} from './outdoor-chapter';
import {campaignRoutes, type CampaignStep} from './campaign-steps';
import { episodeFinaleReady, episodeObjective, type EpisodeState } from './episode';
import { outdoorObjective, type OutdoorState } from './outdoor-chapter';

interface Mission {
  title: string;
  modernOnly?: boolean;
  done: (episode: EpisodeState, outdoor: OutdoorState, phase: string) => boolean;
}

const missions: Mission[] = [
  { title: 'Baca buku absen di resepsionis', done: s => s.register },
  { title: 'Segel nama atau salin catatan Laras', modernOnly: true, done: s => !!s.depth.evidencePolicy },
  { title: 'Hubungi tim di pos satpam', modernOnly: true, done: s => !!s.depth.approach },
  { title: 'Ambil sekring di gudang ATK dan pasang di genset', done: s => s.powered },
  { title: 'Telusuri catatan shift yang ditunjuk', modernOnly: true, done: s => s.depth.routeRead },
  { title: 'Foto kuntilanak di taman atrium', done: s => s.photos.includes('hantu_kuntilanak_atrium') },
  { title: 'Cari kesaksian kurir dan ambil kartu servis', done: s => s.card },
  { title: 'Turunkan tekanan di B2 dan ambil rekaman Laras', done: s => s.tape },
  { title: 'Susun laporan di kantor utama', done: s => s.report },
  { title: 'Selaraskan tiga kanal antena rooftop', done: s => s.antenna },
  { title: 'Pilih penerima bukti di radio dan tuntaskan pilihanmu', done: s => s.finished || (!!s.choice && episodeFinaleReady(s) && (s.choice !== 'protect' || Object.values(s.crew).every(status => status === 'safe'))) },
  { title: 'Gunakan panel evakuasi di helipad', done: s => s.finished },
  { title: 'Buka gerbang dan naik angkutan pagi di halte', modernOnly: true, done: (_s, outside) => outside.finished },
  { title: 'Tuntaskan serah terima di lobi dan gunakan pintu keluar', done: (_s, _outside, phase) => phase === 'victory' },
];
const legacyMissions = missions.filter(m => !m.modernOnly);

export function storyMissions(s: EpisodeState, outdoor: OutdoorState, phase: string, lobbyHint = '', lobbyReady = false) {
  const extended = s.campaignLength === 50;
  const route: CampaignStep[] = extended
    ? campaignRoutes[s.choice ?? (s.requestedRelease ? 'release' : 'preview')]
    : s.depth.legacy ? legacyMissions : missions;
  const checked = route.map(m => m.done(s, outdoor, phase, lobbyReady));
  const completed = checked.filter(Boolean).length;
  const next = checked.indexOf(false);
  const total = route.length;
  const step = next < 0 ? total : next + 1;
  const active = route[step-1];
  let objective: { title: string; detail: string; stationId?:string };
  if (phase === 'victory') {
    objective = {title: 'Tamat · Penunggu Jam Nol', detail: 'Kamu sudah keluar dari lobi.'};
  } else if (phase === 'finale') {
    objective = {title: extended ? active.title : 'Selesaikan perjalanan di lobi pagi', detail: lobbyHint};
  } else if (outdoor.active) {
    objective = outdoorObjective(outdoor);
  } else if (extended && !s.finished && (active.guide || active.stationId)) {
    const guidance = active.guide?.(s) ?? active;
    objective = {title:active.title, detail:guidance.detail ?? '', stationId:guidance.stationId};
  } else {
    objective = episodeObjective(s);
    if (s.choice === 'protect' && s.casework.legacyFinale && !s.finished && !Object.values(s.crew).every(status => status === 'safe')) {
      objective = {...objective, detail: objective.detail + ' Maju ke panel evakuasi jika ingin berangkat lebih awal.'};
    }
  }
  return { ...objective, stationId: objective.stationId, step, total, completed, checked, route };
}

export type StoryProgress = ReturnType<typeof storyMissions>;

// Build on demand for the menu, bag and pause screen. The HUD shows only the current task.
export function missionJournal(progress?: StoryProgress): HTMLDetailsElement {
  const details = document.createElement('details');
  details.className = 'lt-story-missions';
  const summary = document.createElement('summary');
  summary.textContent = progress ? `Daftar misi · ${progress.completed}/${progress.total} selesai` : `Lihat ${campaignRoutes.preview.length} misi cerita`;
  details.append(summary);
  const route = progress?.route ?? campaignRoutes.preview;
  const chapters: Record<number,string> = {0:'Absensi tengah malam',8:'Saksi dari tiga ruangan',19:'Suara dari B2',25:'Antena dan kesaksian rooftop',37:'Keputusan radio',42:'Jalan pulang'};
  let list = document.createElement('ol');
  route.forEach((mission, index) => {
    if (route.length === 50 && chapters[index]) {
      const heading = document.createElement('h4');
      heading.textContent = chapters[index];
      details.append(heading);
      list = document.createElement('ol');
      list.start = index + 1;
      details.append(list);
    } else if(index === 0) details.append(list);
    const row = document.createElement('li');
    row.textContent = mission.title;
    if (progress) {
      const active = !progress.checked[index] && progress.step === index + 1;
      if (active) row.setAttribute('aria-current', 'step');
      const status = document.createElement('small');
      status.textContent = progress.checked[index] ? 'Selesai' : active ? 'Sedang dijalankan' : 'Berikutnya';
      row.append(status);
    }
    list.append(row);
  });
  return details;
}

export function missionAction(progress:StoryProgress) {
  const deduction=progress.total===50?({23:'identity',25:'deletion',37:'release'} as Record<number,string>)[progress.step]:undefined;
  const id=progress.stationId;
  const station=EPISODE_STATIONS.find(s=>s.id===id)??OUTDOOR_STATIONS.find(s=>'outdoor_'+s.id===id);
  const location=deduction?'Papan deduksi di Tas':ROOM_DEFINITIONS.find(r=>r.id===station?.room)?.name??(progress.step>=progress.total-1?'Lobi pagi':'Kompleks kantor');
  const label=deduction?'Buka deduksi '+(({identity:'identitas',deletion:'proyek',release:'Laras'} as Record<string,string>)[deduction]):station?(station.id==='arc_mira_badge'?'Tandai kabin lift':'Tandai '+station.label):'Kembali ke permainan';
  return {deduction,station,location,label};
}
export function activeMissionCard(progress:StoryProgress,activate:()=>void) {
  const {location,label}=missionAction(progress),card=document.createElement('section');
  card.className='lt-active-mission';const title=document.createElement('strong'),detail=document.createElement('p'),place=document.createElement('p'),button=document.createElement('button');
  title.textContent='Misi '+progress.step+'/'+progress.total+' · '+progress.title;
  detail.textContent=progress.detail;place.textContent='Lokasi · '+location;
  button.type='button';button.textContent=label;button.dataset.missionAction='';button.addEventListener('click',activate);
  card.append(title,place,detail,button);return card;
}
