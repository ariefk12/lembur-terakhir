import {transitAvailable,type TransitAction} from './transit-case';
import {transitPanel,type TransitPanel} from './transit-ui';
import {bottlePanel,type BottlePanel} from './bottle-ui';
import {bottleAvailable,type BottleAction} from './bottle-case';
import {piasPanel,previewPiasLens,type PiasPanel} from './pias-ui';
import {piasAvailable,type PiasAction} from './pias-case';
import {dockPanel,type DockPanel} from './dock-ui';
import {dockAvailable,type DockAction} from './dock-case';
import {screenPanel,type ScreenPanel} from './screen-ui';
import {screenAvailable,type ScreenAction} from './screen-case';
import {gaugePanel,type GaugePanel} from './gauge-ui';
import {gaugeAvailable,type GaugeAction} from './gauge-case';
import {patrolPanel,patrolStyles,darmanTimeline,type PatrolPanel} from './patrol-ui';
import type {PatrolAction} from './patrol-case';
import {keyPanel,keyStyles,type KeyPanel} from './keyroom-ui';
import type {KeyAction} from './keyroom-case';
import {workshopPanel,workshopStyles,type WorkshopPanel} from './workshop-ui';
import type {WorkshopAction} from './workshop-case';
import {queuePanel,queueStyles,type QueuePanel} from './queue-ui';
import type {QueueAction} from './queue-case';
import {complaintStyles,complaintPanel,type ComplaintPanel} from './complaint-ui';
import type {ComplaintAction} from './complaint-case';
import {payrollPanel,chronology,type PayrollPanel} from './payroll-ui';
import type {PayrollAction} from './payroll-case';
import {makePinnedNote,type ShiftMessage} from './shift-messages';
import {drawRecordingClips,recordingPanel,recordingStep,clipAtEnd} from './recording-ui';
import {isRecordingStep,labelNote,manifestNote,recordingReport,recordingStations,slips,type Channel,type RecordingAction} from './recording-case';
import {bayPanel,drawRenovationPlan,planKeys,planPanel} from './renovation-ui';
import {copyNote,ledgerRows,ratriNote,renovationReport,renovationStations,surveyNote,type Bay,type RenovationAction} from './renovation-case';
import {isReadingPanel,DocumentReader,drawSignatures,signatureSample} from './document-reader';
import {filmFrames,filmStations,indexNote,stripNote,bookNote,filmReport,sleeveLabels,type FilmAction} from './microfilm-case';
import {registerText,slipText,finalReport} from './bureau-case';
import {renderPrintPanel,PrintLiveControls,type PrintPanel,type PrintControlReach} from './hotel-print-ui';
import {renderShredPanel,ShredLiveControls,newShredCompare,type ShredCompareState,type ShredPanel,type ShredControlReach} from './hotel-shred-ui';
import {renderLoftPanel,LoftLiveControls,type LoftPanel,type LoftControlReach} from './hotel-loft-ui';
import {renderCollarPanel,CollarLiveControls,type CollarPanel,type CollarControlReach} from './hotel-collar-ui';
import {renderMealPanel,MealLiveControls,type MealPanel,type MealControlReach} from './hotel-meal-ui';
import {renderWitnessPanel,type WitnessPanel} from './hotel-witness-ui';
import type {WitnessAction,WitnessTopic,WitnessFact,WitnessProofId} from './hotel-witness-case';
import {TRAIL_INSTRUCTIONS,TRAIL_SHOES,trailStatus,trailInspection,trailSoleClue,trailRepairClue,trailShoeInspection,trailReport} from './hotel-trail-case';
import {MAGNET_COILS,MAGNET_RAILS,MAGNET_BAY} from './hotel-magnet-layout';
import {MAGNET_INSTRUCTIONS,magnetInspection,magnetPlateInspection,magnetReport,magnetControlPoint,magnetCoilOptions,magnetIsolationChecklist,magnetForces,type MagnetAction} from './hotel-magnet-case';
import {CLOCK_GEAR_INPUT,CLOCK_GEAR_SLOTS,CLOCK_GEAR_SPECS} from './hotel-clock-layout';
import {CLOCK_INSTRUCTIONS,clockInspection,clockGearInspection,clockReport,clockControlPoint,clockMotorOptions,clockPreferredMotorAction,clockGearTrain,clockGearLocation,clockTrialChecklist,clockTrialProgress,type ClockAction} from './hotel-clock-case';
import {TURN_SECTOR_LABELS,TURN_CENTER} from './hotel-turn-layout';
import {TURN_INSTRUCTIONS,turnPaperText,turnInspection,turnReport,turnControlPoint,turnMotorOptions,turnPreferredMotorAction,turnGhostPoint,turnTrayPoint,turnSectorPoint,type TurnAction} from './hotel-turn-case';
import {SHADE_TICKET,SHADE_BOOK,shadeReport,shadeCanopyReading,type ShadeAction} from './hotel-shade-case';
import {SHADE_DESTINATIONS} from './hotel-shade-layout';
import {ROPE_ORIGINAL, ropeReport, ropeHookInspection, ropeRigStatus, type RopeAction} from './hotel-rope-case';
import {BRAKE_BOOK, BRAKE_TRACE, BRAKE_TRACE_DATA, BRAKE_WHEELS, brakePrintMarks, brakePrintStatus, brakeReport, brakeInspection, type BrakeAction} from './hotel-brake-case';
import {gameStorage} from './game-storage';
import type {HotelGuideMode} from './hotel-route-beacon';
import {MAIL_ENVELOPE, MAIL_BOOK, MAIL_ENVELOPE_CLUES, MAIL_ROUTE_ROWS, mailReport, type MailAction} from './hotel-mail-case';
import {waterReport} from './hotel-water-case';
import {shutterReport} from './hotel-shutter-case';
import {HOTEL_CASES, hotelFocus, hotelCaseTitle, hotelCaseProgress, type HotelFocus} from './hotel-focus';
import {echoReport} from './hotel-echo-case';
import {PLATFORM_BRIEFING, platformReport} from './hotel-platform-case';
import {
  HOTEL_CHECKOUT_TEXT, HOTEL_LEDGER_TEXT, HOTEL_LIST_TEXT, HOTEL_POSTCARD_TEXT, hotelObjective,
  type HotelAction, type HotelRoom, type HotelState,
} from './hotel-case';
import {VENT_NOTE,type VentAction} from './hotel-vent-case';
import { renderJourneyMap } from './journey-map';

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]!));

export type HotelPanel = TransitPanel | BottlePanel | PiasPanel | DockPanel | ScreenPanel | GaugePanel | PatrolPanel | KeyPanel | WorkshopPanel | 'workshopSign' | QueuePanel | ComplaintPanel | PayrollPanel | 'recordingManifest' | 'recordingClips' | 'recordingDesk' | 'renovationNote' | 'renovationPlans' | 'renovationObserve' | `renovationBay${Bay}` | 'renovationDesk' | 'filmIndex' | 'filmReader' | 'filmSleeve' | 'filmDesk' | 'bureauDesk' | 'notes' | 'ledger' | 'postcard' | 'window' | 'list' | 'checkout' | 'lift' | 'probe' | 'ventNote' | 'echoReport' | 'shutterReport' | 'waterReport' | 'mailEnvelope' | 'mailBook' | 'mailReport' | 'mailCompare' | 'ropeOriginal' | 'ropeReport' | 'ropeHooks' | 'ropeHook1' | 'ropeHook2' | 'brakeBook' | 'brakeTrace' | 'brakePrint' | 'brakeReport' | 'brakeInspect' | 'shadeTicket' | 'shadeBook' | 'shadeCompare' | 'shadeReport' | 'shadeCanopyA' | 'shadeCanopyB' | 'shadeCanopies' | 'turnInstructions' | 'turnDoc' | 'turnInspect' | 'turnReport' | 'clockInstructions' | 'clockInspect' | 'clockGears' | 'clockReport' | 'magnetInstructions' | 'magnetInspect' | 'magnetPlates' | 'magnetReport' | 'trailInstructions' | 'trailInspect' | 'trailSoles' | 'trailRepair' | 'trailShoes' | 'trailShoeA' | 'trailShoeB' | 'trailShoeC' | 'trailReport' | WitnessPanel | MealPanel | CollarPanel | LoftPanel | ShredPanel | PrintPanel;
export interface HotelUIContext extends MealControlReach, CollarControlReach, LoftControlReach, ShredControlReach, PrintControlReach {
  state: HotelState;
  active: boolean;
  clearView: boolean;
  magnetControlsReachable?: boolean;
  trailStatus?:string;
  trailInspection?:string;
  witnessCounterReachable?:boolean;
  witnessBoardReachable?:boolean;
  platformWatching?: boolean;
  echoWatching?: boolean;
  shutterWatching?: boolean;
  location: string;
  player?: {x:number;z:number};
  escortHint?: {x:number;y:number;angle:number;distance:number}|null;
}
interface HotelUICallbacks {
  onReadingChange?():void;
  pinned?():ShiftMessage|null;
  onAction(action: HotelAction): void;
  onExit(): void;
  onMap?(): void;
  onMapRoute?(id:string|null):boolean;
  hasMapRoute?():boolean;
  onGuide?(mode?: HotelGuideMode): void;
  onModalChange?(open: boolean): void;
  onBrakeWatch?(): void;
}

export class HotelUI {
  signLines:string[]=[];
  private hud: HTMLElement | null = null;
  private modal: HTMLElement | null = null;
  private context: HotelUIContext | null = null;
  private sheets=new DocumentReader();
  private playback:Channel|null=null;
  private playbackTimer=0;
  private darmanScroll:number|null=null;
  private chronologySource:string|null=null;
  private notesOrigin=false;
  private allFilesOpen=false;
  private dockSketch={overlay:true,zoom:false};
  private capSelection={sample:'',archive:0};
  private panel: HotelPanel | null = null;
  private windowRoom: HotelRoom | null = null;
  private message = '';
  private mailZoomed = false;
  private brakeSample:0|1|2|3=0;
  private brakeMeasure:{source:string;at:number}[]=[];
  private brakeScroll=0;
  private guideMode: HotelGuideMode = 'brief';
  private hudKey = '';
  private previousFocus: HTMLElement | null = null;
  private escortMarker: HTMLElement | null = null;
  private witnessProofTab='all';
  private mealControls:MealLiveControls|null=null;
  private loftControls:LoftLiveControls|null=null;
  private shredControls:ShredLiveControls|null=null;
  private printControls:PrintLiveControls|null=null;
  private shredCompare:ShredCompareState=newShredCompare();
  private loftSketchMode:'start'|'add'|'erase'='add';
  private collarControls:CollarLiveControls|null=null;
  private collarCompareSelection:'A'|'B'|'C'='A';
  private turnControls:HTMLElement|null=null;
  private turnControlsOpen=false;
  private turnControlsKey='';
  private turnControlNotice='';
  private turnOptionsKey='';
  private magnetControls:HTMLElement|null=null;
  private magnetControlsOpen=false;
  private magnetControlsKey='';
  private magnetControlNotice='';
  private magnetOptionsKey='';
  private trailStatusElement:HTMLElement|null=null;
  private trailStatusOpen=false;
  private clockControls:HTMLElement|null=null;
  private clockControlsOpen=false;
  private clockControlsKey='';
  private clockControlNotice='';
  private clockOptionsKey='';

  constructor(private callbacks: HotelUICallbacks) {
    window.addEventListener('resize',()=>{
      if(this.modal&&this.panel&&isReadingPanel(this.panel))this.sheets.restore(this.modal);
    },{passive:true});
    try { if (gameStorage.getItem('lembur_terakhir_guide_mode_v35') === 'route') this.guideMode = 'route'; } catch { /* The choice also works during this visit. */ }
    document.addEventListener('keydown', event => {
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (this.modal && (event.key === 'Escape' || event.code === 'KeyI')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const paper=this.modal.querySelector<HTMLDialogElement>('dialog[open]');
        if(paper){paper.close();return;}
        if(this.chronologySource&&event.key==='Escape')this.returnToBag();else this.close();
        return;
      }
      if(this.panel==='queueBoard'&&!this.notesOrigin&&['ArrowLeft','ArrowRight'].includes(event.key)){
        const b=this.modal?.querySelector<HTMLButtonElement>('[data-queue="'+(event.key==='ArrowLeft'?'prev':'next')+'"]');
        if(b){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat&&!b.disabled)b.click();return;}
      }
      if(this.panel==='claimPad' &&['ArrowLeft','ArrowRight'].includes(event.key)){
        const b=this.modal?.querySelector<HTMLButtonElement>('[data-complaint="'+(event.key==='ArrowLeft'?'left':'right')+'"]');
        if(b){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)b.click();return;}
      }
      if(this.panel==='payRoll'&&['ArrowLeft','ArrowRight'].includes(event.key)){
        const b=this.modal?.querySelector<HTMLButtonElement>('[data-payroll="'+(event.key==='ArrowLeft'?'back':'forward')+'"]');
        if(b){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)b.click();return;}
      }
      if(this.panel==='recordingClips'&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
        const channel=!this.context?.state.recording.synced && (event.target as HTMLElement)?.closest?.('[data-channel="B"]')?'B':'A';
        const op=recordingStep(channel,event.key==='ArrowLeft');
        const command=this.modal?.querySelector<HTMLButtonElement>('[data-recording="'+op+'"]');
        if(command){
          event.preventDefault();event.stopImmediatePropagation();
          if(!event.repeat&&!command.disabled)command.click();
          return;
        }
      }
      if(this.panel==='renovationPlans'&&planKeys[event.code]){
        const command=this.modal?.querySelector<HTMLButtonElement>('[data-renovation="'+planKeys[event.code]+'"]');
        if(command){
          event.preventDefault();event.stopImmediatePropagation();
          if(!event.repeat&&!command.disabled)command.click();
          return;
        }
      }
      if(this.panel==='filmReader'&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
        event.preventDefault();event.stopImmediatePropagation();
        if(!event.repeat)this.callbacks.onAction({kind:'film',action:event.key==='ArrowLeft'?'previous':'next'});
        return;
      }
      if(this.isProbeOpen()){
        const move:Record<string,VentAction>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
        if(move[event.key]){
          event.preventDefault();event.stopImmediatePropagation();
          if(!event.repeat)this.callbacks.onAction({kind:'vent',action:move[event.key]});
          return;
        }
      }
      if (this.modal && event.key === 'Tab') {
        this.trapFocus(event);
        return;
      }
      if (this.context?.active && !this.modal && !event.repeat && event.code === 'KeyI') {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.open('notes');
      }
    }, true);
  }

  private ensureHUD(): void {
    if (!document.getElementById('lt27-hotel-style')) {
      const style = document.createElement('style');
      style.id = 'lt27-hotel-style';
      style.textContent = patrolStyles+keyStyles+workshopStyles+queueStyles+complaintStyles+`
        #lt39-turn-controls{position:fixed;z-index:45;top:84px;right:10px;width:min(260px,calc(100vw - 24px));max-height:calc(100dvh - 300px);overflow:auto;padding:6px;box-sizing:border-box;border:1px solid #9ca87b;border-radius:5px;background:#19382ded;color:#f3e4b8;font:11px/1.35 monospace}
        #lt39-turn-controls[hidden]{display:none}#lt39-turn-controls button{font:inherit;min-height:44px;padding:5px 7px;border:1px solid #a7ad83;border-radius:4px;background:#35563e;color:#f3e4b8;cursor:pointer;touch-action:manipulation}#lt39-turn-controls>button{width:100%}#lt39-turn-controls .turn39-buttons{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:5px}#lt39-turn-controls .turn39-buttons>button:first-child{grid-column:1/-1;background:#647247}#lt39-turn-controls [data-unready]{background:#263b30}#lt39-turn-controls small{display:block;margin:5px 2px}#lt39-turn-controls button:focus-visible{outline:3px solid #f2db93;outline-offset:1px}
        @media(max-height:500px){#lt39-turn-controls{top:60px;max-height:calc(100dvh - 200px);width:230px}}
        #lt41-magnet-controls{position:fixed;z-index:45;top:84px;right:10px;width:min(270px,calc(100vw - 24px));max-height:calc(100dvh - 280px);overflow:auto;padding:6px;box-sizing:border-box;border:1px solid #9ca87b;border-radius:5px;background:#19382ded;color:#f3e4b8;font:11px/1.35 monospace}
        #lt41-magnet-controls[hidden]{display:none}#lt41-magnet-controls button{font:inherit;min-height:44px;min-width:44px;padding:5px;border:1px solid #a7ad83;border-radius:4px;background:#35563e;color:#f3e4b8;cursor:pointer;touch-action:manipulation}#lt41-magnet-controls>button{width:100%}#lt41-magnet-controls .magnet41-row{display:grid;grid-template-columns:22px repeat(3,minmax(44px,1fr));gap:4px;align-items:center;margin-top:4px}#lt41-magnet-controls button[aria-pressed="true"]{background:#647247;border-color:#fff0aa}#lt41-magnet-controls [data-unready]{opacity:.65}#lt41-magnet-controls [data-magnet-action="off"]{width:100%;margin-top:5px;background:#644d35}#lt41-magnet-controls small{display:block;margin:5px 2px}#lt41-magnet-controls button:focus-visible{outline:3px solid #f2db93;outline-offset:1px}
        @media(max-height:500px){#lt41-magnet-controls{top:60px;max-height:calc(100dvh - 196px);width:250px}}
        #lt27-hotel-modal .pay54-card{padding:10px 13px;margin:9px 0;border-left:3px solid #ba9a61;background:#e9dfbd;color:#28322a;overflow-wrap:anywhere}
      #lt27-hotel-modal .pay54-card p{color:#25322b;line-height:1.55;margin:5px 0 0}#lt27-hotel-modal .pay54-card small{color:#485647;letter-spacing:.06em}
      #lt27-hotel-modal .meal43-diagram{border:1px solid #879d83;padding:7px;line-height:1.6}#lt27-hotel-modal .meal43-panels{display:grid;grid-template-columns:1fr 1fr;gap:5px}#lt27-hotel-modal .meal43-panels span{padding:5px;background:#203e32}
        #lt27-hotel-modal .witness43-quote{position:sticky;top:0;z-index:3;max-height:min(34dvh,260px);overflow:auto;border:1px solid #b1ac7e;background:#18382ef5;padding:5px}#lt27-hotel-modal .witness43-quote .mail34-document{margin:0}#lt27-hotel-modal .witness43-facts,#lt27-hotel-modal .witness43-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}#lt27-hotel-modal [data-witness-fact],#lt27-hotel-modal [data-witness-tab]{min-height:44px;min-width:44px;flex:1;padding:6px}#lt27-hotel-modal [data-witness-fact][aria-pressed="true"],#lt27-hotel-modal [data-witness-tab][aria-pressed="true"]{background:#526645;border-color:#fff0aa}@media(max-width:600px){#lt27-hotel-modal .witness43-counter-proofs{display:block}#lt27-hotel-modal .witness43-counter-proofs section{margin:8px 0}}
        #lt27-hotel-modal .witness42-photo{display:block;width:100%;height:180px;background:#173329}#lt27-hotel-modal .witness42-photo.is-zoomed{height:330px}#lt27-hotel-modal .witness42-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:8px 0}#lt27-hotel-modal .witness42-grid section{border:1px solid #879d83;padding:8px;min-width:0}#lt27-hotel-modal [data-witness-action],#lt27-hotel-modal [data-witness-mark]{min-height:44px;width:100%;margin:4px 0}#lt27-hotel-modal .witness42-physical{border:1px solid #b1ac7e;padding:10px;background:#1b382e}#lt27-hotel-modal [data-witness-mark][aria-pressed="true"]{border-color:#fff0aa;background:#526645}
        #lt27-hotel-modal .trail41-summary{padding:10px;background:#203e32;border:1px solid #9ca87b;font-size:14px}#lt27-hotel-modal .trail41-candidates{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}#lt27-hotel-modal .trail41-candidate{border:1px solid #81916f;padding:10px;min-width:0}#lt27-hotel-modal .trail41-candidate h3{font-size:15px;margin:0}#lt27-hotel-modal .trail41-sole{width:100%;height:180px;background:#1c3b2d}#lt27-hotel-modal .trail41-candidates.is-zoomed .trail41-sole{height:300px}#lt27-hotel-modal .trail41-candidates button{min-height:44px;margin:4px 0;width:100%}#lt27-hotel-modal [data-trail-mark][aria-pressed="true"]{background:#586c47;border-color:#fff0b2}
        #lt27-hotel-modal .magnet41-frame{overflow:auto;border:1px solid #8c9e7a;background:#1c3b2d}#lt27-hotel-modal .magnet41-diagram{display:block;width:100%;min-width:300px;font:15px monospace}#lt27-hotel-modal .magnet41-frame.is-zoomed svg{min-width:760px}#lt27-hotel-modal .magnet41-checklist{padding:10px;border:1px solid #9fae81;font-size:13px}#lt27-hotel-modal .magnet41-checklist summary{cursor:pointer;min-height:28px}#lt27-hotel-modal .magnet41-readings{padding-left:18px;font-size:13px}
        #lt40-clock-controls{position:fixed;z-index:45;top:84px;right:10px;width:min(260px,calc(100vw - 24px));max-height:calc(100dvh - 300px);overflow:auto;padding:6px;box-sizing:border-box;border:1px solid #9ca87b;border-radius:5px;background:#19382ded;color:#f3e4b8;font:11px/1.35 monospace}
        #lt40-clock-controls[hidden]{display:none}#lt40-clock-controls button{font:inherit;min-height:44px;padding:5px 7px;border:1px solid #a7ad83;border-radius:4px;background:#35563e;color:#f3e4b8;cursor:pointer;touch-action:manipulation}#lt40-clock-controls>button{width:100%}#lt40-clock-controls .turn39-buttons{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:5px}#lt40-clock-controls .turn39-buttons>button:first-child{grid-column:1/-1;background:#647247}#lt40-clock-controls [data-unready]{background:#263b30}#lt40-clock-controls small{display:block;margin:5px 2px}#lt40-clock-controls button:focus-visible{outline:3px solid #f2db93;outline-offset:1px}
        @media(max-height:500px){#lt40-clock-controls{top:60px;max-height:calc(100dvh - 200px);width:230px}}
        #lt27-hotel-modal .clock40-gear-frame{overflow:auto;border:1px solid #8c9e7a;background:#1c3b2d}#lt27-hotel-modal .clock40-gears{display:block;width:100%;min-width:330px;font:17px monospace}#lt27-hotel-modal .clock40-gear-frame.is-zoomed svg{min-width:680px}#lt27-hotel-modal .clock40-gear-summary,#lt27-hotel-modal .clock40-locations{font-size:13px}#lt27-hotel-modal .clock40-checklist{padding:10px;border:1px solid #9fae81;font-size:13px}#lt27-hotel-modal .clock40-checklist li{margin:4px 0}#lt27-hotel-modal .clock40-checklist summary{cursor:pointer;min-height:28px}
        #lt27-hotel-modal .turn39-diagram{display:block;width:100%;max-height:330px;background:#16332b;border:1px solid #8a9877;font:18px monospace}#lt27-hotel-modal .turn39-paper{display:block;width:100%;max-height:210px;margin:10px 0}#lt27-hotel-modal .turn39-paper.is-zoomed{max-height:360px;min-height:260px}
        #lt27-hotel-modal .shade38-summary{position:sticky;top:-1px;z-index:2;background:#203e32f5;border:1px solid #a9b487;padding:10px;display:flex;flex-wrap:wrap;gap:8px 18px;margin:0 0 10px;font-size:14px}
        #lt27-hotel-modal .shade38-summary span{display:block}
        #lt27-hotel-modal .shade38-places{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
        #lt27-hotel-modal .shade38-place{border:1px solid #697f64;border-radius:5px;padding:10px;min-width:0}
        #lt27-hotel-modal .shade38-place h3{margin:0 0 6px;font-size:15px}
        #lt27-hotel-modal .shade38-place p{margin:6px 0;font-size:14px}
        #lt27-hotel-modal .shade38-marks{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
        #lt27-hotel-modal .shade38-marks button{min-height:44px;flex:1;font-size:12px}
        #lt27-hotel-modal .shade38-marks button[aria-pressed="true"]{background:#56694b;border-color:#ffe8a2}
        @media(min-width:700px){#lt27-hotel-modal .shade38-places{grid-template-columns:repeat(3,minmax(0,1fr))}}
        #lt27-hotel-modal .brake37-samples{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
        #lt27-hotel-modal .brake37-samples button{min-height:44px}
        #lt27-hotel-modal .brake37-samples button[aria-pressed="true"]{background:#56694b;border-color:#ffe8a2}
        #lt27-hotel-modal .brake37-compare{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:12px 0}
        #lt27-hotel-modal .brake37-compare section{min-width:0}
        #lt27-hotel-modal .brake37-compare h3{font-size:13px;margin:0 0 5px}
        #lt27-hotel-modal .brake37-scroll{overflow-x:auto;overscroll-behavior:contain;background:#dfd0a8;color:#283f30;border:1px solid #a08c5c}
        #lt27-hotel-modal .brake37-sheet{position:relative;width:600px;min-width:600px;height:164px}
        #lt27-hotel-modal .brake37-sheet canvas{display:block;width:600px;height:108px}
        #lt27-hotel-modal .brake37-sheet button{position:absolute;top:112px;min-width:44px;min-height:44px;padding:2px;color:#283f30;background:#eee2ba;border-color:#827b57;transform:translateX(-50%);font-size:11px}
        #lt27-hotel-modal .brake37-sheet button[aria-pressed="true"]{background:#567153;color:#fff4ca;border-color:#233d2d}
        #lt27-hotel-modal .brake37-measure{display:block;background:#d8c894;color:#20372a;padding:8px;min-height:44px}
        @media(min-width:650px) and (orientation:landscape){#lt27-hotel-modal .brake37-compare{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}

        #lt27-hotel-modal .mail34-document{white-space:pre-wrap;font:15px/1.9 monospace;background:#e5d8af;color:#172c29;padding:16px;border:1px solid #a08c5c;border-radius:4px;overflow-wrap:anywhere}
        #lt27-hotel-modal .mail34-document.is-zoomed{font-size:23px}
        #lt27-hotel-modal .mail34-addresses{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
        #lt27-hotel-modal .mail34-addresses button{min-height:44px}
        #lt27-hotel-modal .rope36-hook-picture{display:block;width:100%;height:auto;max-height:180px;background:#10231e;border:1px solid #839478}
        #lt27-hotel-modal .rope36-hook-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:10px 0}
        #lt27-hotel-modal .rope36-hook-list section{border:1px solid #8f9677;padding:10px}
        #lt27-hotel-modal .rope36-hook-list h3{margin:0;font-size:14px}
        #lt27-hotel-modal .rope36-controls{display:flex;flex-wrap:wrap;gap:7px}
        #lt27-hotel-modal .rope36-controls button,#lt27-hotel-modal .rope36-hook-list button{min-height:44px}

        #lt27-hotel-modal .hotel-guide-options{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
        #lt27-hotel-modal .hotel-guide-options label{display:flex;align-items:center;gap:7px}
        #lt27-hotel-modal .hotel-guide-options select{min-height:44px;background:#304b3b;color:#f0dfb0;border:1px solid #ada57c;padding:6px;font:inherit}
        #lt27-hotel-modal.is-mail-compare article{display:flex;flex-direction:column;height:calc(100dvh - 24px);overflow:hidden}
        #lt27-hotel-modal .mail35-sheet{display:flex;flex-direction:column;flex:1 1 auto;min-height:100px;overflow:hidden;margin-top:10px;font:15px/1.55 monospace}
        #lt27-hotel-modal .mail35-sheet.is-zoomed{font-size:22px}
        #lt27-hotel-modal .mail35-summary{flex:none;padding:10px 12px;background:#e5d8af;color:#172c29;border:1px solid #a08c5c;overflow-wrap:anywhere}
        #lt27-hotel-modal .mail35-summary span{display:block}
        #lt27-hotel-modal .mail35-address-scroll{min-height:0;overflow:auto;overscroll-behavior:contain;background:#12251f;border:1px solid #899472}
        #lt27-hotel-modal .mail35-address-row{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;padding:12px;border-bottom:1px solid #68745b}
        #lt27-hotel-modal .mail35-address-row span{display:block}
        #lt27-hotel-modal .mail35-address-row button{min-height:44px;font-size:15px}
        #lt27-hotel-modal .mail35-address-row [aria-pressed="true"]{border-color:#f0d59c;background:#526344}
        @media(max-height:500px){#lt27-hotel-modal.is-mail-compare article{padding:10px}#lt27-hotel-modal.is-mail-compare h2{font-size:17px;margin-bottom:4px}#lt27-hotel-modal .mail35-summary{padding:5px 9px}#lt27-hotel-modal.is-mail-compare .hotel-message{margin:4px 0;padding:4px 8px}#lt27-hotel-modal .mail35-sheet{margin-top:5px}}

        @media(max-height:500px) and (min-width:600px){#lt27-hotel-modal .mail35-summary{display:flex;flex-wrap:wrap;gap:4px 24px}#lt27-hotel-modal .mail35-summary strong{display:none}#lt27-hotel-modal .mail35-summary span{white-space:nowrap}}

        body.is-hotel27 :is(.lt-minimap-card,.lt-checklist-card){display:none!important}
        .pias-minutes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}.pias-minutes button{min-height:44px;padding:2px;font:inherit;font-size:.87em}.bottle-plate{margin:.5em 0;display:flex;align-items:center;gap:.65em}.bottle-plate svg{width:clamp(55px,22%,95px);flex:none}.bottle-plate figcaption{overflow-wrap:anywhere}
        .transit-track,.bottle-comparison{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.transit-track{grid-template-columns:repeat(4,minmax(0,1fr))}.transit-track span,.bottle-comparison .bottle-plate{background:#30423b;padding:4px;text-align:center;overflow-wrap:anywhere}.bottle-comparison .bottle-plate{display:block;margin:0}.bottle-comparison svg{display:block;width:100%;max-width:98px;margin:auto}.bottle-comparison figcaption{font-size:.85em}
        .pias-sightings{width:100%;table-layout:fixed;border-collapse:collapse;font-size:.92em}.pias-sightings :is(th,td){padding:.38em .18em;border-bottom:1px solid #829688;text-align:left;overflow-wrap:anywhere}
        body.is-hotel27.hotel-peeking #lt26-hud-dock :is(#lt-interact-prompt,#lt27-hotel-hud,.lt-toast-banner){visibility:hidden;pointer-events:none!important}
        body.is-hotel27.hotel-mirror-demo #lt26-hud-dock{top:21dvh!important;bottom:auto!important;max-height:15dvh!important}
        body.is-hotel27.hotel-mirror-demo #lt26-hud-dock :is(#lt27-hotel-hud,#lt-interact-prompt){visibility:hidden;position:absolute!important;pointer-events:none!important}
        @media(pointer:fine){body.is-hotel27.hotel-mirror-puzzle #lt26-hud-dock{top:auto!important;bottom:10px!important}}
        body.is-focus-mode:has(.lt-mobile-main-row > #lt25-target-picker:not([hidden])) #lt26-hud-dock #lt-interact-prompt{display:none!important}
        #lt27-hotel-hud[hidden]{display:none!important}
        #lt30-escort-marker{position:fixed;z-index:42;width:78px;padding:4px 2px;transform:translate(-50%,-50%);text-align:center;font:10px/1.2 monospace;color:#ffdf94;text-shadow:0 1px 3px #000,0 0 6px #000;pointer-events:none;user-select:none}
        #lt30-escort-marker[hidden]{display:none!important}#lt30-escort-marker span{display:block;font-size:25px;line-height:26px;font-weight:bold}#lt30-escort-marker small{white-space:nowrap;display:block;font:inherit}
        #lt27-hotel-hud{position:fixed;left:12px;top:90px;z-index:38;width:min(330px,calc(100vw - 24px));padding:11px;background:#172d29ee;color:#e7dec1;border:1px solid #aaa17a;border-radius:6px;font:11px/1.55 monospace;box-sizing:border-box}
        #lt27-hotel-hud strong{display:block;font-size:13px}#lt27-hotel-hud small{display:block;color:#b6c8b5}#lt27-hotel-hud p{margin:6px 0}
        #lt27-hotel-hud .hotel-actions{display:flex;flex-wrap:wrap;gap:6px}
        #lt27-hotel-hud button,#lt27-hotel-modal button{font:inherit;min-height:40px;padding:7px 10px;border:1px solid #ada57c;border-radius:4px;background:#304b3b;color:#f0dfb0;cursor:pointer;touch-action:manipulation}
        #lt27-hotel-modal{position:fixed;inset:0;z-index:1900;display:grid;place-items:center;box-sizing:border-box;padding:12px;background:#071711ed;color:#e7dec7;font:13px/1.6 monospace}
        #lt27-hotel-modal *{box-sizing:border-box}#lt27-hotel-modal article{width:min(690px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:20px;background:#172e28;border:1px solid #b5a982}
        #lt27-hotel-modal .hotel46-reader-head{position:sticky;top:-14px;z-index:3;display:flex;gap:8px;align-items:flex-start;justify-content:space-between;background:#172e28;padding:6px 0}#lt27-hotel-modal .hotel46-reader-head button{min-height:44px;flex-shrink:0}#lt27-hotel-modal .hotel46-reader-head h2{margin:0}
        #lt27-hotel-modal h2{margin:0 0 10px;font-size:21px}#lt27-hotel-modal p{white-space:pre-line;margin:10px 0}#lt27-hotel-modal ul{padding-left:20px}#lt27-hotel-modal li{margin:7px 0}
        #lt27-hotel-modal .hotel-buttons{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}#lt27-hotel-modal .hotel-message{border-left:3px solid #d9c386;padding:5px 10px}
        #lt27-hotel-modal .hotel-postcard{margin:9px auto;max-width:370px;padding:8px;background:#cab88b;border:1px solid #95835d;color:#293c36}
        #lt27-hotel-modal .hotel-postcard canvas{display:block;width:100%;height:auto}#lt27-hotel-modal .hotel-postcard figcaption{font:11px/1.4 monospace;padding-top:5px}
        #lt27-hotel-modal.is-probe{background:none;place-items:end center;pointer-events:none}
        #lt27-hotel-modal.is-probe article{width:min(560px,100%);padding:8px 12px;max-height:34dvh;pointer-events:auto;background:#10241deb}
        #lt27-hotel-modal.is-probe h2{font:700 14px monospace;margin:0}
        #lt27-hotel-modal.is-probe p{font:11px/1.3 monospace;margin:.3em 0}
        #lt27-hotel-modal.is-probe .hotel-buttons{margin:4px 0;gap:4px}
        #lt27-hotel-modal.is-probe:after{content:'⊙';position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);font:30px/1 monospace;color:#f5dd8f;text-shadow:0 1px 2px #000}
        @media(max-height:480px){#lt27-hotel-modal.is-probe article{justify-self:end;width:42vw;max-height:92dvh}}
        #lt27-hotel-modal .hotel-case-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:8px 0 16px}
        #lt27-hotel-modal .hotel-case-list button{text-align:left;min-height:58px;padding:9px}
        #lt27-hotel-modal .hotel-case-list small{display:block;font-size:11px;opacity:.8;margin-top:4px}
        #lt27-hotel-modal .hotel-case-list [aria-pressed="true"]{border-color:#edd08d;background:#3b5141}
        body.is-hotel27.hotel-shutter-watch #lt26-hud-dock{top:72px!important;bottom:auto!important;max-height:14dvh!important}
        body.is-hotel27.hotel-shutter-watch #lt26-hud-dock :is(#lt27-hotel-hud,#lt-interact-prompt){visibility:hidden;position:absolute!important;pointer-events:none!important}
        body.is-hotel27.hotel-echo-watch #lt26-hud-dock{top:72px!important;bottom:auto!important;max-height:14dvh!important}
        body.is-hotel27.hotel-echo-watch #lt26-hud-dock :is(#lt27-hotel-hud,#lt-interact-prompt){visibility:hidden;position:absolute!important;pointer-events:none!important}
        body.is-hotel27.hotel-platform-watch #lt26-hud-dock{top:72px!important;bottom:auto!important;max-height:14dvh!important}
        body.is-hotel27.hotel-platform-watch #lt26-hud-dock :is(#lt27-hotel-hud,#lt-interact-prompt){visibility:hidden;position:absolute!important;pointer-events:none!important}
        body.is-hotel27.hotel-vent-demo #lt26-hud-dock{top:18dvh!important;bottom:auto!important;max-height:14dvh!important}
        body.is-hotel27.hotel-vent-demo #lt26-hud-dock :is(#lt27-hotel-hud,#lt-interact-prompt){visibility:hidden;position:absolute!important;pointer-events:none!important}
        #lt27-hotel-modal.is-window{place-items:end center;background:linear-gradient(transparent 35%,#06161088 65%,#061610e8)}
        #lt27-hotel-modal.is-window article{max-height:48dvh;padding:12px;background:#142d27e8}
        #lt27-hotel-modal.is-window .hotel-postcard{max-width:235px;margin:5px auto}#lt27-hotel-modal.is-window h2{font-size:15px;margin-bottom:5px}
        #lt27-hotel-modal.is-window .hotel-postcard canvas{max-height:125px;object-fit:contain}#lt27-hotel-modal.is-window p{font-size:11px;margin:5px 0}
        #lt27-hotel-modal button:focus-visible,#lt27-hotel-hud button:focus-visible{outline:2px solid #f0d59c;outline-offset:3px}
        body.lt-comfort-large-text #lt27-hotel-modal{font-size:16px}body.lt-comfort-large-touch #lt27-hotel-modal button{min-height:52px}
        @media(max-width:640px){#lt27-hotel-modal{padding:8px;font-size:12px}#lt27-hotel-modal article{padding:14px;max-height:calc(100dvh - 16px)}#lt27-hotel-modal.is-window article{max-height:49dvh}#lt27-hotel-modal h2{font-size:18px}}
        @media(max-height:500px) and (orientation:landscape){#lt27-hotel-modal.is-window article{width:min(430px,60vw);max-height:70dvh;margin-right:8px;justify-self:end}#lt27-hotel-modal.is-window .hotel-postcard{max-width:170px}#lt27-hotel-modal.is-window .hotel-postcard canvas{max-height:85px}}
      `;
      document.head.append(style);
    }
    if (this.hud?.isConnected) return;
    this.hud = document.createElement('aside');
    this.hud.id = 'lt27-hotel-hud';
    this.hud.className = 'interactive-ui';
    this.hud.hidden = true;
    this.hud.addEventListener('pointerdown', event => event.stopPropagation());
    this.hud.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('button');
      if (button?.hasAttribute('data-hotel-notes')) this.open('notes');
      else if (button?.hasAttribute('data-hotel-postcard')) this.open('postcard');
      else if (button?.hasAttribute('data-hotel-map')) this.openMap();
      else if (button?.hasAttribute('data-hotel-home')) this.callbacks.onExit();
    });
    document.body.append(this.hud);
    if (!this.escortMarker?.isConnected) {
      this.escortMarker = document.createElement('aside');
      this.escortMarker.id = 'lt30-escort-marker';
      this.escortMarker.hidden = true;
      this.escortMarker.innerHTML = '<span aria-hidden="true">➜</span><small></small>';
      document.body.append(this.escortMarker);
    }
  }

  update(context: HotelUIContext): void {
    this.context = context;
    if(!this.printControls)this.printControls=new PrintLiveControls(c=>this.callbacks.onAction(c),p=>this.open(p));
    if(context.state.print)this.printControls.update(context.state.print,context,context.active&&context.state.active&&!this.modal);
    if(!this.shredControls)this.shredControls=new ShredLiveControls(c=>this.callbacks.onAction(c),p=>this.open(p));
    if(context.state.shred)this.shredControls.update(context.state.shred,context,context.active&&context.state.active&&!this.modal);
    if(!this.loftControls)this.loftControls=new LoftLiveControls(c=>this.callbacks.onAction(c),p=>this.open(p));
    if(context.state.loft)this.loftControls.update(context.state.loft,context,context.active&&context.state.active&&!this.modal);
    if(!this.collarControls)this.collarControls=new CollarLiveControls(c=>this.callbacks.onAction(c),p=>this.open(p));
    if(context.state.collar)this.collarControls.update(context.state.collar,context,context.active&&context.state.active&&!this.modal);
    if(!this.mealControls)this.mealControls=new MealLiveControls(c=>this.callbacks.onAction(c),p=>this.open(p));
    if(context.state.meal)this.mealControls.update(context.state.meal,context,context.active&&context.state.active&&!this.modal);
    this.updateTurnControls();
    this.updateClockControls();
    this.updateMagnetControls();
    this.updateTrailStatus();
    this.ensureHUD();
    this.updateEscortMarker();
    document.body.classList.toggle('hotel-peeking', context.active && context.clearView);
    document.body.classList.toggle('hotel-shutter-watch',context.active&&!!context.shutterWatching);
    document.body.classList.toggle('hotel-echo-watch',context.active&&!!context.echoWatching);
    document.body.classList.toggle('hotel-platform-watch',context.active&&!!context.platformWatching);
    document.body.classList.toggle('hotel-vent-demo',context.active&&context.location.includes('Kipas')&&context.state.vent.demo==='watch');
    const inLaundry = context.active && context.location.startsWith('Laundry');
    const { demo, machineOpen } = context.state.service;
    document.body.classList.toggle('hotel-mirror-demo', inLaundry && ['watch','away','return'].includes(demo));
    document.body.classList.toggle('hotel-mirror-puzzle', inLaundry && demo === 'done' && !machineOpen);
    this.hud!.hidden = !context.active;
    const objective = hotelObjective(context.state);
    const chapter = hotelCaseTitle(context.state);
    const key = JSON.stringify([chapter, context.location, objective.detail, context.state.postcard]);
    if (key === this.hudKey) return;
    this.hudKey = key;
    this.hud!.innerHTML = `<strong>${escapeHtml(chapter.toUpperCase())}</strong><small>${escapeHtml(context.location)}</small><p>${escapeHtml(objective.detail)}</p><div class="hotel-actions"><button type="button" data-hotel-notes>Tas / Catatan [I]</button>${context.state.postcard ? '<button type="button" data-hotel-postcard>Kartu pos</button>' : ''}<button type="button" data-hotel-map>Peta perjalanan</button><button type="button" data-hotel-home>Simpan / menu</button></div>`;
  }

  open(panel: HotelPanel, message = '', room?: HotelRoom): void {
    if (!this.context) return;
    if(panel==='brakePrint'&&this.panel!=='brakePrint'){
      this.brakeSample=this.context.state.brake.printWheel;
      this.brakeMeasure=[];this.brakeScroll=0;
    }
    if(this.modal&&this.panel&&isReadingPanel(this.panel)&&this.sheets.capture(this.modal))this.callbacks.onReadingChange?.();
    if(isReadingPanel(panel))this.sheets.bind(this.context.state.reading,panel);
    if(this.panel==='recordingClips'&&panel!=='recordingClips')this.stopPlayback();
    this.panel = panel;
    this.mealControls?.hide();
    this.collarControls?.hide();
    this.loftControls?.hide();this.shredControls?.hide();this.printControls?.hide();
    if(this.turnControls)this.turnControls.hidden=true;
    if(this.clockControls)this.clockControls.hidden=true;
    if(this.magnetControls)this.magnetControls.hidden=true;
    if(this.trailStatusElement)this.trailStatusElement.hidden=true;
    if (this.escortMarker) this.escortMarker.hidden = true;
    this.message = message;
    this.windowRoom = room ?? null;
    if (!this.modal) {
      this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.modal = document.createElement('div');
      this.modal.id = 'lt27-hotel-modal';
      this.modal.className = 'interactive-ui';
      this.modal.setAttribute('role', 'dialog');
      this.modal.setAttribute('aria-modal', 'true');
      this.modal.setAttribute('aria-label', 'Tamu Kamar 307');
      this.modal.addEventListener('pointerdown', event => event.stopPropagation());
      this.modal.addEventListener('input',event=>{
        const slider=event.target;if(slider instanceof HTMLInputElement&&slider.hasAttribute('data-pias-lens'))previewPiasLens(slider);
      });
      this.modal.addEventListener('change',event=>{
        const el=event.target;
        if(el instanceof HTMLInputElement&&el.hasAttribute('data-pias-lens')){
          this.callbacks.onAction({kind:'pias',action:('minute'+el.value) as PiasAction});
          this.modal?.querySelector<HTMLInputElement>('[data-pias-lens]')?.focus({preventScroll:true});return;
        }
        if(!(el instanceof HTMLSelectElement)||!el.dataset.capPick)return;
        const key=el.dataset.capPick;
        if(key==='sample')this.capSelection.sample=el.value;
        else if(key==='archive')this.capSelection.archive=Number(el.value);
        this.render();this.modal?.querySelector<HTMLElement>('[data-cap-pick="'+key+'"]')?.focus({preventScroll:true});
      });
      this.modal.addEventListener('click', event=>{
        const hit=(event.target as Element).closest<HTMLElement>('button');
        if(hit?.dataset.mapRoute){
          if(this.callbacks.onMapRoute?.(hit.dataset.mapRoute))this.close();
          return;
        }
        if(hit?.hasAttribute('data-map-route-cancel')){
          this.callbacks.onMapRoute?.(null);hit.remove();return;
        }
        if(hit?.hasAttribute('data-back-to-bag')){
          this.returnToBag();return;
        }
        const view=hit?.dataset.dockView;
        if(view==='overlay'||view==='zoom'){this.dockSketch[view]=!this.dockSketch[view];this.render();return;}
        if(hit?.dataset.transit){this.callbacks.onAction({kind:'transit',action:hit.dataset.transit as TransitAction});return;}
        if(hit?.dataset.bottle){this.callbacks.onAction({kind:'bottle',action:hit.dataset.bottle as BottleAction});return;}
        if(hit?.dataset.pias){this.callbacks.onAction({kind:'pias',action:hit.dataset.pias as PiasAction});return;}
        if(hit?.dataset.dock){this.callbacks.onAction({kind:'dock',action:hit.dataset.dock as DockAction});return;}
        if(hit?.dataset.screenReview){const control=hit.dataset.screenReview,doc=this.modal?.querySelector<HTMLDialogElement>('[data-screen-source]');if(doc){doc.addEventListener('close',()=>this.modal?.querySelector<HTMLElement>('[data-screen="'+control+'"]')?.focus(),{once:true});doc.showModal();}return;}
        if(hit?.dataset.screen){this.callbacks.onAction({kind:'screen',action:hit.dataset.screen as ScreenAction});return;}
        if(hit?.dataset.gaugeReview){
          const doc=this.modal?.querySelector<HTMLDialogElement>('[data-gauge-source]'),control=hit.dataset.gaugeReview;
          if(doc){doc.addEventListener('close',()=>this.modal?.querySelector<HTMLElement>('[data-gauge="'+control+'"]')?.focus(),{once:true});doc.showModal();}
          return;
        }
        if(hit?.dataset.gauge){this.callbacks.onAction({kind:'gauge',action:hit.dataset.gauge as GaugeAction});return;}
        if(hit?.dataset.patrol){this.callbacks.onAction({kind:'patrol',action:hit.dataset.patrol as PatrolAction});return;}
        if(hit?.dataset.keyroom){this.callbacks.onAction({kind:'keyroom',action:hit.dataset.keyroom as KeyAction});return;}
        if(hit?.dataset.workDoc){
          this.modal?.querySelector<HTMLDialogElement>('[data-work-paper="'+hit.dataset.workDoc+'"]')?.showModal();return;
        }
        if(hit?.hasAttribute('data-paper-close')){hit.closest('dialog')?.close();return;}
        if(hit?.dataset.notchRead!==undefined&&this.context){
          const n=Number(hit.dataset.notchRead),v=this.context.state.workshop.tape[n],result=this.modal?.querySelector('[data-notch-result]');
          if(result&&v)result.textContent='Takik '+(n+1)+' · '+(v==='P'?'Cahaya menembus lubang bundar. Kertas dilubangi dan maju.':'Cahaya tertahan oleh kertas utuh. Kertas hanya maju.');
          return;
        }
        if(hit?.dataset.workshop){this.callbacks.onAction({kind:'workshop',action:hit.dataset.workshop as WorkshopAction});return;}
        if(hit?.dataset.queue){this.callbacks.onAction({kind:'queue',action:hit.dataset.queue as QueueAction});return;}
        const pref=hit?.dataset.copyPref;
        if(this.notesOrigin&&this.panel==='claimPad'&&this.context&&(pref==='copyZoom'||pref==='copyContrast')){
          const c=this.context.state.complaint;c[pref]=!c[pref];this.callbacks.onReadingChange?.();this.render();return;
        }
        if(hit?.dataset.complaint){this.callbacks.onAction({kind:'complaint',action:hit.dataset.complaint as ComplaintAction});return;}
        if(hit?.dataset.payroll){this.callbacks.onAction({kind:'payroll',action:hit.dataset.payroll as PayrollAction});return;}
        if(hit?.dataset.recordingPlay){
          this.togglePlayback(hit.dataset.recordingPlay as Channel);return;
        }
        if(hit?.dataset.recording){
          this.stopPlayback();this.callbacks.onAction({kind:'recording',action:hit.dataset.recording as RecordingAction});return;
        }
        if(hit?.hasAttribute('data-sheet-start')){
          this.sheets.start(this.modal!);this.callbacks.onReadingChange?.();return;
        }
        if(hit?.dataset.renovation){this.callbacks.onAction({kind:'renovation',action:hit.dataset.renovation as RenovationAction});return;}
        if(hit?.dataset.sheet!==undefined){
          this.sheets.select(hit.dataset.sheet,this.modal!);this.callbacks.onReadingChange?.();this.render();
          this.modal?.querySelector<HTMLElement>('[data-sheet][aria-pressed="true"]')?.focus({preventScroll:true});return;
        }
        if(hit?.dataset.film){this.callbacks.onAction({kind:'film',action:hit.dataset.film as FilmAction});return;}
        const bureau=(event.target as Element).closest<HTMLElement>('[data-bureau-choice]')?.dataset.bureauChoice;
        if(bureau==='answerA'||bureau==='answerB'||bureau==='report'){this.callbacks.onAction({kind:'bureau',action:bureau});return;}
        const shade=(event.target as Element).closest<HTMLElement>('[data-shade-action]')?.dataset.shadeAction;
        if(shade)this.callbacks.onAction({kind:'shade',action:shade as ShadeAction});
        const witnessMark=(event.target as Element).closest<HTMLElement>('[data-witness-mark]');
        if(witnessMark&&this.context){const topic=witnessMark.dataset.witnessMark as WitnessTopic;this.callbacks.onAction({kind:'witness',action:'mark',topic,value:!this.context.state.witness.notes[topic]});return;}
        const witnessTab=(event.target as Element).closest<HTMLElement>('[data-witness-tab]')?.dataset.witnessTab;if(witnessTab){this.witnessProofTab=witnessTab;this.render();return;}
        const witnessFact=(event.target as Element).closest<HTMLElement>('[data-witness-fact]');if(witnessFact&&this.context){const fact=witnessFact.dataset.witnessFact as WitnessFact,proof=witnessFact.dataset.witnessProof as WitnessProofId;this.callbacks.onAction({kind:'witness',action:'markFact',fact,proof,value:!this.context.state.witness.factNotes[proof][fact]});return;}
        const compareRotate=(event.target as Element).closest<HTMLElement>('[data-shred-compare-rotate]')?.dataset.shredCompareRotate,compareZoom=(event.target as Element).closest<HTMLElement>('[data-shred-compare-zoom]')?.dataset.shredCompareZoom;
        if(compareRotate||compareZoom){const side=(compareRotate??compareZoom)as 'left'|'right',view=this.shredCompare[side];if(compareRotate)view.rotation=((view.rotation+1)%4)as 0|1|2|3;else view.zoom=view.zoom===1?2:1;this.render();this.modal?.querySelector<HTMLButtonElement>('[data-shred-compare-'+(compareRotate?'rotate':'zoom')+'="'+side+'"]')?.focus({preventScroll:true});return;}
        if((event.target as Element).closest('[data-shred-note]')){this.callbacks.onAction({kind:'shred',action:'mark'});return;}
        const sketchMode=(event.target as Element).closest<HTMLElement>('[data-loft-sketch-mode]')?.dataset.loftSketchMode;if(sketchMode){this.loftSketchMode=sketchMode as 'start'|'add'|'erase';this.render();return;}
        const sketchNode=(event.target as Element).closest<HTMLElement>('[data-loft-sketch-node]')?.dataset.loftSketchNode;if(sketchNode){this.callbacks.onAction({kind:'loft',action:this.loftSketchMode==='start'?'sketchStart':this.loftSketchMode==='erase'?'sketchErase':'sketchAdd',nodeId:sketchNode});return;}
        const sketchAction=(event.target as Element).closest<HTMLElement>('[data-loft-sketch-action]')?.dataset.loftSketchAction;if(sketchAction){this.callbacks.onAction({kind:'loft',action:sketchAction as 'sketchUndo'|'sketchClear'});return;}
        const loftNote=(event.target as Element).closest<HTMLElement>('[data-loft-note]')?.dataset.loftNote;if(loftNote){this.callbacks.onAction({kind:'loft',action:loftNote==='maintenance'?'markMaintenance':'markStructure'});return;}
        const collarCompare=(event.target as Element).closest<HTMLElement>('[data-collar-compare]')?.dataset.collarCompare;if(collarCompare){this.collarCompareSelection=collarCompare as 'A'|'B'|'C';this.render();return;}
        const collarNote=(event.target as Element).closest<HTMLElement>('[data-collar-note]')?.dataset.collarNote;if(collarNote){this.callbacks.onAction({kind:'collar',action:collarNote==='work'?'markWork':'markRepair'});return;}
        const witnessAction=(event.target as Element).closest<HTMLElement>('[data-witness-action]')?.dataset.witnessAction;
        if(witnessAction){this.callbacks.onAction({kind:'witness',action:witnessAction as Exclude<WitnessAction,'mark'|'markFact'>});return;}
        const mark=(event.target as Element).closest<HTMLElement>('[data-trail-mark]');
        if(mark&&this.context){const shoe=mark.dataset.trailShoe as 'A'|'B'|'C',field=mark.dataset.trailMark as 'sole'|'heel';this.callbacks.onAction({kind:'trail',action:'mark',shoe,field,value:!this.context.state.trail.marks[shoe][field]});return;}
        const focus=(event.target as Element).closest<HTMLElement>('[data-hotel-focus]')?.dataset.hotelFocus;
        const rope=(event.target as Element).closest<HTMLElement>('[data-rope-action]')?.dataset.ropeAction;
        if(rope)this.callbacks.onAction({kind:'rope',action:rope as RopeAction});
        const sample=(event.target as Element).closest<HTMLElement>('[data-brake-sample]');
        if(sample){this.brakeSample=Number(sample.dataset.brakeSample) as 1|2|3;this.brakeMeasure=[];this.render();return;}
        const measure=(event.target as Element).closest<HTMLElement>('[data-brake-measure]');
        if(measure){
          const at=Number(measure.dataset.brakeMeasure),source=measure.dataset.brakeSource!;
          if(this.brakeMeasure.length===2||this.brakeMeasure[0]?.source!==source)this.brakeMeasure=[];
          if(!this.brakeMeasure.some(p=>p.at===at))this.brakeMeasure.push({source,at});
          this.render();return;
        }
        if((event.target as Element).closest('[data-brake-watch]')){this.close();this.callbacks.onBrakeWatch?.();return;}
        const brake=(event.target as Element).closest<HTMLElement>('[data-brake-action]')?.dataset.brakeAction;
        if(brake)this.callbacks.onAction({kind:'brake',action:brake as BrakeAction});
        const read=(event.target as Element).closest<HTMLElement>('[data-hotel-panel]')?.dataset.hotelPanel;
        if(read){
          if(this.panel==='notes'){
            this.darmanScroll=hit?.dataset.darmanSource?(this.modal?.querySelector('article')?.scrollTop??0):null;
            this.chronologySource=hit?.dataset.darmanSource??hit?.dataset.chronologySource??null;
            this.notesOrigin=true;
            this.allFilesOpen=!!this.modal?.querySelector<HTMLDetailsElement>('[data-all-files]')?.open;
          }
          this.open(read as HotelPanel);
        }
        const mail=(event.target as Element).closest<HTMLElement>('[data-mail-action]')?.dataset.mailAction;
        if(mail)this.callbacks.onAction({kind:'mail',action:mail as MailAction});
        if((event.target as Element).closest('[data-mail-zoom]')){this.mailZoomed=!this.mailZoomed;this.render();}
        if((event.target as Element).closest('[data-mail-compare]'))this.open('mailCompare');
        if(focus)this.callbacks.onAction({kind:'focus',focus:focus as HotelFocus});
        const operation=(event.target as Element).closest<HTMLElement>('[data-vent-probe]')?.dataset.ventProbe;
        if(operation&&['left','right','up','down','extend','inspect'].includes(operation))this.callbacks.onAction({kind:'vent',action:operation as VentAction});
        const f=Number((event.target as Element).closest<HTMLElement>('[data-service-floor]')?.dataset.serviceFloor);
        if(f===1||f===2||f===4)this.callbacks.onAction({kind:'service',action:'ride',floor:f});
      });
      this.modal.addEventListener('scroll',event=>{
        const frame=event.target as HTMLElement;
        if(frame.hasAttribute('data-sheet-page')&&this.modal&&this.sheets.capture(this.modal))this.callbacks.onReadingChange?.();
        if(!frame.hasAttribute('data-brake-scroll'))return;
        this.brakeScroll=frame.scrollLeft;
        for(const other of this.modal?.querySelectorAll<HTMLElement>('[data-brake-scroll]')??[])if(other!==frame&&Math.abs(other.scrollLeft-frame.scrollLeft)>.5)other.scrollLeft=frame.scrollLeft;
      },true);
      this.modal.addEventListener('change', event => {
        const compare=(event.target as Element).closest<HTMLSelectElement>('[data-shred-compare-side]');if(compare&&this.context){const side=compare.dataset.shredCompareSide as 'left'|'right',id=compare.value as keyof typeof this.context.state.shred.fragments;this.shredCompare[side].id=this.context.state.shred.fragments[id]?.seen?id:null;this.shredCompare[side].rotation=this.context.state.shred.fragments[id]?.rotation??0;this.render();this.modal?.querySelector<HTMLSelectElement>('[data-shred-compare-side="'+side+'"]')?.focus({preventScroll:true});return;}
        const select=(event.target as Element).closest<HTMLSelectElement>('[data-hotel-guide-mode]');
        if(!select)return;
        this.guideMode=select.value==='route'?'route':'brief';
        try { gameStorage.setItem('lembur_terakhir_guide_mode_v35',this.guideMode); } catch { /* Optional preference persistence. */ }
      });
      this.modal.addEventListener('click', event => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button');
        if (button?.hasAttribute('data-hotel-guide')) { this.close(); this.callbacks.onGuide?.(this.guideMode); }
        else if (button?.hasAttribute('data-hotel-close')) {if(this.chronologySource)this.returnToBag();else this.close();}
        else if (button?.hasAttribute('data-hotel-hint')) this.callbacks.onAction({ kind: 'hint' });
        else if (button?.hasAttribute('data-hotel-card-open')) this.open('postcard');
        else if (button?.hasAttribute('data-hotel-notes-open')) this.open('notes');
      });
      document.body.append(this.modal);
      this.callbacks.onModalChange?.(true);
    }
    this.render();
    this.modal.querySelector<HTMLButtonElement>('[data-hotel-close]')?.focus();
  }

  private returnToBag(){
    const source=this.chronologySource;
    this.chronologySource=null;this.notesOrigin=false;this.open('notes');
    if(!source||!this.modal)return;
    if(this.darmanScroll!==null){
      const list=this.modal.querySelector<HTMLDetailsElement>('[data-darman-timeline]'),article=this.modal.querySelector('article');
      if(list&&article){list.open=true;list.querySelector<HTMLButtonElement>('[data-darman-source="'+source+'"]')?.focus({preventScroll:true});article.scrollTop=this.darmanScroll;}
      this.darmanScroll=null;return;
    }
    const list=this.modal.querySelector<HTMLDetailsElement>('[data-pay-chronology]');
    const entry=list?.querySelector<HTMLButtonElement>('[data-chronology-source="'+source+'"]');
    if(list&&entry){list.open=true;entry.focus({preventScroll:true});entry.scrollIntoView({block:'center'});}
  }

  setMessage(message: string): void {
    this.message = message;
    this.mealControls?.setNotice(message);
    this.collarControls?.setNotice(message);
    this.loftControls?.setNotice(message);this.shredControls?.setNotice(message);this.printControls?.setNotice(message);
    if (this.modal) this.render();
  }

  private updateTrailStatus():void{
    const c=this.context,p=c?.player,v=c?.state.trail;
    const show=!!(c?.active&&v?.briefed&&p&&p.x>=138&&p.x<=166&&p.z>=244&&p.z<=284&&!this.modal);
    if(!show){if(this.trailStatusElement)this.trailStatusElement.hidden=true;return;}
    if(!this.trailStatusElement){const el=document.createElement('aside');el.id='lt42-trail-status';el.style.cssText='position:fixed;z-index:44;top:62px;right:10px;width:min(260px,calc(100vw - 24px));max-height:calc(100dvh - 230px);overflow:auto;background:#19382de6;border:1px solid #9ca87b;border-radius:5px;padding:5px;box-sizing:border-box;color:#f3e4b8;font:11px/1.4 monospace';el.innerHTML='<button type="button" data-trail-status-toggle style="min-height:44px;width:100%;font:inherit;background:#2a493c;color:inherit;border:1px solid #9ca87b">Keadaan jejak</button><p role="status" data-trail-status-text style="margin:5px 0"></p>';el.addEventListener('pointerdown',e=>e.stopPropagation());el.addEventListener('click',e=>{if((e.target as Element).closest('[data-trail-status-toggle]')){this.trailStatusOpen=!this.trailStatusOpen;this.updateTrailStatus();}});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation();if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.trailStatusOpen=false;this.updateTrailStatus();}});document.body.append(el);this.trailStatusElement=el;}
    const el=this.trailStatusElement;el.hidden=false;const button=el.querySelector<HTMLButtonElement>('button')!,text=el.querySelector<HTMLElement>('[data-trail-status-text]')!;button.textContent=(this.trailStatusOpen?'× Tutup status':'Keadaan jejak')+' · '+(v!.wet?'Telapak basah':'Telapak kering');button.setAttribute('aria-expanded',String(this.trailStatusOpen));text.hidden=!this.trailStatusOpen;text.textContent=c!.trailStatus??trailStatus(v!);
  }

  private updateTurnControls():void{
    const c=this.context,p=c?.player,v=c?.state.turn,handle=v&&p?turnControlPoint(v,p):null;
    const near=!!(c?.active&&c.state.active&&v?.demo==='done'&&!v.released&&p&&handle&&Math.hypot(p.x-handle.x,p.z-handle.z)<=1.65&&!this.modal);
    if(!near){if(this.turnControls)this.turnControls.hidden=true;this.turnControlsOpen=false;this.turnControlsKey='';this.turnControlNotice='';return;}
    if(!this.turnControls){
      const el=document.createElement('aside');el.id='lt39-turn-controls';el.setAttribute('aria-label','Kendali poros dalam jangkauan');el.addEventListener('pointerdown',e=>e.stopPropagation());
      el.addEventListener('click',event=>{event.stopPropagation();const t=(event.target as Element).closest<HTMLElement>('[data-turn-toggle]');if(t){this.turnControlsOpen=!this.turnControlsOpen;this.turnControlsKey='';this.updateTurnControls();return;}const a=(event.target as Element).closest<HTMLElement>('[data-turn-action]')?.dataset.turnAction;if(a){this.turnControlNotice=turnMotorOptions(this.context!.state.turn).find(o=>o.action===a)?.reason??'';this.turnControlsKey='';this.callbacks.onAction({kind:'turn',action:a as TurnAction});this.updateTurnControls();}});
      el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.turnControlsOpen=false;this.turnControlsKey='';this.updateTurnControls();}});document.body.append(el);this.turnControls=el;
    }
    this.turnControls.hidden=false;const options=turnMotorOptions(v!),preferred=turnPreferredMotorAction(v!),optionKey=JSON.stringify(options);if(this.turnOptionsKey!==optionKey){this.turnOptionsKey=optionKey;this.turnControlNotice='';}const key=JSON.stringify([this.turnControlsOpen,options,this.turnControlNotice]);if(key===this.turnControlsKey)return;this.turnControlsKey=key;
    const primary=options.find(o=>o.action===preferred)!;
    this.turnControls.innerHTML='<button type="button" data-turn-toggle aria-expanded="'+this.turnControlsOpen+'">'+(this.turnControlsOpen?'× Tutup kendali':'Kendali poros · '+primary.label)+'</button>'+(this.turnControlsOpen?'<div class="turn39-buttons">'+[primary,...options.filter(o=>o!==primary)].map(o=>'<button type="button" data-turn-action="'+o.action+'" '+(o.reason?'data-unready title="'+escapeHtml(o.reason)+'"':'')+'>'+escapeHtml(o.label)+'</button>').join('')+'</div><small role="status">'+(this.turnControlNotice?escapeHtml(this.turnControlNotice):v!.press.phase!=='idle'?escapeHtml(turnPaperText(v!).split('\n').pop()!):v!.rotor.blocked!=='none'?escapeHtml(turnInspection(v!).split('\n')[0]):'Kendali fisik · dekatkan tangan ke pegangan. Pilihan yang belum siap menjelaskan syaratnya.')+'</small>':'');
  }

  private updateClockControls():void{
    const c=this.context,p=c?.player,v=c?.state.clock,handle=v&&p?clockControlPoint(v,p):null,near=!!(c?.active&&c.state.active&&v?.demo==='done'&&v.trial.status!=='passed'&&p&&handle&&Math.hypot(p.x-handle.x,p.z-handle.z)<=1.65&&!this.modal);
    if(!near){if(this.clockControls)this.clockControls.hidden=true;this.clockControlsOpen=false;this.clockControlsKey='';this.clockControlNotice='';return;}
    if(!this.clockControls){const el=document.createElement('aside');el.id='lt40-clock-controls';el.setAttribute('aria-label','Kendali jam dalam jangkauan');el.addEventListener('pointerdown',e=>e.stopPropagation());el.addEventListener('click',event=>{event.stopPropagation();if((event.target as Element).closest('[data-clock-toggle]')){this.clockControlsOpen=!this.clockControlsOpen;this.clockControlsKey='';this.updateClockControls();return;}const a=(event.target as Element).closest<HTMLElement>('[data-clock-action]')?.dataset.clockAction;if(a){this.clockControlNotice=clockMotorOptions(this.context!.state.clock).find(o=>o.action===a)?.reason??'';this.clockControlsKey='';this.callbacks.onAction({kind:'clock',action:a as ClockAction});this.updateClockControls();}});el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.clockControlsOpen=false;this.clockControlsKey='';this.updateClockControls();}});document.body.append(el);this.clockControls=el;}
    this.clockControls.hidden=false;const options=clockMotorOptions(v!),preferred=clockPreferredMotorAction(v!),optionKey=JSON.stringify(options);if(this.clockOptionsKey!==optionKey){this.clockOptionsKey=optionKey;this.clockControlNotice='';}const key=JSON.stringify([this.clockControlsOpen,options,this.clockControlNotice]),phase=clockInspection(v!).split('\n'),status=this.clockControlNotice||[phase[1],phase[3],clockTrialProgress(v!)].join(' · ');
    if(key===this.clockControlsKey){const text=this.clockControls.querySelector('[data-clock-status]');if(text&&text.textContent!==status)text.textContent=status;return;}this.clockControlsKey=key;const primary=options.find(o=>o.action===preferred)!;
    this.clockControls.innerHTML='<button type="button" data-clock-toggle aria-expanded="'+this.clockControlsOpen+'">'+(this.clockControlsOpen?'× Tutup kendali jam':v!.machine.mode==='single'?'Satu ketukan · tunggu batas':'Kendali jam · '+primary.label)+'</button>'+(this.clockControlsOpen?'<div class="turn39-buttons">'+[primary,...options.filter(o=>o!==primary)].map(o=>'<button type="button" data-clock-action="'+o.action+'" '+(o.reason?'data-unready title="'+escapeHtml(o.reason)+'"':'')+'>'+escapeHtml(o.label)+'</button>').join('')+'</div><small role="status" data-clock-status>'+escapeHtml(status)+'</small>':'');
  }

  private updateMagnetControls():void{
    const c=this.context,p=c?.player,v=c?.state.magnet,handle=v&&p?magnetControlPoint(v,p):null;
    const near=!!(c?.active&&c.state.active&&v?.briefed&&!v.checked&&p&&handle&&Math.hypot(p.x-handle.x,p.z-handle.z)<=1.65&&c.magnetControlsReachable!==false&&!this.modal);
    if(!near){if(this.magnetControls)this.magnetControls.hidden=true;this.magnetControlsOpen=false;this.magnetControlsKey='';this.magnetControlNotice='';return;}
    if(!this.magnetControls){
      const el=document.createElement('aside');el.id='lt41-magnet-controls';el.setAttribute('aria-label','Kendali kumparan dalam jangkauan');el.addEventListener('pointerdown',e=>e.stopPropagation());
      el.addEventListener('click',event=>{event.stopPropagation();if((event.target as Element).closest('[data-magnet-toggle]')){this.magnetControlsOpen=!this.magnetControlsOpen;this.magnetControlsKey='';this.updateMagnetControls();this.magnetControls?.querySelector<HTMLButtonElement>('[data-magnet-toggle]')?.focus({preventScroll:true});return;}const a=(event.target as Element).closest<HTMLElement>('[data-magnet-action]')?.dataset.magnetAction;if(!a||!this.context)return;const option=magnetCoilOptions(this.context.state.magnet).find(o=>o.action===a);if(!option)return;this.magnetControlNotice=option.reason;this.callbacks.onAction({kind:'magnet',action:option.action});this.updateMagnetControls();});
      el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.magnetControlsOpen=false;this.magnetControlsKey='';this.updateMagnetControls();this.magnetControls?.querySelector<HTMLButtonElement>('[data-magnet-toggle]')?.focus({preventScroll:true});}});document.body.append(el);this.magnetControls=el;
    }
    this.magnetControls.hidden=false;const options=magnetCoilOptions(v!),optionKey=JSON.stringify(options),key=String(this.magnetControlsOpen);if(this.magnetOptionsKey!==optionKey){this.magnetOptionsKey=optionKey;this.magnetControlNotice='';}
    if(key!==this.magnetControlsKey){this.magnetControlsKey=key;this.magnetControls.innerHTML='<button type="button" data-magnet-toggle aria-expanded="'+this.magnetControlsOpen+'">'+(this.magnetControlsOpen?'× Tutup kendali kumparan':'Kendali kumparan · A '+v!.coils.a.toUpperCase()+' / B '+v!.coils.b.toUpperCase())+'</button>'+(this.magnetControlsOpen?(['a','b']as const).map(id=>'<div class="magnet41-row" role="group" aria-label="Kumparan '+id.toUpperCase()+'"><b>'+id.toUpperCase()+'</b>'+options.filter(o=>o.coil===id).map(o=>'<button type="button" data-magnet-action="'+o.action+'" aria-label="Kumparan '+id.toUpperCase()+' '+o.label+'">'+o.label+'</button>').join('')+'</div>').join('')+'<button type="button" data-magnet-action="off">Matikan keduanya</button><small role="status" data-magnet-status></small>':'');}
    const toggle=this.magnetControls.querySelector('[data-magnet-toggle]')!;toggle.textContent=this.magnetControlsOpen?'× Tutup kendali kumparan':'Kendali kumparan · A '+v!.coils.a.toUpperCase()+' / B '+v!.coils.b.toUpperCase();
    for(const o of options){const b=this.magnetControls.querySelector<HTMLButtonElement>('[data-magnet-action="'+o.action+'"]');if(!b)continue;if(o.coil!=='both')b.setAttribute('aria-pressed',String(o.active));b.toggleAttribute('data-unready',!!o.reason);b.title=o.reason;}
    const status=this.magnetControls.querySelector('[data-magnet-status]');if(status)status.textContent=this.magnetControlNotice||magnetInspection(v!).split('\n').slice(0,2).join(' · ');
  }

  private trailShoeComparison(selected?:'A'|'B'|'C'):string{
    if(!this.context)return'';const v=this.context.state.trail;
    const picture=(sole:string,heel:string)=>{const pattern=sole==='V'?Array.from({length:5},(_,i)=>'<path d="M48 '+(44+i*15)+'l22 11 22 -11" stroke="#223e31" stroke-width="4" fill="none"/>').join(''):Array.from({length:7},(_,i)=>'<path d="M48 '+(42+i*10)+'H92" stroke="#223e31" stroke-width="4"/>').join('');return'<svg class="trail41-sole" viewBox="0 0 140 190" role="img" aria-label="Sol '+escapeHtml(sole)+' dan tumit '+escapeHtml(heel)+'"><path d="M70 12C112 12 112 54 101 95L94 152Q94 178 70 178Q46 178 46 152L39 95C28 54 28 12 70 12Z" fill="#d1bf8f" stroke="#f4e3b3" stroke-width="3"/>'+pattern+'<rect x="51" y="133" width="38" height="31" rx="3" fill="#9a8960" stroke="#263e31"/>'+(heel!=='polos'?'<path d="M51 161L89 136" stroke="#eee2ba" stroke-width="7"/><path d="M54 164L92 139" stroke="#263e31" stroke-dasharray="3 3"/>':'')+'</svg>';};
    return'<div class="trail41-summary"><strong>Bukti yang ditemukan</strong><br>Sol penitipan: '+(v.soleRead?'alur V':'belum dibaca')+' · Tumit: '+(v.repairRead?'tambal diagonal':'belum dibaca')+'<br>Catatan di bawah adalah tanda manualmu; tidak memilih atau membawa pasangan.</div><div class="trail41-candidates'+(this.mailZoomed?' is-zoomed':'')+'">'+TRAIL_SHOES.filter(s=>!selected||s.id===selected).map(shoe=>{const found=v.inspected[shoe.id],marks=v.marks[shoe.id];return'<section class="trail41-candidate" data-trail-shoe-card="'+shoe.id+'"><h3>'+escapeHtml(shoe.title)+'</h3>'+(found?picture(shoe.sole,shoe.heel)+'<p>'+escapeHtml(shoe.sole+' · '+shoe.heel)+'<br>Lokasi: '+escapeHtml(({rack:'rak',carried:'dibawa',bench:'bangku',worn:'dikenakan petugas'}[v.shoes[shoe.id]]))+'</p>'+(['sole','heel']as const).map(field=>'<button type="button" data-trail-mark="'+field+'" data-trail-shoe="'+shoe.id+'" aria-pressed="'+marks[field]+'">'+(marks[field]?'✓':'○')+' Tandai '+(field==='sole'?'pola sol':'tambalan tumit')+' cocok</button>').join(''):'<p>Belum diperiksa. Dekati pasangan di rak untuk melihat solnya.</p>')+'</section>';}).join('')+'</div>';
  }

  private magnetDiagram():string{
    if(!this.context)return'';const v=this.context.state.magnet,x=(n:number)=>45+(n-130)*15,y=(n:number)=>38+(n-202)*13;
    let body='<rect x="'+x(MAGNET_BAY.minX)+'" y="'+y(MAGNET_BAY.minZ)+'" width="'+((MAGNET_BAY.maxX-MAGNET_BAY.minX)*15)+'" height="'+((MAGNET_BAY.maxZ-MAGNET_BAY.minZ)*13)+'" fill="#456a59" stroke="#dee0b5"/><text x="'+x(151)+'" y="'+y(220.6)+'" text-anchor="middle" fill="#f5e6b5">BILIK</text>';
    for(const id of['a','b']as const){const p=MAGNET_COILS[id];body+='<rect x="'+(x(p.x)-18)+'" y="'+(y(p.z)-22)+'" width="36" height="44" fill="#806d47" stroke="#f7df9d"/><text x="'+x(p.x)+'" y="'+(y(p.z)-32)+'" text-anchor="middle" fill="#f5e6b5">'+id.toUpperCase()+' '+v.coils[id].toUpperCase()+'</text>';}
    const arrow=(px:number,py:number,value:number,label:string,color:string)=>{if(Math.abs(value)<.0001)return'';const end=px+Math.sign(value)*(16+Math.min(35,Math.abs(value)*20));return'<path d="M'+px+' '+py+'H'+end+'l'+(-Math.sign(value)*7)+' -4m'+(Math.sign(value)*7)+' 4l'+(-Math.sign(value)*7)+' 4" fill="none" stroke="'+color+'" stroke-width="2"/><text x="'+(px-4)+'" y="'+(py-5)+'" text-anchor="end" fill="'+color+'" font-size="10">'+label+'</text>';};
    for(const[id,name]of[['plateA','I'],['plateB','II'],['ghost','P']]as const){const r=MAGNET_RAILS[id],b=v.bodies[id],f=magnetForces(v,id),px=x(b.x),py=y(r.z);body+='<g data-magnet-body="'+id+'" data-x="'+b.x+'" data-force="'+f.net+'" data-velocity="'+b.velocity+'"><path d="M'+x(r.minX)+' '+py+'H'+x(r.maxX)+'" stroke="#afbc94" stroke-width="4"/><circle cx="'+x(r.socketX)+'" cy="'+py+'" r="9" fill="none" stroke="#f3daa0" stroke-dasharray="3 2"/><rect x="'+(px-14)+'" y="'+(py-11)+'" width="28" height="22" fill="#c9b779" stroke="#fff2bf"/><text x="'+px+'" y="'+(py+5)+'" fill="#163b2c" text-anchor="middle">'+b.pole+'</text><text x="12" y="'+(py+5)+'" fill="#f5e6b5">'+name+'</text>'+arrow(px,py-19,f.net,'F','#a9ead6')+arrow(px,py+25,b.velocity,'v','#f7d486')+(b.pinned?'<text x="'+px+'" y="'+(py+43)+'" fill="#fff1b9" text-anchor="middle">◆ PIN</text>':'')+'</g>';}
    body+='<path d="M'+x(MAGNET_BAY.minX)+' '+y(MAGNET_BAY.minZ)+'V'+y(MAGNET_BAY.maxZ)+'" stroke="#fff0bb" stroke-width="'+(v.gate.open===0?5:1)+'" stroke-dasharray="'+(v.gate.open===0?'none':'4 3')+'"/><text x="12" y="315" fill="#f5e6b5">F = gaya gabungan · v = laju · ◆ = pin</text>';
    return'<div class="magnet41-frame'+(this.mailZoomed?' is-zoomed':'')+'"><svg class="magnet41-diagram" viewBox="0 0 470 330" role="img" aria-label="Posisi aktual dua kumparan dan tiga rel, panah gaya dan laju terpisah, pin, takik serta bilik isolasi"><title>Keadaan nyata Halaman Dinamo</title>'+body+'</svg></div><ul class="magnet41-readings">'+(['plateA','plateB','ghost']as const).map(id=>{const b=v.bodies[id],f=magnetForces(v,id);return'<li>'+escapeHtml(id==='ghost'?'Penunggu N':id==='plateA'?'Pelat I N':'Pelat II S')+' · '+(b.pinned?'TERPIN':b.blocked!=='none'?'TERHALANG '+escapeHtml(b.blocked):Math.abs(f.net)<.0001?b.velocity!==0?'MELAMBAT · gaya nol':'DIAM · gaya berimbang':'MEDAN AKTIF')+' · A '+f.a.toFixed(2)+' + B '+f.b.toFixed(2)+' = F '+f.net.toFixed(2)+' · v '+b.velocity.toFixed(2)+'</li>';}).join('')+'</ul>';
  }

  private magnetChecklist():string{
    if(!this.context)return'';const rows=magnetIsolationChecklist(this.context.state.magnet);return'<details class="magnet41-checklist" open><summary>Kesiapan isolasi · '+rows.filter(r=>r.ok).length+'/'+rows.length+' syarat</summary><ul>'+rows.map(row=>'<li data-magnet-ready="'+row.id+'">'+(row.ok?'✓':'○')+' '+escapeHtml(row.label)+'</li>').join('')+'</ul><small>Diagram hanya membaca keadaan. Gunakan alat fisik untuk memindahkan, memasang pin atau menutup sekat.</small></details>';
  }

  private clockGearDiagram():string{
    if(!this.context)return'';const v=this.context.state.clock,g=v.gears,t=clockGearTrain(v),specs=[CLOCK_GEAR_INPUT,...g.slots.map(id=>id?CLOCK_GEAR_SPECS[id]:null)],xs=[58,...CLOCK_GEAR_SLOTS.map(p=>58+(p.x-CLOCK_GEAR_INPUT.x)*73)],cy=98;
    const gear=(x:number,r:number,teeth:number,angle:number,label:string,direction=0)=>{const points=Array.from({length:teeth*4},(_,i)=>{const a=-angle+i*Math.PI*2/(teeth*4),radius=r*(i%4===0||i%4===3?1:.86);return(x+Math.cos(a)*radius)+','+(cy+Math.sin(a)*radius);}).join(' ');return'<g data-clock-angle="'+angle+'"><polygon points="'+points+'" fill="#baaa6d" stroke="#eddda9"/><circle cx="'+x+'" cy="'+cy+'" r="6" fill="#254536"/><path d="M'+x+' '+cy+'L'+(x+Math.cos(-angle)*r*.78)+' '+(cy+Math.sin(-angle)*r*.78)+'" stroke="#254536" stroke-width="4"/><text x="'+x+'" y="195" text-anchor="middle" fill="#f5e8bd">'+label+'</text>'+(direction?'<text x="'+x+'" y="'+(cy-r-10)+'" text-anchor="middle" fill="#f4e5b4">'+(direction>0?'↺':'↻')+'</text>':'')+'</g>';};
    let body=gear(xs[0],CLOCK_GEAR_INPUT.radius*73,12,g.driveAngle,'MASUK',1);for(let i=0;i<3;i++){const id=g.slots[i],spec=specs[i+1];if(id&&spec)body+=gear(xs[i+1],spec.radius*73,spec.teeth,t.angles[i],String.fromCharCode(65+i)+' · '+spec.teeth,t.contacts.slice(0,i+1).every(Boolean)?i%2===0?-1:1:0);else body+='<circle cx="'+xs[i+1]+'" cy="'+cy+'" r="14" stroke="#acb69a" fill="none" stroke-dasharray="4 4"/><text x="'+xs[i+1]+'" y="195" text-anchor="middle" fill="#d7dfbd">'+String.fromCharCode(65+i)+' kosong</text>';const rimA=xs[i]+(specs[i]?.radius??0)*73,rimB=xs[i+1]-(specs[i+1]?.radius??0)*73,edge=(rimA+rimB)/2;body+='<path d="M'+rimA+' '+cy+'H'+rimB+'" stroke="#f4df96" stroke-width="4" stroke-dasharray="4 3"/>';body+='<text x="'+edge+'" y="18" text-anchor="middle" fill="'+(t.contacts[i]?'#d4efb2':'#edb18b')+'">'+(t.contacts[i]?'✓':'×')+'</text><path d="M'+edge+' 25V42" stroke="#c1cfad" stroke-dasharray="3 3"/>';}
    const dx=439,dy=98,a=t.diskAngle;body+='<circle cx="'+dx+'" cy="'+dy+'" r="35" fill="#8dba9c" stroke="#e4dfb1"/><path d="M'+dx+' '+dy+'L'+(dx-Math.sin(a)*29)+' '+(dy-Math.cos(a)*29)+'" stroke="#203e31" stroke-width="6"/><path d="M432 149H446L439 137Z" fill="#fff1b9"/><text x="439" y="195" text-anchor="middle" fill="#f5e8bd">CAKRAM</text>';
    return'<div class="clock40-gear-frame'+(this.mailZoomed?' is-zoomed':'')+'"><svg viewBox="0 0 500 220" class="clock40-gears" role="img" aria-label="Transmisi aktual masukan lalu poros A B C, tanda kontak, arah sudut roda dan cakram; tidak memilih susunan jawaban"><title>Susunan dan sudut roda yang benar-benar terpasang</title>'+body+'<text x="12" y="218" fill="#e0dbb7" font-size="14">✓ bersinggungan · × belum bersinggungan</text></svg></div><p class="clock40-gear-summary">'+escapeHtml(t.connected?(t.direction<0?'← Keluaran berbalik':'→ Keluaran searah')+' · '+Math.abs(t.ratio).toFixed(2)+':1':'Keluaran belum tersambung')+' · Cakram '+Math.round(t.diskAngle*180/Math.PI)+'°</p><ul class="clock40-locations">'+(['small','medium','large']as const).map(id=>'<li>'+escapeHtml(CLOCK_GEAR_SPECS[id].label)+' · '+escapeHtml(({rack:'di rak · belum ditemukan',tray:'di baki kerja',slotA:'terpasang A',slotB:'terpasang B',slotC:'terpasang C'}[clockGearLocation(v,id)]))+(g.selected===id?' · DIPILIH':'')+'</li>').join('')+'</ul>';
  }

  private clockChecklist():string{
    if(!this.context)return'';const v=this.context.state.clock,r=clockTrialChecklist(v);return'<details class="clock40-checklist" open><summary>Kesiapan uji · '+r.rows.filter(x=>x.ok).length+'/'+r.rows.length+' syarat</summary><ul>'+r.rows.map(row=>'<li data-clock-ready="'+row.id+'">'+(row.ok?'✓':'○')+' '+escapeHtml(row.label)+'</li>').join('')+'</ul><p>'+escapeHtml(clockTrialProgress(v))+'</p><small>Pemeriksaan hanya membaca keadaan. Mulai Uji melalui alat di pos aman.</small></details>';
  }

  private turnDiagram():string{
    if(!this.context)return'';const v=this.context.state.turn,p=this.context.player,scale=17.5,xy=(p:{x:number;z:number})=>({x:180+(p.x-TURN_CENTER.x)*scale,y:155+(p.z-TURN_CENTER.z)*scale}),introduced=v.demo!=='new';
    const wedges=[0,1,2,3].map(i=>{const a=Math.PI+i*Math.PI/2+v.rotor.angle-Math.PI/4,b=a+Math.PI/2,x=180+Math.cos(a)*94,y=155+Math.sin(a)*94,x2=180+Math.cos(b)*94,y2=155+Math.sin(b)*94,q=xy(turnSectorPoint(v.rotor.angle,i as 0|1|2|3,4.25));return'<path d="M180 155 L'+x+' '+y+' A94 94 0 0 1 '+x2+' '+y2+' Z" fill="'+(i===2&&introduced?'#7f614d':i%2?'#3b6452':'#54765b')+'" stroke="#e2d4a5"/><text x="'+q.x+'" y="'+q.y+'" text-anchor="middle" fill="#fff1ba">'+TURN_SECTOR_LABELS[i].split(' · ')[0]+'</text>';}).join('');
    const tray=xy(turnTrayPoint(v)),ghost=xy(turnGhostPoint(v)),player=p?xy(p):null;
    return'<svg class="turn39-diagram" viewBox="0 0 360 310" role="img" aria-label="Tampak atas poros: BARAT kiri, TIMUR kanan; nomor kompartemen ikut lantai. Penanda pemain, baki dan penunggu mengikuti posisi sebenarnya."><title>Orientasi pintu putar saat ini</title><text x="26" y="24" fill="#f4e4b5">BARAT</text><text x="284" y="24" fill="#f4e4b5">TIMUR</text>'+wedges+'<path d="M58 155H86 M274 155H302" stroke="'+(v.rotor.locked&&v.rotor.gates===1?'#c8efae':'#c79077')+'" stroke-width="12"/><rect x="'+(tray.x-6)+'" y="'+(tray.y-5)+'" width="12" height="10" fill="#e4ce8f"/>'+(introduced?'<path d="M'+ghost.x+' '+(ghost.y-9)+'l7 16h-14z" fill="#fff4e2"/>':'')+(player?'<circle cx="'+Math.max(12,Math.min(348,player.x))+'" cy="'+Math.max(45,Math.min(265,player.y))+'" r="6" fill="#8fdafa" stroke="#0d342e"/>':'')+'<text x="12" y="285" fill="#dfd5b1" font-size="12">● Kamu · ▰ Baki'+(introduced?' · ▲ Penunggu':'')+'</text><text x="12" y="304" fill="#dfd5b1" font-size="12">Nomor sektor ikut lantai · BARAT/TIMUR tetap</text></svg>';
  }

  private turnPaperPicture():string{
    if(!this.context)return'';const p=this.context.state.turn.paper;
    return'<svg class="turn39-paper'+(this.mailZoomed?' is-zoomed':'')+'" viewBox="0 0 360 210" role="img" aria-label="Lembar berkas: cap berbentuk persegi bergaris, embos berbentuk belah ketupat timbul"><rect x="12" y="10" width="336" height="190" rx="3" fill="#eadcb5"/>'+[45,60,75].map(y=>'<path d="M35 '+y+'H325" stroke="#b2a682"/>').join('')+(p.marks.includes('stamp')?'<rect x="44" y="106" width="104" height="62" fill="none" stroke="#76513b" stroke-width="7"/><text x="96" y="144" text-anchor="middle" fill="#76513b" font-size="20">CAP</text>':'')+(p.marks.includes('emboss')?'<path d="M248 100L295 137L248 176L201 137Z" fill="#ecdfbd" stroke="#a2936e" stroke-width="5"/><path d="M248 107L286 137L248 168L210 137Z" fill="none" stroke="#fff2d0" stroke-width="3"/>':'')+(p.damaged?'<path d="M36 181L324 90" stroke="#9f573d" stroke-width="7"/><text x="180" y="192" text-anchor="middle" fill="#773d2d" font-size="15">URUTAN RUSAK</text>':'')+'</svg>';
  }

  private openMap(): void {
    if (this.callbacks.onMap) {
      this.callbacks.onMap();
      return;
    }
    this.open('notes');
    const map = this.modal?.querySelector<HTMLDetailsElement>('[data-local-floor-map]');
    if (map) map.open = true;
  }

  private render(): void {
    if (!this.modal || !this.context || !this.panel) return;
    const state = this.context.state;
    this.modal.classList.toggle('is-probe',this.panel==='probe');
    this.modal.classList.toggle('is-mail-compare',this.panel==='mailCompare');
    this.modal.classList.toggle('is-window', this.panel === 'window');
    let title = 'Tas · '+hotelCaseTitle(state);
    let content = '';
    let buttons = '';
    const postcard = '<figure class="hotel-postcard"><canvas width="360" height="205" data-hotel-card-image role="img" aria-label="Kartu pos kamar 307. Menara air tepat di atas jam peron, dengan dua tiang di kiri dan kanan jam."></canvas><figcaption>Kamar 307 · Jam di antara dua tiang menara air</figcaption></figure>';
    switch (this.panel) {
      case 'ropeHooks':
      case 'ropeHook1':
      case 'ropeHook2': {
        title='Pemeriksaan palang dua kait';
        const rig=ropeRigStatus(state.rope);
        const physical=this.panel!=='ropeHooks';
        const indices:(0|1)[]=this.panel==='ropeHook1'?[0]:this.panel==='ropeHook2'?[1]:[0,1];
        content='<canvas class="rope36-hook-picture" width="480" height="180" data-rope-hook-image role="img" aria-label="Tampak atas posisi palang, dua ujung kait dan dua mata peti"></canvas><div class="rope36-hook-list">'+indices.map(index=>{
          const hook=ropeHookInspection(state.rope,index);
          return '<section><h3>Kait '+(index?'kanan':'kiri')+' · '+hook.title+'</h3><p>'+escapeHtml(hook.detail)+'</p><small>Jarak ujung ke mata '+Math.round(hook.distance*100)+' cm'+(hook.angled?' · Palang melintang 90° dari mata':'')+'</small>'+(physical?'<p><button type="button" data-rope-action="hook'+(index+1)+'">'+(state.rope.hooks[index]?'Lepas':'Pasang')+' kait '+(index?'kanan':'kiri')+'</button></p>':'')+'</section>';
        }).join('')+'</div><p>'+escapeHtml(rig.anchor+' · '+rig.rope+(rig.blocked?' · Tarikan tertahan':''))+'</p>';
        if(physical)content+='<p>Atur dari tuas yang masih dalam jangkauan tangan. Lepas kedua kait sebelum menggeser atau memutar.</p><div class="rope36-controls">'+[['barLeft','Geser kiri'],['barRight','Geser kanan'],['rotateLeft','Putar kiri'],['rotateRight','Putar kanan']].map(([action,text])=>'<button type="button" data-rope-action="'+action+'">'+text+'</button>').join('')+'</div>';
        else content+='<p>Pemeriksaan di Tas hanya membaca keadaan alat. Dekati kait atau tuas untuk mengaturnya.</p>';
        break;
      }
      case 'transitReference':case 'transitRail':case 'transitSlip':case 'transitReceipt':case 'transitDesk':case 'transitReport':{
        const view=transitPanel(this.panel,state.transit);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'bottleWinch':case 'bottleDesk':case 'bottleSamples':case 'bottleBook':case 'bottleReference':case 'bottleOriginal':case 'bottleReport':{
        const view=bottlePanel(this.panel,state.bottle);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'piasReport':case 'piasFloat':case 'piasDrum':case 'piasSamples':case 'piasArchive':case 'piasReference':{
        const view=piasPanel(this.panel,state.pias,this.notesOrigin);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'dockSignalLamp':case 'dockSignalBook':case 'dockSignalPrint':case 'dockReference':case 'dockHeightReport':case 'dockHull':case 'dockPost':case 'dockLog':case 'dockPhoto':case 'dockDesk':{
        const view=dockPanel(this.panel,state,this.notesOrigin,this.dockSketch);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'screenReference':case 'screenLever':case 'screenSamples':case 'screenRim':case 'screenSeam':case 'screenCard':case 'screenDesk':{
        const view=screenPanel(this.panel,state,this.notesOrigin,!!this.message);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'gaugeReference':case 'gaugeRuler':case 'gaugeCard':case 'gaugeDesk':{
        const view=gaugePanel(this.panel,state,this.notesOrigin,!!this.message);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'patrolReference':case 'patrolFirst':case 'patrolSecond':case 'patrolHook':case 'patrolDiscs':case 'patrolArchive':case 'patrolDesk':{
        const view=patrolPanel(this.panel,state,this.notesOrigin,this.capSelection);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'keyReference':case 'keyFirst':case 'keySecond':case 'keyInventory':case 'keyBoard':case 'keyDesk':{
        const view=keyPanel(this.panel,state,this.notesOrigin);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'workshopSign':title=this.signLines[0]??'Plang';content=this.signLines.slice(1).map(line=>'<p class="work57-sign">'+escapeHtml(line)+'</p>').join('');break;
      case 'workshopReference':case 'workshopArchive':case 'workshopMachine':case 'workshopLamp':case 'workshopCard':case 'workshopDesk':{
        const view=workshopPanel(this.panel,state,this.notesOrigin);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'queueBoard':case 'queueReference':case 'queueBook':case 'queueDesk':case 'queueTicket':{
        const view=queuePanel(this.panel,state,this.notesOrigin);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'claimPad':case 'claimDesk':case 'claimTray':case 'claimReference':{
        const view=complaintPanel(this.panel,state,this.context.player,this.notesOrigin);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'payBundle':case 'payRegistry':case 'payRoll':case 'payDrawer':case 'payFile':{
        const view=payrollPanel(this.panel,state,this.context.player);title=view.title;content=view.content;buttons=view.buttons;break;
      }
      case 'recordingManifest':
        title='Daftar rekaman · S-4';
        content='<p>'+manifestNote+'</p><details><summary>Rujukan laporan 10.30</summary><p>'+renovationReport+'</p></details>';
        break;
      case 'recordingClips':{
        title='Dua rekaman · Pukul 10.08';
        const p=this.context.player,t=recordingStations.deck;
        const view=recordingPanel(state.recording,!!p&&Math.hypot(p.x-t.x,p.z-t.z)<=2.45,this.playback);
        content=view.content;buttons=view.buttons;
        if(state.recording.label)content+='<p>'+labelNote+'</p>';
        break;
      }
      case 'recordingDesk':{
        title='Meja pengalihan · Slip fisik';
        const r=state.recording,p=this.context.player,t=recordingStations.desk;
        content=this.sheets.html([['Rekaman 10.08',r.label?labelNote:'Catat label kotak dari rekaman di bilik monitor.'],
          ['Slip fisik',r.slips?'<ul>'+slips.map(s=>'<li>'+s.code+' · '+s.item+' · '+s.dest+'</li>').join('')+'</ul>':'Baca slip di meja pengalihan.']]);
        if(p&&Math.hypot(p.x-t.x,p.z-t.z)<=2.45&&r.slips&&r.label&&!r.reported){
          buttons=r.matched?'<button data-recording="report">Catat laporan 10.45</button>':
            slips.map(s=>'<button data-recording="answer'+s.no+'">Slip '+s.code+'</button>').join('');
        }
        if(r.reported)content+='<h3>Laporan 10.45</h3><p>'+recordingReport+'</p>';
        break;
      }
      case 'renovationNote':
        title='Catatan Ratri · Loket B';
        content='<p>'+ratriNote+'</p><details><summary>Rujukan laporan 10.15</summary><p>'+filmReport+'</p></details>';
        break;
      case 'renovationObserve':
        title='Ceruk pengamatan';
        content='<p>'+surveyNote+'</p>';
        break;
      case 'renovationPlans':{
        title='Denah renovasi';
        const p=this.context.player,t=renovationStations.plans;
        const view=planPanel(state.renovation,!!p&&Math.hypot(p.x-t.x,p.z-t.z)<=2.45);
        content=view.content;buttons=view.buttons;break;
      }
      case 'renovationBayA':case 'renovationBayB':case 'renovationBayC':{
        const bay=this.panel.slice(-1) as Bay;title='Meteran · Panel '+bay;
        const view=bayPanel(state.renovation,bay);content=view.content;buttons=view.buttons;break;
      }
      case 'renovationDesk':{
        const r=state.renovation,p=this.context.player,t=renovationStations.ledger;
        const atDesk=!!p&&p.x<309&&Math.hypot(p.x-t.x,p.z-t.z)<=2.45;
        title='Ruang S-4 · Bukti 061';
        content=this.sheets.html([['Salinan kiriman',r.copy?copyNote:'Periksa rak salinan di S-4.'],
          ['Buku ruang simpan',r.ledger?'<ul>'+ledgerRows.map(row=>'<li>'+row.no+' · '+row.room+' · '+row.time+'</li>').join('')+'</ul>':'Periksa buku pada meja S-4.']]);
        if(atDesk&&r.ledger&&r.copy&&!r.matched)
          buttons=ledgerRows.map(row=>'<button data-renovation="answer'+row.no+'">Entri '+row.no+' · '+row.room+'</button>').join('');
        if(atDesk&&r.matched&&!r.reported)buttons='<button data-renovation="report">Catat laporan 10.30</button>';
        if(r.reported)content+='<h3>Laporan 10.30</h3><p>'+renovationReport+'</p>';
        break;
      }
      case 'filmIndex':
        title='Indeks mikrofilm · Gulungan pagi';
        content='<p>'+indexNote+'</p><details><summary>Rujukan biro · 10.00</summary><p>'+finalReport+'</p></details>';
        break;
      case 'filmReader':{
        const shot=filmFrames[state.film.frame];title='Roda mikrofilm';
        content='<div class="film50-strip" aria-live="polite"><b>Bingkai '+shot.number+' · Lorong '+shot.aisle+'</b><p>'+shot.text+'</p></div>';
        buttons='<button data-film="previous" aria-label="Bingkai sebelumnya">◀ Mundur</button><button data-film="next" aria-label="Bingkai berikutnya">Maju ▶</button><button data-film="look">Lihat lorong aktif</button>';
        break;
      }
      case 'filmSleeve':{
        const n=state.film.sleeve;title='Selongsong '+sleeveLabels[n].split(' · ')[0];
        content='<p>'+(n===2?stripNote:sleeveLabels[n]+'. Angka pada label berbeda dari indeks.')+'</p>';
        if(n===1||n===3)buttons='<button data-film="return">Kembalikan ke rak ini</button>';
        break;
      }
      case 'filmDesk':{
        const f=state.film,p=this.context.player,s=filmStations.book;
        const atDesk=p&&Math.hypot(p.x-s.x,p.z-s.z)<=2.45;
        title='Loket B · Bukti penerimaan';
        content=this.sheets.html([['Mikrofilm 061',f.sleeve===2?stripNote+signatureSample('Ratri Utami','Paraf pada film 061'):'Bukti belum diambil dari rak.'],['Buku serah-terima',f.signed?bookNote+['Ratna Sari','Tati Wulan','Ratri Utami'].map(n=>signatureSample(n,n)).join(''):'Baca buku di meja Loket B.']]);
        if(atDesk&&f.signed&&f.sleeve===2&&!f.solved)buttons='<button data-film="answerRatna">Ratna Sari</button><button data-film="answerTati">Tati Wulan</button><button data-film="answerRatri">Ratri Utami</button>';
        if(atDesk&&f.solved&&!f.reported)buttons='<button data-film="report">Catat laporan 10.15</button>';
        if(f.reported)content+='<h3>Laporan 10.15</h3><p>'+filmReport+'</p>';
        break;
      }
      case 'bureauDesk':{
        const b=state.bureau;title='Biro Arsip Pusat · Pengalihan';
        content=this.sheets.html([['Register 09.45',registerText],['Slip pengalihan',b.slip?slipText:'Laci slip berada di samping baki B.']]);
        if(b.reported)content+='<p>'+finalReport+'</p>';
        const p=this.context.player;const desk=p&&Math.hypot(p.x-301,p.z-606)<=2.45;
        if(desk&&b.slip&&!b.solved)buttons='<button data-bureau-choice="answerA">Loket A · bulan</button><button data-bureau-choice="answerB">Loket B · kunci</button>';
        if(desk&&b.solved&&!b.reported)buttons='<button data-bureau-choice="report">Baca laporan 10.00</button>';
        break;
      }
      case 'printInstructions':case 'printInspect':case 'printSpecimen':case 'printRelief':case 'printCard':case 'printRegister':case 'printReport':{const rendered=renderPrintPanel(this.panel,state.print,this.mailZoomed);title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;}
      case 'shredInstructions':case 'shredInspect':case 'shredFragments':case 'shredBoard':case 'shredPaper':case 'shredReport':case 'shredCompare':{const rendered=renderShredPanel(this.panel,state.shred,this.mailZoomed,this.shredCompare);title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;}
      case 'loftInstructions':case 'loftMaintenance':case 'loftStructure':case 'loftUpper':case 'loftInspect':case 'loftGrid':case 'loftArchive':case 'loftReport':{const rendered=renderLoftPanel(this.panel,state.loft,this.mailZoomed,this.loftSketchMode);title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;}
      case 'collarInstructions':case 'collarWork':case 'collarRepair':case 'collarUniformA':case 'collarUniformB':case 'collarUniformC':case 'collarInspect':case 'collarCompare':case 'collarReceipt':case 'collarReport': {const rendered=renderCollarPanel(this.panel,state.collar,this.mailZoomed,this.collarCompareSelection);title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;}
      case 'mealInstructions':case 'mealCoupon':case 'mealKitchen':case 'mealInspect':case 'mealWrapDiagram':case 'mealReport':case 'mealNote': {const rendered=renderMealPanel(this.panel,state.meal,this.mailZoomed);title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;}
      case 'witnessInstructions':case 'witnessInspect':case 'witnessInterview':case 'witnessProofs':case 'witnessTranscript':case 'witnessBoard':case 'witnessReconstruction':case 'witnessStatement':case 'witnessReport': {
        const rendered=renderWitnessPanel(this.panel,state.witness,{counter:!!this.context.witnessCounterReachable,board:!!this.context.witnessBoardReachable,zoom:this.mailZoomed,proofTab:this.witnessProofTab});title=rendered.title;content=rendered.content;buttons=rendered.buttons;break;
      }
      case 'trailInstructions':
      case 'trailInspect':
      case 'trailSoles':
      case 'trailRepair':
      case 'trailShoes':
      case 'trailShoeA':
      case 'trailShoeB':
      case 'trailShoeC':
      case 'trailReport': {
        const v=state.trail,panel=this.panel;
        title=panel==='trailInstructions'?'Jejak yang Menunggu · Aturan tapak':panel==='trailSoles'?'Lembar penitipan · Cetakan sol':panel==='trailRepair'?'Catatan perbaikan · Tumit':panel==='trailReport'?'Jejak yang Menunggu · Laporan 08.15':panel==='trailInspect'?'Pemeriksaan jejak dan petugas':'Pencocokan pasangan sepatu';
        const id=panel==='trailShoeA'?'A':panel==='trailShoeB'?'B':panel==='trailShoeC'?'C':undefined;
        const text=panel==='trailInstructions'?TRAIL_INSTRUCTIONS:panel==='trailSoles'?trailSoleClue(v):panel==='trailRepair'?trailRepairClue(v):panel==='trailReport'?trailReport(v):panel==='trailInspect'?(this.context.trailInspection??trailInspection(v)):trailShoeInspection(v,id);
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar bukti')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        if(panel==='trailShoes'||id){const afterZoom=content.indexOf('</button>')+9;content=content.slice(0,afterZoom)+this.trailShoeComparison(id)+content.slice(afterZoom);}
        if(v.instructionsRead&&panel!=='trailInstructions')buttons+='<button type="button" data-hotel-panel="trailInstructions">Aturan jejak</button>';
        if(v.soleRead&&panel!=='trailSoles')buttons+='<button type="button" data-hotel-panel="trailSoles">Cetakan sol penitipan</button>';
        if(v.repairRead&&panel!=='trailRepair')buttons+='<button type="button" data-hotel-panel="trailRepair">Catatan tumit</button>';
        if(Object.values(v.inspected).some(Boolean)&&panel!=='trailShoes')buttons+='<button type="button" data-hotel-panel="trailShoes">Bandingkan sepatu</button>';
        break;
      }
      case 'magnetInstructions':
      case 'magnetInspect':
      case 'magnetPlates':
      case 'magnetReport': {
        const v=state.magnet,panel=this.panel;title=panel==='magnetInstructions'?'Halaman Dinamo · Aturan kutub':panel==='magnetPlates'?'Pemeriksaan pelat dan pin':panel==='magnetInspect'?'Pemeriksaan medan dan sisa gerak':'Kutub Berlawanan · Laporan 08.00';
        const text=panel==='magnetInstructions'?MAGNET_INSTRUCTIONS:panel==='magnetPlates'?magnetPlateInspection(v):panel==='magnetInspect'?magnetInspection(v):magnetReport(v);
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        if(panel==='magnetInspect'||panel==='magnetPlates'){const afterZoom=content.indexOf('</button>')+9;content=content.slice(0,afterZoom)+this.magnetDiagram()+this.magnetChecklist()+content.slice(afterZoom);}
        if(v.instructionsRead&&panel!=='magnetInstructions')buttons+='<button type="button" data-hotel-panel="magnetInstructions">Aturan tarik dan tolak</button>';
        if(v.platesRead&&panel!=='magnetPlates')buttons+='<button type="button" data-hotel-panel="magnetPlates">Keadaan pelat dan pin</button>';
        break;
      }
      case 'clockInstructions':
      case 'clockInspect':
      case 'clockGears':
      case 'clockReport': {
        const v=state.clock,panel=this.panel;
        title=panel==='clockInstructions'?'Rumah Jam · Instruksi mesin':panel==='clockGears'?'Transmisi · Pemeriksaan roda gigi':panel==='clockInspect'?'Pemeriksaan pendulum dan kisi':'Detik yang Tertinggal · Laporan 07.45';
        const text=panel==='clockInstructions'?CLOCK_INSTRUCTIONS:panel==='clockGears'?clockGearInspection(v):panel==='clockInspect'?clockInspection(v):clockReport(v);
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        if(panel==='clockGears')content=this.clockGearDiagram()+content;
        if(panel==='clockInspect')content=this.clockChecklist()+content;
        if(v.instructionsRead&&panel!=='clockInstructions')buttons+='<button type="button" data-hotel-panel="clockInstructions">Baca instruksi Rumah Jam</button>';
        if(v.gearDiagramRead&&panel!=='clockGears')buttons+='<button type="button" data-hotel-panel="clockGears">Periksa transmisi roda gigi</button>';
        break;
      }
      case 'turnInstructions':
      case 'turnDoc':
      case 'turnInspect':
      case 'turnReport': {
        const v=state.turn,panel=this.panel;
        title=panel==='turnInstructions'?'Paviliun · Instruksi cap dan embos':panel==='turnDoc'?'Berkas cap dan embos':panel==='turnInspect'?'Pemeriksaan poros dan pengaman':'Putaran Terakhir · Laporan 07.30';
        const text=panel==='turnInstructions'?TURN_INSTRUCTIONS:panel==='turnDoc'?turnPaperText(v):panel==='turnInspect'?turnInspection(v):turnReport(v);
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        if(panel==='turnInspect')content=this.turnDiagram()+content;
        if(panel==='turnDoc')content=this.turnPaperPicture()+content;
        if(v.instructionsRead&&panel!=='turnInstructions')buttons+='<button type="button" data-hotel-panel="turnInstructions">Baca instruksi cap dan embos</button>';
        if(v.briefed&&panel!=='turnInspect')buttons+='<button type="button" data-hotel-panel="turnInspect">Periksa keadaan poros</button>';
        if(v.paper.location!=='none'&&panel!=='turnDoc')buttons+='<button type="button" data-hotel-panel="turnDoc">Lihat keadaan berkas</button>';
        break;
      }
      case 'shadeCanopyA':
      case 'shadeCanopyB':
      case 'shadeCanopies': {
        title='Pemeriksaan kanopi · Takik I–II–III';
        const keys:('a'|'b')[]=this.panel==='shadeCanopyA'?['a']:this.panel==='shadeCanopyB'?['b']:['a','b'];
        content=keys.map(key=>{const r=shadeCanopyReading(state.shade,key,this.context?.player);return '<section class="shade38-place"><h3>'+escapeHtml(r.title)+'</h3><p>'+escapeHtml(r.lines.slice(1).join(' · '))+'</p></section>';}).join('')+'<p>Pemeriksaan membaca posisi alat saat ini. Dekati engkol atau pengunci untuk mengubah kanopi.</p>';
        break;
      }
      case 'shadeTicket':
      case 'shadeBook':
      case 'shadeCompare':
      case 'shadeReport': {
        const v=state.shade,panel=this.panel;
        title=panel==='shadeTicket'?'Karcis penjemputan':panel==='shadeBook'?'Buku keberangkatan':panel==='shadeReport'?'Bayangan Kedua · Laporan 07.15':'Cocokkan tujuan penjemputan';
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button>';
        if(panel==='shadeCompare'){
          content='<div class="shade38-summary" data-shade-clues><div><b>POLA KARCIS</b><span>'+(v.ticketRead?'● ○ ●':'Belum ditemukan')+'</span></div><div><b>SEGEL BUKU</b><span>'+(v.bookRead?'◇ BELAH KETUPAT':'Belum dibaca')+'</span></div><div><b>PEMERIKSAAN</b><span data-shade-progress>'+v.seen.filter(Boolean).length+'/3 tempat</span></div></div><div class="shade38-places">';
          content+=SHADE_DESTINATIONS.map(place=>{
            const i=place.id-1,seen=v.seen[i];
            const notes='<div class="shade38-marks" aria-label="Catatan pribadi tempat '+place.number+'"><button type="button" data-shade-action="noteHoles'+place.id+'" aria-pressed="'+v.notes.holes[i]+'" '+(seen&&v.ticketRead?'':'disabled')+'>'+(v.notes.holes[i]?'☑':'☐')+' Cocok pola</button><button type="button" data-shade-action="noteSeal'+place.id+'" aria-pressed="'+v.notes.seal[i]+'" '+(seen&&v.bookRead?'':'disabled')+'>'+(v.notes.seal[i]?'☑':'☐')+' Cocok segel</button></div>';
            return '<section class="shade38-place"><h3>TEMPAT '+place.number+' · '+(seen?'✓ Diperiksa':'○ Belum diperiksa')+'</h3>'+(seen?'<p>Pola lubang: '+escapeHtml(place.holes)+'<br>Segel: '+escapeHtml(place.seal)+'</p>':'<p>Dekati papan tempat ini untuk mencatat kedua tandanya.</p>')+notes+'<button type="button" data-shade-action="choose'+place.id+'" aria-pressed="'+(v.identified===place.id)+'" '+(v.ticketRead&&v.bookRead&&seen?'':'disabled')+'>Pilih tempat '+place.number+'</button></section>';
          }).join('')+'</div><p style="font-size:12px">Tanda cocok adalah catatanmu sendiri. Periksa kedua petunjuk sebelum menetapkan tujuan.</p>';
        }else{
          const text=panel==='shadeTicket'?SHADE_TICKET:panel==='shadeBook'?SHADE_BOOK:shadeReport(v);
          content+='<div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        }
        if(v.ticketRead&&panel!=='shadeTicket')buttons+='<button type="button" data-hotel-panel="shadeTicket">Lihat karcis</button>';
        if(v.bookRead&&panel!=='shadeBook')buttons+='<button type="button" data-hotel-panel="shadeBook">Lihat buku keberangkatan</button>';
        if(v.ticketRead&&v.bookRead&&panel!=='shadeCompare')buttons+='<button type="button" data-hotel-panel="shadeCompare">Bandingkan tempat penjemputan</button>';
        break;
      }
      case 'brakeInspect': {
        const reading=brakeInspection(state.brake);title='Pemeriksaan kondisi troli';
        content='<div class="mail34-document">'+escapeHtml(reading.lines.join('\n'))+'</div><p>Keadaan mengikuti roda, tekanan dan alat saat pemeriksaan dibuka. Dekati sisi troli atau kendali untuk mengubahnya.</p>';
        if(this.callbacks.onBrakeWatch)buttons+='<button type="button" data-brake-watch>Lihat troli dari tempat aman</button>';
        break;
      }
      case 'brakeBook':
      case 'brakeTrace':
      case 'brakePrint':
      case 'brakeReport': {
        const panel=this.panel;
        title=panel==='brakeBook'?'Buku keluar Rumah Troli':panel==='brakeTrace'?'Jejak roda di lantai':panel==='brakePrint'?'Cetakan roda uji':'Rem Terakhir · Laporan 07.00';
        const text=panel==='brakeBook'?BRAKE_BOOK:panel==='brakeTrace'?BRAKE_TRACE:panel==='brakeReport'?brakeReport(state.brake):brakePrintStatus(state.brake);
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(text)+'</div>';
        if(panel==='brakePrint'){
          const value=state.brake;
          const selected=this.brakeSample&&value.samples[this.brakeSample-1]?this.brakeSample:value.printWheel;
          this.brakeSample=selected;
          const spec=BRAKE_WHEELS[(selected||1)-1],zoom=this.mailZoomed?1.5:1;
          content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><p>Di meja: <strong>roda '+BRAKE_WHEELS[value.bench.selected-1].number+'</strong>'+ (value.bench.moving?' · sedang mencetak '+value.bench.travel.toFixed(2).replace('.',',')+' m':'')+'<br>Cetakan terakhir selesai: <strong>'+(value.printWheel?'roda '+BRAKE_WHEELS[value.printWheel-1].number:'belum ada')+'</strong></p>';
          content+='<div class="brake37-samples">'+BRAKE_WHEELS.map(w=>'<button type="button" data-brake-sample="'+w.id+'" aria-pressed="'+(selected===w.id)+'" '+(value.samples[w.id-1]?'':'disabled')+'>Roda '+w.number+' · '+(value.samples[w.id-1]?'Lihat cetakan':'Belum dicetak')+'</button>').join('')+'</div>';
          const sheet=(id:1|2|3,source:string,title:string)=>{
            const buttons=brakePrintMarks(id).filter(mark=>mark.palang).map(mark=>'<button type="button" data-brake-measure="'+mark.at+'" data-brake-source="'+source+'" aria-label="Tandai palang '+mark.at.toFixed(2)+' meter pada '+title+'" aria-pressed="'+this.brakeMeasure.some(p=>p.source===source&&p.at===mark.at)+'" style="left:'+((35+mark.at*160)*zoom)+'px;top:'+(112*zoom)+'px;font-size:'+(11*zoom)+'px">'+mark.at.toFixed(2).replace('.',',')+'</button>').join('');
            return '<section><h3>'+title+'</h3><div class="brake37-scroll" data-brake-scroll tabindex="0" aria-label="Lembar '+title+'; geser untuk melihat dua putaran"><div class="brake37-sheet" style="width:'+(600*zoom)+'px;height:'+(164*zoom)+'px"><canvas data-brake-trace="'+id+'" style="width:'+(600*zoom)+'px;height:'+(108*zoom)+'px" width="600" height="108" role="img" aria-label="Pola cap dua putaran pada skala 0 sampai 3,20 meter"></canvas>'+buttons+'</div></div></section>';
          };
          content+='<p>Garis panjang adalah palang. Garis pendek adalah tapak. Pilih dua palang pada lembar yang sama untuk mengukur jaraknya. Kedua lembar bergeser bersama.</p><div data-brake-print-sheet class="brake37-compare">'+(value.traceRead?sheet(2,'trace','JEJAK KEJADIAN'):'<p>Temukan lembar jejak kejadian untuk membandingkan.</p>')+(selected?sheet(selected,'sample','CETAKAN RODA '+spec.number):'<p>Belum ada cetakan selesai.</p>')+'</div>';
          const measured=this.brakeMeasure.length===2?Math.abs(this.brakeMeasure[1].at-this.brakeMeasure[0].at).toFixed(2).replace('.',',')+' m':this.brakeMeasure.length===1?'Satu palang ditandai. Pilih palang kedua.':'Belum ada palang ditandai.';
          content+='<output class="brake37-measure" data-brake-measure-result aria-live="polite">Jarak: '+measured+'</output>';
          if(value.bookRead&&value.traceRead&&value.printRead)content+='<div class="mail34-addresses">'+BRAKE_WHEELS.map(w=>'<button type="button" data-brake-action="identify'+w.id+'" aria-pressed="'+(value.identified===w.id)+'">Cocokkan gerobak '+w.number+'</button>').join('')+'</div>';
        }
        if(state.brake.bookRead&&panel!=='brakeBook')buttons+='<button type="button" data-hotel-panel="brakeBook">Lihat buku keluar</button>';
        if(state.brake.traceRead&&panel!=='brakeTrace')buttons+='<button type="button" data-hotel-panel="brakeTrace">Lihat jejak lantai</button>';
        if(state.brake.printRead&&panel!=='brakePrint')buttons+='<button type="button" data-hotel-panel="brakePrint">Lihat cetakan roda</button>';
        break;
      }
      case 'ropeReport':
        title='Balai Muat Pagi · Laporan 06.45';
        content='<p>'+escapeHtml(ropeReport(state.rope))+'</p>';
        break;
      case 'ropeOriginal':
        title='Lembar serah terima asli';
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(ROPE_ORIGINAL)+'</div>';
        break;
      case 'mailCompare': {
        title='Cocokkan alamat surat';
        if(!state.mail.envelopeRead||!state.mail.bookRead){content='<p>Temukan amplop dan buku distribusi untuk membandingkan kedua bukti.</p>';break;}
        const rows=MAIL_ROUTE_ROWS.map(row=>'<div class="mail35-address-row"><div><strong>KOTAK '+row.number+'</strong><span>ASAL '+row.origin+'</span><span>RUTE '+row.route+'</span></div><button type="button" data-mail-action="address'+row.destination+'" aria-pressed="'+(state.mail.address===row.destination)+'">Pilih '+row.number+'</button></div>').join('');
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail35-sheet'+(this.mailZoomed?' is-zoomed':'')+'"><div class="mail35-summary"><strong>BUKTI AMPLOP</strong><span>CAP ASAL · '+MAIL_ENVELOPE_CLUES.origin+'</span><span>KODE RUTE · '+MAIL_ENVELOPE_CLUES.route+'</span></div><div class="mail35-address-scroll" role="region" aria-label="Tiga alamat dari buku distribusi" tabindex="0">'+rows+'</div></div>';
        if(state.mail.address&&!this.message)content+='<p>Alamat tersimpan di Tas · Kotak '+(10+state.mail.address)+'.</p>';
        break;
      }
      case 'mailReport':
        title='Pengiriman pagi · Laporan 06.30';
        content='<p>'+escapeHtml(mailReport(state.mail))+'</p>';
        break;
      case 'mailEnvelope':
      case 'mailBook': {
        const book=this.panel==='mailBook';
        title=book?'Buku distribusi':'Amplop shift pagi · 06.15';
        content='<button type="button" data-mail-zoom aria-pressed="'+this.mailZoomed+'">'+(this.mailZoomed?'Ukuran biasa':'Perbesar tulisan')+'</button><div class="mail34-document'+(this.mailZoomed?' is-zoomed':'')+'">'+escapeHtml(book?MAIL_BOOK:MAIL_ENVELOPE)+'</div>';
        if(state.mail.envelopeRead&&state.mail.bookRead){
          content+='<p>Pilih alamat yang cocok dengan kedua tanda pada amplop.</p><div class="mail34-addresses">'+[1,2,3].map(n=>'<button type="button" data-mail-action="address'+n+'" aria-pressed="'+(state.mail.address===n)+'">Kotak '+(10+n)+'</button>').join('')+'</div>';
          if(state.mail.address)content+='<p>Alamat tersimpan di Tas · Kotak '+(10+state.mail.address)+'.</p>';
        }
        if(state.mail.envelopeRead&&state.mail.bookRead)buttons+='<button type="button" data-mail-compare>Buka lembar pencocokan</button>';
        if(book&&state.mail.envelopeRead)buttons+='<button type="button" data-mail-action="envelope">Bandingkan amplop</button>';
        if(!book&&state.mail.bookRead)buttons+='<button type="button" data-mail-action="book">Bandingkan buku</button>';
        break;
      }
      case 'waterReport':
        title='Pos penerimaan · Laporan 06.15';content='<p>'+escapeHtml(waterReport(state.water))+'</p>';break;
      case 'shutterReport':
        title='Pintu servis · Laporan 06.00';content='<p>'+escapeHtml(shutterReport(state.shutter))+'</p>';break;
      case 'echoReport':
        title='Arsip peron · Laporan 05.45';content='<p>'+escapeHtml(echoReport(state.echo))+'</p>';break;
      case 'ventNote':
        title='Laporan teknisi · Panel lobi';content='<p>'+escapeHtml(VENT_NOTE)+'</p>';break;
      case 'probe':{
        title='Kamera tongkat · Kisi pos';
        content='<p>'+ (state.vent.probe.extended?'Ikuti kabel kuning ke kiri hingga gerendel masuk lingkar bidik.':'Panjangkan lensa melewati kisi. Kabel kuning di dalam menuntun ke gerendel.') +' Tombol atau panah menggerakkan kamera.</p>';
        buttons=[['left','◀ Kiri'],['right','Kanan ▶'],['up','▲ Atas'],['down','▼ Bawah'],['extend',state.vent.probe.extended?'Tarik lensa':'Panjangkan'],['inspect','Catat gerendel']].map(([a,name])=>`<button type="button" data-vent-probe="${a}">${name}</button>`).join('');
        break;
      }
      case 'lift':
        title='Panel lift servis';
        content='<p>Pilih lantai. Tunggu pintu terbuka sebelum melangkah keluar.</p>';
        buttons=[['1','Lobi'],['2','Laundry'],['4','Teras atap']].map(([n,name])=>`<button type="button" data-service-floor="${n}" ${n==='4'&&!state.service.motor?'disabled':''}>${n} · ${name}${n==='4'&&!state.service.motor?' · Motor D-2 mati':''}</button>`).join('');
        break;
      case 'ledger':
        title = state.finished ? 'Buku Tamu · Jam Keluar' : 'Buku Tamu Penginapan';
        content = `<p>${escapeHtml(state.finished ? HOTEL_CHECKOUT_TEXT : HOTEL_LEDGER_TEXT)}</p>`;
        break;
      case 'postcard':
        title = 'Kartu Pos Kamar 307';
        content = postcard + `<p>${escapeHtml(HOTEL_POSTCARD_TEXT)}</p>`;
        break;
      case 'window':
        title = `Jendela ${this.windowRoom ?? ''} · Bandingkan Kartu Pos`;
        content = state.postcard ? postcard : '<p>Kartu pos tersimpan di meja kamar jaga.</p>';
        break;
      case 'list':
        title = 'Daftar Jemputan Shift Pagi';
        content = `<p>${escapeHtml(state.list ? HOTEL_LIST_TEXT : 'Cocokkan dua patokan pada jendela untuk memastikan kamar lama 307.')}</p>`;
        break;
      case 'checkout':
        title = 'Rak Kunci · Buku Tamu';
        content = `<p>${escapeHtml(state.finished ? HOTEL_CHECKOUT_TEXT : state.keyReturned ? 'Kunci 307 sudah tergantung di rak. Budi sedang menuju peron.' : state.announced ? 'Budi sedang turun ke lobi untuk mengembalikan kunci.' : HOTEL_LEDGER_TEXT)}</p>`;
        break;
      default: {
        const objective = hotelObjective(state);
        const findings: string[] = [];
        if(state.brake?.reportRead)findings.push(brakeReport(state.brake));
        if(state.rope?.reportRead)findings.push(ropeReport(state.rope));
        else if(state.rope?.originalRead)findings.push(ROPE_ORIGINAL);
        if(state.mail.reportRead)findings.push(mailReport(state.mail));
        else if(state.mail.started)findings.push('Kantor distribusi terhubung dari cabang selatan gang penerimaan. Penerima Kosong mengikuti nomor loket pada papan mekanik.');
        if(state.mail.envelopeRead)findings.push(MAIL_ENVELOPE);
        if(state.mail.bookRead)findings.push(MAIL_BOOK);
        if(state.mail.address)findings.push('Alamat surat yang dipulihkan · Kotak '+(10+state.mail.address)+'.');
        if(state.water?.reportRead)findings.push(waterReport(state.water));
        else if(state.water?.started)findings.push('Pos penerimaan berada di timur halaman bongkar. Titian kering menghubungkan pos dengan rumah pompa.');
        if(state.shutter.started)findings.push('Bengkel timur peron: gunakan dongkrak dan penjepit untuk melintasi pintu rol rendah. Bentuk kunci dari cetakan profil untuk membuka halaman pagi.');
        if(state.shutter.reportRead)findings.push('Laporan 06.00 tersimpan. Pintu servis menuju halaman pagi sudah terbuka.');
        if(state.echo.started)findings.push('Ruang Gema berada di sayap utara penyeberangan peron. Perekam menangkap langkah, ketukan dan gesekan rak untuk dibandingkan dengan arsip.');
        if(state.echo.broadcast)findings.push(echoReport(state.echo));
        if(state.platform.visited)findings.push(PLATFORM_BRIEFING);
        if(state.platform.demo==='done')findings.push('Papan pijak turun saat koper atau manusia menekannya. Bandingkan gerak papan dengan barang balasan dari laci putar.');
        if(state.platform.human==='safe')findings.push(platformReport(state.platform));
        if (state.ledger) findings.push('Buku tamu menyebut Budi, kamar lama 307, menunggu jemputan shift pagi.');
        if (state.observed) findings.push('Tiga gerak gagang pintu 301 mendahului tamu keluar. Kamar jaga dan ceruk menjadi tempat aman.');
        if (state.postcard) findings.push('Kartu pos memperlihatkan jam peron di antara dua tiang menara air.');
        if (state.identified) findings.push('Dua patokan cocok pada jendela 302. Inilah bekas kamar 307.');
        if (state.list) findings.push('Daftar jemputan Budi dibawa ke pengeras suara lobi.');
        if (state.keyReturned) findings.push('Kunci 307 sudah kembali ke rak resepsionis.');
        if(state.vent.demo==='done')findings.push('Pita naik sebelum Penunggu Kisi mengikuti tarikan saluran. Dua sekat beroda dapat mengalihkan jalurnya.');
        if(state.vent.latchSeen)findings.push('Kamera tongkat menemukan gerendel kuning di balik pintu pos.');
        if(state.vent.restored)findings.push(VENT_NOTE);
        if(state.service.witness)findings.push(state.baggageOutcome==='rini'?'Rini menghubungkan label linen 307 dengan sayap servis.':state.baggageOutcome==='clerk'?'Petugas penitipan menyerahkan catatan perawatan motor D-2.':'Petugas laundry memperlihatkan buku perawatan D-2.');
        if(state.service.demo==='done')findings.push('Amati wajah Penjaga Cermin di pantulan untuk menghentikan langkahnya.');
        if(state.service.motor)findings.push('Motor D-2 memberi daya ke sambungan antena atap.');
        if(state.service.roofNote)findings.push('Buku antena 05.12 mencatat jemputan staf laundry.');
        content = `<strong>${escapeHtml(objective.title)}</strong><p>${escapeHtml(objective.detail)}</p>${findings.length ? '<ul>' + findings.map(finding => `<li>${escapeHtml(finding)}</li>`).join('') + '</ul>' : ''}${state.finished ? `<p>${escapeHtml(HOTEL_CHECKOUT_TEXT)}</p>` : ''}`;
        if(this.callbacks.onGuide)content = '<div class="hotel-guide-options"><label>Panduan <select data-hotel-guide-mode aria-label="Durasi bantuan jalan"><option value="brief"'+(this.guideMode==='brief'?' selected':'')+'>3 detik</option><option value="route"'+(this.guideMode==='route'?' selected':'')+'>Ikuti rute</option></select></label><button type="button" data-hotel-guide>Tunjukkan pintu berikut</button></div>' + content;
        content += '<h3>Fokus kasus</h3><div class="hotel-case-list">'+HOTEL_CASES.map(item=>`<button type="button" data-hotel-focus="${item.id}" aria-pressed="${hotelFocus(state)===item.id}"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(hotelCaseProgress(state,item.id))}${hotelFocus(state)===item.id?' · Fokus aktif':''}</small></button>`).join('')+'</div>';
        content += renderJourneyMap({ area: 'hotel', location: this.context.location, hotelShortcutOpen: state.staffOpen, hotel:state, mapRouteActive:this.callbacks.hasMapRoute?.(), returnTo: state.returnTo });
        const files:Partial<Record<HotelFocus,string>>={};
        const addFiles=(id:HotelFocus,items:string)=>{files[id]=(files[id]??'')+items;};
        if(transitAvailable(state)){
          const add=(panel:TransitPanel|'bottleReport',label:string)=>addFiles('transit','<button data-hotel-panel="'+panel+'">'+label+'</button>');
          add(state.bottle.reported?'bottleReport':'transitReference','Laporan 13.45');
          if(state.transit.slip)add('transitSlip','Slip loket');
          if(state.transit.read.includes('2E'))add('transitReceipt','Tanda terima T17');
          if(state.transit.reported)add('transitReport','Laporan 14.00');
        }
        if(bottleAvailable(state)){
          const add=(panel:BottlePanel|'piasReport',label:string)=>addFiles('bottle','<button data-hotel-panel="'+panel+'">'+label+'</button>');
          add(state.pias.reported?'piasReport':'bottleReference','Laporan 13.30');
          if(state.bottle.tag)add('bottleOriginal','Pelat asli B-04');
          if(state.bottle.book)add('bottleBook','Buku serah terima');
          if(state.bottle.upper||state.bottle.lower)add('bottleSamples','Cetakan latihan');
          if(state.bottle.reported)add('bottleReport','Laporan 13.45');
        }
        if(piasAvailable(state)){
          addFiles('pias','<button data-hotel-panel="'+(state.dock.reported?'dockDesk':'piasReference')+'">Laporan 13.15</button>');
          if(state.pias.moving.length||state.pias.stopped.length)addFiles('pias','<button data-hotel-panel="piasSamples">Contoh latihan</button>');
          if(state.pias.inspected.length)addFiles('pias','<button data-hotel-panel="piasArchive">Lembar shift malam</button>');
          if(state.pias.reported)addFiles('pias','<button data-hotel-panel="piasReport">Laporan 13.30</button>');
        }
        if(dockAvailable(state)){
          addFiles('dock','<button data-hotel-panel="'+(state.screen.reported?'screenDesk':'dockReference')+'">Laporan 13.00</button>');
          for(const [show,panel,name] of [[state.dock.hull,'dockHull','Rusuk haluan'],[state.dock.post,'dockPost','Bantalan timur'],[state.dock.log,'dockLog','Buku jaga'],[state.dock.photo,'dockPhoto','Foto tiang'],[state.dock.reported,'dockDesk','Laporan 13.15'],[state.dock.signal.entered,'dockSignalBook',state.dock.signal.filed?'Lampiran 13.15 · Garis pandang':'Buku lapangan Pos Sinyal'],[state.dock.signal.photo,'dockSignalPrint','Foto perawatan 23.22']])if(show)addFiles('dock','<button data-hotel-panel="'+panel+'">'+name+'</button>');
        }
        if(screenAvailable(state)){
          const v=state.screen;
          addFiles('screen','<button data-hotel-panel="'+(state.gauge.reported?'gaugeDesk':'screenReference')+'">Laporan 12.45</button>');
          for(const [show,panel,name] of [[v.straight||v.cross,'screenSamples','Talang latihan'],[v.card,'screenCard','Kartu pemasangan'],[v.rim,'screenRim','Panah S-02'],[v.seam,'screenSeam','Kantong S-02'],[v.reported,'screenDesk','Laporan 13.00']])if(show)addFiles('screen','<button data-hotel-panel="'+panel+'">'+name+'</button>');
        }
        if(gaugeAvailable(state)){
          addFiles('gauge','<button data-hotel-panel="'+(state.patrol.reported?'patrolDesk':'gaugeReference')+'">Laporan ronda 12.30</button>');
          if(state.gauge.card)addFiles('gauge','<button data-hotel-panel="gaugeCard">Kartu inspeksi PB-02</button>');
          if(state.gauge.ruler)addFiles('gauge','<button data-hotel-panel="gaugeRuler">Mistar Pintu Bawah</button>');
          if(state.gauge.reported)addFiles('gauge','<button data-hotel-panel="gaugeDesk">Laporan 12.45</button>');
        }
        if(state.patrol.reference||state.keyroom.reported){
          addFiles('patrol','<button data-hotel-panel="'+(state.keyroom.reported?'keyDesk':'patrolReference')+'">Laporan loket 12.15</button>');
          if(state.patrol.entered)addFiles('patrol','<button data-hotel-panel="patrolDiscs">Jam dan cakram latihan</button>');
          if(state.patrol.archive)addFiles('patrol','<button data-hotel-panel="patrolArchive">Cakram arsip R-03</button>');
          if(state.patrol.reported)addFiles('patrol','<button data-hotel-panel="patrolDesk">Laporan 12.30</button>');
        }
        if(state.keyroom.reference||state.workshop.reported){
          addFiles('keyroom','<button data-hotel-panel="'+(state.workshop.reported?'workshopDesk':'keyReference')+'">Laporan bengkel 12.00</button>');
          for(const [show,panel,label] of [[state.keyroom.first,'keyFirst','Carik I'],[state.keyroom.second,'keySecond','Carik II'],[state.keyroom.inventory,'keyInventory','Inventaris PP-04'],[state.keyroom.solved,'keyBoard','Rekonstruksi kait'],[state.keyroom.reported,'keyDesk','Laporan 12.15']] as const)if(show)addFiles('keyroom','<button data-hotel-panel="'+panel+'">'+label+'</button>');
        }
        if(state.workshop.reference||state.queue.reported){
          addFiles('workshop','<button data-hotel-panel="'+(state.queue.reported?'queueDesk':'workshopReference')+'">Laporan 11.45</button><button data-hotel-panel="workshopArchive">Pita arsip · Gulungan C</button>');
          if(state.workshop.sample)addFiles('workshop','<button data-hotel-panel="workshopLamp">Pita latihan</button>');
          if(state.workshop.card)addFiles('workshop','<button data-hotel-panel="workshopCard">Kartu pencatat</button>');
          if(state.workshop.reported)addFiles('workshop','<button data-hotel-panel="workshopDesk">Laporan 12.00</button>');
        }
        if(state.queue.reference||state.complaint.reported)addFiles('queue','<button data-hotel-panel="'+(state.complaint.reported?'claimDesk':'queueReference')+'">Laporan pengaduan 11.30</button>');
        if(state.queue.ticket)addFiles('queue','<button data-hotel-panel="queueTicket">Karcis kunjungan K-01</button>');
        if(state.queue.book)addFiles('queue','<button data-hotel-panel="queueBook">Buku penerbitan karcis</button>');
        if(state.queue.archived)addFiles('queue','<button data-hotel-panel="queueBoard">Salinan pita panggil</button>');
        if(state.queue.reported)addFiles('queue','<button data-hotel-panel="queueDesk">Laporan pemanggilan 11.45</button>');
        if(state.complaint.reference||state.payroll.reported)addFiles('complaint','<button data-hotel-panel="'+(state.payroll.reported?'payFile':'claimReference')+'">Laporan kas 11.15</button>');
        if(state.complaint.pad)addFiles('complaint','<button data-hotel-panel="claimPad">Lembar alas dan tanda</button>');
        if(state.complaint.receipt)addFiles('complaint','<button data-hotel-panel="claimTray">Sobekan tanda terima</button>');
        if(state.complaint.hypothesis||state.complaint.reported)addFiles('complaint','<button data-hotel-panel="claimDesk">Dugaan dan laporan pengaduan</button>');
        if(state.payroll.opened)addFiles('warehouse','<button data-hotel-panel="payBundle">Bundel K-43</button>');
        if(state.payroll.reference||state.payroll.attendance)addFiles('payroll','<button data-hotel-panel="payRegistry">Laporan absensi 11.00</button>');
        if(state.payroll.read)addFiles('payroll','<button data-hotel-panel="payRoll">Gulungan dan salinan pita</button>');
        if(state.payroll.envelope)addFiles('payroll','<button data-hotel-panel="payFile">Amplop dan laporan kas</button>');
        if(state.recording.listed)addFiles('recording','<button data-hotel-panel="recordingManifest">Daftar kamera dan laporan 10.30</button><button data-hotel-panel="recordingClips">Baca rekaman 10.08</button>');
        if(state.recording.label||state.recording.slips)addFiles('recording','<button data-hotel-panel="recordingDesk">Label kotak, slip dan laporan</button>');
        if(state.rope?.originalRead)addFiles('rope','<button type="button" data-rope-action="original">Baca lembar asli</button>');
        if(state.rope?.demo==='done')addFiles('rope','<button type="button" data-hotel-panel="ropeHooks">Periksa keadaan kait</button>');
        if(state.renovation.note)addFiles('renovation','<button data-hotel-panel="renovationNote">Catatan Ratri dan laporan 10.15</button>');
        if(state.renovation.aligned)addFiles('renovation','<button data-hotel-panel="renovationPlans">Denah lama dan hasil ukur</button>');
        if(state.renovation.copy||state.renovation.ledger)addFiles('renovation','<button data-hotel-panel="renovationDesk">Berkas Dinding yang Tidak Tercatat</button>');
        if(state.film.indexed)addFiles('film','<button data-hotel-panel="filmIndex">Indeks dan rujukan 10.00</button><button data-hotel-panel="filmDesk">Berkas Bingkai yang Kosong</button>');
        if(state.bureau?.register)addFiles('bureau','<button data-hotel-panel="bureauDesk">Berkas Tabung Tanpa Pengirim</button>');
        if(state.print?.briefed)addFiles('print','<button type="button" data-hotel-panel="printInspect">Keadaan Rumah Percetakan</button>');
        if(state.print?.instructionsRead)addFiles('print','<button type="button" data-hotel-panel="printInstructions">Aturan mesin cetak</button>');
        if(state.print?.specimenRead)addFiles('print','<button type="button" data-hotel-panel="printSpecimen">Spesimen distribusi</button>');
        if(state.print?.reliefRead)addFiles('print','<button type="button" data-hotel-panel="printRelief">Bacaan relief dan pelat</button>');
        if(state.print?.card.read)addFiles('print','<button type="button" data-hotel-panel="printCard">Bekas kartu uji</button>');
        if(state.print?.originalRead)addFiles('print','<button type="button" data-hotel-panel="printRegister">Register distribusi asli</button>');
        if(state.print?.reportRead)addFiles('print','<button type="button" data-hotel-panel="printReport">Laporan09.45</button>');
        if(state.shred?.briefed)addFiles('shred','<button type="button" data-hotel-panel="shredInspect">Keadaan Rumah Pemusnahan</button>');
        if(state.shred?.instructionsRead)addFiles('shred','<button type="button" data-hotel-panel="shredInstructions">Aturan konveyor servis</button>');
        if(state.shred&&Object.values(state.shred.fragments).some(f=>f.seen))addFiles('shred','<button type="button" data-hotel-panel="shredFragments">Sobekan yang diperiksa</button><button type="button" data-hotel-panel="shredBoard">Susunan meja saat ini</button><button type="button" data-hotel-panel="shredCompare">Bandingkan dua sobekan</button>');
        if(state.shred?.paperRead)addFiles('shred','<button type="button" data-hotel-panel="shredPaper">Surat perintah pulih</button>');
        if(state.shred?.reportRead)addFiles('shred','<button type="button" data-hotel-panel="shredReport">Laporan09.30</button>');
        if(state.loft?.briefed)addFiles('loft','<button type="button" data-hotel-panel="loftInspect">Keadaan bengkel dan loteng</button>');
        if(state.loft?.instructionsRead)addFiles('loft','<button type="button" data-hotel-panel="loftInstructions">Aturan Langkah di Atas</button>');
        if(state.loft?.maintenanceRead)addFiles('loft','<button type="button" data-hotel-panel="loftMaintenance">Catatan perawatan Darman</button>');
        if(state.loft?.undersideRead)addFiles('loft','<button type="button" data-hotel-panel="loftStructure">Nomor dan sambungan balok</button>');
        if(state.loft?.upperRead)addFiles('loft','<button type="button" data-hotel-panel="loftUpper">Penanda atas balok</button>');
        if(state.loft?.undersideRead||state.loft?.upperRead)addFiles('loft','<button type="button" data-hotel-panel="loftGrid">Pembanding struktur bawah dan atas</button>');
        if(state.loft?.archiveRead)addFiles('loft','<button type="button" data-hotel-panel="loftArchive">Catatan lembur asli Darman</button>');
        if(state.loft?.reportRead)addFiles('loft','<button type="button" data-hotel-panel="loftReport">Laporan 09.15</button>');
        if(state.collar?.briefed)addFiles('collar','<button type="button" data-hotel-panel="collarInspect">Keadaan pakaian dan Pemeriksa</button>');
        if(state.collar?.instructionsRead)addFiles('collar','<button type="button" data-hotel-panel="collarInstructions">Aturan Rumah Seragam</button>');
        if(state.collar?.workRead||state.collar?.repairRead)addFiles('collar','<button type="button" data-hotel-panel="collarCompare">Pembanding manset dan tambalan</button>');
        if(state.collar?.workRead)addFiles('collar','<button type="button" data-hotel-panel="collarWork">Catatan bagian kerja</button>');
        if(state.collar?.repairRead)addFiles('collar','<button type="button" data-hotel-panel="collarRepair">Catatan perbaikan seragam</button>');
        for(const id of ['A','B','C']as const)if(state.collar?.uniforms[id].inspected)addFiles('collar','<button type="button" data-hotel-panel="collarUniform'+id+'">Baca pemeriksaan Seragam '+id+'</button>');
        if(state.collar?.receiptRead)addFiles('collar','<button type="button" data-hotel-panel="collarReceipt">Bukti pengeluaran seragam</button>');
        if(state.collar?.reportRead)addFiles('collar','<button type="button" data-hotel-panel="collarReport">Laporan 09.00</button>');
        if(state.meal?.briefed)addFiles('meal','<button type="button" data-hotel-panel="mealInspect">Keadaan bekal kantin</button><button type="button" data-hotel-panel="mealWrapDiagram">Sudut panel bungkus</button>');
        if(state.meal?.instructionsRead)addFiles('meal','<button type="button" data-hotel-panel="mealInstructions">Aturan kantin</button>');
        if(state.meal?.couponRead)addFiles('meal','<button type="button" data-hotel-panel="mealCoupon">Baca ulang kupon</button>');
        if(state.meal?.kitchenRead)addFiles('meal','<button type="button" data-hotel-panel="mealKitchen">Baca ulang catatan dapur</button>');
        if(state.meal?.noteRead)addFiles('meal','<button type="button" data-hotel-panel="mealNote">Catatan dasar wadah</button>');
        if(state.meal?.reportRead)addFiles('meal','<button type="button" data-hotel-panel="mealReport">Laporan 08.45</button>');
        if(state.witness?.instructionsRead)addFiles('witness','<button type="button" data-hotel-panel="witnessInstructions">Aturan kesaksian</button>');
        if(state.witness?.briefed)addFiles('witness','<button type="button" data-hotel-panel="witnessInspect">Keadaan Balai Kesaksian</button><button type="button" data-hotel-panel="witnessTranscript">Kutipan dan catatan saksi</button><button type="button" data-hotel-panel="witnessProofs">Baca ulang sumber bukti</button>');
        if(state.witness?.boardValidated)addFiles('witness','<button type="button" data-hotel-panel="witnessReconstruction">Baca rekonstruksi kesaksian</button>');
        if(state.witness?.signature.phase!=='blank'&&state.witness?.briefed)addFiles('witness','<button type="button" data-hotel-panel="witnessStatement">Pernyataan saksi</button>');
        if(state.witness?.reportRead)addFiles('witness','<button type="button" data-hotel-panel="witnessReport">Laporan 08.30</button>');
        if(state.trail?.instructionsRead)addFiles('trail','<button type="button" data-hotel-panel="trailInstructions">Aturan jejak basah</button>');
        if(state.trail?.briefed)addFiles('trail','<button type="button" data-hotel-panel="trailInspect">Jejak dan petugas</button>');
        if(state.trail?.soleRead)addFiles('trail','<button type="button" data-hotel-panel="trailSoles">Cetakan sol penitipan</button>');
        if(state.trail?.repairRead)addFiles('trail','<button type="button" data-hotel-panel="trailRepair">Catatan perbaikan tumit</button>');
        if(state.trail&&Object.values(state.trail.inspected).some(Boolean))addFiles('trail','<button type="button" data-hotel-panel="trailShoes">Bandingkan pasangan sepatu</button>');
        if(state.trail?.reportRead)addFiles('trail','<button type="button" data-hotel-panel="trailReport">Laporan 08.15</button>');
        if(state.magnet?.instructionsRead)addFiles('magnet','<button type="button" data-hotel-panel="magnetInstructions">Aturan kutub dinamo</button>');
        if(state.magnet?.briefed)addFiles('magnet','<button type="button" data-hotel-panel="magnetInspect">Medan dan sisa gerak</button>');
        if(state.magnet?.platesRead)addFiles('magnet','<button type="button" data-hotel-panel="magnetPlates">Keadaan pelat dan pin</button>');
        if(state.magnet?.reportRead)addFiles('magnet','<button type="button" data-hotel-panel="magnetReport">Laporan 08.00</button>');
        if(state.clock?.instructionsRead)addFiles('clock','<button type="button" data-hotel-panel="clockInstructions">Instruksi Rumah Jam</button>');
        if(state.clock?.briefed)addFiles('clock','<button type="button" data-hotel-panel="clockInspect">Periksa mesin jam</button>');
        if(state.clock?.gearDiagramRead)addFiles('clock','<button type="button" data-hotel-panel="clockGears">Transmisi roda gigi</button>');
        if(state.clock?.reportRead)addFiles('clock','<button type="button" data-hotel-panel="clockReport">Laporan 07.45</button>');
        if(state.turn?.instructionsRead)addFiles('turn','<button type="button" data-hotel-panel="turnInstructions">Baca instruksi cap dan embos</button>');
        if(state.turn?.briefed)addFiles('turn','<button type="button" data-hotel-panel="turnInspect">Periksa keadaan poros</button>');
        if(state.turn?.paper.location!==undefined&&state.turn.paper.location!=='none')addFiles('turn','<button type="button" data-hotel-panel="turnDoc">Lihat keadaan berkas</button>');
        if(state.turn?.reportRead)addFiles('turn','<button type="button" data-hotel-panel="turnReport">Baca laporan 07.30</button>');
        if(state.shade?.demo==='done')addFiles('shade','<button type="button" data-hotel-panel="shadeCanopies">Periksa keadaan kanopi</button>');
        if(state.shade?.ticketRead)addFiles('shade','<button type="button" data-hotel-panel="shadeTicket">Baca karcis penjemputan</button>');
        if(state.shade?.bookRead)addFiles('shade','<button type="button" data-hotel-panel="shadeBook">Baca buku keberangkatan</button>');
        if(state.shade?.ticketRead&&state.shade.bookRead)addFiles('shade','<button type="button" data-hotel-panel="shadeCompare">Cocokkan tempat penjemputan</button>');
        if(state.shade?.reportRead)addFiles('shade','<button type="button" data-hotel-panel="shadeReport">Baca laporan 07.15</button>');
        if(state.brake?.briefed)addFiles('brake','<button type="button" data-hotel-panel="brakeInspect">Periksa kondisi troli</button>');
        if(state.brake?.briefed&&this.callbacks.onBrakeWatch)addFiles('brake','<button type="button" data-brake-watch>Lihat troli dari tempat aman</button>');
        if(state.brake?.bookRead)addFiles('brake','<button type="button" data-hotel-panel="brakeBook">Baca buku keluar</button>');
        if(state.brake?.traceRead)addFiles('brake','<button type="button" data-hotel-panel="brakeTrace">Baca jejak roda</button>');
        if(state.brake?.printRead)addFiles('brake','<button type="button" data-hotel-panel="brakePrint">Lihat cetakan roda</button>');
        if(state.brake?.reportRead)addFiles('brake','<button type="button" data-hotel-panel="brakeReport">Baca laporan 07.00</button>');
        if(state.mail.envelopeRead&&state.mail.bookRead)addFiles('mail','<button type="button" data-mail-compare>Lembar pencocokan alamat</button>');
        if(state.mail.envelopeRead)addFiles('mail','<button type="button" data-mail-action="envelope">Lihat amplop</button>');
        if(state.mail.bookRead)addFiles('mail','<button type="button" data-mail-action="book">Lihat buku distribusi</button>');
        if (state.postcard) buttons += '<button type="button" data-hotel-card-open>Lihat kartu pos</button>';
        const active=hotelFocus(state);
        const current='<section class="rec52-active-files" data-active-files><h3>Berkas bab aktif</h3><p>'+escapeHtml(hotelCaseTitle(state))+'</p>'+
          (files[active]?'<div class="hotel-buttons">'+files[active]+'</div>':'<p>Temuan akan muncul setelah diperiksa.</p>')+'</section>';
        const all=HOTEL_CASES.filter(item=>item.id!==active&&files[item.id]).map(item=>
          '<section><h4>'+escapeHtml(item.title)+'</h4><div class="hotel-buttons">'+files[item.id]+'</div></section>').join('');
        content=current+darmanTimeline(state)+chronology(state)+(all?'<details class="rec52-all-files" data-all-files'+(this.allFilesOpen?' open':'')+'><summary>Semua berkas</summary>'+all+'</details>':'')+content;
        if (state.echo.started||state.platform.started||!state.finished||!state.service.roofLatch) buttons += '<button type="button" data-hotel-hint>Bantuan bertahap</button>';
      }
    }
    this.modal.setAttribute('aria-label',title);
    const trailScroll=(this.panel.startsWith('transit')||this.panel.startsWith('bottle')||this.panel.startsWith('pias')||this.panel.startsWith('dock')||this.panel.startsWith('screen')||this.panel.startsWith('gauge')||this.panel.startsWith('patrol')||this.panel.startsWith('key')||this.panel.startsWith('workshop')||this.panel==='recordingClips'||this.panel.startsWith('trail')||this.panel.startsWith('witness')||this.panel.startsWith('meal')||this.panel.startsWith('collar')||this.panel.startsWith('loft')||this.panel.startsWith('shred')||this.panel.startsWith('print'))?this.modal.querySelector('article')?.scrollTop:null;
    const witnessQuoteScroll=this.modal.querySelector('.witness43-quote')?.scrollTop??0;
    const focused = this.modal.contains(document.activeElement) && document.activeElement instanceof HTMLElement ? document.activeElement.dataset : null;
    const documentAlreadyShown=this.panel==='bureauDesk'&&[registerText,slipText,finalReport].includes(this.message);
    const showMessage = this.message && !documentAlreadyShown && !this.panel.startsWith('loft') && !this.panel.startsWith('shred') && !this.panel.startsWith('print') && !this.panel.startsWith('collar') && !this.panel.startsWith('witness') && !['ledger', 'postcard', 'list','ventNote','echoReport','shutterReport','waterReport','mailReport','ropeReport','shadeCanopyA','shadeCanopyB','shadeCanopies','turnInstructions','turnDoc','turnInspect','turnReport','clockInstructions','clockInspect','clockGears','clockReport','magnetInstructions','magnetInspect','magnetPlates','magnetReport','trailInstructions','trailInspect','trailSoles','trailRepair','trailShoes','trailShoeA','trailShoeB','trailShoeC','trailReport'].includes(this.panel);
    this.modal.classList.toggle('film50-wheel',this.panel==='filmReader');
    const modernReader=this.notesOrigin||this.panel.startsWith('transit')||this.panel.startsWith('bottle')||this.panel.startsWith('pias')||this.panel.startsWith('dock')||this.panel.startsWith('screen')||this.panel.startsWith('gauge')||this.panel.startsWith('patrol')||this.panel.startsWith('key')||this.panel.startsWith('workshop')||this.panel.startsWith('queue')||this.panel.startsWith('claim')||this.panel.startsWith('pay')||this.panel.startsWith('recording')||this.panel.startsWith('renovation')||this.panel.startsWith('film')||this.panel==='bureauDesk'||this.panel.startsWith('loft')||this.panel.startsWith('shred')||this.panel.startsWith('print');if(modernReader)this.modal.setAttribute('aria-label',title);
    const back=this.notesOrigin?'<button type="button" data-back-to-bag>Tas</button>':'';
    const previousNotch=this.modal.querySelector<HTMLElement>('[data-notch]')?.dataset.notch;
    this.modal.innerHTML = `<article>${modernReader?`<header class="hotel46-reader-head"><h2>${escapeHtml(title)}</h2><span class="rec52-reader-nav">${back}<button type="button" data-hotel-close>${this.notesOrigin?'Tutup':'Kembali'}</button></span></header>`:`<h2>${escapeHtml(title)}</h2>`}${content}${buttons ? `<div class="hotel-buttons">${buttons}</div>` : ''}${showMessage || this.panel.startsWith('witness')&&this.message ? `<p class="hotel-message" role="status">${escapeHtml(this.message)}</p>` : ''}${modernReader?'':'<button type="button" data-hotel-close>Kembali berjalan</button>'}</article>`;
    if(this.panel==='queueBoard'&&previousNotch!==undefined&&Number(previousNotch)!==state.queue.index)this.modal.querySelector('.queue57-window')?.classList.add(Number(previousNotch)<state.queue.index?'advance':'rewind');
    drawRecordingClips(this.modal,state.recording);
    drawSignatures(this.modal);this.sheets.restore(this.modal);
    drawRenovationPlan(this.modal.querySelector('canvas[data-renovation-plan]'),state.renovation);
    this.drawPostcard();
    this.drawRopeHooks();
    this.drawBrakeTraces();
    for(const frame of this.modal.querySelectorAll<HTMLElement>('[data-brake-scroll]'))frame.scrollLeft=this.brakeScroll;
    if (focused) {
      let replacement = [...this.modal.querySelectorAll<HTMLButtonElement>('button')].find(button => focused.witnessProofControl ? button.dataset.witnessProofControl===focused.witnessProofControl : Object.keys(focused).length>0 && Object.keys(focused).every(key => button.dataset[key] === focused[key]));
      const channel = focused.recordingPlay;
      if (this.panel === 'recordingClips' && replacement?.disabled && (channel === 'A' || channel === 'B')) {
        replacement = this.modal.querySelector<HTMLButtonElement>(`[data-recording="${recordingStep(channel, true)}"]:enabled`) ?? undefined;
      }
      (replacement ?? this.modal.querySelector<HTMLButtonElement>('[data-hotel-close]'))?.focus();
    }
    const witnessQuote=this.modal.querySelector('.witness43-quote');if(witnessQuote)witnessQuote.scrollTop=witnessQuoteScroll;
    const pinned=this.panel==='notes'&&this.callbacks.pinned?.();if(pinned)this.modal.querySelector('h2')?.after(makePinnedNote(pinned));
    if(trailScroll!=null){const article=this.modal.querySelector('article');if(article)article.scrollTop=trailScroll;}
  }

  private stopPlayback(){
    window.clearInterval(this.playbackTimer);this.playbackTimer=0;this.playback=null;
  }

  private togglePlayback(channel:Channel){
    const start=this.playback!==channel;
    this.stopPlayback();
    if(start){
      this.playback=channel;
      this.playbackTimer=window.setInterval(()=>{
        const state=this.context?.state.recording;
        if(document.hidden||this.panel!=='recordingClips'||!state||clipAtEnd(state,channel)){
          this.stopPlayback();this.render();return;
        }
        this.callbacks.onAction({kind:'recording',action:recordingStep(channel)});
      },520);
    }
    this.render();
  }

  private drawBrakeTraces(): void {
    for(const canvas of this.modal?.querySelectorAll<HTMLCanvasElement>('[data-brake-trace]')??[]){
      const ctx=canvas.getContext('2d'),id=Number(canvas.dataset.brakeTrace) as 1|2|3;
      if(!ctx)continue;
      const spec=BRAKE_WHEELS[id-1],scale=160,start=35;
      ctx.fillStyle='#dfd0a8';ctx.fillRect(0,0,600,108);
      ctx.strokeStyle='#827b57';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(start,77);ctx.lineTo(start+BRAKE_TRACE_DATA.travel*scale,77);ctx.stroke();
      ctx.fillStyle='#283f30';ctx.font='16px monospace';
      for(let i=0;i<=4;i++){
        const at=i*.8,x=start+at*scale;
        ctx.fillText(at.toFixed(2).replace('.',','),x-13,100);
        ctx.fillRect(x,74,1,8);
      }
      for(const mark of brakePrintMarks(id,spec.period*2))ctx.fillRect(start+mark.at*scale-(mark.palang?4:3),mark.palang?15:30,mark.palang?8:6,mark.palang?49:23);
      ctx.fillText('m →',550,13);
    }
  }

  private drawRopeHooks(): void {
    const canvas=this.modal?.querySelector<HTMLCanvasElement>('[data-rope-hook-image]'),ctx=canvas?.getContext('2d');
    if(!canvas||!ctx||!this.context)return;
    const v=this.context.state.rope, inspections=[ropeHookInspection(v,0),ropeHookInspection(v,1)];
    const centre=inspections[0].socket.x+.8;
    const screen=(p:{x:number;z:number})=>({x:240+(p.x-centre)*58,y:91+(p.z-inspections[0].socket.z)*55});
    ctx.font='13px monospace';ctx.fillStyle='#d5c58f';ctx.fillText('TAMPAK ATAS · ○ MATA PETI · ■ KAIT',14,22);
    ctx.strokeStyle='#536c58';ctx.lineWidth=2;ctx.strokeRect(240-1.425*58,91-.775*55,2.85*58,1.55*55);
    const a=screen(inspections[0].hook),b=screen(inspections[1].hook);
    ctx.strokeStyle='#b1c0a1';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    inspections.forEach((inspection,index)=>{
      const socket=screen(inspection.socket),hook=screen(inspection.hook);
      ctx.strokeStyle='#f5df93';ctx.lineWidth=3;ctx.beginPath();ctx.arc(socket.x,socket.y,10,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle=inspection.phase==='locked'?'#a4d0b0':inspection.phase==='ready'?'#f5df93':'#ce8d6a';ctx.fillRect(hook.x-5,hook.y-5,10,10);
      ctx.fillStyle='#e6dfc1';ctx.fillText(index?'KANAN':'KIRI',socket.x-22,164);
      if(inspection.phase==='locked'){ctx.fillText('✓',hook.x+13,hook.y+5);}
    });
  }

  private drawPostcard(): void {
    const canvas = this.modal?.querySelector<HTMLCanvasElement>('[data-hotel-card-image]');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#cbbb8e'; ctx.fillRect(0, 0, 360, 205);
    ctx.fillStyle = '#577064'; ctx.fillRect(12, 12, 336, 179);
    ctx.fillStyle = '#91a98d'; ctx.fillRect(18, 18, 324, 173);
    ctx.fillStyle = '#3e5b50';
    ctx.fillRect(140, 35, 80, 50);
    ctx.fillRect(145, 80, 10, 85); ctx.fillRect(205, 80, 10, 85);
    ctx.strokeStyle = '#3e5b50'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(153, 85); ctx.lineTo(207, 165); ctx.moveTo(207, 85); ctx.lineTo(153, 165); ctx.stroke();
    ctx.fillRect(176, 153, 8, 35);
    ctx.fillStyle = '#e9d4a0'; ctx.beginPath(); ctx.arc(180, 143, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#31483d'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 143); ctx.lineTo(180, 129); ctx.moveTo(180, 143); ctx.lineTo(190, 147); ctx.stroke();
    ctx.fillStyle = '#d2c39b'; ctx.fillRect(18, 178, 324, 13);
    ctx.fillStyle = '#385248'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('PERON · 307', 180, 189);
  }

  private trapFocus(event: KeyboardEvent): void {
    if (!this.modal) return;
    const controls = [...this.modal.querySelectorAll<HTMLElement>('button:not(:disabled),select,summary,a[href],[tabindex="0"]')].filter(control => control.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (!this.modal.contains(document.activeElement)) {
      event.preventDefault(); (event.shiftKey ? last : first)?.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus();
    }
  }

  close(): void {
    if (!this.modal) return;
    if(this.panel&&isReadingPanel(this.panel)&&this.sheets.capture(this.modal))this.callbacks.onReadingChange?.();
    this.stopPlayback();this.darmanScroll=null;this.chronologySource=null;this.notesOrigin=false;this.allFilesOpen=false;
    this.modal.remove();
    this.modal = null;
    this.panel = null;
    this.callbacks.onModalChange?.(false);
    this.updateEscortMarker();
    if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
  }

  isProbeOpen():boolean{return this.panel==='probe'&&this.modal!==null;}
  isRopeHookOpen():boolean{return (this.panel==='ropeHook1'||this.panel==='ropeHook2')&&this.modal!==null;}

  isOpen(): boolean { return this.modal !== null; }

  private updateEscortMarker(): void {
    if (!this.escortMarker) return;
    const hint = this.context?.escortHint;
    const visible = !!(hint && this.context?.active && !this.modal && !this.context.clearView);
    this.escortMarker.hidden = !visible;
    if (!visible || !hint) return;
    this.escortMarker.style.left = `${hint.x * 100}%`;
    this.escortMarker.style.top = `${hint.y * 100}%`;
    this.escortMarker.querySelector<HTMLElement>('span')!.style.transform = `rotate(${hint.angle}rad)`;
    const label = `Teknisi · ${hint.distance} m`;
    this.escortMarker.querySelector<HTMLElement>('small')!.textContent = label;
    this.escortMarker.setAttribute('aria-label', `${label}. Sedang menunggu; ikuti arah panah.`);
  }

  reset(): void {
    this.close();
    document.body.classList.remove('hotel-peeking','hotel-mirror-demo','hotel-mirror-puzzle','hotel-vent-demo','hotel-platform-watch','hotel-echo-watch','hotel-shutter-watch');
    this.context = null;
    this.mealControls?.hide();
    this.collarControls?.hide();
    this.loftControls?.hide();this.shredControls?.hide();this.printControls?.hide();
    this.hudKey = '';
    if (this.hud) this.hud.hidden = true;
    if(this.turnControls)this.turnControls.hidden=true;
    if(this.clockControls)this.clockControls.hidden=true;
    if(this.magnetControls)this.magnetControls.hidden=true;
    if(this.trailStatusElement)this.trailStatusElement.hidden=true;
    if (this.escortMarker) this.escortMarker.hidden = true;
  }
}
