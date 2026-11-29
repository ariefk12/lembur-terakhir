import {newTransit,validTransit,transitAvailable,transitAction,transitObjective,type TransitState,type TransitCommand} from './transit-case';
import {newBottle,validBottle,bottleAvailable,bottleAction,bottleObjective,type BottleState,type BottleCommand} from './bottle-case';
import {newPias,validPias,piasAvailable,piasAction,piasObjective,type PiasCommand,type PiasState} from './pias-case';
import {newSignal} from './signal-case';
import {newDock,validDock,dockAvailable,dockObjective,dockAction,type DockState,type DockCommand} from './dock-case';
import {newScreen,validScreen,screenAvailable,screenObjective,screenAction,type ScreenState,type ScreenCommand} from './screen-case';
import {newGauge,validGauge,gaugeAvailable,gaugeObjective,gaugeAction,type GaugeState,type GaugeCommand} from './gauge-case';
import {newPatrol,validPatrol,patrolAvailable,patrolAction,patrolObjective,type PatrolState,type PatrolCommand} from './patrol-case';
import {keyAction,keyAvailable,keyObjective,newKeyroom,validKeyroom,type KeyCommand,type KeyState} from './keyroom-case';
import {newWorkshop,validWorkshop,workshopAvailable,workshopObjective,workshopAction,type WorkshopState,type WorkshopCommand} from './workshop-case';
import {newQueue,validQueue,queueAvailable,queueObjective,queueAction,type QueueState,type QueueCommand} from './queue-case';
import {newComplaint,validComplaint,complaintAction,complaintObjective,type ComplaintState,type ComplaintCommand} from './complaint-case';
import {newPayroll,validPayroll,payrollAction,payrollObjective,type PayrollState,type PayrollCommand} from './payroll-case';
import {newRecording,validRecording,recordingAction,recordingObjective,type RecordingState,type RecordingCommand} from './recording-case';
import {newRenovation,validRenovation,renovationObjective,renovationAction,type RenovationState,type RenovationCommand} from './renovation-case';
import {normalizeReading,type ReadingPositions} from './document-reader';
import {newFilm,validFilm,filmObjective,filmAction,type FilmState,type FilmCommand} from './microfilm-case';
import {newBureau, validBureau, bureauAction, bureauObjective, type BureauState, type BureauCommand} from './bureau-case';
import {newPrint,validPrint,printAction,printObjective,type PrintState,type PrintCommand} from './hotel-print-case';
import {newShred,normalizeShred,shredAction,shredObjective,type ShredState,type ShredCommand} from './hotel-shred-case';
import {newLoft, normalizeLoft, loftAction, loftObjective, type LoftState, type LoftCommand} from './hotel-loft-case';
import {newCollar, validCollar, collarAction, collarObjective, type CollarState, type CollarCommand} from './hotel-collar-case';
import {newMeal, validMeal, mealAction, mealObjective, type MealState, type MealCommand} from './hotel-meal-case';
import {newWitness, normalizeWitness, witnessAction, witnessObjective, type WitnessState, type WitnessCommand} from './hotel-witness-case';
import {newTrail, validTrail, trailAction, trailObjective, type TrailState, type TrailCommand} from './hotel-trail-case';
import {newMagnet, validMagnet, magnetAction, magnetObjective, type MagnetState, type MagnetCommand} from './hotel-magnet-case';
import {newClock, validClock, clockAction, clockObjective, type ClockState, type ClockCommand} from './hotel-clock-case';
import {newTurn, normalizeTurn, turnAction, turnObjective, type TurnState, type TurnCommand} from './hotel-turn-case';
import {newShade, normalizeShade, shadeAction, shadeObjective, type ShadeState, type ShadeCommand} from './hotel-shade-case';
import {newBrake, validBrake, brakeAction, brakeObjective, type BrakeState, type BrakeCommand} from './hotel-brake-case';
import {newRope, validRope, ropeAction, ropeObjective, type RopeState, type RopeCommand} from './hotel-rope-case';
import {newMail, validMail, mailAction, mailObjective, type MailState, type MailCommand} from './hotel-mail-case';
import {newWater, validWater, waterAction, waterObjective, type WaterState, type WaterCommand} from './hotel-water-case';
import {newShutter, validShutter, shutterAction, shutterObjective, type ShutterState, type ShutterCommand} from './hotel-shutter-case';
import {HOTEL_FOCUS, hotelFocus, type HotelFocus} from './hotel-focus';
import {newEcho, validEcho, echoAction, echoObjective, type EchoState, type EchoCommand} from './hotel-echo-case';
import {newPlatform, validPlatform, platformAction, platformObjective, type PlatformState, type PlatformCommand} from './hotel-platform-case';
import type { EpisodeDifficulty } from './episode';
import {
  HOTEL_APPARITION, HOTEL_DEPARTURE_PATH, HOTEL_GHOST_PATH, HOTEL_KEY_RETURN_DISTANCE,
  HOTEL_RECOVERY, HOTEL_ROOMS, hotelGroundHeightAt, hotelIsSafe, hotelPathLength, hotelPathPoint,
  type HotelPoint, type HotelRoom,
} from './hotel-config';

import {newVent, validVent, ventAction, ventObjective, type VentState, type VentCommand} from './hotel-vent-case';
import {newService, serviceAction, serviceObjective, validService, type ServiceState, type ServiceCommand} from './hotel-service';

export { hotelLocation } from './hotel-config';
export type { HotelRoom } from './hotel-config';
export type HotelKnockPhase = 'dormant' | 'apparition' | 'knocking' | 'crossing' | 'recovery' | 'settled';

export interface HotelState {
  version: 1;
  service: ServiceState;
  vent: VentState;
  platform: PlatformState;
  echo: EchoState;
  shutter: ShutterState;
  water: WaterState;
  mail: MailState;
  rope: RopeState;
  brake: BrakeState;
  shade: ShadeState;
  turn: TurnState;
  clock: ClockState;
  magnet: MagnetState;
  trail: TrailState;
  witness: WitnessState;
  meal: MealState;
  collar: CollarState;
  loft: LoftState;
  transit:TransitState;
  bottle:BottleState;
  pias:PiasState;
  dock: DockState;
  screen: ScreenState;
  gauge: GaugeState;
  patrol: PatrolState;
  keyroom: KeyState;
  workshop: WorkshopState;
  queue: QueueState;
  complaint: ComplaintState;
  payroll: PayrollState;
  recording: RecordingState;
  renovation: RenovationState;
  reading: ReadingPositions;
  film: FilmState;
  bureau: BureauState;
  print: PrintState;
  shred: ShredState;
  focus: HotelFocus;
  baggageOutcome: 'rini' | 'clerk' | null;
  active: boolean;
  seed: string;
  difficulty: EpisodeDifficulty;
  returnTo: 'home' | 'terminal';
  elapsed: number;
  ledger: boolean;
  peeked: boolean;
  observed: boolean;
  postcard: boolean;
  windowsSeen: Record<HotelRoom, boolean>;
  identified: boolean;
  roomOpen: Record<HotelRoom, boolean>;
  list: boolean;
  staffOpen: boolean;
  announced: boolean;
  finished: boolean;
  keyReturned: boolean;
  departureDistance: number;
  knock: { phase: HotelKnockPhase; elapsed: number; door: '301'; count: number };
  ghost: HotelPoint;
  caught: number;
  hints: number;
  lastAction: string;
}

export type HotelAction = ServiceCommand | VentCommand | PlatformCommand | EchoCommand | ShutterCommand | WaterCommand | MailCommand | RopeCommand | BrakeCommand | ShadeCommand | TurnCommand | ClockCommand | MagnetCommand | TrailCommand | WitnessCommand | MealCommand | CollarCommand | LoftCommand | ShredCommand | PrintCommand | BureauCommand | FilmCommand | RenovationCommand | RecordingCommand | PayrollCommand | TransitCommand | BottleCommand | PiasCommand | DockCommand | ScreenCommand | GaugeCommand | PatrolCommand | KeyCommand | WorkshopCommand | QueueCommand | ComplaintCommand
  | { kind: 'focus'; focus: HotelFocus }
  | { kind: 'ledger' | 'peek' | 'observe_peek' | 'take_postcard' | 'take_list' | 'announce' | 'staff_latch' | 'hint' | 'checkout' }
  | { kind: 'inspect_window' | 'open_room'; room: HotelRoom };

export interface HotelEvidence { id: string; title: string; note: string }
export interface HotelEffect {
  ok: boolean;
  message: string;
  evidence?: HotelEvidence;
  cue?: 'bell' | 'knock' | 'door' | 'appear' | 'key' | 'departure' | 'step';
  cuePosition?: { x: number; y: number; z: number };
  caught?: boolean;
  recovery?: typeof HOTEL_RECOVERY;
  sanityPenalty?: number;
}
export interface HotelSenses {
  active: boolean;
  player: HotelPoint;
  safe?: boolean;
  groundHeight?: number;
}

export const HOTEL_LEDGER_TEXT = 'BUKU TAMU PENGINAPAN TRANSIT\nBUDI · KAMAR 307 · SHIFT PAGI\nBelum mencatat jam keluar. Penomoran kamar diganti setelah koridor direnovasi. Kartu pos lama disimpan petugas di kamar jaga lantai tiga.';
export const HOTEL_POSTCARD_TEXT = 'KARTU POS KAMAR 307\nMenara air berdiri tepat di atas jam peron. Kedua tiangnya terlihat di kiri dan kanan jam. Cocokkan dua patokan ini melalui jendela kamar sekarang.';
export const HOTEL_LIST_TEXT = 'DAFTAR JEMPUTAN SHIFT PAGI\nBUDI · KAMAR 307\nJemputan menunggu di peron. Panggil nama tamu melalui pengeras suara lobi sebelum mencatat jam keluar.';
export const HOTEL_CHECKOUT_TEXT = 'BUKU TAMU · JAM KELUAR 05.10\nBUDI · KAMAR LAMA 307 / KAMAR 302\nKunci sudah kembali ke rak resepsionis. Tamu menyeberang ke peron untuk jemputan shift pagi.';

const ROOMS: HotelRoom[] = ['301', '302', '303'];
const FLAGS = ['active', 'ledger', 'peeked', 'observed', 'postcard', 'identified', 'list', 'staffOpen', 'announced', 'finished', 'keyReturned'] as const;
const KNOCK_TIMES = [.6, 2, 3.4];
const KNOCK_DURATION = 4.6;
const DEPARTURE_SPEED = 1.6;

export function createHotelCase(seed = 'TAMU-KAMAR-307', difficulty: EpisodeDifficulty = 'story'): HotelState {
  return {
    version: 1, service:newService(), vent:newVent(), platform:newPlatform(), echo:newEcho(), shutter:newShutter(), water:newWater(), mail:newMail(), rope:newRope(), brake:newBrake(), shade:newShade(), turn:newTurn(), clock:newClock(), magnet:newMagnet(), trail:newTrail(), witness:newWitness(), meal:newMeal(), collar:newCollar(), loft:newLoft(), shred:newShred(), print:newPrint(), bureau:newBureau(), film:newFilm(), renovation:newRenovation(), recording:newRecording(), payroll:newPayroll(), transit:newTransit(),bottle:newBottle(),pias:newPias(),dock:newDock(),screen:newScreen(),gauge:newGauge(),patrol:newPatrol(),keyroom:newKeyroom(),workshop:newWorkshop(),queue:newQueue(),complaint:newComplaint(), reading:{}, focus:'auto', baggageOutcome:null, active: true, seed: seed.slice(0, 80), difficulty, returnTo: 'home', elapsed: 0,
    ledger: false, peeked: false, observed: false, postcard: false,
    windowsSeen: { '301': false, '302': false, '303': false }, identified: false,
    roomOpen: { '301': false, '302': false, '303': false }, list: false, staffOpen: false,
    announced: false, finished: false, keyReturned: false, departureDistance: 0,
    knock: { phase: 'dormant', elapsed: 0, door: '301', count: 0 },
    ghost: { ...HOTEL_GHOST_PATH[0] }, caught: 0, hints: 0, lastAction: '',
  };
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isRoom = (value: unknown): value is HotelRoom => ROOMS.includes(value as HotelRoom);
const crossingDuration = (state: HotelState) => state.difficulty === 'hard' ? 11 : 14;

/** Validate chapter progress before a saved journey is resumed. */
export function normalizeHotelCase(raw: unknown): HotelState | null {
  if (!raw || typeof raw !== 'object') return null;
  const state = raw as HotelState;
  if (state.version !== 1 || !FLAGS.every(flag => typeof state[flag] === 'boolean')
    || typeof state.seed !== 'string' || state.seed.length > 80
    || !['explore', 'story', 'hard'].includes(state.difficulty)
    || !['home', 'terminal'].includes(state.returnTo)
    || !finite(state.elapsed) || state.elapsed < 0 || state.elapsed > 1e8
    || !state.windowsSeen || !state.roomOpen
    || !ROOMS.every(room => typeof state.windowsSeen[room] === 'boolean' && typeof state.roomOpen[room] === 'boolean')
    || !Number.isSafeInteger(state.caught) || state.caught < 0
    || !Number.isSafeInteger(state.hints) || state.hints < 0 || state.hints > 3
    || typeof state.lastAction !== 'string' || state.lastAction.length > 500
    || !state.knock || !state.ghost) return null;

  const knock = state.knock;
  if (!['dormant', 'apparition', 'knocking', 'crossing', 'recovery', 'settled'].includes(knock.phase)
    || knock.door !== '301' || !finite(knock.elapsed) || knock.elapsed < 0 || knock.elapsed > 30
    || !Number.isInteger(knock.count) || knock.count < 0 || knock.count > 3
    || !finite(state.ghost.x) || !finite(state.ghost.z)
    || state.ghost.x < 2 || state.ghost.x > 19 || state.ghost.z < -16 || state.ghost.z > -11) return null;

  const end = hotelPathLength(HOTEL_DEPARTURE_PATH);
  if (!finite(state.departureDistance) || state.departureDistance < 0 || state.departureDistance > end
    || state.observed && !state.peeked
    || ROOMS.some(room => state.windowsSeen[room]) && (!state.ledger || !state.postcard || !state.observed)
    || state.identified !== state.windowsSeen['302']
    || state.identified && (!state.ledger || !state.postcard || !state.observed || !state.windowsSeen['302'])
    || state.list && (!state.identified || !state.roomOpen['302'])
    || state.announced && !state.list
    || state.announced !== (knock.phase === 'settled')
    || !state.announced && (state.departureDistance !== 0 || state.keyReturned || state.finished)
    || state.keyReturned !== (state.announced && state.departureDistance >= HOTEL_KEY_RETURN_DISTANCE)
    || state.finished !== (state.announced && state.departureDistance === end)
    || knock.phase === 'dormant' && state.peeked
    || !state.peeked && !['dormant', 'settled'].includes(knock.phase)
    || knock.phase === 'apparition' && !state.peeked
    || ['knocking', 'crossing', 'recovery'].includes(knock.phase) && !state.observed
    || knock.phase === 'knocking' && knock.elapsed > KNOCK_DURATION
    || knock.phase === 'crossing' && knock.elapsed > crossingDuration(state)) return null;
  const restored=structuredClone(state);
  if(!('focus' in state))restored.focus='auto';
  if(!HOTEL_FOCUS.includes(restored.focus))return null;
  restored.reading=normalizeReading(state.reading);
  if (!('renovation' in state)) restored.renovation=newRenovation();
  if(restored.renovation&&typeof restored.renovation==='object'&&!Object.prototype.hasOwnProperty.call(restored.renovation,'undo'))restored.renovation.undo=[];
  if(!validRenovation(restored.renovation))return null;
  if(!('complaint' in state))restored.complaint=newComplaint();
  if(restored.complaint&&typeof restored.complaint==='object'){
    for(const key of ['copyZoom','copyContrast'] as const)if(!Object.prototype.hasOwnProperty.call(restored.complaint,key))restored.complaint[key]=false;
  }
  if(!('gauge' in state))restored.gauge=newGauge();
  if(!('dock' in state))restored.dock=newDock();
  else if(restored.dock&&typeof restored.dock==='object'&&!('signal' in restored.dock))Object.assign(restored.dock,{signal:newSignal()});
  if(!('pias' in state))restored.pias=newPias();
  if(restored.pias&&typeof restored.pias==='object'&&!('previousSheet' in restored.pias))Object.assign(restored.pias,{previousSheet:null});
  if(!('bottle' in state))restored.bottle=newBottle();
  if(restored.bottle&&typeof restored.bottle==='object'){
    const b=restored.bottle;
    if(!Object.prototype.hasOwnProperty.call(b,'scaleLower'))b.scaleLower=b.haunt==='rising'||b.haunt==='seen';
    if(!Object.prototype.hasOwnProperty.call(b,'scaleUpper'))b.scaleUpper=b.haunt==='seen';
  }
  if(!('transit' in state))restored.transit=newTransit();
  if(!validTransit(restored.transit))return null;
  if(!validBottle(restored.bottle))return null;
  if(!validPias(restored.pias))return null;
  if(restored.dock?.signal&&typeof restored.dock.signal==='object'&&!('sawReflection' in restored.dock.signal))Object.assign(restored.dock.signal,{sawReflection:(restored.dock.signal as ReturnType<typeof newSignal>).phantom===true});
  if(!('screen' in state))restored.screen=newScreen();
  if(restored.gauge&&typeof restored.gauge==='object'&&!Object.prototype.hasOwnProperty.call(restored.gauge,'coatSeen'))restored.gauge.coatSeen=restored.gauge.card===true;
  if(!('patrol' in state))restored.patrol=newPatrol();
  if(!('keyroom' in state))restored.keyroom=newKeyroom();
  if(!('workshop' in state))restored.workshop=newWorkshop();
  if(!('queue' in state))restored.queue=newQueue();
  if(!validComplaint(restored.complaint)||!validQueue(restored.queue))return null;
  if(restored.workshop&&typeof restored.workshop==='object'&&!Object.prototype.hasOwnProperty.call(restored.workshop,'lastTape'))restored.workshop.lastTape='';
  if(!validWorkshop(restored.workshop)||restored.workshop.entered&&!workshopAvailable(restored))return null;
  if(restored.keyroom&&typeof restored.keyroom==='object'&&!Object.prototype.hasOwnProperty.call(restored.keyroom,'lastPiece'))restored.keyroom.lastPiece='';
  if(!validKeyroom(restored.keyroom)||restored.keyroom.entered&&!keyAvailable(restored))return null;
  if(!validPatrol(restored.patrol)||restored.patrol.entered&&!patrolAvailable(restored))return null;
  if(!validGauge(restored.gauge)||restored.gauge.entered&&!gaugeAvailable(restored))return null;
  if(!validScreen(restored.screen)||restored.screen.entered&&!screenAvailable(restored))return null;
  if(!validDock(restored.dock)||restored.dock.entered&&!dockAvailable(restored))return null;
  if(restored.transit.entered&&!transitAvailable(restored))return null;
  if(restored.bottle.entered&&!bottleAvailable(restored))return null;
  if((restored.pias.entered||restored.pias.route)&&!piasAvailable(restored))return null;
  if(restored.queue.ticket&&!queueAvailable(restored))return null;
  if(!('payroll' in state))restored.payroll=newPayroll();
  if(!validPayroll(restored.payroll))return null;
  if(!('recording' in state))restored.recording=newRecording();
  if(!validRecording(restored.recording))return null;
  if (!('film' in state)) restored.film=newFilm();
  if(!validFilm(restored.film))return null;
  if (!('bureau' in state)) restored.bureau=newBureau();
  if(!validBureau(restored.bureau)) return null;
  if (!('print' in state)) restored.print=newPrint();
  if(!validPrint(restored.print))return null;
  if (!('shred' in state)) restored.shred=newShred();
  const shred=normalizeShred(restored.shred);if(!shred)return null;restored.shred=shred;
  if (!('loft' in state)) restored.loft = newLoft();
  const loft=normalizeLoft(restored.loft);
  if(!loft)return null;
  restored.loft=loft;
  if (!('collar' in state)) restored.collar = newCollar();
  if (!validCollar(restored.collar)) return null;
  if (!('meal' in state)) restored.meal = newMeal();
  if (!validMeal(restored.meal)) return null;
  if (!('witness' in state)) restored.witness = newWitness();
  const normalizedWitness=normalizeWitness(restored.witness);
  if(!normalizedWitness)return null;
  restored.witness=normalizedWitness;
  if (!('trail' in state)) restored.trail = newTrail();
  if (!validTrail(restored.trail)) return null;
  if (!('magnet' in state)) restored.magnet = newMagnet();
  if (!validMagnet(restored.magnet)) return null;
  if (!('clock' in state)) restored.clock = newClock();
  if (!validClock(restored.clock)) return null;
  if (!('turn' in state)) restored.turn = newTurn();
  const turn=normalizeTurn(restored.turn);
  if (!turn) return null;
  restored.turn=turn;
  if (!('shade' in state)) restored.shade = newShade();
  const shade=normalizeShade(restored.shade);
  if (!shade) return null;
  restored.shade=shade;
  if (!('brake' in state)) restored.brake = newBrake();
  if (!validBrake(restored.brake)) return null;
  if (!('rope' in state)) restored.rope = newRope();
  if (!validRope(restored.rope)) return null;
  if (!('mail' in state)) restored.mail = newMail();
  if (!validMail(restored.mail)) return null;
  if (!('water' in state)) restored.water = newWater();
  if (!validWater(restored.water)) return null;
  if(!('shutter' in state))restored.shutter=newShutter();
  if(!validShutter(restored.shutter,restored.seed))return null;
  if(!('echo' in state))restored.echo=newEcho();
  if(!validEcho(restored.echo))return null;
  if(!('platform' in state))restored.platform=newPlatform();
  if(!validPlatform(restored.platform))return null;
  if(!('vent' in state))restored.vent=newVent();
  if(!validVent(restored.vent))return null;
  if(!('service' in state))restored.service=newService();
  if(!('baggageOutcome' in state))restored.baggageOutcome=null;
  if(!validService(restored.service)||!['rini','clerk',null].includes(restored.baggageOutcome))return null;
  return restored;
}

function accepted(state: HotelState, message: string, evidence?: HotelEvidence, cue?: HotelEffect['cue']): HotelEffect {
  state.lastAction = message.slice(0,500);
  return { ok: true, message, evidence, cue };
}
const rejected = (message: string): HotelEffect => ({ ok: false, message });

export function hotelAction(state: HotelState, action: HotelAction, mirrorWatched = false, player?: HotelPoint & {yaw?:number}): HotelEffect {
  if (!state.active) return rejected('Perjalanan penginapan sedang tidak aktif.');
  if(action.kind==='focus'){
    if(!HOTEL_FOCUS.includes(action.focus))return rejected('Kasus itu tidak tercatat.');
    state.focus=action.focus;
    return accepted(state,'Fokus kasus diperbarui. '+hotelObjective(state).title);
  }
  if(action.kind==='transit'){const effect=transitAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='bottle'){const effect=bottleAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='pias'){const effect=piasAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='dock'){const effect=dockAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='screen'){const effect=screenAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='gauge'){const effect=gaugeAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='patrol'){const effect=patrolAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='keyroom'){const effect=keyAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='workshop'){const effect=workshopAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='queue'){const effect=queueAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='complaint'){const effect=complaintAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='payroll'){const effect=payrollAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='recording'){const effect=recordingAction(state,action.action,player);if(effect.message)state.lastAction=effect.message;return effect;}
  if(action.kind==='renovation'){const effect=renovationAction(state,action.action,player);state.lastAction=effect.message;return effect;}
  if(action.kind==='film'){const effect=filmAction(state,action.action,player);state.lastAction=effect.message;return effect;}
  if(action.kind==='bureau'){const effect=bureauAction(state,action.action,player);state.lastAction=effect.message;return effect;}
  if(action.kind==='print'){const effect=printAction(state,action,player);if(effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if(action.kind==='shred'){const effect=shredAction(state,action,player);if(effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if (action.kind === 'loft') {
    const effect=loftAction(state,action,player);
    if(effect.message)state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'collar') {
    const effect=collarAction(state,action,player);
    if(effect.message)state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'meal') {
    const effect=mealAction(state,action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'witness') {
    const effect=witnessAction(state,action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'trail') {
    const effect=trailAction(state,action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'magnet') {
    const effect=magnetAction(state,action.action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'clock') {
    const effect=clockAction(state,action.action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'turn') {
    const effect=turnAction(state,action.action,player);
    state.lastAction=effect.message.slice(0,500);
    return effect;
  }
  if (action.kind === 'shade') {
    const effect = shadeAction(state, action.action, player);
    state.lastAction = effect.message;
    return effect;
  }
  if (action.kind === 'brake') {
    const effect = brakeAction(state, action.action, player);
    if (effect.ok && effect.message) state.lastAction = effect.message;
    return effect;
  }
  if (action.kind === 'rope') {
    const effect = ropeAction(state, action.action, player);
    if (effect.ok && effect.message) state.lastAction = effect.message;
    return effect;
  }
  if (action.kind === 'mail') {
    const effect = mailAction(state, action.action, player);
    if (effect.ok && effect.message) state.lastAction = effect.message;
    return effect;
  }
  if (action.kind === 'water') {
    const effect = waterAction(state, action.action, player);
    if (effect.ok && effect.message) state.lastAction = effect.message;
    return effect;
  }
  if(action.kind==='shutter'){const effect=shutterAction(state,action.action,player);if(effect.ok&&effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if(action.kind==='echo'){const effect=echoAction(state,action.action,player);if(effect.ok&&effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if(action.kind==='platform'){const effect=platformAction(state,action.action);if(effect.ok&&effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if(action.kind==='vent'){const effect=ventAction(state,action.action,mirrorWatched);if(effect.ok&&effect.message)state.lastAction=effect.message.slice(0,500);return effect;}
  if(action.kind==='service'){const effect=serviceAction(state,action,mirrorWatched);if(effect.ok)state.lastAction=effect.message.slice(0,500);return effect;}
  switch (action.kind) {
    case 'ledger':
      state.ledger = true;
      return accepted(state, state.finished ? HOTEL_CHECKOUT_TEXT : HOTEL_LEDGER_TEXT, {
        id: 'hotel_ledger27', title: 'Buku Tamu · Budi Kamar 307', note: state.finished ? HOTEL_CHECKOUT_TEXT : HOTEL_LEDGER_TEXT,
      });
    case 'peek':
      if (state.announced) return accepted(state, 'Koridor sudah kosong. Kunci Budi kembali ke rak setelah ia turun.');
      state.peeked = true;
      state.knock = { phase: 'apparition', elapsed: 0, door: '301', count: 0 };
      state.ghost = { ...HOTEL_APPARITION };
      return accepted(state, 'Ada tamu tepat di luar pintu. Amati melalui lubang intip dari kamar jaga.', undefined, 'appear');
    case 'observe_peek':
      if (state.knock.phase !== 'apparition' || state.announced) return rejected('Lubang intip menghadap koridor yang kosong.');
      state.observed = true;
      startKnocking(state);
      return accepted(state, 'Tamu masuk ke kamar 301. Tiga gerak gagang mendahului pintu terbuka. Amati dari kamar jaga sebelum menyeberang.', {
        id: 'hotel_guest27', title: 'Tiga Ketukan Tamu', note: 'Tamu menampakkan diri di luar kamar jaga. Tiga gerak gagang pintu 301 mendahului langkahnya di koridor. Kamar jaga dan ceruk menjaga jarak aman.',
      });
    case 'take_postcard':
      state.postcard = true;
      return accepted(state, HOTEL_POSTCARD_TEXT, { id: 'hotel_postcard27', title: 'Kartu Pos Kamar 307', note: HOTEL_POSTCARD_TEXT });
    case 'inspect_window':
      if (!isRoom(action.room)) return rejected('Jendela itu tidak tercatat pada koridor ini.');
      if (!state.postcard) return rejected('Kartu pos lama ada di meja kamar jaga. Bawa gambarnya untuk membandingkan jendela.');
      if (!state.ledger) return rejected('Baca buku tamu di lobi agar nama dan nomor kamar lama tercatat.');
      if (!state.observed) return rejected('Petugas meninggalkan petunjuk di lubang intip kamar jaga. Amati sosok di luar sebelum menyusuri koridor.');
      state.windowsSeen[action.room] = true;
      if (action.room !== '302') {
        return accepted(state, action.room === '301'
          ? 'Dari jendela 301, jam peron berada di kanan menara air. Dua patokan pada kartu pos belum sejajar.'
          : 'Dari jendela 303, jam peron berada di kiri menara air. Dua patokan pada kartu pos belum sejajar.');
      }
      state.identified = true;
      return accepted(state, 'Jam peron tepat di bawah menara air, di antara kedua tiangnya. Kamar 302 sekarang adalah kamar 307 pada kartu pos.', {
        id: 'hotel_window27', title: 'Jendela Kamar Lama 307', note: 'Hanya jendela kamar 302 menempatkan jam peron di bawah menara air, di antara dua tiangnya. Dua patokan cocok dengan kartu pos lama.',
      });
    case 'open_room':
      if (!isRoom(action.room)) return rejected('Nomor kamar itu tidak ada di koridor.');
      state.roomOpen[action.room] = true;
      return accepted(state, `Pintu kamar ${action.room} terbuka. Bandingkan pemandangan jendelanya dengan kartu pos.`, undefined, 'door');
    case 'take_list':
      if (!state.identified || !state.roomOpen['302']) return rejected('Cocokkan kartu pos dengan jendela kamar ini untuk memastikan daftar milik tamu 307.');
      state.list = true;
      return accepted(state, HOTEL_LIST_TEXT, { id: 'hotel_list27', title: 'Daftar Jemputan Budi', note: HOTEL_LIST_TEXT });
    case 'staff_latch':
      state.staffOpen = true;
      return accepted(state, 'Gerendel tangga servis terlepas. Turun ke gang peron dari sisi timur koridor, lalu kembali lewat pintu yang sama.', undefined, 'door');
    case 'announce':
      if (!state.list) return rejected('Nama pada daftar jemputan di kamar lama 307 harus ditemukan sebelum memanggil tamu.');
      if (state.announced) return accepted(state, state.finished ? HOTEL_CHECKOUT_TEXT : 'Budi sedang turun. Amati tangga tamu dan rak kunci dari lobi.');
      state.announced = true;
      state.knock = { phase: 'settled', elapsed: 0, door: '301', count: 0 };
      state.ghost = { ...HOTEL_GHOST_PATH[0] };
      return accepted(state, '“Budi, jemputan shift pagi menunggu di peron.” Langkah terdengar dari lantai tiga. Amati tangga tamu dan rak kunci.', undefined, 'departure');
    case 'checkout':
      return accepted(state, state.finished ? HOTEL_CHECKOUT_TEXT : state.keyReturned
        ? 'Kunci Budi sudah tergantung di rak. Ia sedang berjalan menyeberang ke peron.'
        : state.announced ? 'Nama Budi sudah dipanggil. Ia sedang turun menuju rak kunci.' : HOTEL_LEDGER_TEXT);
    case 'hint':
      state.hints = Math.min(3, state.hints + 1);
      return accepted(state, hotelHint(state));
  }
}

function nearHauntedDoor(player: HotelPoint): boolean {
  const door = HOTEL_ROOMS['301'].door;
  return Math.hypot(player.x - door.x, player.z - door.z) <= 2.75;
}

function startKnocking(state: HotelState, player?: HotelPoint): void {
  // The haunted door closes between passes, with clearance for its swinging leaf.
  state.roomOpen['301'] = Boolean(player && nearHauntedDoor(player));
  state.knock = { phase: 'knocking', elapsed: 0, door: '301', count: 0 };
  state.ghost = { ...HOTEL_GHOST_PATH[0] };
}

function hotelHint(state: HotelState): string {
  if(state.focus!=='auto'||state.transit.entered||state.bottle.entered||state.bottle.reference||state.pias.entered||state.pias.reference||state.shutter.started||state.water.started||state.mail.started||state.rope.started||state.brake.started||state.shade.started||state.turn.started||state.clock.started||state.magnet.started||state.trail.started||state.witness.started||state.meal.started||state.collar.started||state.loft.started||state.shred.started||state.print.started||state.bureau.started||state.film.started||state.renovation.started||state.recording.started||state.payroll.started||state.payroll.warehouse||state.complaint.started||state.complaint.reference||state.dock.reference||state.dock.entered||state.screen.reference||state.screen.entered||state.gauge.reference||state.gauge.entered||state.patrol.reference||state.patrol.entered||state.keyroom.reference||state.keyroom.entered||state.workshop.reference||state.workshop.entered||state.queue.ticket||state.queue.reference)return hotelObjective(state).detail;
  if(state.echo.started)return echoObjective(state.echo).detail;
  if(state.platform.started)return platformObjective(state.platform).detail;
  if(state.vent.visited.fan&&!state.vent.restored)return ventObjective(state.vent).detail;
  if(state.finished || state.service.witness&&!state.service.roofLatch)return serviceObjective(state.service).detail;
  if (!state.ledger) return 'Buku tamu ada di meja resepsionis lobi, tepat di sebelah rak kunci.';
  if (!state.observed) return 'Naik tangga tamu di sisi barat. Masuk kamar jaga dan gunakan lubang intip pintunya.';
  if (!state.postcard) return 'Ambil kartu pos dari meja di dalam kamar jaga.';
  if (!state.identified) return state.hints < 3
    ? 'Bandingkan jam peron dan dua tiang menara air dari jendela ketiga kamar. Ada ceruk aman di sisi selatan koridor.'
    : 'Jendela kamar 302 menempatkan jam tepat di bawah menara air. Bawa kartu pos dan periksa jendelanya.';
  if (!state.list) return 'Daftar jemputan ada di meja kamar 302, dekat jendela yang cocok.';
  if (!state.announced) return 'Kembali ke lobi dan gunakan mikrofon pengeras suara di meja resepsionis.';
  return state.finished ? HOTEL_CHECKOUT_TEXT : 'Tunggu di lobi. Budi turun lewat tangga tamu, mengembalikan kunci, lalu berjalan menuju peron.';
}

export function hotelObjective(state: HotelState): { title: string; detail: string } {
  if(state.focus!=='auto'||state.transit.entered||state.bottle.entered||state.bottle.reference||state.pias.entered||state.pias.reference||state.shutter.started||state.water.started||state.mail.started||state.rope.started||state.brake.started||state.shade.started||state.turn.started||state.clock.started||state.magnet.started||state.trail.started||state.witness.started||state.meal.started||state.collar.started||state.loft.started||state.shred.started||state.print.started||state.bureau.started||state.film.started||state.renovation.started||state.recording.started||state.payroll.started||state.payroll.warehouse||state.complaint.started||state.complaint.reference||state.dock.reference||state.dock.entered||state.screen.reference||state.screen.entered||state.gauge.reference||state.gauge.entered||state.patrol.reference||state.patrol.entered||state.keyroom.reference||state.keyroom.entered||state.workshop.reference||state.workshop.entered||state.queue.ticket||state.queue.reference){
    switch(hotelFocus(state)){
      case 'transit':return transitObjective(state.transit);
      case 'bottle':return bottleObjective(state.bottle);
      case 'pias':return piasObjective(state.pias);
      case 'dock':return dockObjective(state.dock);
      case 'screen':return state.screen.reported?dockObjective(state.dock):screenObjective(state.screen);
      case 'gauge':return state.gauge.reported?screenObjective(state.screen):gaugeObjective(state.gauge);
      case 'patrol':return state.patrol.reported?gaugeObjective(state.gauge):patrolObjective(state.patrol);
      case 'keyroom':return state.keyroom.reported?patrolObjective(state.patrol):keyObjective(state.keyroom);
      case 'workshop':return state.workshop.reported?keyObjective(state.keyroom):workshopObjective(state.workshop);
      case 'queue':return state.queue.reported?workshopObjective(state.workshop):queueObjective(state.queue);
      case 'complaint':return state.complaint.reported?queueObjective(state.queue):complaintObjective(state.complaint);
      case 'warehouse':case 'payroll':return state.payroll.reported?complaintObjective(state.complaint):payrollObjective(state.payroll);
      case 'recording': return state.recording.reported?payrollObjective(state.payroll):recordingObjective(state.recording);
      case 'renovation': return state.renovation.reported&&!state.recording.listed?recordingObjective(state.recording):renovationObjective(state.renovation);
      case 'film': return state.film.reported&&!state.renovation.note?renovationObjective(state.renovation):filmObjective(state.film);
      case 'bureau': return state.bureau.reported&&!state.film.indexed?{title:'Laporan 10.00 · Pintu belakang Loket B',detail:filmObjective(state.film).detail}:bureauObjective(state.bureau);
      case 'print':
        if(state.print.reportRead)return {title:'Register 09.45 · Biro Arsip Pusat',detail:'Lewati pintu belakang di halaman percetakan. Baca salinan register di loket biro.'};
        if(!state.print.started&&(!state.shred.recorded||!state.shred.reportRead))return hotelObjective({...state,focus:'shred'});
        return printObjective(state.print);
      case 'shred':
        if(!state.shred.started&&(!state.loft.recorded||!state.loft.reportRead))return hotelObjective({...state,focus:'loft'});
        if(state.shred.reportRead&&!state.print.briefed)return{title:'Sobekan yang Kembali selesai · 09.30',detail:'Lewati gang selatan halaman pemusnahan menuju RUMAH PERCETAKAN. Rujukan surat mengantar ke register distribusi asli.'};
        return shredObjective(state.shred);
      case 'loft':
        if(!state.loft.started&&(!state.collar.recorded||!state.collar.reportRead))return hotelObjective({...state,focus:'collar'});
        if(state.loft.reportRead&&!state.shred.briefed)return{title:'Langkah di Atas selesai · 09.15',detail:'Lewati gang selatan halaman bengkel menuju RUMAH PEMUSNAHAN BERKAS. Salinan rujukan mengantar ke surat perintah yang disobek.'};
        return loftObjective(state.loft);
      case 'collar':
        if(!state.collar.started&&(!state.meal.recorded||!state.meal.reportRead))return hotelObjective({...state,focus:'meal'});
        if(state.collar.reportRead&&!state.loft.briefed)return{title:'Nama di Kerah selesai · 09.00',detail:'Lewati gang selatan halaman Rumah Seragam menuju BENGKEL DAN LOTENG. Bawa rujukan seragam ke pos penerimaan.'};
        return collarObjective(state.collar);
      case 'meal':
        if(!state.meal.started&&!state.witness.recorded)return hotelObjective({...state,focus:'witness'});
        if(state.meal.reportRead&&!state.collar.briefed)return{title:'Bekal Meja Empat selesai · 08.45',detail:'Lewati gang selatan halaman kantin menuju RUMAH SERAGAM. Pos penerimaan membuka pemeriksaan pakaian Darman.'};
        return mealObjective(state.meal);
      case 'witness':
        if(!state.witness.started&&!state.trail.recorded)return hotelObjective({...state,focus:'trail'});
        if(state.witness.reportRead&&!state.meal.briefed)return{title:'Saksi yang Disela selesai · 08.30',detail:'Lewati gang selatan halaman kesaksian menuju KANTIN PAGI. Pos kupon menerima rujukan dari pernyataan yang telah dicatat.'};
        return witnessObjective(state.witness);
      case 'trail':
        if(!state.trail.started&&!state.magnet.recorded)return hotelObjective({...state,focus:'magnet'});
        if(state.trail.reportRead&&!state.witness.briefed)return{title:'Jejak yang Menunggu selesai · 08.15',detail:'Lewati gang selatan serambi menuju BALAI KESAKSIAN. Bawa catatan pengembalian petugas ke pos penerimaan.'};
        return trailObjective(state.trail);
      case 'magnet':
        if(!state.magnet.started&&!state.clock.recorded)return hotelObjective({...state,focus:'clock'});
        if(state.magnet.reportRead&&!state.trail.briefed)return{title:'Kutub Berlawanan selesai · 08.00',detail:'Lewati bukaan selatan JALAN PAGI menuju RUMAH CUCI SEPATU. Bawa lembar pemeriksaan dinamo ke pos penitipan.'};
        return magnetObjective(state.magnet);
      case 'clock':
        if(!state.clock.started&&!state.turn.recorded)return hotelObjective({...state,focus:'turn'});
        if(state.clock.reportRead&&!state.magnet.briefed)return{title:'Detik yang Tertinggal selesai · 07.45',detail:'Lewati bukaan selatan halaman laporan menuju HALAMAN DINAMO. Bawa lembar pencatatan ke pos kumparan.'};
        return clockObjective(state.clock);
      case 'turn':
        if(!state.turn.started&&!state.shade.recorded)return hotelObjective({...state,focus:'shade'});
        if(state.turn.reportRead&&!state.clock.briefed)return{title:'Putaran Terakhir selesai · 07.30',detail:'Lewati halaman laporan menuju RUMAH JAM GERBANG di selatan. Bawa salinan serah terima ke pos jam.'};
        return turnObjective(state.turn);
      case 'shade':
        if (!state.shade.started && !state.brake.recorded) return hotelObjective({...state,focus:'brake'});
        if(state.shade.reportRead&&!state.turn.briefed)return{title:'Bayangan Kedua selesai · 07.15',detail:'Lewati sisi meja laporan menuju bukaan selatan PAVILIUN GERBANG. Bawa salinan serah terima ke lobi barat.'};
        return shadeObjective(state.shade);
      case 'brake':
        if (!state.brake.started && !state.rope.copyTaken) {
          if (!state.rope.started && !state.mail.receiptTaken) {
            if (!state.mail.started && !state.water.letterReceived) return {title:'Terima surat shift pagi dari kurir',detail:waterObjective(state.water).detail};
            return {title:'Ambil tanda terima distribusi dahulu',detail:mailObjective(state.mail).detail};
          }
          return {title:'Ambil salinan pengesahan porter dahulu',detail:ropeObjective(state.rope).detail};
        }
        if (state.brake.reportRead && !state.shade.briefed) return {title:'Rem Terakhir selesai · 07.00',detail:'Lewati bukaan selatan halaman laporan menuju HALAMAN PENJEMPUTAN. Bawa kartu keluar ke pos kanopi.'};
        return brakeObjective(state.brake);
      case 'rope':
        if (!state.rope.started && !state.mail.receiptTaken) {
          if (!state.mail.started && !state.water.letterReceived) return {title:'Terima surat shift pagi dari kurir',detail:waterObjective(state.water).detail};
          return {title:'Ambil tanda terima distribusi dahulu',detail:mailObjective(state.mail).detail};
        }
        if (state.rope.reportRead && !state.brake.briefed) return {title:'Ujung Tali selesai · 06.45',detail:'Dari sisi timur halaman laporan, ikuti jejak roda menuju RUMAH TROLI. Bawa salinan Seno ke pos kaca.'};
        return ropeObjective(state.rope);
      case 'mail':
        if (!state.mail.started && !state.water.letterReceived) return {title:'Terima surat shift pagi dari kurir', detail:waterObjective(state.water).detail};
        if (state.mail.reportRead && !state.rope.briefed) return {title:'Alamat yang Hilang selesai · 06.30',detail:'Dari halaman kurir pagi, lewati bukaan selatan menuju BALAI MUAT PAGI. Bawa tanda terima ke pos pengerek.'};
        return mailObjective(state.mail);
      case 'water':
        if (state.water.reportRead && !state.mail.briefed) return {title:'Genangan Terakhir selesai · 06.15', detail:'Dari gerbang penerimaan, masuk cabang selatan gang ke KANTOR DISTRIBUSI. Bawa surat shift pagi ke loket masuk.'};
        return waterObjective(state.water);
      case 'shutter':
        if (state.shutter.reportRead && !state.water.briefed) {
          return { title: 'Pintu Setengah selesai · 06.00', detail: 'Dari meja laporan, lewati bukaan timur halaman bongkar. Bel shift pagi berbunyi di seberang titian. Baca papan penerimaan untuk memulai Genangan Terakhir.' };
        }
        return shutterObjective(state.shutter);
      case 'echo': return echoObjective(state.echo);
      case 'platform': return platformObjective(state.platform);
      case 'vent': return ventObjective(state.vent);
      case 'mirror': return serviceObjective(state.service);
      case 'guest': return guestObjective(state);
    }
  }
  if(state.echo.started)return echoObjective(state.echo);
  if(state.platform.started)return platformObjective(state.platform);
  if(state.vent.visited.fan && !state.vent.restored || state.vent.restored && state.finished && state.service.roofLatch)return ventObjective(state.vent);
  if(state.service.roofLatch&&!state.vent.visited.fan)return {title:'Periksa tangga bawah laundry',detail:'Jalur servis sudah terbuka. Kembali ke laundry lantai dua dan ikuti papan RUANG KIPAS B1 di belakang troli.'};

  if (state.finished && !state.service.witness) {
    return { title: 'Budi sudah dijemput · Periksa laundry', detail: 'Buku tamu mencatat jam keluar 05.10. Di belakang rak kunci, lift servis menuju saksi laundry lantai 2.' };
  }
  if (state.finished || state.service.witness && !state.service.roofLatch) return serviceObjective(state.service);
  return guestObjective(state);
}

function guestObjective(state: HotelState): {title:string;detail:string} {
  if(state.finished)return {title:'Budi sudah dijemput · 05.10',detail:HOTEL_CHECKOUT_TEXT};
  if (state.announced) return { title: state.keyReturned ? 'Ikuti Budi menuju peron' : 'Amati Budi turun ke lobi', detail: state.keyReturned ? 'Kuncinya sudah kembali. Budi menyeberangi gang menuju jemputan di peron.' : 'Dari meja resepsionis, lihat tangga tamu. Budi akan mengembalikan kunci sebelum menyeberang ke peron.' };
  if (state.list) return { title: 'Panggil jemputan Budi', detail: 'Bawa daftar jemputan ke pengeras suara lobi. Tangga servis di timur dapat dibuka dari dalam sebagai jalan pulang.' };
  if (state.identified) return { title: 'Ambil daftar jemputan', detail: 'Kamar 302 adalah bekas kamar 307. Periksa daftar di meja dekat jendelanya.' };
  if (!state.ledger) return { title: 'Baca buku tamu penginapan', detail: 'Seberangi gang dari peron menuju meja resepsionis. Buku tamu berada di sebelah rak kunci.' };
  if (!state.observed) return { title: 'Intip koridor lantai tiga', detail: 'Naik tangga tamu di sisi barat. Lubang intip kamar jaga memberi tempat aman untuk mengamati tamu.' };
  if (!state.postcard) return { title: 'Ambil kartu pos kamar 307', detail: 'Kartu pos lama ada di meja kamar jaga. Ingat tiga gerak gagang sebelum menyeberangi koridor.' };
  return { title: 'Cocokkan dua patokan jendela', detail: 'Bandingkan jam peron dan menara air dengan kartu pos dari jendela 301, 302, dan 303. Berlindung di kamar jaga atau ceruk saat tamu melintas.' };
}

/** Chapter timers run only with active play, so modal/pause/reload preserve the knock phase. */
export function tickHotel(state: HotelState, rawDt: number, senses: HotelSenses): HotelEffect | null {
  if (!state.active || !senses.active || !Number.isFinite(rawDt) || rawDt <= 0) return null;
  const dt = Math.min(rawDt, .25);
  state.elapsed = Math.min(1e8, state.elapsed + dt);
  if (state.announced) {
    if (state.finished) return null;
    const end = hotelPathLength(HOTEL_DEPARTURE_PATH);
    state.departureDistance = Math.min(end, state.departureDistance + dt * DEPARTURE_SPEED);
    const keyWasReturned = state.keyReturned;
    state.keyReturned = state.departureDistance >= HOTEL_KEY_RETURN_DISTANCE;
    state.finished = state.departureDistance === end;
    if (state.finished) return accepted(state, HOTEL_CHECKOUT_TEXT, { id: 'hotel_checkout27', title: 'Budi · Jemputan Shift Pagi', note: HOTEL_CHECKOUT_TEXT }, 'departure');
    if (!keyWasReturned && state.keyReturned) return accepted(state, 'Budi menggantung kunci 307 di rak resepsionis, lalu berjalan menuju peron.', undefined, 'key');
    return null;
  }
  if (['dormant', 'apparition', 'settled'].includes(state.knock.phase)) return null;
  state.knock.elapsed += dt;
  if (state.knock.phase === 'recovery') {
    if (state.knock.elapsed >= 3) startKnocking(state, senses.player);
    return null;
  }
  if (state.knock.phase === 'knocking') {
    if (state.roomOpen['301'] && !nearHauntedDoor(senses.player)) state.roomOpen['301'] = false;
    const before = state.knock.count;
    state.knock.count = KNOCK_TIMES.filter(time => state.knock.elapsed >= time).length;
    if (state.knock.elapsed >= KNOCK_DURATION) {
      state.knock = { phase: 'crossing', elapsed: 0, door: '301', count: 3 };
      return { ok: true, message: 'Ketukan ketiga selesai. Pintu 301 terbuka ke koridor.', cue: 'door' };
    }
    return state.knock.count > before ? { ok: true, message: `Gagang pintu 301 bergerak ${state.knock.count}/3.`, cue: 'knock' } : null;
  }
  const duration = crossingDuration(state);
  const fraction = Math.min(1, state.knock.elapsed / duration);
  state.ghost = hotelPathPoint(HOTEL_GHOST_PATH, hotelPathLength(HOTEL_GHOST_PATH) * fraction);
  const safe = senses.safe ?? hotelIsSafe(senses.player);
  const upper = (senses.groundHeight ?? hotelGroundHeightAt(senses.player)) >= 4.5;
  if (state.difficulty !== 'explore' && !safe && upper && Math.hypot(state.ghost.x - senses.player.x, state.ghost.z - senses.player.z) < .9) {
    state.caught++;
    state.knock = { phase: 'recovery', elapsed: 0, door: '301', count: 0 };
    state.ghost = { ...HOTEL_GHOST_PATH[0] };
    return { ok: true, message: 'Tamu mengantarmu kembali ke kamar jaga. Kartu pos dan temuanmu masih dibawa. Tunggu tiga gerak gagang sebelum keluar lagi.', caught: true, recovery: { ...HOTEL_RECOVERY }, sanityPenalty: state.difficulty === 'hard' ? 12 : 7 };
  }
  if (fraction === 1) startKnocking(state, senses.player);
  return null;
}
