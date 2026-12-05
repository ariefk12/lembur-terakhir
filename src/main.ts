import type {buildPottery} from './pottery-world';
import {PotteryUI} from './pottery-ui';
import {line as potteryLine,type Copy as PotteryCopy} from './pottery-script';
import {potteryDoors,sites as potterySites,inPottery,officeSpawn as potteryOffice,porchSpawn as potteryPorch,yardSpawn as potteryYard,type Site as PotterySite} from './pottery-layout';
import {available as potteryAvailable,choices as potteryChoices,gate as potteryGate,act as potteryAct,tick as tickPottery,record as potteryRecord,objective as potteryObjective,portable as potteryPortable,type Motion as PotteryMotion,type Result as PotteryResult} from './pottery-case';
import type {buildSign} from './sign-world';
import {SignUI} from './sign-ui';
import {line as signLine,type Copy as SignCopy} from './sign-script';
import {signDoors,sites as signSites,inSign,officeSpawn as signOffice,counterSpawn as signCounter,yardSpawn as signYard,type Site as SignSite} from './sign-layout';
import {available as signAvailable,choices as signChoices,gate as signGate,act as signAct,tick as tickSign,record as signRecord,objective as signObjective,safeSite as signSafeSite,type Result as SignResult} from './sign-case';
import type {buildLibrary} from './library-world';
import {LibraryUI} from './library-ui';
import {line as libraryLine,type Copy as LibraryCopy} from './library-script';
import {libraryDoors,sites as librarySites,inLibrary,clinicSpawn as libraryClinic,garageSpawn as libraryGarage,terraceSpawn as libraryTerrace,type Site as LibrarySite} from './library-layout';
import {available as libraryAvailable,choices as libraryChoices,gate as libraryGate,act as libraryAct,portable as libraryPortable,tick as tickLibrary,record as libraryRecord,objective as libraryObjective,safeSite as librarySafeSite,newMotion as newLibraryMotion,type Position as LibraryPosition,type Result as LibraryResult} from './library-case';
import type {buildIce} from './ice-world';
import {IceUI} from './ice-ui';
import {line as iceLine,type Copy as IceCopy} from './ice-script';
import {iceDoors,sites as iceSites,inIce,officeSpawn as iceOffice,intakeSpawn as iceIntake,yardSpawn as iceYard,type Site as IceSite} from './ice-layout';
import {available as iceAvailable,choices as iceChoices,gate as iceGate,act as iceAct,tick as tickIce,hook as iceHook,record as iceRecord,objective as iceObjective,safeSite as iceSafeSite,type Result as IceResult} from './ice-case';
import type {Interactable} from './types';
import {GhostNotebook,ghostPage} from './ghost-notebook';
import type {buildFair} from './fair-world';
import {FairUI} from './fair-ui';
import {line as fairLine,type Copy as FairCopy} from './fair-script';
import {fairDoors,sites as fairSites,inFair,type Site as FairSite} from './fair-layout';
import {available as fairAvailable,choices as fairChoices,gate as fairGate,act as fairAct,callFour,tick as tickFair,log as fairLog,objective as fairObjective,type Result as FairResult} from './fair-case';
import type {buildKite} from './kite-world';
import {KiteUI} from './kite-ui';
import {line as kiteLine,type Copy as KiteCopy} from './kite-script';
import {kiteDoors,sites as kiteSites,inKite,roofHeight as kiteHeight,type Site as KiteSite} from './kite-layout';
import {available as kiteAvailable,choices as kiteChoices,gate as kiteGate,act as kiteAct,fly as kiteFly,tick as tickKite,objective as kiteObjective,type Result as KiteResult} from './kite-case';
import type {buildAuction} from './auction-world';
import {AuctionUI} from './auction-ui';
import {line as auctionLine} from './auction-script';
import {auctionDoors,sites as auctionSites,inAuction,height as auctionHeight,type Site as AuctionSite} from './auction-layout';
import {available as auctionAvailable,choices as auctionChoices,gate as auctionGate,act as auctionAct,tick as tickAuction,objective as auctionObjective,type Act as AuctionAct,type Result as AuctionResult} from './auction-case';
import type {buildBatik} from './batik-world';
import {BatikUI,isDesk as batikDeskSite} from './batik-ui';
import {line as batikLine} from './batik-script';
import {batikDoors,sites as batikSites,inBatik,height as batikHeight,type Site as BatikSite} from './batik-layout';
import {available as batikAvailable,gate as batikGate,act as batikAct,tick as tickBatik,objective as batikObjective,type Act as BatikAct,type Result as BatikResult} from './batik-case';
import type {buildPlanet} from './planet-world';
import {PlanetUI} from './planet-ui';
import {line as planetLine,type Copy as PlanetCopy} from './planet-script';
import {planetDoors,sites as planetSites,inPlanet,ground as planetHeight,type Site as PlanetSite} from './planet-layout';
import {act as planetAct,choices as planetChoices,available as planetAvailable,gate as planetGate,objective as planetObjective,tick as tickPlanet,safeLanding,type Result as PlanetResult} from './planet-case';
import {displayText, text, language} from './language';
import { PlaytestRecorder, playtestRequested } from './playtest-recorder';
import type {buildFlats} from './flats-world';
import {FlatsUI} from './flats-ui';
import {line as flatsLine,type Copy as FlatsCopy} from './flats-script';
import {flatsDoors,sites as flatsSites,inFlats,height as flatsHeight,type Site as FlatsSite} from './flats-layout';
import {act as flatsAct,choices as flatsChoices,available as flatsAvailable,gate as flatsGate,objective as flatsObjective,tick as tickFlats,ropeSite,type Result as FlatsResult} from './flats-case';
import type {buildRally} from './rally-world';
import {RallyUI} from './rally-ui';
import {line as rallyLine,type Copy as RallyCopy} from './rally-script';
import {rallyDoors,sites as rallySites,inRally,standHeight,type Site as RallySite} from './rally-layout';
import {act as rallyAct,choices as rallyChoices,available as rallyAvailable,gate as rallyGate,objective as rallyObjective,tick as tickRally,swing as rallySwing,type Side as RallySide,type Result as RallyResult} from './rally-case';
import type {buildDaycare} from './daycare-world';
import {DaycareUI} from './daycare-ui';
import {line as dayLine,type Copy as DayCopy} from './daycare-script';
import {dayDoors,sites as daySites,inDaycare} from './daycare-layout';
import {act as dayAct,choices as dayChoices,available as dayAvailable,gate as dayGate,objective as dayObjective,tick as tickDay,releaseCurtain,type Interaction as DayInteraction,type Result as DayResult} from './daycare-case';
import type {buildExhibit} from './exhibit-world';
import {ExhibitUI} from './exhibit-ui';
import {line as exhibitLine} from './exhibit-script';
import {spots as exhibitSpots,inExhibit,exhibitDoors,type Spot as ExhibitSpot} from './exhibit-layout';
import {act as exhibitAction,objective as exhibitObjective,gate as exhibitGate,buttons as exhibitButtons,type Act as ExhibitAct,type Console as ExhibitConsole} from './exhibit-case';
import type {buildTraining} from './training-world';
import {trainingAction,objective as trainingObjective} from './training-case';
import {sites as trainingSites,inTraining,type Station as TrainingStation} from './training-layout';
import {line as trainingLine} from './training-script';
import {buildGlasshouse} from './glasshouse-world';
import {gardenAction,gardenDone,gardenObjective,gardenStations,GARDEN_TITLE,GARDEN_TOTAL,inGarden,type GardenStation} from './glasshouse-case';
import {buildCinema} from './cinema-world';
import {cinemaAction,cinemaDone,cinemaObjective,cinemaStations,CINEMA_TITLE,CINEMA_TOTAL,inCinema,type CinemaStation,type Cue} from './cinema-case';
import {buildUniformWing} from './uniform-world';
import {inspectUniform,inUniformWing,uniformObjective,uniformStations,UNIFORM_STEPS,UNIFORM_TITLE,type UniformStation} from './uniform-case';
import {buildPersonnelStudio,studioPositions,type StudioStation} from './personnel-photo-world';
import {photoAction,type PhotoAction} from './personnel-photo';
import {openPrintDesk,personnelPrint} from './personnel-photo-ui';
import {captureRadio,recordRadioEnding,readRadio} from './radio-return';
import { storyMissions, missionAction } from './story-missions';
import {transitEntry} from './transit-case';
import {bottleEntry} from './bottle-case';
import {piasEntry} from './pias-case';
import {dockEntry,boatZ} from './dock-case';
import {screenEntry} from './screen-case';
import {gaugeEntry} from './gauge-case';
import {patrolEntry,patrolClockHint} from './patrol-case';
import {keyEntry} from './keyroom-case';
import {workshopEntry} from './workshop-case';
import {queueEntry} from './queue-case';
import {complaintEntry} from './complaint-case';
import {warehouseEntry,payrollEntry} from './payroll-case';
import { startLocalizedGame } from './full-language';
import {GraphicsRecovery,readAreaRenderPreference} from './graphics-recovery';
import {hotelCaseTitle} from './hotel-focus';
import { SaveFeedback } from './save-feedback';
import { cacheVisitedChapter } from './offline-chapters';
import { JourneyOutcomesStore } from './journey-outcomes';
import { localFloorMap } from './local-map';
import { ChapterLoadingUI, type LoadableChapter } from './chapter-loading';
import { createHotelCase, normalizeHotelCase, hotelObjective, type HotelState, type HotelAction } from './hotel-case';
import type { buildHotelWorld } from './hotel-world';
import {createBaggageCase,normalizeBaggageCase,baggageObjective,type BaggageState,type BaggageAction} from './baggage-case';
import type { buildBaggageWorld } from './baggage-world';
import {HudLayout} from './hud-layout';
import {casebookEntries} from './casebook';
import {pendingStop, readJourney, type JourneyStop} from './journey-progress';
import {journeyJournal} from './journey-journal';
import {createAulaCase,normalizeAulaCase,aulaWaypoint,type AulaAction} from './aula-case';
import {buildAulaLayout} from './aula-layout';
import {buildAulaWorld,inAula25} from './aula-world';
import {DoorGuide} from './door-guide';
import {createLetterPuzzle,normalizeLetterPuzzle,letterPuzzleAction,LETTER_BACK_TEXT,type LetterPuzzleAction} from './letter-puzzle';
import {LetterPuzzleUI} from './letter-puzzle-ui';
import {LETTER_STATION} from './operator-config';
import {createTelephoneCase,normalizeTelephoneCase,type TelephoneAction} from './telephone-case';
import {buildTelephoneWorld} from './telephone-world';
import {buildOperatorWorld} from './operator-world';
import {createChalkMarks,normalizeChalkMarks} from './chalk-marks';
import {buildChalkWorld} from './chalk-marks-world';
import {createEpisodeOpening,normalizeEpisodeOpening,isEpisodeOpeningActive,recallEpisodeOpening,showRegisterApparition} from './episode-opening';
import {buildEpisodeOpeningWorld} from './episode-opening-world';
import {createPrintworksState,normalizePrintworksState,inPrintworks,type PrintAction} from './printworks';
import {buildPrintworksWorld} from './printworks-world';
import {createEpisodeRouting,normalizeEpisodeRouting,routingPowered,routingBroadcast,selectRoutingPreset,routingMissionNeedsPower,ROUTING_PANELS,ROUTING_CONSOLE,ROUTING_PRESETS,type RoutingPreset} from './episode-routing';
import {buildEpisodeRoutingWorld} from './episode-routing-world';
import {EpisodeRoutingUI} from './episode-routing-ui';
import {createEpisodeStealth,normalizeEpisodeStealth,type EpisodeStealthAction,type StealthPose} from './episode-stealth-state';
import {buildEpisodeStealthWorld} from './episode-stealth-world';
import {HideSpotsUI} from './hide-spots-ui';
import {createMimic,normalizeMimic,type MimicAction} from './mimic-state';
import {buildMimicWorld} from './mimic-world';
import {ReplayChallengeStore,buildReplayStart,decodeReplayConfig,normalizeReplayRun,tickReplayRun,recordReplayEvent,replayRules,type ReplayConfig,type ReplayRun} from './replay-challenges';
import {ReplayChallengesUI} from './replay-challenges-ui';
import {createBusState,normalizeBusState,busObjective,busAction,BUS_STATIONS,type BusState,type BusAction} from './bus-chapter';
import type { buildBusWorld } from './bus-chapter-world';
import type {BusChapterUI} from './bus-chapter-ui';
import {createTerminalState,normalizeTerminalState,terminalObjective,terminalAction,TERMINAL_STATIONS,type TerminalState,type TerminalAction} from './terminal-chapter';
import type { buildTerminalWorld } from './terminal-chapter-world';
import type {TerminalChapterUI} from './terminal-chapter-ui';
import {busEndingTitle,type BusEnding} from './bus-chapter';
import {SaveSlotStore, sameSlotContents, type SlotContents, type SaveSlotId} from './save-slots';
import {SaveSlotsUI} from './save-slots-ui';
import {addChapterSearch} from './chapter-picker';
import {SIDE_CHAPTERS, sideChapters, sideChapterNear,type SideChapter} from './side-chapters';
import { MESSAGE_LIMIT, restoreMessages, type ShiftMessage } from './shift-messages';
import {InvestigationAlbumStore, albumClueId, isPhotoImageDataUrl, type AlbumPhoto, type AlbumWriteResult} from './investigation-album';
import {InvestigationAlbumUI} from './investigation-album-ui';
import {StealthUI} from './stealth-ui';
import {createOutdoor,normalizeOutdoor,outdoorObjective,outdoorAction,OUTDOOR_STATIONS,OUTDOOR_ENTRY,type OutdoorAction} from './outdoor-chapter';
import {EpisodeHorrorDirector} from './episode-horror';
import { createEpisode, normalizeEpisode, episodeAction, episodeEnding, episodeEpilogue, EPISODE_STATIONS, EPISODE_TRAVEL, DIFFICULTIES, episodeDoorAccess,episodeDoorReason,episodeAutoOpenDoors,episodeThreatMultiplier, type EpisodeAction, type EpisodeCrewId } from './episode';
import { EpisodeUI } from './episode-ui';
import {episodeMenuAnchor,tickEpisodeSocial,episodeBranchDanger} from './episode';
import { routeTo,episodeWaypoint,episodeDestinationWaypoint,episodeDoorGuideWaypoint } from './episode-wayfinding';
import { GroundNavigator, type GroundPoint } from './ground-navigation';
import { GHOST_ANOMALIES, captureGhosts, restoreGhosts } from './ghost-world';
import { gameStorage } from './game-storage';
import { IS_DEMO, HAUNTED_OPENING, EPISODE_DEFAULT, DEMO_SEED, DEMO_START_FLOOR, demoAnomalyForFloor, type DemoOutcome } from './demo-config';
import { InstallUI } from './install-ui';
import { buildFinale, normalizeFinale } from './finale';
import { ComfortUI } from './comfort-ui';
import type { ComfortSettings } from './comfort';
import { createFieldPuzzlesState, normalizeFieldPuzzles, serializeFieldPuzzles, interactFieldPuzzle, getFieldPuzzlesSummary, FIELD_STATIONS, type FieldActionId } from './field-puzzles';
import { buildFieldPuzzlesWorld } from './field-puzzles-world';
import { FieldPuzzlesUI } from './field-puzzles-ui';
import { createStoryState, beginStoryFloor, recordStoryActivity, chooseStoryOption, useStoryAssist, getStorySummary, getStoryEpilogue, normalizeStoryState, serializeStoryState, type StoryContext, type StoryChoiceId, type StoryEffect } from './story';
import { StoryUI } from './story-ui';
import { createJournalSnapshot } from './journal';
import { JournalUI } from './journal-ui';
import { HorrorDirector } from './horror-director';
import { buildHorrorWorld } from './horror-world';
import { checkAnomalyPhotoFraming, computeOccludedEmfLevel } from './scanner-logic';
import { createUvCluePlan, type UvCluePlan } from './uv-forensics';
import { createUvForensicsWorld, type UvForensicsWorld } from './uv-forensics-world';
import { buildMasDikaRumor } from './shift-shop';
import { ShiftShopUI } from './shift-shop-ui';
import * as THREE from 'three';
import { disposeObject3D } from './dispose-three';
import { submitDailyLeaderboard } from './daily-leaderboard';
import { monetization } from './monetization-sdk';
import { getEquippedSkinDef, recordDailyStreakParticipation } from './cosmetics';
import { TikTokLiveBridge, type LiveEventPayload } from './tiktok-live-bridge';
import {
  ACHIEVEMENTS_LIST,
  AchievementDef,
  AchievementId,
  AnomalyDef,
  CapturedPhoto,
  CustomConfig,
  DailyBestScore,
  EndingType,
  FlashlightMode,
  GameMode,
  GameState,
  GraphicsQuality,
  KOPERASI_PERKS,
  OfficeContext,
  OfficeWorldInstance,
  PerkId,
  PlayerProfile,
  RADIO_STATIONS,
  RunRecord,
  SoundType,
  getDailyChallengeSeed,
  getTodayWibDateStr,
} from './types';
import { ProceduralAudio } from './audio';
import { FirstPersonControls } from './controls';
import { buildOfficeWorld } from './world';
import { ANOMALIES, getRandomAnomaly } from './anomalies';
import { GameUI, UICallbacks } from './ui';
import { OfficeVisuals, type ChapterGrade } from './visuals';
import { flashlightRig } from './flashlight-rig';
import { installMaterialDetail, setMaterialDetailQuality } from './material-detail';
import { Soundscape, type SoundscapeChapter } from './soundscape';
import { CinematicSettingsUI } from './cinematic-settings';
import { HudCalm } from './hud-calm';
import { EvidenceInspect } from './evidence-inspect';
import { ChapterTitleCard, titleCardContent, type TitleCardChapter } from './chapter-title-card';
import {
  CrewId, TeamStationId, CREW_MEMBERS, TEAM_STATIONS, createTeamState,
  beginTeamFloor, acceptTeamRequest, completeTeamStation, claimTeamReward,
  getTeamCaffeineMultiplier,
} from './crew';
import { CrewUI } from './crew-ui';
import {
  CrisisId, CrisisStationId, CrisisResponse, CrisisEffect,
  CRISIS_DEFINITIONS, CRISIS_STATIONS, createCrisisState, beginCrisisFloor,
  tickCrisis, startCrisisPractice, chooseCrisisResponse, completeCrisisStation,
  endCrisisFloor, clearCrisis, getCrisisSupport,
} from './crisis';
import { CrisisUI } from './crisis-ui';
import {
  CaseFileId, createInvestigationState, normalizeCaseArchive,
  collectCaseFile, submitVaultCode, chooseCaseDecision, hasTeamEnding,
} from './investigation';
import { InvestigationUI } from './investigation-ui';
import { CAMPUS_STATIONS, inspectCampusStation, normalizeCampusPatrol, type CampusStationId } from './campus';
import { getRoomAt, isWalkableFootprint, ROOM_DEFINITIONS, ROOM_DOORS, type RoomDoorId, type RoomId } from './rooms';
import { RoomsUI } from './rooms-ui';
import {
  NightwatchState, NightwatchEffect, NIGHTWATCH_CREW, NIGHTWATCH_INTERCOM,
  createNightwatchState, beginNightwatchFloor, startNightwatch, recruitNightwatchCrew,
  markNightwatchSafe, setNightwatchHiding, registerNightwatchNoise, tickNightwatch,
  claimNightwatchReward, abandonNightwatch,
  orderNightwatchCrew, NightwatchCrewId, finishNightwatchIfSafe, resumeNightwatchForPower,
  getNightwatchCrew,
} from './nightwatch';
import { buildNightwatchWorld, NightwatchAction } from './nightwatch-world';
import { NightwatchUI } from './nightwatch-ui';
import {
  SecurityState, SecurityCameraId, SECURITY_CONSOLE, createSecurityState,
  beginSecurityFloor, selectSecurityCamera, tickSecurity, broadcastSecurity,
} from './security';
import { buildSecurityWorld } from './security-world';
import { SecurityUI } from './security-ui';
import { FocusUI } from './focus-ui';
import {
  PowerState, PowerSectorId, PowerEffect, POWER_SECTORS,
  createPowerState, beginPowerFloor, startPowerChallenge, tickPower,
  openPowerPuzzle, closePowerPuzzle, replayPowerPuzzle, inputPowerPuzzle,
  claimPowerReward, isPowerChallengeUnresolved, isSecurityCameraPowered,
} from './power';
import { buildPowerWorld } from './power-world';
import { PowerUI } from './power-ui';
import { SpatialAudio } from './spatial-audio';
import { AdaptivePerformance, readAdaptivePreference, saveAdaptivePreference } from './performance';
import { PerformanceSettingsUI } from './performance-ui';
import { TutorialUI } from './tutorial-ui';
import { GhostGuideUI } from './ghost-guide-ui';
import { RoomActivitiesState, RoomActivityId, RoomActivityAnswer, ROOM_ACTIVITIES, createRoomActivitiesState, beginRoomActivitiesFloor, submitRoomActivity, serializeRoomActivities, normalizeRoomActivities } from './room-activities';
import { RoomActivitiesUI } from './room-activities-ui';
import { getCaffeineDrainRate, EXHAUSTION_SANITY_PER_SEC } from './balance';
import { SessionClock, SessionUI } from './session-ui';
import {
  RunCheckpoint, CheckpointGame, CHECKPOINT_VERSION,
  checkpointProfileStamp, readCheckpoint, writeCheckpoint, clearCheckpoint,
} from './checkpoint';

const STORAGE_KEY_DISCOVERED = 'lembur_terakhir_discovered_anomalies_v1';
const STORAGE_KEY_ENDLESS_BEST = 'lembur_terakhir_endless_best_v1';
const STORAGE_KEY_PROFILE = 'lembur_terakhir_player_profile_v3';
const STORAGE_KEY_GRAPHICS = 'lembur_terakhir_graphics_quality_v4';
const STORAGE_KEY_CASE_ARCHIVE = 'lembur_terakhir_case_archive_v9';

function generateRandomSeed(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'LMB-';
  for (let i = 0; i < 5; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

/**
 * Deterministic PRNG (Mulberry32 seeded via FNV-1a / cyrb32 hash) so two friends
 * using the same ?seed=XYZ face the 100% identical anomaly sequence per floor.
 */
function hashSeedString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr: string): () => number {
  let a = hashSeedString(seedStr) || 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function computeCareer(
  totalFloorsCleared: number,
  totalWins: number
): { level: number; title: string } {
  if (totalWins >= 7 || totalFloorsCleared >= 55) {
    return { level: 5, title: 'Komisaris Gaib' };
  }
  if (totalWins >= 4 || totalFloorsCleared >= 32) {
    return { level: 4, title: 'Manager Tahan Santet' };
  }
  if (totalWins >= 2 || totalFloorsCleared >= 16) {
    return { level: 3, title: 'Senior Budak Korporat' };
  }
  if (totalWins >= 1 || totalFloorsCleared >= 5) {
    return { level: 2, title: 'Staff Kontrak' };
  }
  return { level: 1, title: 'Anak Magang' };
}

class LemburTerakhirGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private visuals: OfficeVisuals;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock: THREE.Clock;

  private audio: ProceduralAudio;
  private controls: FirstPersonControls;
  private ui: GameUI;
  private crewUI!: CrewUI;
  private crisisUI!: CrisisUI;
  private investigationUI!: InvestigationUI;
  private roomsUI!: RoomsUI;
  private nightwatchUI!: NightwatchUI;
  private nightwatchWorld!: ReturnType<typeof buildNightwatchWorld>;
  private nightwatch: NightwatchState = createNightwatchState();
  private nightwatchFlashlight: FlashlightMode | null = null;
  private nightwatchAudioSec = 0;
  private security: SecurityState = createSecurityState();
  private securityUI!: SecurityUI;
  private securityWorld!: ReturnType<typeof buildSecurityWorld>;
  private focusUI!: FocusUI;
  private power: PowerState = createPowerState();
  private powerWorld!: ReturnType<typeof buildPowerWorld>;
  private powerUI!: PowerUI;
  private world!: OfficeWorldInstance;
  private adaptive!: AdaptivePerformance;
  private performanceSettings!: PerformanceSettingsUI;
  private tutorial!: TutorialUI;
  private ghostGuide!: GhostGuideUI;
  private spatial!: SpatialAudio;
  private roomActivities: RoomActivitiesState = createRoomActivitiesState();
  private roomActivitiesUI!: RoomActivitiesUI;
  private activeRoomActivity: RoomActivityId | null = null;
  private story = createStoryState();
  private storyUI!: StoryUI;
  private activeStoryCrew: CrewId | null = null;
  private journalUI!: JournalUI;
  private installUI!: InstallUI;
  private finale!: ReturnType<typeof buildFinale>;
  private comfortUI!: ComfortUI;
  private reducedEffects = false;
  private fieldPuzzles = createFieldPuzzlesState();
  private fieldWorld!: ReturnType<typeof buildFieldPuzzlesWorld>;
  private fieldUI!: FieldPuzzlesUI;
  private horror = new HorrorDirector();
  private horrorWorld!: ReturnType<typeof buildHorrorWorld>;
  private journalUpdateSec = 0;
  private sessionUI!: SessionUI;
  private sessionClock = new SessionClock();
  private sessionPaused = false;
  private uiOverlayOpen = false;
  private pendingPauseReason: string | null = null;
  private simulationElapsed = 0;
  private frameDelta = 0;
  private checkpointElapsed = 0;
  private checkpointPending = false;
  private restoringCheckpoint = false;
  private currentCheckpoint: RunCheckpoint | null = null;
  private runId = '';
  private pinned: ShiftMessage|null=null;
  private setPin(value:ShiftMessage|null){this.pinned=value?{...value}:null;document.body.classList.toggle('has-shift-pin',!!this.pinned);}
  private messages: ShiftMessage[] = [];

  private config: CustomConfig = {
    companyName: 'PT Mencari Cinta Sejati Tbk',
    bossName: 'Pak Bambang (Head of Urgent)',
    playerName: 'Agus (Staff Korban Revisi)',
    gameMode: 'normal',
    lookSensitivity: 1.0,
    audioMuted: false,
    challengeSeed: '',
    radioStation: 1,
    activePerks: [],
    graphicsQuality: 'medium',
  };

  private urlChallengeLocked = false;
  private profile: PlayerProfile;
  private state: GameState;
  private anomalyCleanup: (() => void) | null = null;
  private anomalyUpdateHooks: Array<(dt: number, elapsed: number) => void> = [];
  private isTransitioningFloor = false;
  private photoBonusClaimedOnFloor = false;
  private runUsedAnomalyIds: Set<string> = new Set();

  // v4.0 Elevator shake, Heartbeat & Rare Blackout Event state
  private elevatorShakeRemaining = 0;
  private shakeBasePos = new THREE.Vector3();
  private heartbeatTimer = 0;
  private blackoutDelayTimer = -1;
  private blackoutActiveRemaining = 0;
  private savedBlackoutLights: Map<string, number> = new Map();
  private floorTransitionTimeout: number | null = null;
  private elevatorRumbleTimeout: number | null = null;

  // v5.0 Run Telemetry for Achievements & Daily Shift
  private runElapsedSec = 0;
  private masDikaTalkFloors: Set<number> = new Set();
  private minSanityInRun = 100;
  private penaltiesInRun = 0;
  private isFinalBossActive = false;
  private bossPassedCount = 0;

  // v6.0 EMF Detector, Phone Ring, Locker, Sidak CCTV & Anomaly Hotspot telemetry
  private anomalyFocusPoint: THREE.Vector3 | null = null;
  private emfBeepTimer = 0;
  private phoneRingTimer = 0;
  private floorSeedNonce = 0;
  private sidakDelayTimer = -1;
  private sidakGraceSec = 0;
  private sidakPenaltyAppliedOnFloor = false;
  private uvForensicsWorld!: UvForensicsWorld;
  private uvCluePlan: UvCluePlan | null = null;
  private uvPlaqueDingedOnFloor = false;
  private uvWorldDisposed = false;
  private shiftShopUI!: ShiftShopUI;
  private freeWaterUsedOnFloor = false;
  private westActionsUsedOnFloor: string[] = [];
  private campusPatrol: CampusStationId[] = [];
  private horrorFearPulse = 0;
  /** 0..1 dread shared by the post effects, flashlight flicker and soundscape. */
  private dread = 0;
  private soundscape!: Soundscape;
  private cinematicSettings!: CinematicSettingsUI;
  private titleCard!: ChapterTitleCard;
  private homeCameraTime = 0;
  private hudCalm!: HudCalm;
  /** Opt-in (?playtest=1), device-local first-minutes recorder for the v90 playtest kit. */
  private playtest: PlaytestRecorder | null = null;
  private tiktokLive: TikTokLiveBridge;
  private episode = createEpisode();
  private outdoor=createOutdoor();
  private slots=new SaveSlotStore(gameStorage);
  private letter=createLetterPuzzle();
  private letterUI!:LetterPuzzleUI;
  private aula=createAulaCase();
  private aulaLayout!:ReturnType<typeof buildAulaLayout>;
  private aulaWorld!:ReturnType<typeof buildAulaWorld>;
  private hudLayout!:HudLayout;
  private doorGuide!:DoorGuide;
  private telephone=createTelephoneCase();
  private telephoneWorld!:ReturnType<typeof buildTelephoneWorld>;
  private operatorWorld!:ReturnType<typeof buildOperatorWorld>;
  private chalk=createChalkMarks();
  private chalkWorld!:ReturnType<typeof buildChalkWorld>;
  private lastEvent24:{chapter:'episode'|'bus'|'terminal'|'baggage'|'hotel'|'classic'|'finale';title:string}|null=null;
  private opening=createEpisodeOpening();
  private curtainPressStart=0;
  private daycareBellNearby=false;
  private flatsVoice:SpeechSynthesisUtterance|null=null;
  private potteryWorld?:ReturnType<typeof buildPottery>;
  private potteryUI!:PotteryUI;
  private potteryMotion:PotteryMotion={last:null,room:''};
  private signWorld?:ReturnType<typeof buildSign>;
  private signUI!:SignUI;
  private libraryWorld?:ReturnType<typeof buildLibrary>;
  private libraryUI!:LibraryUI;
  private libraryVoice:SpeechSynthesisUtterance|null=null;
  private libraryMotion=newLibraryMotion();
  private libraryPaths={fold:{points:[] as LibraryPosition[],wait:0,goal:{x:Infinity,z:Infinity}},
    monitor:{points:[] as LibraryPosition[],wait:0,goal:{x:Infinity,z:Infinity}}};
  private iceWorld?:ReturnType<typeof buildIce>;
  private iceWarningRoom='';
  private fairWorld?:ReturnType<typeof buildFair>;
  private kiteWorld?:ReturnType<typeof buildKite>;
  private auctionWorld?:ReturnType<typeof buildAuction>;
  private batikWorld?:ReturnType<typeof buildBatik>;
  private iceUI!:IceUI;
  private fairUI!:FairUI;
  private kiteUI!:KiteUI;
  private auctionUI!:AuctionUI;
  private batikUI!:BatikUI;
  private planetWorld?:ReturnType<typeof buildPlanet>;
  private planetUI!:PlanetUI;
  private flatsWorld?:ReturnType<typeof buildFlats>;
  private flatsUI!:FlatsUI;
  private rallyWorld?:ReturnType<typeof buildRally>;
  private rallyUI!:RallyUI;
  private rallySoundAt=0;
  private daycareWorld?:ReturnType<typeof buildDaycare>;
  private daycareUI!:DaycareUI;
  private exhibitWorld?:ReturnType<typeof buildExhibit>;
  private exhibitUI!:ExhibitUI;
  private trainingWorld?:ReturnType<typeof buildTraining>;
  private gardenWorld!:ReturnType<typeof buildGlasshouse>;
  private cinemaWorld!:ReturnType<typeof buildCinema>;
  private uniformWorld!:ReturnType<typeof buildUniformWing>;
  private personnelWorld!:ReturnType<typeof buildPersonnelStudio>;
  private routeHelpOffer=document.createElement('aside');
  private openingWorld!:ReturnType<typeof buildEpisodeOpeningWorld>;
  private printworks=createPrintworksState();
  private printWorld!:ReturnType<typeof buildPrintworksWorld>;
  private routing=createEpisodeRouting();
  private routingWorld!:ReturnType<typeof buildEpisodeRoutingWorld>;
  private routingUI!:EpisodeRoutingUI;
  private routingPanelId='';
  private physicalStealth=createEpisodeStealth();
  private physicalWorld!:ReturnType<typeof buildEpisodeStealthWorld>;
  private hideUI!:HideSpotsUI;
  private mimic=createMimic();
  private mimicWorld!:ReturnType<typeof buildMimicWorld>;
  private replayStore=new ReplayChallengeStore(gameStorage);
  private replayUI!:ReplayChallengesUI;
  private replayRun:ReplayRun|null=null;
  private pendingReplay:ReplayConfig|null=null;
  private pendingBus:{seed:string;difficulty:'explore'|'story'|'hard'}|null=null;
  private pendingBaggage:{seed:string;difficulty:'explore'|'story'|'hard'}|null=null;
  private pendingHotel: { seed: string; difficulty: 'explore' | 'story' | 'hard'; entry: 'transit' | 'bottle' | 'pias' | 'dock' | 'screen' | 'gauge' | 'patrol' | 'keyroom' | 'workshop' | 'queue' | 'complaint' | 'warehouse' | 'payroll' | 'recording' | 'renovation' | 'film' | 'bureau' | 'print' | 'shred' | 'loft' | 'collar' | 'meal' | 'witness' | 'trail' | 'magnet' | 'clock' | 'turn' | 'shade' | 'brake' | 'rope' | 'mail' | 'water' | 'shutter' | 'echo' | 'platform' | 'hotel' } | null = null;
  private hotel: HotelState | null = null;
  private hotelPhotoQuotaOwner: string | null = null;
  private graphicsRecovery?:GraphicsRecovery;
  private hotelWorld!: ReturnType<typeof buildHotelWorld>;
  private hotelSpatial!: SpatialAudio;
  private baggage:BaggageState|null=null;
  private baggageWorld!:ReturnType<typeof buildBaggageWorld>;
  private baggageSpatial!:SpatialAudio;
  private pendingTerminal:{ending:BusEnding;seed:string}|null=null;
  private terminal:TerminalState|null=null;
  private terminalWorld!:ReturnType<typeof buildTerminalWorld>;
  private terminalUI!:TerminalChapterUI;
  private bus:BusState|null=null;
  private busWorld!:ReturnType<typeof buildBusWorld>;
  private busUI!:BusChapterUI;
  private replayNoiseAt=-100;
  private sharedReplayHandled=false;
  private startingReplay=false;
  private album=new InvestigationAlbumStore(gameStorage);
  private ghostNotebook=new GhostNotebook(this.album,open=>this.handleCrewModalChange(open),room=>{
    this.roomsUI.restoreDestination(room);this.requestCheckpoint();this.updateEpisodeUI(true);
  });
  private sightScan=0;
  private journeyOutcomes = new JourneyOutcomesStore();
  private journey = readJourney();
  private journeyTravelBusy = false;
  private saveFeedback = new SaveFeedback();
  private nextAutosaveAttempt = 0;
  private slotsUI!:SaveSlotsUI;
  private albumUI!:InvestigationAlbumUI;
  private pendingNewConfig:(CustomConfig & {entrance?:SideChapter})|null=null;
  private episodeHorror=new EpisodeHorrorDirector();
  private episodeUI!: EpisodeUI;
  private stealthUI!:StealthUI;
  private navigator!: GroundNavigator;
  private episodeRoute: GroundPoint[] = [];
  private episodeRouteAt = -100;
  private episodeRouteKey = '';
  private episodeCaughtAt = -100;
  private episodeHiddenFlashlight: FlashlightMode = 'normal';
  private episodeNoise: {x:number;z:number;at:number;radius:number} | undefined;
  private episodeLightSaved = new Map<THREE.Light,number>();
  private episodeStationLabels = new Map<string,{label:string;hint:string;shortLabel?:string}>();

  private loadingChapter = false;
  private chapterLoadingUI = new ChapterLoadingUI();

  constructor() {
    // Before any material compiles: procedural wear for every lit surface (see material-detail.ts).
    installMaterialDetail();
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.config.graphicsQuality = this.loadGraphicsQuality();
    this.adaptive = new AdaptivePerformance({ quality: this.config.graphicsQuality,
      devicePixelRatio: window.devicePixelRatio || 1, automatic: readAdaptivePreference() });
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.visuals = new OfficeVisuals(this.renderer);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.FogExp2(0x090d16, 0.035);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(
      this.computeAdaptiveFov(aspect),
      aspect,
      0.1,
      60
    );

    this.clock = new THREE.Clock();
    this.audio = new ProceduralAudio();
    this.soundscape = new Soundscape(this.audio);
    // Soft lightning in the grade is followed by distant thunder on the ambient channel.
    this.visuals.setLightningListener(strength => this.soundscape.thunder(strength));

    this.parseUrlChallengeParams();
    this.profile = this.loadPlayerProfile();

    const savedDiscovered = this.loadDiscoveredAnomalies();
    if (
      savedDiscovered.length >= 25 &&
      !this.profile.achievements.includes('kolektor_25')
    ) {
      this.profile.achievements.push('kolektor_25');
      this.savePlayerProfile();
    }

    const initialMode = this.config.gameMode || 'normal';
    const initialSeed =
      initialMode === 'daily'
        ? getDailyChallengeSeed()
        : this.config.challengeSeed || generateRandomSeed();

    this.state = this.createInitialState(
      savedDiscovered,
      initialMode,
      initialSeed
    );

    // Initialize First-Person Controls (with Multi-Touch Dual-Zone & Tap-to-Interact)
    this.controls = new FirstPersonControls(
      this.camera,
      this.scene,
      this.canvas,
      {
        onInteract: (target) => {
          target.onInteract();
          this.controls?.addImpulse(0.8);
        },
        onCourtTap:side=>{
          if(!this.episode?.enabled||!this.episode.rally.playing||!this.canEnableControls('playing'))return false;
          this.rallyInput(side);return true;
        },
        onHoverInteractable: (target) => {
          this.ui?.setInteractPrompt(target);
          this.hotelWorld?.setSelectedInteractable(target?.id??null);
        },
        playSound: (type: SoundType) => {
          this.audio.play(type);
        },
        onFlashlightModeChange: (mode) => {
          this.syncFlashlightState(mode);
        },
        onToggleFlashlight: (isOn) => {
          if (!['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase)) return;
          this.ui?.showToast(
            isOn ? '🔦 Senter HP: PUTIH MENYALA' : '🔦 Senter HP: MATI (Hemat Baterai)',
            1500
          );
          this.ui?.updateHUD(this.state, this.config);
        },
        onToggleUvLight: (isUvOn, mode) => {
          if (!['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase)) return;
          this.ui?.showToast(
            isUvOn
              ? '🔮 Senter UV Ungu: AKTIF (Sorot lantai & dinding mencari jejak rahasia!)'
              : mode === 'normal'
              ? '🔦 Kembali ke Senter Putih Normal'
              : '🔦 Senter UV Dimatikan',
            2000
          );
          this.ui?.updateHUD(this.state, this.config);
        },
        onTakePhoto: () => {
          this.handleTakePhoto();
        },
        onSprintChange: (isSprinting) => {
          this.state.isSprinting = isSprinting;
          if (['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase)) {
            this.ui?.updateHUD(this.state, this.config);
          }
        },
        onSwitchRadio: () => {
          this.handleSwitchRadio();
        },
      }
    );

    // Build 3D Office World
    this.world = buildOfficeWorld(this.scene, this.camera, this.config, {
      onSelectSafeLift: () => this.handleFloorDecision('lift_safe'),
      onSelectAnomalyExit: () => this.handleFloorDecision('emergency_anomaly'),
      onOpenLaptopTask: () => this.handleOpenLaptop(),
      onDrinkCoffee: () => this.handleDrinkCoffee(),
      onUseVendingMachine: () => this.handleUseVendingMachine(),
      onScanFingerprint: () => this.handleScanFingerprint(),
      onSwitchRadio: () => this.handleSwitchRadio(),
      onTalkColleague: () => this.handleTalkColleague(),
      onTalkCoworker: (id) => this.handleTalkCoworker(id),
      onUseTeamStation: (id) => this.handleTeamStation(id),
      onCrisisStation: (id) => this.handleCrisisStation(id),
      onReadCaseFile: (id) => this.handleReadCaseFile(id),
      onOpenCaseVault: () => this.handleOpenCaseVault(),
      onToggleRoomDoor: (id) => this.handleToggleRoomDoor(id),
      onCampusAction: (id) => this.handleCampusAction(id),
      onOutdoorAction:id=>this.handleOutdoorAction(id),
      getOutdoorSenses:()=>({active:this.state.phase==='playing'&&!this.sessionPaused&&!this.uiOverlayOpen&&!this.isTransitioningFloor,player:this.controls.getPlayerPos(),moving:this.controls.isMoving(),eyeHeight:this.controls.getStealthState().eyeHeight,noise:this.controls.getStealthState().noise,crouching:this.controls.isCrouching(),flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects,danger:this.episodeDanger(),noiseEvent:this.episodeNoise}),
      onOutdoorWarning:()=>this.ui.showDanger('Lampu merah. Penunggu mendengar langkah dan mencari cahaya. Berhenti, padamkan senter, atau masuk halte beratap.',4000),
      onOutdoorCaught:()=>this.handleOutdoorCaught(),
      onEpisodeAction: (id) => this.handleEpisodeStation(id),
      onEpisodeCrewSafe: (id) => this.handleEpisodeCrewSafe(id),
      onWestRoomAction: (actionId) => this.handleWestRoomAction(actionId),
      onInspectWhiteboard: () => this.handleInspectWhiteboard(),
      onPetOfficeCat: () => this.handlePetOfficeCat(),
      onAnswerPhone: () => this.handleAnswerPhone(),
      onOpenLocker: () => this.handleOpenLocker(),
      onInspectProp: (_propName, message) => {
        const id = _propName.replace(/^room_/, '') as RoomActivityId;
        if (ROOM_ACTIVITIES.some((entry) => entry.id === id)) { this.handleOpenRoomActivity(id); return; }
        this.audio.play('click');
        this.ui.showToast(message, 2800);
      },
    });

    this.nightwatchWorld = buildNightwatchWorld(this.scene, this.camera, this.world.colliders,
      (action) => this.handleNightwatchAction(action));
    this.world.interactables.push(...this.nightwatchWorld.interactables);
    this.securityWorld = buildSecurityWorld(this.scene, this.camera,
      () => this.handleOpenSecurityConsole());
    this.world.interactables.push(...this.securityWorld.interactables);
    this.routingWorld=buildEpisodeRoutingWorld(this.scene,id=>this.handleOpenRouting(id));
    this.world.interactables.push(...this.routingWorld.interactables);
    const physicalRoot=new THREE.Group();this.scene.add(physicalRoot);
    this.physicalWorld=buildEpisodeStealthWorld(physicalRoot,{
      onAction:id=>this.handlePhysicalStealth(id),
      getSenses:()=>({active:this.state.phase==='playing'&&!this.sessionPaused&&!this.uiOverlayOpen&&!this.isTransitioningFloor,enabled:this.episode.enabled,reduced:this.reducedEffects,canSearch:this.episode.register&&this.episode.elapsed-this.episodeCaughtAt>=15,
        player:{...this.controls.getPlayerPos(),y:this.camera.position.y},ghosts:this.world.props.anomalyContainer.children.filter(c=>c.userData.isGhostEncounter&&!(this.episode.named&&c.name==='hantu_kuntilanak_atrium')&&!['recover','settled'].includes(c.userData.ghostMode)).map(c=>({id:c.name,x:c.position.x,z:c.position.z,yaw:c.rotation.y,visible:c.visible&&c.userData.photoVisible!==false}))}),
      onSearched:(id,_spot,pose)=>this.handleHideSearched(id,pose),
      onNoise:(point,radius)=>this.emitEpisodeNoise(point,radius),
      onCue:(type,point)=>this.spatial?.play({type:type==='step'?'footstep':type,position:point,source:'physical-hide22',intensity:.7}),onWarning:message=>this.ui?.showDanger(message,5000)
    },this.world.colliders);
    this.world.colliders.push(...this.physicalWorld.colliders);this.world.interactables.push(...this.physicalWorld.interactables);Object.assign(this.world.props,this.physicalWorld.props);this.physicalWorld.setState(this.physicalStealth);this.physicalWorld.update(0);
    this.mimicWorld=buildMimicWorld(physicalRoot,{
      onAction:id=>this.handleMimicAction(id),onCaught:()=>this.handleMimicCaught(),
      getSenses:()=>({active:this.state.phase==='playing'&&!this.sessionPaused&&!this.uiOverlayOpen&&!this.isTransitioningFloor,enabled:this.episode.enabled,reduced:this.reducedEffects,hidden:!!this.episode.hiding,harmless:this.episode.difficulty==='explore',player:{...this.controls.getPlayerPos(),y:this.camera.position.y},noise:this.controls.getStealthState().noise}),
      onCue:(type,point)=>this.spatial?.play({type:type==='step'?'footstep':type,position:point,source:'mimic22',intensity:.7}),onWarning:message=>this.ui?.showDanger(message,5000)
    },this.world.colliders);
    Object.assign(this.world.props,this.mimicWorld.props);this.world.colliders.push(...this.mimicWorld.colliders);this.world.interactables.push(...this.mimicWorld.interactables);this.mimicWorld.setState(this.mimic);this.mimicWorld.update(0);
    this.powerWorld = buildPowerWorld(this.scene, this.camera, this.world.lights,
      (id) => this.handleOpenPowerPanel(id));
    this.world.interactables.push(...this.powerWorld.interactables);

    this.fieldWorld = buildFieldPuzzlesWorld(this.scene, this.camera, id => this.handleFieldPuzzleAction(id));
    this.scene.add(this.camera);
    Object.assign(this.world.props, this.fieldWorld.props);
    this.world.interactables.push(...this.fieldWorld.interactables);

    this.printWorld=buildPrintworksWorld(this.scene,this.camera,this.world.colliders,{
      onAction:id=>this.handlePrintworksAction(id),
      onBag:()=>this.episodeUI.open(),onMap:()=>this.roomsUI.showObjective(),
      onCue:(_cue,position)=>this.spatial?.play({type:'footstep',position,source:'printworks23',intensity:.7}),
      onWarning:message=>this.ui?.showDanger(message,5500),
      onCaught:pose=>{
        if(this.episode.difficulty!=='explore'){
          this.episode.caught++;this.state.sanity=Math.max(1,this.state.sanity-DIFFICULTIES[this.episode.difficulty].penalty);
          if(this.replayRun)recordReplayEvent(this.replayRun,'caught');
        }
        this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),pose.yaw);this.state.playerPos=this.controls.getPlayerPos();this.requestCheckpoint();
      },
      onEvidence:(id,title,note)=>{this.ui.showStory(note, title, albumClueId(this.runId, `${this.runId}:${id}`));this.recordAlbumClue({id:`${this.runId}:${id}`,runId:this.runId,title,body:note,room:'darkroom23',timestamp:this.state.timeString});this.requestCheckpoint();},
      onAim:target=>{const pose=this.controls.getPlayerPos();this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),Math.atan2(pose.x-target.x,pose.z-target.z));}
    });
    this.world.colliders.push(...this.printWorld.colliders);this.world.interactables.push(...this.printWorld.interactables);Object.assign(this.world.props,this.printWorld.props);
    this.printWorld.setState(this.printworks);
    this.potteryUI=new PotteryUI(()=>this.episode.pottery,(id,key)=>this.playPottery(id,key),id=>this.usePottery(id),
      open=>this.handleCrewModalChange(open),key=>this.carryPottery(key));
    this.signUI=new SignUI(()=>this.episode.sign,(id,key)=>this.playSign(id,key),id=>this.useSign(id),
      open=>this.handleCrewModalChange(open),()=>this.episode.difficulty==='explore');
    this.libraryUI=new LibraryUI(()=>this.episode.library,(id,key)=>this.playLibrary(id,key),id=>this.useLibrary(id),
      key=>this.useLibraryBook(key),open=>this.handleCrewModalChange(open),()=>this.episode.difficulty==='explore');
    window.addEventListener('keydown',event=>{
      if(event.repeat||event.altKey||event.metaKey||event.ctrlKey||
        event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]')||
        !this.canEnableControls('playing')||!this.episode.enabled)return;
      const room=getRoomAt(this.camera.position.x,this.camera.position.z);
      if(inPottery(room)&&(event.code==='KeyH'||event.code==='KeyN')){
        this.potteryUI.open(event.code==='KeyH'?'hint':'news');event.preventDefault();return;
      }
      if(inSign(room)&&(event.code==='KeyH'||event.code==='KeyN')){
        this.signUI.open(event.code==='KeyH'?'hint':'news');event.preventDefault();return;
      }
      if(!inLibrary(room))return;
      const book=this.episode.library;
      switch(event.code){
        case 'KeyB':this.useLibraryBook(book.open?'shut':'open');break;
        case 'KeyK':this.useLibraryBook('clip');break;
        case 'KeyH':this.libraryUI.open('hint');break;
        case 'KeyN':this.libraryUI.open('news');break;
        default:return;
      }
      event.preventDefault();
    },true);
    this.iceUI=new IceUI(()=>this.episode.ice,(id,key)=>this.playIce(id,key),id=>this.useIce(id),open=>this.handleCrewModalChange(open),()=>this.episode.difficulty==='explore');
    this.fairUI=new FairUI(()=>this.episode.fair,(id,key)=>this.playFair(id,key),()=>this.callFair(),open=>this.handleCrewModalChange(open),()=>this.fairKnocks());
    this.kiteUI=new KiteUI(()=>this.episode.kite,(id,key)=>this.playKite(id,key),key=>this.flyKite(key),open=>this.handleCrewModalChange(open));
    this.auctionUI=new AuctionUI(()=>this.episode.auction,(id,k)=>this.playAuction(id,k),open=>this.handleCrewModalChange(open));
    this.batikUI=new BatikUI(()=>this.episode.batik,(id,k)=>this.playBatik(id,k),open=>this.handleCrewModalChange(open));
    this.planetUI=new PlanetUI(()=>this.episode.planet,(id,key)=>this.playPlanet(id,key),()=>this.requestCheckpoint(),()=>{if(this.planetWorld)this.controls.lookTowards(this.planetWorld.light);});
    this.flatsUI=new FlatsUI(()=>this.episode.flats,(id,key)=>this.playFlats(id,key),open=>this.handleCrewModalChange(open),()=>{if(this.flatsWorld)this.controls.lookTowards(this.flatsWorld.basket);},()=>this.reducedEffects);
    this.rallyUI=new RallyUI(()=>this.episode.rally,(id,key)=>this.applyRally(id,key),a=>this.rallyInput(a),open=>this.handleCrewModalChange(open));
    this.daycareUI=new DaycareUI(()=>this.episode.daycare,(id,key)=>this.applyDaycare(id,key),()=>this.useDaycare('gesture'),open=>this.handleCrewModalChange(open));
    window.addEventListener('keydown',event=>{
      if(!event.repeat&&event.code==='KeyE'&&this.canEnableControls('playing')&&!this.episode.daycare.curtain&&this.controls.getActiveInteractable()?.id==='daycare75_curtain')this.curtainPressStart=performance.now();
    },true);
    window.addEventListener('keyup',event=>{
      if(event.code!=='KeyE'||!this.curtainPressStart)return;
      const held=performance.now()-this.curtainPressStart;this.curtainPressStart=0;
      if(held>=450)this.daycareResult(this.episode.daycare.step,releaseCurtain(this.episode.daycare));
    });
    window.addEventListener('blur',()=>{this.curtainPressStart=0;});
    this.exhibitUI=new ExhibitUI(()=>this.episode.exhibit,(id,key)=>this.applyExhibit(id,key),open=>this.handleCrewModalChange(open));
    this.gardenWorld=buildGlasshouse(this.scene,id=>this.useGardenStation(id));
    this.world.colliders.push(...this.gardenWorld.colliders);
    this.world.interactables.push(...this.gardenWorld.interactables);
    this.cinemaWorld=buildCinema(this.scene,id=>this.useCinemaStation(id),cue=>this.playCinemaCue(cue));
    this.world.colliders.push(...this.cinemaWorld.colliders);
    this.world.interactables.push(...this.cinemaWorld.interactables);
    this.uniformWorld=buildUniformWing(this.scene,id=>this.useUniformStation(id));
    this.world.colliders.push(...this.uniformWorld.colliders);
    this.world.interactables.push(...this.uniformWorld.interactables);
    this.personnelWorld=buildPersonnelStudio(this.scene,id=>this.usePersonnelStudio(id));
    this.world.colliders.push(...this.personnelWorld.colliders);
    this.world.interactables.push(...this.personnelWorld.interactables);
    this.personnelWorld.sync(this.episode.personnelPhoto,false);
    const offer=document.createElement('button');
    offer.className='lt-route-help68 interactive-ui';offer.type='button';offer.textContent='Tandai pintu berikutnya';
    offer.addEventListener('click',()=>{
      if(this.episode.register||this.state.phase!=='playing'||this.sessionPaused)return;
      this.opening.routeHelp='tracking';this.routeHelpOffer.hidden=true;this.roomsUI.restoreDestination(null);this.requestCheckpoint();this.updateEpisodeUI(true);
    });
    const later=document.createElement('button');later.type='button';later.textContent='Nanti';
    later.setAttribute('aria-label','Sembunyikan bantuan resepsionis untuk perjalanan ini');
    later.onclick=()=>{this.opening.routeHelp='dismissed';this.routeHelpOffer.hidden=true;this.requestCheckpoint();};
    this.routeHelpOffer.className='lt-first-route-offer interactive-ui';
    this.routeHelpOffer.hidden=true;this.routeHelpOffer.setAttribute('aria-label','Petunjuk ke buku absen');
    this.routeHelpOffer.append(offer,later);document.body.append(this.routeHelpOffer);
    this.operatorWorld=buildOperatorWorld(this.scene,()=>this.openLetterPuzzle());
    this.world.colliders.push(...this.operatorWorld.colliders);this.world.interactables.push(...this.operatorWorld.interactables);Object.assign(this.world.props,this.operatorWorld.props);
    this.telephoneWorld=buildTelephoneWorld(this.scene,this.camera,this.world.colliders,{
      onAction:id=>this.handleTelephoneAction(id),
      onWarning:message=>this.ui?.showDanger(message,5500),
      onCue:(cue,position)=>{if(cue==='ring'){this.spatial?.play({type:'ring',position,source:'telephone-ring24',intensity:.8});}else this.spatial?.play({type:'knock',position,source:'telephone24',intensity:.7});},
      onModalChange:open=>this.handleCrewModalChange(open),
      onCaught:pose=>{
        const penalty=DIFFICULTIES[this.episode.difficulty].penalty;
        if(penalty){this.episode.caught++;this.state.sanity=Math.max(1,this.state.sanity-penalty);if(this.replayRun)recordReplayEvent(this.replayRun,'caught');}
        this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),pose.yaw);this.state.playerPos=this.controls.getPlayerPos();this.episodeHorror.grantCalm('caught');this.requestCheckpoint();
      },
      onEvidence:(id,title,note)=>{this.ui.showStory(note, title, albumClueId(this.runId, `${this.runId}:${id}`));this.recordAlbumClue({id:`${this.runId}:${id}`,runId:this.runId,title,body:note,room:getRoomAt(this.camera.position.x,this.camera.position.z),timestamp:this.state.timeString});this.requestCheckpoint();}
    });
    this.world.colliders.push(...this.telephoneWorld.colliders);this.world.interactables.push(...this.telephoneWorld.interactables);Object.assign(this.world.props,this.telephoneWorld.props);
    this.telephoneWorld.setState(this.telephone);
    this.aulaLayout=buildAulaLayout(this.scene,id=>this.handleAulaAction(id));
    this.world.colliders.push(...this.aulaLayout.colliders);this.world.interactables.push(...this.aulaLayout.interactables);Object.assign(this.world.props,this.aulaLayout.props);
    this.aulaWorld=buildAulaWorld(this.scene,this.camera,this.world.colliders,{
      onAction:id=>this.handleAulaAction(id),
      onWarning:message=>this.ui?.showDanger(message,6500),
      onCue:(cue,position)=>this.spatial?.play({type:cue==='step'?'footstep':cue==='appear'?'cloth':cue==='applause'?'applause':'knock',position,source:'aula25',intensity:.8}),
      onModalChange:open=>this.handleCrewModalChange(open),
      onRotate:player=>this.aulaLayout.tryRotate(player),
      onAim:target=>{const pose=this.controls.getPlayerPos();this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),Math.atan2(pose.x-target.x,pose.z-target.z));this.controls.setGroundHeight(this.aulaLayout.groundHeightAt(pose));},
      onCaught:pose=>{
        const penalty=DIFFICULTIES[this.episode.difficulty].penalty;
        if(penalty){this.episode.caught++;this.state.sanity=Math.max(1,this.state.sanity-penalty);if(this.replayRun)recordReplayEvent(this.replayRun,'caught');}
        this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),pose.yaw);this.controls.setGroundHeight(this.aulaLayout.groundHeightAt(pose));this.state.playerPos=this.controls.getPlayerPos();this.episodeHorror.grantCalm('caught');this.requestCheckpoint();
      },
      onEvidence:(id,title,note)=>{this.ui.showStory(note, title, albumClueId(this.runId, `${this.runId}:${id}`));this.recordAlbumClue({id:`${this.runId}:${id}`,runId:this.runId,title,body:note,room:getRoomAt(this.camera.position.x,this.camera.position.z),timestamp:this.state.timeString});this.requestCheckpoint();}
    });
    this.world.colliders.push(...this.aulaWorld.colliders);this.world.interactables.push(...this.aulaWorld.interactables);Object.assign(this.world.props,this.aulaWorld.props);
    this.aulaWorld.setState(this.aula);this.aulaLayout.setState(this.aula);
    this.doorGuide=new DoorGuide(this.scene,this.camera);
    this.chalkWorld=buildChalkWorld(this.scene,id=>{if(this.canEnableControls())this.roomsUI.openChalkDoor(id);});
    this.world.interactables.push(...this.chalkWorld.interactables);
    this.chalkWorld.setState(this.chalk);
    this.openingWorld=buildEpisodeOpeningWorld(this.scene,this.world.colliders);
    this.printWorld.captureReference(this.renderer,this.scene);
    this.navigator = new GroundNavigator(this.world.colliders,.4);
    this.spatial = new SpatialAudio(this.audio, this.world.colliders);

    this.horrorWorld = buildHorrorWorld(this.scene, this.camera, this.world.colliders);
    this.uvForensicsWorld = createUvForensicsWorld();
    this.uvForensicsWorld.group.visible = false;
    this.scene.add(this.uvForensicsWorld.group);
    this.controls.setWorldData(this.world.colliders, this.world.interactables, this.world.roomBounds);
    this.controls.resetPose(this.world.spawnPoint, this.world.spawnRotationY);
    this.state.playerPos = this.controls.getPlayerPos();
    this.applyGraphicsQuality(this.config.graphicsQuality || 'medium', false);
    this.tiktokLive = new TikTokLiveBridge({ onAction: (ev) => this.handleTikTokLiveEvent(ev) });
    void monetization.init();

    // Initialize UI with full v6.0 callbacks
    const uiCallbacks: UICallbacks & Record<string, unknown> = {
      onPinReading:(text,sender)=>{
        const found=this.messages.slice().reverse().find(m=>m.text===text&&(sender===undefined||m.source==='WA · '+sender));
        if(!found)return false;this.setPin(found);this.requestCheckpoint();return true;
      },
      onReadMessage: message => this.rememberMessage(message),
      isReadingInterrupted: () => this.nightwatch.threat.mode === 'chase' || this.state.sidakActive ||
        (this.episode.enabled && !this.hotel?.active && this.episodeDanger()),
      onStartGame: (config,entrance) => this.chooseNewRun(config,entrance),
      onRestartGame: () => this.restartToStartScreen(),
      onCompleteMinigame: (success: boolean) => this.handleCompleteMinigame(success),
      onTriggerInteract: () => { if (!this.sessionPaused && !this.uiOverlayOpen) this.controls.triggerCurrentInteractable(); },
      onToggleFlashlight: () => { if (!this.sessionPaused && !this.uiOverlayOpen && !this.nightwatch.hiddenAt && !this.episode.hiding) this.controls.toggleFlashlight(); },
      onToggleUvLight: () => { if (!this.sessionPaused && !this.uiOverlayOpen && !this.nightwatch.hiddenAt && !this.episode.hiding) this.controls.toggleUvLight(); },
      onQuickTurn180: () => { if (!this.sessionPaused && !this.uiOverlayOpen) this.controls.quickTurn180(); },
      onMobileMove: (dx: number, dy: number) => this.controls.setMobileMove(dx, dy),
      onMobileLook: (dx: number, dy: number) => this.controls.addLookDelta(dx, dy),
      onTakePhoto: () => this.handleTakePhoto(),
      onToggleSprint: (forceState?: boolean) => {
        if (this.sessionPaused || this.uiOverlayOpen || this.nightwatch.hiddenAt) return;
        if (typeof forceState === 'boolean') {
          this.controls.setMobileSprint(forceState);
        } else {
          const next = this.controls.toggleMobileSprint();
          this.ui.showToast(
            next ? '🏃 Mode Lari (Sprint): AKTIF' : '🚶 Mode Jalan Santai',
            1300
          );
        }
      },
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.state.isAudioMuted = muted;
        this.ui.showToast(
          muted ? '🔇 Audio Kantor: DIsenyapkan (Mute)' : '🔊 Audio Kantor: Aktif',
          1400
        );
        return muted;
      },
      onChangeSensitivity: (sens: number) => {
        this.config.lookSensitivity = sens;
        this.controls.setLookSensitivity(sens);
      },
      onChangeGraphicsQuality: (quality: GraphicsQuality) => {
        this.applyGraphicsQuality(quality, true);
      },
      onSwitchRadio: () => this.handleSwitchRadio(),
      onGetProfile: () => this.getProfileSnapshot(),
      onBuyPerk: (perkId: PerkId) => this.buyOrTogglePerk(perkId),
      onTogglePerk: (perkId: PerkId) => this.togglePerkActive(perkId),
      onClaimEmergencyLoan: () => this.claimEmergencyLoan(),
      onGetInitialConfig: () => ({ ...this.config }),
      onOpenJournal: () => this.handleOpenJournal(),
      onOverlayToggle: (open: boolean) => this.handleOverlayToggle(open),
    };

    this.ui = new GameUI(uiCallbacks as UICallbacks, ANOMALIES);
    this.crewUI = new CrewUI({
      onAccept: (id) => this.handleAcceptTeamRequest(id),
      onClaim: (id) => this.handleClaimTeamReward(id),
      onTaskComplete: (id) => this.handleCompleteTeamStation(id),
      onModalChange: (open) => this.handleCrewModalChange(open),
    });
    this.crisisUI = new CrisisUI({
      onResponse: (response) => this.handleCrisisResponse(response),
      onStationComplete: (id) => this.handleCompleteCrisisStation(id),
      onPractice: (id) => this.handleStartCrisisPractice(id),
      onModalChange: (open) => this.handleCrewModalChange(open),
    });
    this.investigationUI = new InvestigationUI({
      onVaultCode: (code) => this.handleCaseVaultCode(code),
      onDecision: (decision) => this.handleCaseDecision(decision),
      onModalChange: (open) => this.handleCrewModalChange(open),
    });
    localFloorMap.bindScaleControl(document);
    this.roomsUI = new RoomsUI({
      onChalkChange:state=>{this.rememberChange('',state,'Tanda kapur dan catatan pintu diperbarui.');this.chalk=state;this.chalkWorld.setState(state);this.requestCheckpoint();},
      onDestinationChange:()=>{this.journey.trackedCase=null;this.requestCheckpoint();},
      onModalChange: (open) => this.handleCrewModalChange(open),
    });
    this.nightwatchUI = new NightwatchUI({
      onStart: () => this.handleStartNightwatch(),
      onStartBlackout: () => this.handleStartNightwatch(true),
      onClaim: () => this.handleClaimNightwatch(),
      onClaimPower: () => this.handleClaimPower(),
      onModalChange: (open) => this.handleCrewModalChange(open),
      onLeaveHiding: () => this.leaveNightwatchHiding(),
    });
    this.securityUI = new SecurityUI({
      onOpenChange: (open) => this.handleSecurityOpenChange(open),
      onCamera: (id) => this.handleSecurityCamera(id),
      onBroadcast: () => this.handleSecurityBroadcast(),
      onOrder: (id, order) => this.handleSecurityOrder(id, order),
    });
    this.routingUI=new EpisodeRoutingUI({onOpen:open=>this.handleRoutingOpenChange(open),
      onPreset:preset=>this.handleRoutingPreset(preset),
      onCamera:id=>{if(this.canUseRouting('console')){this.routing.camera=id;this.requestCheckpoint();}},
      onBroadcast:()=>this.handleRoutingBroadcast(),onRecharge:()=>{if(this.canUseRouting('panel')){this.routing.calls=3;this.ui.showToast('Kapasitor speaker terisi. Tiga pengalih suara tersedia.',3000);this.requestCheckpoint();}}
    });
    this.powerUI = new PowerUI({
      onOpenChange: (open) => this.handlePowerOpenChange(open),
      onInput: (button) => this.handlePowerInput(button),
      onReplay: () => this.handlePowerReplay(),
    });
    this.roomActivitiesUI = new RoomActivitiesUI({
      onSubmit: (id, answer) => this.handleRoomActivitySubmit(id, answer),
      onModalChange: (open) => { if (!open) this.activeRoomActivity = null; this.handleCrewModalChange(open); },
    });
    this.stealthUI=new StealthUI({onCrouch:()=>{if(this.canEnableControls())this.controls.toggleCrouch();},onPeek:side=>{if(this.canEnableControls())this.controls.setPeek(side);}});
    this.hideUI=new HideSpotsUI(id=>this.handlePhysicalStealth(id));
    this.letterUI=new LetterPuzzleUI({onAction:action=>this.handleLetterAction(action),onModalChange:open=>this.handleCrewModalChange(open)});
    this.replayUI=new ReplayChallengesUI(this.replayStore,{onStart:config=>this.queueReplay(config),onExit:()=>this.restartToStartScreen()});
    this.episodeUI = new EpisodeUI({onMission:()=>this.openMissionAction(),pinned:()=>this.pinned,onMap:()=>this.roomsUI.showObjective(),
      onAction:action=>this.handleEpisodeMenuAction(action),
      getNearby:()=>this.controls.getNearbyInteractables(),onSelect:id=>this.controls.selectInteractable(id),
      onCaseDestination:id=>this.markCaseDestination(id),
      onGhostNotebook:()=>this.openGhostNotebook(),onMessages:()=>this.openConversationHistory(),onAlbum:()=>this.openAlbum(),onSlots:()=>this.openSaveSlots(),onModal:open=>this.handleCrewModalChange(open)});
    this.tutorial = new TutorialUI({ onChange: () => this.requestCheckpoint() });
    this.ghostGuide = new GhostGuideUI(() => {
      if(!this.canEnableControls())return false;
      const ghost=this.world.props.anomalyContainer.children.filter(child=>child.userData.isGhostEncounter).sort((a,b)=>a.position.distanceToSquared(this.camera.position)-b.position.distanceToSquared(this.camera.position)).find(child=>!this.episode.enabled||(!this.episode.photos.includes(child.name)&&child.position.distanceTo(this.camera.position)<12));
      if(!ghost)return false;
      const position=this.camera.position.clone();
      this.controls.resetPose(position,Math.atan2(position.x-ghost.position.x,position.z-ghost.position.z));
      this.controls.requestPointerLock();
      return true;
    });
    this.performanceSettings = new PerformanceSettingsUI({
      onAutomatic: (enabled) => { saveAdaptivePreference(enabled); this.renderer.setPixelRatio(this.adaptive.setAutomatic(enabled)); this.visuals.resize(); },
      onTutorial: () => this.tutorial.reopen(),
    });
    this.storyUI = new StoryUI({
      onRead: (source, text) => this.rememberMessage({source, text}),
      onChoice: (id, choice) => this.handleStoryChoice(id, choice),
      onAssist: (id) => this.handleStoryAssist(id),
      onCrewTask: (id) => this.handleStoryCrewTask(id),
      onModalChange: (open) => { if (!open) this.activeStoryCrew = null; this.handleCrewModalChange(open); },
    });
    this.journalUI = new JournalUI({ onMessages:()=>this.openConversationHistory(),onGhostNotebook:()=>this.openGhostNotebook(),canViewFair:()=>!!this.episode?.fair.history.length,onFairNotes:()=>this.fairUI.open('journal'),canViewKite:()=>!!this.episode?.kite.identified,onKiteSketch:()=>this.kiteUI.open('sketch'),onModalChange: (open) => this.handleCrewModalChange(open),
      onNavigate: (target) => this.handleJournalNavigate(target) });
    this.installUI = new InstallUI(() => this.state.phase === 'start',
      () => this.hasRunToSave() ? this.saveRunCheckpoint() : undefined,
      message => this.ui.showToast(message, 5000));
    this.comfortUI = new ComfortUI({ onChange: settings => this.applyComfort(settings) });
    this.applyComfort(this.comfortUI.getSettings());
    this.cinematicSettings = new CinematicSettingsUI(prefs => this.visuals.setPostFx(prefs));
    this.visuals.setPostFx(this.cinematicSettings.getPrefs());
    this.titleCard = new ChapterTitleCard();
    this.hudCalm = new HudCalm();
    if (playtestRequested()) this.playtest = new PlaytestRecorder(language);
    new EvidenceInspect(() => { this.audio.playPaper(); });
    this.audio.setCaptionListener(caption => this.comfortUI.showCaption(caption));
    this.fieldUI = new FieldPuzzlesUI({ onModalChange: open => this.handleCrewModalChange(open) });
    this.shiftShopUI = new ShiftShopUI();
    document.body.classList.add('has-unified-journal');
    this.focusUI = new FocusUI();
    this.slots.migrateLegacy();
    this.albumUI=new InvestigationAlbumUI(this.album,{
      onGhostNotebook:()=>this.openGhostNotebook(),onMessages:()=>this.openConversationHistory(),
      destinationFor: entry => this.evidenceDestination(entry),
      onMarkRoom: (room, text) => {
        this.roomsUI.update(getRoomAt(this.state.playerPos.x, this.state.playerPos.z), this.world.getRoomDoorStates?.() ?? [], this.controls.getPlayerPos(), true, this.power);
        this.roomsUI.showClueDestination(room, text, { localized: true });
      },
      canDeduce:()=>this.episode.enabled&&!this.sessionPaused, onDeductions:()=>{this.updateEpisodeUI(true);this.episodeUI.open();},onModalChange:open=>this.handleCrewModalChange(open),onToast:message=>this.ui.showToast(message,3500)});
    this.slotsUI=new SaveSlotsUI(this.slots,{
      onSelect:id=>this.activateSaveSlot(id),onRecover:(id,reviewed)=>this.activateSaveSlot(id,true,reviewed),onNew:(id,overwrite,reviewed)=>this.startInSlot(id,overwrite,reviewed),
      onModalChange:(open,close)=>{
        if (open) { if (this.sessionPaused) this.sessionUI.closePause(); }
        else if (this.state.phase === 'start') {
          if (!close?.preserveHome) this.showStartWithProfile();
        }
        else if (this.sessionPaused) this.sessionUI.showPause('Pilih Lanjutkan saat siap.', this.saveFeedback.isCurrentSaved());
        else if (this.state.phase === 'victory' && !close?.applying) this.restartToStartScreen();
      }
    });
    this.currentCheckpoint = this.loadRunCheckpoint();
    this.sessionUI = new SessionUI({
      onMission:()=>this.openMissionAction(),
      journey: () => this.buildJourneyJournal(),
      missions: () => this.episode.enabled ? this.currentStoryMissions() : undefined,
      onPause: () => this.pauseSession('Permainan dijeda.'),
      onResume: () => this.resumeSession(),
      onSaveMenu: () => this.saveSessionAndMenu(),
      pin:()=>this.pinned, setPin:message=>{this.setPin(message);this.saveRunCheckpoint();},
      messages: () => this.messages.map(message => message.evidenceId && !this.album.hasClue(message.evidenceId, this.runId)
        ? {...message, evidenceId: undefined} : message),
      openEvidence: id => this.albumUI.open(this.runId, id),
      onSlots: () => this.openSaveSlots(),
      onAlbum: () => this.openAlbum(),
      onContinue: () => this.continueCheckpoint(),
      onDiscard: expected => {
        const saved=this.slots.read();
        if(!saved||saved.runId!==expected.runId||saved.savedAt!==expected.savedAt){
          this.currentCheckpoint=this.loadRunCheckpoint();this.showStartWithProfile();
          this.ui.showToast('Isi slot sudah berubah. Periksa kembali simpanan yang tampil.',4000);return;
        }
        if(!this.slots.clear()){this.ui.showToast('Simpanan belum dapat dihapus dari perangkat ini.',4000);return;}
        this.currentCheckpoint=null;this.showStartWithProfile();
        document.getElementById('lt-btn-start')?.focus({preventScroll:true});
      },
      onEndDemo: IS_DEMO ? () => { this.sessionUI.closePause(); this.triggerGameOver('Demo dihentikan pemain.', 'quit'); } : undefined,
    });
    this.installCheckpointActionGuards();
    this.showStartWithProfile();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.pendingPauseReason && !this.isTransitioningFloor) {
          this.pauseSession(this.pendingPauseReason);
        } else {
          this.pauseSession('Permainan dijeda karena tab tidak aktif.');
        }
        this.syncSessionClocksPaused();
        if (this.sessionPaused || this.isTransitioningFloor) {
          this.audio.setSessionPaused(true);
          this.spatial?.setPaused(true);
        }
      } else {
        this.syncSessionClocksPaused();
        if (!this.sessionPaused && ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase)) {
          this.audio.setSessionPaused(false);
          this.spatial?.setPaused(this.isTransitioningFloor);
        }
        if (this.pendingPauseReason && !this.isTransitioningFloor) {
          this.pauseSession(this.pendingPauseReason);
        }
      }
    });
    window.addEventListener('blur', () => this.pauseSession('Permainan dijeda karena jendela tidak aktif.'));
    window.addEventListener('pagehide', () => this.saveRunCheckpoint());

    window.addEventListener('resize', () => this.onWindowResize());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.onWindowResize(), 120);
    });
    this.hudLayout=new HudLayout({onBag:()=>this.episodeUI.open(),onMap:()=>this.roomsUI.showObjective()});
    // Retain the recovery extension while the context is healthy: getExtension returns
    // null during a loss, so a first lookup from the retry button cannot restore it.
    this.renderer.extensions.get('WEBGL_lose_context');
    this.canvas.addEventListener('webglcontextrestored',()=>this.renderer.extensions.get('WEBGL_lose_context'));
    this.graphicsRecovery=new GraphicsRecovery(this.canvas,{onLost:()=>{this.pauseSession('Permainan dijeda karena tampilan grafis terputus.');this.controls.enabled=false;return this.saveRunCheckpoint();},onRetry:()=>this.renderer.forceContextRestore(),onReload:()=>location.reload(),onAreaMode:enabled=>this.hotelWorld?.setAreaMode(enabled),onDismiss:()=>this.syncSessionClocksPaused()});
    this.graphicsRecovery.attachSettings();
    this.animate();
  }

  /** Every physical/UI action commits after its complete synchronous mutation. */
  private installCheckpointActionGuards(): void {
    const actions = this as unknown as Record<string, (...args: any[]) => any>;
    for (const name of Object.getOwnPropertyNames(LemburTerakhirGame.prototype)) {
      if (!name.startsWith('handle') || typeof actions[name] !== 'function') continue;
      const action = actions[name].bind(this);
      actions[name] = (...args: any[]) => {
        if (this.sessionPaused) return;
        const result = action(...args);
        this.requestCheckpoint();
        return result;
      };
    }
  }

  private loadRunCheckpoint(): RunCheckpoint | null {
    try {
      const checkpoint = this.slots.read(undefined,{profileStamp:checkpointProfileStamp(this.profile),anomalyIds:ANOMALIES.map(a=>a.id)});
      if (!checkpoint || checkpoint.profileStamp !== checkpointProfileStamp(this.profile)) return null;
      return checkpoint;
    } catch { return null; }
  }

  private clearRunCheckpoint(): void {
    this.currentCheckpoint = null;
    try { this.slots.clear(); } catch { /* storage can be unavailable */ }
  }

  private requestCheckpoint(): void {
    if (this.restoringCheckpoint) return;
    this.checkpointPending = true;
    queueMicrotask(() => {
      if (this.checkpointPending && !this.restoringCheckpoint) this.saveRunCheckpoint();
    });
  }

  /** Root-owned feature modules can extend this pair without changing the codec. */
  private rememberChange(before:string,value:unknown,title:string):void {
    if(before===JSON.stringify(value))return;
    const chapter=this.hotel?.active?'hotel':this.baggage?.active?'baggage':this.terminal?.active?'terminal':this.bus?.active?'bus':this.state.phase==='finale'?'finale':this.episode.enabled?'episode':'classic';
    this.lastEvent24={chapter,title:title.slice(0,230)};
  }
  private captureCheckpointExtras(): Record<string, unknown> {
    return {
      journey: {...this.journey},
      pinned: this.pinned,
      messages: this.messages.map(message => ({...message})),
      localMap: localFloorMap.capture(), entryDoor:localFloorMap.captureEntry(),
      hotel: this.hotel ? structuredClone(this.hotel) : null,
      hotelPhotoQuotaOwner: this.hotelPhotoQuotaOwner,
      baggage:this.baggage?structuredClone(this.baggage):null,
      aula:structuredClone(this.aula),
      letter:structuredClone(this.letter),
      telephone:structuredClone(this.telephone),
      chalk:structuredClone(this.chalk),
      lastEvent24:this.lastEvent24?{...this.lastEvent24}:null,
      opening:structuredClone(this.opening),
      personalRoom:this.roomsUI.getDestination(),
      printworks:structuredClone(this.printworks),
      episode: structuredClone(this.episode),
      outdoor:structuredClone(this.outdoor),
      routing:structuredClone(this.routing),
      physicalStealth:structuredClone(this.physicalStealth),
      mimic:structuredClone(this.mimic),
      bus:this.bus?structuredClone(this.bus):null,
      terminal:this.terminal?structuredClone(this.terminal):null,
      replay:this.replayRun?structuredClone(this.replayRun):null,
      episodeHorror:this.episodeHorror.capture(),
      stealth:this.controls.captureStealth(),
      ghostBrains: captureGhosts(this.world.props.anomalyContainer),
      episodeHiddenFlashlight: this.episodeHiddenFlashlight,
      episodeCaughtAt: this.episodeCaughtAt,
      roomActivities: serializeRoomActivities(this.roomActivities),
      tutorial: this.tutorial?.getState(),
      story: serializeStoryState(this.story),
      horror: this.horror.captureState(),
      finale: this.finale?.capture() ?? null,
      fieldPuzzles: serializeFieldPuzzles(this.fieldPuzzles),
      crewRoutines: this.world.captureCrewRoutines?.(),
      uvPlaqueDingedOnFloor: this.uvPlaqueDingedOnFloor,
      freeWaterUsedOnFloor: this.freeWaterUsedOnFloor,
      westActionsUsedOnFloor: [...this.westActionsUsedOnFloor],
      campusPatrol: [...this.campusPatrol],
    };
  }
  private restoreCheckpointExtras(extras: Record<string, unknown>): void {
    this.journey = readJourney(extras.journey);
    this.setPin(restoreMessages([extras.pinned])[0]??null);
    this.messages = Array.isArray(extras.messages) ? restoreMessages(extras.messages) :
      this.album.recentClues(this.runId).slice(-MESSAGE_LIMIT).map(e => ({source:e.title, text:e.note, evidenceId:e.id}));
    localFloorMap.restore(extras.localMap,extras.entryDoor);
    const event=extras.lastEvent24 as {chapter?:string;title?:string}|null;
    this.lastEvent24=event&&['episode','bus','terminal','baggage','hotel','classic','finale'].includes(String(event.chapter))&&typeof event.title==='string'?{chapter:event.chapter as NonNullable<typeof this.lastEvent24>['chapter'],title:event.title.slice(0,230)}:null;
    this.episode = normalizeEpisode(extras.episode,!extras.replay) ?? createEpisode();
    this.opening=normalizeEpisodeOpening(extras.opening,this.episode.register);
    this.aula=normalizeAulaCase(extras.aula);this.aulaWorld.setState(this.aula);this.aulaLayout.setState(this.aula);
    this.letter=normalizeLetterPuzzle(extras.letter);
    this.telephone=normalizeTelephoneCase(extras.telephone);this.telephoneWorld.setState(this.telephone);
    this.chalk=normalizeChalkMarks(extras.chalk);this.chalkWorld.setState(this.chalk);this.roomsUI.setChalkState(this.chalk);
    this.roomsUI.restoreDestination(extras.personalRoom);
    this.printworks=normalizePrintworksState(extras.printworks);this.printWorld.setState(this.printworks);
    this.outdoor=normalizeOutdoor(extras.outdoor);
    this.routing=normalizeEpisodeRouting(extras.routing);
    this.physicalStealth=normalizeEpisodeStealth(extras.physicalStealth);this.physicalWorld.setState(this.physicalStealth);this.physicalWorld.update(0);
    this.mimic=normalizeMimic(extras.mimic);this.mimicWorld.setState(this.mimic);this.mimicWorld.update(0);
    this.hotel = normalizeHotelCase(extras.hotel);
    this.hotelPhotoQuotaOwner = typeof extras.hotelPhotoQuotaOwner === 'string' && extras.hotelPhotoQuotaOwner.length <= 160 ? extras.hotelPhotoQuotaOwner : null;
    if (this.hotel) this.hotelWorld?.setState(this.hotel);
    this.baggage=normalizeBaggageCase(extras.baggage);if(this.baggage)this.baggageWorld?.setState(this.baggage);
    this.terminal=normalizeTerminalState(extras.terminal);
    this.bus=normalizeBusState(extras.bus);this.replayRun=normalizeReplayRun(extras.replay);if(this.replayRun)this.opening=createEpisodeOpening(true);
    this.state.capturedPhotos=this.album.photosForRun(this.runId);
    if(!this.episodeHorror.restore(extras.episodeHorror))this.episodeHorror.reset(this.episode.seed,this.episode.elapsed);
    this.controls.restoreStealth(extras.stealth);
    if(this.episode.enabled)this.state.anomalyPhotosCaptured=this.episode.photos.length;
    this.episodeHiddenFlashlight = ['normal','uv','off'].includes(String(extras.episodeHiddenFlashlight)) ? extras.episodeHiddenFlashlight as FlashlightMode : 'normal';
    this.episodeCaughtAt = typeof extras.episodeCaughtAt === 'number' ? extras.episodeCaughtAt : -100;
    this.syncEpisodeWorld();
    restoreGhosts(this.world.props.anomalyContainer, extras.ghostBrains, this.world.colliders);
    if(this.episode.hiding)this.controls.setFlashlightMode('off',true);
    const hidePose=this.physicalWorld.getHidePose();if(hidePose){this.episode.hiding=this.physicalStealth.activeSpot;this.applyPhysicalPose(hidePose);this.controls.enabled=false;}
    this.syncRoutineContext();
    if(extras.crewRoutines)this.world.restoreCrewRoutines?.(extras.crewRoutines);
    this.fieldPuzzles = normalizeFieldPuzzles(extras.fieldPuzzles);
    this.fieldWorld.update(0,this.simulationElapsed,this.fieldPuzzles);
    this.roomActivities = normalizeRoomActivities(extras.roomActivities);
    beginRoomActivitiesFloor(this.roomActivities, this.state.floor, this.state.challengeSeed);
    this.story = normalizeStoryState(extras.story);
    beginStoryFloor(this.story, { floor: this.state.floor, mode: this.state.gameMode });
    // Existing v14 completions grant their story notes without replaying rewards.
    for (const [floorKey, record] of Object.entries(this.roomActivities.records)) for (const id of Object.keys(record.completed)) {
      recordStoryActivity(this.story, id as RoomActivityId, record.completed[id as RoomActivityId]?.choiceId, Number(floorKey));
    }
    if (extras.horror) this.horror.restoreState(extras.horror);
    this.tutorial.beginShift(this.state.floor);
    if (extras.tutorial) this.tutorial.restore(extras.tutorial);
    this.uvPlaqueDingedOnFloor = Boolean(extras.uvPlaqueDingedOnFloor);
    this.freeWaterUsedOnFloor = Boolean(extras.freeWaterUsedOnFloor);
    this.westActionsUsedOnFloor = Array.isArray(extras.westActionsUsedOnFloor)
      ? Array.from(new Set(extras.westActionsUsedOnFloor.filter((item): item is string => typeof item === 'string')))
      : [];
    this.campusPatrol = normalizeCampusPatrol(extras.campusPatrol);
    this.world.setCampusPatrol?.(this.campusPatrol);
    this.state.dispenserUsedOnFloor = this.state.dispenserUsedOnFloor ?? this.freeWaterUsedOnFloor;
    this.state.team.taskSeed ??= hashSeedString(this.state.challengeSeed);
  }

  private autosaveCheckpoint(): void {
    if (!this.checkpointPending && this.checkpointElapsed < 8) return;
    if (performance.now() < this.nextAutosaveAttempt) return;
    if (!this.saveRunCheckpoint()) this.nextAutosaveAttempt = performance.now() + 3000;
  }

  private hasRunToSave(): boolean {
    return !!this.runId && (this.isActiveGameplayPhase()
      || (this.state.phase === 'victory' && !!pendingStop(this.journey, this.bus, this.terminal)));
  }

  private saveRunCheckpoint(): boolean {
    if (!this.hasRunToSave() || this.restoringCheckpoint || this.isTransitioningFloor) return false;
    const { activeAnomaly, missedAnomalies, capturedPhotos: _photos, newlyUnlockedAchievements, ...game } = this.state;
    const savedGame: CheckpointGame = {
      ...game, floor: this.isFinalBossActive || this.state.phase === 'finale' || this.state.phase === 'victory' ? this.state.team.floor : game.floor,
      phase: 'playing', isTransitioning: false, isSprinting: false,
      playerPos: this.controls.getPlayerPos(), activeAnomalyId: activeAnomaly?.id ?? null,
      missedAnomalyIds: missedAnomalies.map((anomaly) => anomaly.id),
      newAchievementIds: newlyUnlockedAchievements.map((achievement) => achievement.id),
    };
    // UI-only attempts reopen from their first step. Completed stations, repairs
    // and the persisted wrong-answer cooldown are untouched.
    const power = { ...this.power, activePuzzle: null };
    const checkpoint: RunCheckpoint = {
      version: CHECKPOINT_VERSION, runId: this.runId, savedAt: Date.now(),
      profileStamp: checkpointProfileStamp(this.profile), config: { ...this.config }, game: savedGame,
      nightwatch: this.nightwatch, power, security: this.security,
      doors: this.world.getRoomDoorStates?.() || [], actors: this.nightwatchWorld.captureState(),
      telemetry: {
        elapsed: this.runElapsedSec, simulationElapsed: this.simulationElapsed,
        runUsedAnomalyIds: [...this.runUsedAnomalyIds], masDikaTalkFloors: [...this.masDikaTalkFloors],
        minSanity: this.minSanityInRun, penalties: this.penaltiesInRun, bossPassedCount: this.bossPassedCount,
        photoBonusClaimed: this.photoBonusClaimedOnFloor, floorSeedNonce: this.floorSeedNonce,
        blackoutDelay: this.blackoutDelayTimer, blackoutRemaining: this.blackoutActiveRemaining,
        heartbeatTimer: this.heartbeatTimer, sidakDelay: this.sidakDelayTimer,
        sidakGrace: this.sidakGraceSec, sidakPenaltyApplied: this.sidakPenaltyAppliedOnFloor,
        emfBeepTimer: this.emfBeepTimer, phoneRingTimer: this.phoneRingTimer,
        nightwatchAudioSec: this.nightwatchAudioSec, hiddenFlashlight: this.nightwatchFlashlight,
        bossRestart: this.isFinalBossActive,
      }, extras: this.captureCheckpointExtras(),
    };
    try {
      if (!this.slots.write(checkpoint)) { this.saveFeedback.rejected(); return false; }
      this.currentCheckpoint = this.slots.read(undefined,{profileStamp:checkpointProfileStamp(this.profile),anomalyIds:ANOMALIES.map(a=>a.id)});
      this.checkpointElapsed = 0; this.checkpointPending = false;
      if (!this.currentCheckpoint) { this.saveFeedback.rejected(); return false; }
      this.saveFeedback.saved(this.currentCheckpoint);
      this.nextAutosaveAttempt = 0;
      return true;
    } catch { this.saveFeedback.rejected(); return false; }
  }

  private syncSessionClocksPaused(): void {
    const inActivePhase = ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase);
    const paused =
      this.loadingChapter ||
      !!this.graphicsRecovery?.isBlocking() ||
      this.sessionPaused ||
      (this.uiOverlayOpen && inActivePhase) ||
      (document.hidden && this.isTransitioningFloor);
    this.sessionClock.setPaused(paused);
    this.ui.setSessionPaused(paused);
  }

  private canEnableControls(requiredPhase?: GameState['phase']): boolean {
    const phaseOk = requiredPhase
      ? this.state.phase === requiredPhase
      : ['playing', 'finale'].includes(this.state.phase);
    return (
      !this.loadingChapter &&
      !this.graphicsRecovery?.isBlocking() &&
      !this.sessionPaused &&
      !this.uiOverlayOpen &&
      !document.hidden &&
      phaseOk &&
      !this.isTransitioningFloor &&
      !this.nightwatch.hiddenAt &&
      !this.episode.hiding &&
      !this.securityUI.isOpen() &&
      !this.routingUI?.isOpen() &&
      !this.powerUI.isOpen()
    );
  }

  private isActiveGameplayPhase(): boolean {
    return ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase);
  }

  private handleOverlayToggle(open: boolean): void {
    this.uiOverlayOpen = open;
    this.syncSessionClocksPaused();
    if (!this.isActiveGameplayPhase()) {
      this.controls.enabled = false;
      return;
    }
    this.syncRoutineContext();
    if (open) {
      this.controls.enabled = false;
      this.controls.clearInput();
      this.controls.unlockPointer();
    } else {
      this.controls.clearInput();
      this.controls.enabled = this.canEnableControls();
      if (this.controls.enabled) {
        this.controls.requestPointerLock();
      }
    }
  }

  private clearFloorTransitionTimeouts(): void {
    if (this.floorTransitionTimeout !== null) {
      this.sessionClock.clearTimeout(this.floorTransitionTimeout);
      this.floorTransitionTimeout = null;
    }
    if (this.elevatorRumbleTimeout !== null) {
      this.sessionClock.clearTimeout(this.elevatorRumbleTimeout);
      this.elevatorRumbleTimeout = null;
    }
  }

  private disposeAnomalyContainerChildren(): void {
    const container = this.world.props['anomalyContainer'];
    if (!container || container.children.length === 0) return;

    const sharedGeometries = new Set<THREE.BufferGeometry>();
    const sharedMaterials = new Set<THREE.Material>();
    const sharedTextures = new Set<THREE.Texture>();
    const textureMapKeys = [
      'map',
      'emissiveMap',
      'alphaMap',
      'bumpMap',
      'normalMap',
      'roughnessMap',
      'metalnessMap',
      'aoMap',
      'lightMap',
      'specularMap',
      'envMap',
      'gradientMap',
    ] as const;

    for (const tex of Object.values(this.world.textures)) {
      if (tex && typeof tex === 'object' && 'isTexture' in tex) {
        sharedTextures.add(tex);
      }
    }

    const collectShared = (obj: THREE.Object3D): void => {
      if (obj === container) return;
      const renderable = obj as unknown as {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material | THREE.Material[];
      };
      if (renderable.geometry && typeof renderable.geometry.dispose === 'function') {
        sharedGeometries.add(renderable.geometry);
      }
      if (renderable.material) {
        const mats = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];
        for (const m of mats) {
          if (!m) continue;
          sharedMaterials.add(m);
          const rec = m as unknown as Record<string, unknown>;
          for (const key of textureMapKeys) {
            const val = rec[key];
            if (val && typeof val === 'object' && 'isTexture' in val) {
              sharedTextures.add(val as THREE.Texture);
            }
          }
        }
      }
      for (const child of obj.children) {
        collectShared(child);
      }
    };
    collectShared(this.scene);

    const disposed = new Set<object>();
    while (container.children.length > 0) {
      const child = container.children[0];
      container.remove(child);
      child.traverse((obj) => {
        const renderable = obj as unknown as {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        if (
          renderable.geometry &&
          typeof renderable.geometry.dispose === 'function' &&
          !sharedGeometries.has(renderable.geometry) &&
          !disposed.has(renderable.geometry)
        ) {
          disposed.add(renderable.geometry);
          renderable.geometry.dispose();
        }
        if (renderable.material) {
          const mats = Array.isArray(renderable.material)
            ? renderable.material
            : [renderable.material];
          for (const m of mats) {
            if (!m || sharedMaterials.has(m)) continue;
            const rec = m as unknown as Record<string, unknown>;
            for (const key of textureMapKeys) {
              const val = rec[key];
              if (
                val &&
                typeof val === 'object' &&
                'isTexture' in val &&
                typeof (val as THREE.Texture).dispose === 'function' &&
                !sharedTextures.has(val as THREE.Texture) &&
                !disposed.has(val as object)
              ) {
                disposed.add(val as object);
                (val as THREE.Texture).dispose();
              }
            }
            if (typeof m.dispose === 'function' && !disposed.has(m)) {
              disposed.add(m);
              m.dispose();
            }
          }
        }
      });
    }
    container.position.set(0, 0, 0);
    container.rotation.set(0, 0, 0);
    container.scale.set(1, 1, 1);
    container.visible = true;
  }

  private pauseSession(reason: string): void {
    this.ghostNotebook.close();
    this.potteryUI?.close();this.potteryMotion.last=null;
    this.signUI?.close();
    this.libraryUI?.close();
    this.libraryMotion=newLibraryMotion();
    this.iceUI?.close();
    this.fairUI?.close();
    this.kiteUI?.close();
    this.auctionUI?.close();
    this.batikUI?.close();
    this.planetUI?.close();
    this.flatsUI?.close();
    this.rallyUI?.close();
    this.daycareUI?.close();
    this.exhibitUI?.close();
    if (this.sessionPaused || !['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase)) return;
    if (this.isTransitioningFloor) {
      this.pendingPauseReason ??= reason;
      this.syncSessionClocksPaused();
      return;
    }
    this.pendingPauseReason = null;
    this.shiftShopUI?.close();
    this.powerUI.close(); this.securityUI.close();this.routingUI.close();this.busUI?.closeNotes();this.terminalUI?.closeNotes();this.letterUI.close();this.telephoneWorld.close();this.aulaWorld.close();this.baggageWorld?.close();this.hotelWorld?.close();
    const saved = this.saveRunCheckpoint();
    this.sessionPaused = true;
    this.syncRoutineContext();
    this.controls.clearInput(); this.controls.enabled = false; this.controls.unlockPointer();
    this.syncSessionClocksPaused(); this.audio.setSessionPaused(true); this.spatial?.setPaused(true);
    this.sessionUI.showPause(reason, saved,saved?this.currentCheckpoint:undefined,this.resumeEvidence(this.currentCheckpoint));

  }

  private resumeSession(): void {
    if (!this.sessionPaused || document.hidden) return;
    this.sessionPaused = false;
    this.sessionUI.closePause(); this.syncSessionClocksPaused(); this.audio.setSessionPaused(false);
    const resumePos=this.controls.getPlayerPos();
    if(this.episode.enabled&&this.episode.kite.step===10&&this.episode.kite.dips===1&&inKite(getRoomAt(resumePos.x,resumePos.z)))this.ui.showToast(kiteLine('oneDip'),5000);
    if(this.episode.enabled&&inExhibit(getRoomAt(resumePos.x,resumePos.z))&&this.episode.exhibit.step<12)
      this.ui.showToast(exhibitObjective(this.episode.exhibit).title,4000);
    if(this.hotel?.active&&this.hotel.focus==='screen'&&this.focusUI.compactTouch)this.focusUI.repeatObjective();
    if(this.hotel?.active&&this.hotel.patrol.entered&&(this.hotel.focus==='patrol'||this.hotel.focus==='auto'&&!this.hotel.patrol.reported))this.ui.showToast(patrolClockHint(this.hotel.patrol),3400);
    this.syncRoutineContext();
    this.controls.clearInput();
    this.controls.enabled = this.canEnableControls();
    if (this.controls.enabled) this.controls.requestPointerLock();
  }

  private saveSessionAndMenu(): void {
    if (!this.sessionPaused || !this.saveRunCheckpoint()) {
      const status = document.getElementById('lt-session-save-status');
      if (status) status.textContent = 'Checkpoint gagal disimpan. Kosongkan ruang penyimpanan atau lanjutkan shift di halaman ini.';
      return;
    }
    this.sessionPaused = false; this.uiOverlayOpen = false;
    this.sessionUI.closePause(); this.syncSessionClocksPaused();
    this.audio.setSessionPaused(false);
    this.restartToStartScreen();
  }

  private async continueCheckpoint(): Promise<void> {
    if (this.state.phase !== 'start') return;
    this.pendingReplay=null;this.pendingBus=null;this.pendingTerminal=null;this.pendingBaggage=null;this.pendingHotel=null;
    this.profile = this.loadPlayerProfile();
    const checkpoint = this.loadRunCheckpoint();
    if (!checkpoint) {
      this.currentCheckpoint = null; this.sessionUI.showHome(null);
      this.ui.showToast('Checkpoint tidak cocok atau tidak dapat dibaca. Saldo profil tetap aman; mulai shift baru.', 4200);
      return;
    }
    const extras = checkpoint.extras;
    const stop = pendingStop(readJourney(extras.journey), normalizeBusState(extras.bus), normalizeTerminalState(extras.terminal));
    const chapter = stop ? (stop === 'platform' ? 'terminal' : stop) : normalizeHotelCase(extras.hotel)?.active ? 'hotel'
      : normalizeBaggageCase(extras.baggage)?.active ? 'baggage'
      : normalizeTerminalState(extras.terminal)?.active ? 'terminal'
      : normalizeBusState(extras.bus)?.active ? 'bus' : null;
    if (chapter && !await this.loadChapterWorld(chapter)) return;
    const savedPosition=checkpoint.game.playerPos;
    if(!chapter&&!extras.finale&&checkpoint.config.episodeMode&&!await this.loadSideChapters(sideChapterNear(getRoomAt(savedPosition.x,savedPosition.z),savedPosition)))return;
    this.saveFeedback.restore(checkpoint);
    this.restoringCheckpoint = true;
    try {
      const t = checkpoint.telemetry;
      const savedFinale = normalizeFinale(checkpoint.extras.finale);
      const savedBus=normalizeBusState(checkpoint.extras.bus);
      const savedHotel = normalizeHotelCase(checkpoint.extras.hotel);
      const savedBaggage=normalizeBaggageCase(checkpoint.extras.baggage);
      const savedTerminal=normalizeTerminalState(checkpoint.extras.terminal);
      const skipOfficeSetup = Boolean(chapter || t.bossRestart || savedFinale);
      this.config = { ...checkpoint.config };
      this.controls.restoreStealth(checkpoint.extras.stealth);
      this.episode = normalizeEpisode(checkpoint.extras.episode,!checkpoint.extras.replay) ?? createEpisode();
      this.world.setEpisodeState?.(this.episode);
      this.runId = checkpoint.runId;
      this.uiOverlayOpen = false;
      this.sessionPaused = false;
      this.pendingPauseReason = null;
      this.state = this.createInitialState(checkpoint.game.discoveredAnomalyIds, checkpoint.game.gameMode, checkpoint.game.challengeSeed);
      this.state.phase = 'playing';
      this.state.totalFloorsVisited = Math.max(0, checkpoint.game.totalFloorsVisited - 1);
      this.runUsedAnomalyIds = new Set(checkpoint.telemetry.runUsedAnomalyIds);
      this.world.updateConfigTexts(this.config);
      if (!skipOfficeSetup) {
        this.setupFloor(checkpoint.game.floor, false, checkpoint.game.activeAnomalyId);
      } else {
        this.cleanupCurrentAnomaly();
        this.resetUvForensicsWorld(false);
        this.world.resetOfficeWorld();
      }
      const { activeAnomalyId, missedAnomalyIds, newAchievementIds, ...game } = checkpoint.game;
      this.state = { ...this.state, ...game,
        activeAnomaly: skipOfficeSetup ? null : (ANOMALIES.find((anomaly) => anomaly.id === activeAnomalyId) ?? null),
        missedAnomalies: missedAnomalyIds.flatMap((id) => ANOMALIES.filter((anomaly) => anomaly.id === id)),
        newlyUnlockedAchievements: newAchievementIds.flatMap((id) => ACHIEVEMENTS_LIST.filter((achievement) => achievement.id === id)),
        capturedPhotos: [], phase: 'playing', isTransitioning: false,
      };
      this.nightwatch = checkpoint.nightwatch; this.power = checkpoint.power; this.security = checkpoint.security;
      this.nightwatchWorld.setVariant(this.nightwatch.variant);
      this.runElapsedSec = t.elapsed; this.simulationElapsed = t.simulationElapsed;
      this.masDikaTalkFloors = new Set(t.masDikaTalkFloors); this.minSanityInRun = t.minSanity;
      this.penaltiesInRun = t.penalties; this.bossPassedCount = t.bossPassedCount;
      this.photoBonusClaimedOnFloor = t.photoBonusClaimed; this.floorSeedNonce = t.floorSeedNonce;
      this.blackoutDelayTimer = t.blackoutDelay; this.heartbeatTimer = t.heartbeatTimer;
      this.sidakDelayTimer = t.sidakDelay; this.sidakGraceSec = t.sidakGrace;
      this.sidakPenaltyAppliedOnFloor = t.sidakPenaltyApplied; this.emfBeepTimer = t.emfBeepTimer;
      this.phoneRingTimer = t.phoneRingTimer; this.nightwatchAudioSec = t.nightwatchAudioSec;
      this.nightwatchFlashlight = t.hiddenFlashlight;
      this.world.restoreRoomDoorStates?.(checkpoint.doors);
      this.syncCrewState(); this.syncCrisisState(); this.syncInvestigationState();
      if (!skipOfficeSetup) {
        this.world.setPlayerLaptopDone?.(this.state.taskCompleted);
        this.world.setPhoneRinging?.(this.state.phoneRinging);
        this.updateSidakVisuals(this.state.sidakActive);
        if (t.blackoutRemaining > 0) { this.triggerBlackout(); this.blackoutActiveRemaining = t.blackoutRemaining; }
        if (!this.nightwatchWorld.restoreState(checkpoint.actors, this.nightwatch)) {
          throw new Error('Actor checkpoint is not safe for the current office');
        }
        const player = checkpoint.game.playerPos;
        this.controls.restoreStealth(checkpoint.extras.stealth);
        this.physicalStealth=normalizeEpisodeStealth(checkpoint.extras.physicalStealth);
        this.physicalWorld.setState(this.physicalStealth);this.physicalWorld.update(0);
        this.printworks=normalizePrintworksState(checkpoint.extras.printworks);this.printWorld.setState(this.printworks);
        this.cinemaWorld.syncGate(this.episode.cinema);
        this.uniformWorld.update(this.episode.enabled,this.episode.uniformStep,this.episode.elapsed,player,this.controls.isCrouching(),this.state.flashlightMode!=='off',true);
        this.planetWorld?.syncBarriers(this.episode.planet);
        this.rallyWorld?.syncBarriers(this.episode.rally);
        const playerBlocked = this.world.colliders.some((box) => !box.isEmpty()&&!(this.controls.isCrouching()&&box.min.y>=1.08)
          && player.x + .38 > box.min.x && player.x - .38 < box.max.x
          && player.z + .38 > box.min.z && player.z - .38 < box.max.z);
        const savedInPlanet=inPlanet(getRoomAt(player.x,player.z))&&this.episode.planet.entered;
        if (!playerBlocked&&(!savedInPlanet||isWalkableFootprint(player.x,player.z,.38))) this.controls.resetPose(new THREE.Vector3(player.x, 1.65, player.z), player.yaw);
        else if(savedInPlanet){
          const [x,z]=safeLanding(this.episode.planet);this.controls.resetPose(new THREE.Vector3(x,1.65,z),0);
        }else this.controls.resetPose(this.world.spawnPoint, this.world.spawnRotationY);
      }
      this.controls.setFlashlightMode(this.state.flashlightMode, true);
      this.audio.setMuted(Boolean(this.state.isAudioMuted ?? this.config.audioMuted));
      const radio = this.audio.setRadioStation(this.state.radioStationIndex, false);
      this.world.updateRadioDisplay?.(radio.index, radio.name);
      this.controls.setLookSensitivity(this.config.lookSensitivity ?? 1);
      this.applyGraphicsQuality(this.config.graphicsQuality ?? 'medium', false);
      // Current profile finances are authoritative; loading never credits rewards.
      const runPerks = [...this.state.activePerks]; this.syncProfileToState(); this.state.activePerks = runPerks;
      this.restoreCheckpointExtras(checkpoint.extras);
      this.syncCameraModeReady();
      this.syncVisualMood(this.simulationElapsed);
      this.ui.showHUD(this.state, this.config);
    this.syncJournal();
      this.syncNightwatchUI();
      this.audio.startAmbientHum();
      this.audio.setAmbientTension(!skipOfficeSetup && (Boolean(this.state.activeAnomaly) || (this.power.tripped && isPowerChallengeUnresolved(this.power))));
      if (stop) this.enterJourneyStop(stop);
      else if (savedHotel?.active) { this.beginHotel(savedHotel, checkpoint.game.playerPos, !!(checkpoint.extras.stealth as {crouching?:boolean}|undefined)?.crouching); this.controls.restoreStealth(checkpoint.extras.stealth); }
      else if(savedBaggage?.active){this.beginBaggage(savedBaggage,checkpoint.game.playerPos);this.controls.restoreStealth(checkpoint.extras.stealth);}
      else if(savedTerminal?.active){this.beginTerminal(savedTerminal,checkpoint.game.playerPos);this.controls.restoreStealth(checkpoint.extras.stealth);}
      else if(savedBus?.active){this.beginBus(savedBus,checkpoint.game.playerPos);this.controls.restoreStealth(checkpoint.extras.stealth);}
      else if (t.bossRestart) {
        this.controls.setWorldData(this.world.colliders, this.world.interactables, this.world.roomBounds);
        this.triggerFinalBossAudit();
      } else if (savedFinale) {
        this.beginFinale(savedFinale.reason, savedFinale);
        const player = checkpoint.game.playerPos;
        const b = this.finale.bounds;
        const inFinaleBounds =
          player.x >= b.minX + 0.35 && player.x <= b.maxX - 0.35 &&
          player.z >= b.minZ + 0.35 && player.z <= b.maxZ - 0.35;
        const playerBlockedInFinale = !inFinaleBounds || this.finale.colliders.some((box) => !box.isEmpty()
          && player.x + .38 > box.min.x && player.x - .38 < box.max.x
          && player.z + .38 > box.min.z && player.z - .38 < box.max.z);
        if (!playerBlockedInFinale) {
          this.controls.resetPose(new THREE.Vector3(player.x, 1.65, player.z), player.yaw);
        } else {
          this.controls.resetPose(new THREE.Vector3(0, 1.65, 6.6), 0);
        }
      }
      this.syncSessionClocksPaused();
      this.currentCheckpoint = checkpoint;
    } catch {
      this.restartToStartScreen();
      this.ui.showToast('Checkpoint gagal dipulihkan. Saldo profil tidak diubah.', 4000);
      return;
    } finally { this.restoringCheckpoint = false; }
    this.pauseSession('Checkpoint dimuat. Pilih Lanjutkan saat siap. Mini-game atau pola yang belum selesai diulang.');
  }

  private loadGraphicsQuality(): GraphicsQuality {
    try {
      const saved = gameStorage.getItem(STORAGE_KEY_GRAPHICS);
      if (saved === 'low' || saved === 'medium' || saved === 'high') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'medium';
  }

  private applyGraphicsQuality(quality: GraphicsQuality, notify = true): void {
    this.config.graphicsQuality = quality;
    try {
      gameStorage.setItem(STORAGE_KEY_GRAPHICS, quality);
    } catch {
      // ignore storage errors
    }

    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
    }
    this.renderer.setPixelRatio(this.adaptive.setQuality(quality, dpr));
    this.renderer.shadowMap.needsUpdate = true;
    this.visuals.setQuality(quality);
    setMaterialDetailQuality(quality, [this.scene, this.hotelWorld?.scene, this.busWorld?.scene, this.terminalWorld?.scene, this.baggageWorld?.scene, this.finale?.scene]);
    this.controls?.setGraphicsQuality(quality);
    this.world?.setGraphicsQuality?.(quality);
    this.nightwatchWorld?.setQuality(quality);
    this.securityWorld?.setQuality(quality);this.busWorld?.setQuality(quality);this.terminalWorld?.setQuality(quality);this.baggageWorld?.setQuality(quality);this.hotelWorld?.setQuality(quality);
    this.powerWorld?.setQuality(quality);
    this.horrorWorld?.setQuality(quality);
    this.fieldWorld?.setQuality(quality);
    this.syncVisualMood(this.simulationElapsed);

    if (notify) {
      this.audio.play('ui_click');
      const label =
        quality === 'low'
          ? '🔋 Hemat Baterai (Low)'
          : quality === 'high'
          ? '✨ Ultra Tajam (High)'
          : '⚖️ Standar Seimbang (Medium)';
      this.ui?.showToast(`🎨 Kualitas Grafis: ${label}`, 2200);
    }
  }

  private parseUrlChallengeParams(): void {
    try {
      const params = new URLSearchParams(window.location.search);
      const seed = params.get('seed')?.trim();
      const pt = params.get('pt')?.trim();
      const boss = params.get('boss')?.trim();
      const mode = params.get('mode')?.trim() as GameMode | null;

      if (seed) {
        this.config.challengeSeed = seed.toUpperCase().slice(0, 24);
        this.urlChallengeLocked = true;
      }
      if (pt) {
        this.config.companyName = pt.slice(0, 48);
      }
      if (boss) {
        this.config.bossName = boss.slice(0, 48);
      }
      if (
        mode &&
        (mode === 'normal' ||
          mode === 'sprint' ||
          mode === 'endless' ||
          mode === 'daily')
      ) {
        this.config.gameMode = mode;
      }
    } catch {
      // Ignore malformed URL params
    }
  }

  private mountRadioArchive(host:HTMLElement|null):void {
    if(!host)return;
    host.querySelector('[data-radio-archive]')?.remove();
    const slot=this.slots.activeId,archive=readRadio(slot);
    if(!archive?.endings.length)return;
    const card=document.createElement('details'),summary=document.createElement('summary');
    card.dataset.radioArchive='';card.className='lt-story-missions';summary.textContent='Arsip radio · perjalananmu';card.append(summary);
    const names={release:'Laras',protect:'Tim',expose:'Audit'};
    archive.endings.forEach((ending,i)=>{
      const heading=document.createElement('h4'),para=document.createElement('p');
      heading.textContent=(i===0?'Ending pertama · ':'Ending lain · ')+names[ending.choice];para.textContent=ending.story;card.append(heading,para);
    });
    if(!this.slots.read(slot)){
      const button=document.createElement('button');button.type='button';button.dataset.radioReplay='';
      button.textContent='Kembali ke radio · misi 38';card.append(button);
      button.onclick=()=>{
        if(this.slots.activeId!==slot||this.slots.read(slot)||!['start','victory'].includes(this.state.phase))return;
        const cp=structuredClone(archive.checkpoint);cp.savedAt=Date.now();cp.profileStamp=checkpointProfileStamp(this.profile);
        if(!this.slots.write(cp)){this.ui.showToast('Salinan radio belum dapat dimuat.',4000);return;}
        if(this.state.phase==='victory')this.restartToStartScreen();
        this.currentCheckpoint=cp;void this.continueCheckpoint();
      };
    }
    host.append(card);
  }
  private resumeEvidence(checkpoint:RunCheckpoint|null):string[]{
    if(!checkpoint)return [];
    const evidence=this.album.snapshot().evidence.filter(entry=>entry.runId===checkpoint.runId&&(entry.kind==='clue'||entry.kind==='photo'&&entry.hasAnomaly));
    return [...new Set(evidence.sort((a,b)=>b.capturedAt-a.capturedAt).map(entry=>entry.title))].slice(0,3);
  }
  private showStartWithProfile(): void {
    const uiAny = this.ui as unknown as {
      showStartScreen: (
        discoveredIds?: string[],
        profile?: PlayerProfile,
        prefillConfig?: CustomConfig
      ) => void;
    };
    uiAny.showStartScreen(
      this.state.discoveredAnomalyIds,
      this.getProfileSnapshot(),
      { ...this.config }
    );
    this.sessionUI?.showHome(this.currentCheckpoint,this.resumeEvidence(this.currentCheckpoint));
    document.getElementById('lt83-home-ghosts')?.addEventListener('click',()=>this.ghostNotebook.open(false));
    this.slotsUI?.mountHome(document.getElementById('lt-home-save-target'));
    this.mountRadioArchive(document.getElementById('lt-home-save-target'));
    this.mountExpansionHome();
  }

  /**
   * Adaptive FOV: On portrait mobile screens (aspect < 1), standard 68° vertical FOV
   * results in a tiny ~40° horizontal FOV. Increasing vertical FOV to 84-90° keeps horizontal view wide!
   */
  private computeAdaptiveFov(aspect: number): number {
    if (aspect < 0.65) return 90;
    if (aspect < 0.85) return 85;
    if (aspect < 1.05) return 78;
    return 68;
  }

  private loadPlayerProfile(): PlayerProfile {
    const fallback: PlayerProfile = {
      walletRp: 0,
      careerTitle: 'Anak Magang',
      careerLevel: 1,
      totalWins: 0,
      totalFloorsCleared: 0,
      unlockedBadges: [],
      achievements: [],
      ownedPerks: [],
      activePerks: [],
      emergencyLoanClaimed: false,
      dailyBestScore: undefined,
      topRuns: [],
      unlockedEndings: [],
    };

    try {
      const raw = gameStorage.getItem(STORAGE_KEY_PROFILE);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
        const totalWins = Math.max(0, Number(parsed.totalWins || 0));
        const totalFloorsCleared = Math.max(0, Number(parsed.totalFloorsCleared || 0));
        const career = computeCareer(totalFloorsCleared, totalWins);
        const dailyRaw = parsed.dailyBestScore;
        const dailyBestScore: DailyBestScore | undefined =
          dailyRaw &&
          typeof dailyRaw.date === 'string' &&
          typeof dailyRaw.won === 'boolean'
            ? {
                date: dailyRaw.date,
                won: dailyRaw.won,
                timeSec: Math.max(0, Number(dailyRaw.timeSec || 0)),
                bonusRp: Math.max(0, Number(dailyRaw.bonusRp || 0)),
              }
            : undefined;
        const validEndings: EndingType[] = [
          'resign_elegan',
          'budak_abadi',
          'whistleblower',
          'pulang_bersama',
          'tumbal_proyek',
        ];
        const unlockedEndings: EndingType[] = Array.isArray(parsed.unlockedEndings)
          ? parsed.unlockedEndings.filter((e): e is EndingType =>
              validEndings.includes(e as EndingType)
            )
          : [];
        const topRuns: RunRecord[] = Array.isArray(parsed.topRuns)
          ? parsed.topRuns
              .filter(
                (r): r is RunRecord =>
                  Boolean(r) &&
                  typeof r.date === 'string' &&
                  typeof r.companyName === 'string' &&
                  validEndings.includes(r.ending as EndingType)
              )
              .slice(0, 5)
          : [];

        return {
          walletRp: Math.max(0, Number(parsed.walletRp || 0)),
          careerTitle: career.title,
          careerLevel: career.level,
          totalWins,
          totalFloorsCleared,
          unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
          achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
          ownedPerks: Array.isArray(parsed.ownedPerks) ? parsed.ownedPerks : [],
          activePerks: Array.isArray(parsed.activePerks) ? parsed.activePerks : [],
          emergencyLoanClaimed: Boolean(parsed.emergencyLoanClaimed),
          dailyBestScore,
          topRuns,
          unlockedEndings,
        };
      }
    } catch {
      // ignore storage errors
    }
    return fallback;
  }

  private savePlayerProfile(): void {
    const career = computeCareer(this.profile.totalFloorsCleared, this.profile.totalWins);
    this.profile.careerLevel = career.level;
    this.profile.careerTitle = career.title;
    try {
      gameStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(this.profile));
    } catch {
      // ignore storage errors
    }
    if (this.state?.phase === 'start' && this.currentCheckpoint) {
      // Purchases on the home screen change the wallet legitimately without
      // replaying any mission. Refresh only the financial commit fingerprint.
      this.currentCheckpoint.profileStamp = checkpointProfileStamp(this.profile);
      try { this.slots.write(this.currentCheckpoint); } catch { /* optional storage */ }
    } else this.requestCheckpoint();
  }

  private getProfileSnapshot(): PlayerProfile {
    return {
      ...this.profile,
      unlockedBadges: [...this.profile.unlockedBadges],
      achievements: [...this.profile.achievements],
      ownedPerks: [...this.profile.ownedPerks],
      activePerks: [...this.profile.activePerks],
      dailyBestScore: this.profile.dailyBestScore
        ? { ...this.profile.dailyBestScore }
        : undefined,
      topRuns: this.profile.topRuns.map((r) => ({ ...r })),
      unlockedEndings: [...this.profile.unlockedEndings],
    };
  }

  private syncProfileToState(): void {
    this.state.walletRp = this.profile.walletRp;
    this.state.careerTitle = this.profile.careerTitle;
    this.state.careerLevel = this.profile.careerLevel;
    this.state.unlockedBadges = [...this.profile.unlockedBadges];
    this.state.activePerks = [...this.profile.activePerks];
    this.state.dailyBestScore = this.profile.dailyBestScore
      ? { ...this.profile.dailyBestScore }
      : undefined;
  }

  private addEarnings(amountRp: number): void {
    if (amountRp <= 0||this.replayRun||this.startingReplay) return;
    this.state.overtimeBonusRp += amountRp;
    this.profile.walletRp += amountRp;
    if (this.profile.walletRp >= 250000) {
      this.unlockBadge('Sultan Lembur');
    }
    this.savePlayerProfile();
    this.syncProfileToState();
  }

  private unlockBadge(badgeName: string): void {
    if (!this.profile.unlockedBadges.includes(badgeName)) {
      this.profile.unlockedBadges.push(badgeName);
      this.savePlayerProfile();
    }
  }

  private unlockAchievement(id: AchievementId): void {
    const def = ACHIEVEMENTS_LIST.find((a) => a.id === id);
    if (!def) return;
    if (this.profile.achievements.includes(id)) return;

    this.profile.achievements.push(id);
    this.savePlayerProfile();

    if (!this.state.newlyUnlockedAchievements.some((a) => a.id === id)) {
      this.state.newlyUnlockedAchievements.push(def);
    }

    this.audio.play('badge_unlock');
    const uiAny = this.ui as unknown as {
      showAchievementToast?: (ach: AchievementDef) => void;
    };
    if (typeof uiAny?.showAchievementToast === 'function') {
      uiAny.showAchievementToast(def);
    } else {
      this.ui?.showToast(
        `🏅 LENCANA HRD TERBUKA: ${def.icon} ${def.title}!`,
        4200
      );
    }
  }

  private evaluateBadges(won: boolean): void {
    if (won) {
      this.unlockBadge('Lolos Shift Pertama');
      this.unlockAchievement('first_win');
      if (this.runElapsedSec < 240) {
        this.unlockAchievement('pulang_tenggo');
      }
      if (this.state.coffeesConsumed === 0) {
        this.unlockBadge('Tahan Banting Tanpa Kopi');
        this.unlockAchievement('kebal_kopi');
      }
      if (this.state.wrongDecisions === 0) {
        this.unlockAchievement('anti_salah_pintu');
      }
      if (this.minSanityInRun < 15) {
        this.unlockAchievement('tahan_banting');
      }
      if (this.state.gameMode === 'daily' && this.state.challengeSeed === getDailyChallengeSeed()) {
        this.unlockAchievement('daily_champion');
      }
    }
    if (this.state.discoveredAnomalyIds.length >= 25) {
      this.unlockBadge('Kolektor 25 Anomali');
      this.unlockAchievement('kolektor_25');
    }
    if (this.state.discoveredAnomalyIds.length >= 50) {
      this.unlockBadge('Kolektor 50 Anomali');
    }
    if (this.state.discoveredAnomalyIds.length >= ANOMALIES.length) {
      this.unlockBadge(`Master ${ANOMALIES.length} Anomali`);
    }
    if (this.state.anomalyPhotosCaptured >= 3) {
      this.unlockBadge('Paparazzi HRD');
      this.unlockAchievement('paparazzi_hrd');
    }
    if (this.masDikaTalkFloors.size >= 3) {
      this.unlockAchievement('sobat_mas_dika');
    }
    if (this.state.gameMode === 'endless' && this.state.floor >= 10) {
      this.unlockBadge('Survivalist Endless Lt. 10+');
    }
    if (this.state.gameMode === 'endless' && this.state.floor >= 15) {
      this.unlockAchievement('endless_survivor');
    }
    if (this.penaltiesInRun >= 3 || this.state.wrongDecisions >= 3) {
      this.unlockAchievement('korban_lembur');
    }
    if (this.profile.walletRp >= 250000) {
      this.unlockBadge('Sultan Lembur');
    }
    this.savePlayerProfile();
    this.syncProfileToState();
  }

  public buyOrTogglePerk(perkId: PerkId): {
    ok: boolean;
    message: string;
    profile: PlayerProfile;
  } {
    const def = KOPERASI_PERKS.find((p) => p.id === perkId);
    if (!def) {
      return { ok: false, message: 'Perk tidak ditemukan.', profile: this.getProfileSnapshot() };
    }

    if (this.profile.ownedPerks.includes(perkId)) {
      const toggled = this.togglePerkActive(perkId);
      const isNowActive = toggled.profile.activePerks.includes(perkId);
      return {
        ok: true,
        message: isNowActive
          ? `${def.icon} ${def.title} DIAKTIFKAN untuk shift ini!`
          : `${def.icon} ${def.title} dinonaktifkan sementara.`,
        profile: toggled.profile,
      };
    }

    if (this.profile.walletRp < def.priceRp) {
      this.audio.play('fail');
      return {
        ok: false,
        message: `Saldo Dompet kurang! Butuh Rp ${def.priceRp.toLocaleString('id-ID')}.`,
        profile: this.getProfileSnapshot(),
      };
    }

    this.profile.walletRp -= def.priceRp;
    this.profile.ownedPerks.push(perkId);
    if (!this.profile.activePerks.includes(perkId)) {
      this.profile.activePerks.push(perkId);
    }
    this.savePlayerProfile();
    this.syncProfileToState();
    this.audio.play('success');

    return {
      ok: true,
      message: `🛒 Berhasil membeli & mengaktifkan ${def.icon} ${def.title}!`,
      profile: this.getProfileSnapshot(),
    };
  }

  public togglePerkActive(perkId: PerkId): { ok: boolean; profile: PlayerProfile } {
    if (!this.profile.ownedPerks.includes(perkId)) {
      return { ok: false, profile: this.getProfileSnapshot() };
    }
    const idx = this.profile.activePerks.indexOf(perkId);
    if (idx >= 0) {
      this.profile.activePerks.splice(idx, 1);
    } else {
      this.profile.activePerks.push(perkId);
    }
    this.audio.play('click');
    this.savePlayerProfile();
    this.syncProfileToState();
    return { ok: true, profile: this.getProfileSnapshot() };
  }

  public claimEmergencyLoan(): {
    ok: boolean;
    message: string;
    profile: PlayerProfile;
  } {
    if (this.profile.emergencyLoanClaimed) {
      this.audio.play('fail');
      return {
        ok: false,
        message: 'Pinjaman Dana Darurat HRD sudah pernah diklaim sebelumnya!',
        profile: this.getProfileSnapshot(),
      };
    }
    this.profile.emergencyLoanClaimed = true;
    this.profile.walletRp += 100000;
    this.savePlayerProfile();
    this.syncProfileToState();
    this.audio.play('success');
    return {
      ok: true,
      message: '💸 Dana Darurat Koperasi HRD +Rp 100.000 cair ke Rekening Karyawan! (Bunga 0% khusus budak korporat)',
      profile: this.getProfileSnapshot(),
    };
  }

  private hasPerk(perkId: PerkId): boolean {
    return this.state.activePerks.includes(perkId);
  }

  private loadDiscoveredAnomalies(): string[] {
    try {
      const raw = gameStorage.getItem(STORAGE_KEY_DISCOVERED);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  }

  private saveDiscoveredAnomaly(id: string): void {
    if (!this.state.discoveredAnomalyIds.includes(id)) {
      this.state.discoveredAnomalyIds.push(id);
      try {
        gameStorage.setItem(
          STORAGE_KEY_DISCOVERED,
          JSON.stringify(this.state.discoveredAnomalyIds)
        );
      } catch {
        // ignore storage errors
      }
      if (this.state.discoveredAnomalyIds.length >= 25) {
        this.unlockBadge('Kolektor 25 Anomali');
        this.unlockAchievement('kolektor_25');
      }
      if (this.state.discoveredAnomalyIds.length >= 50) {
        this.unlockBadge('Kolektor 50 Anomali');
      }
      if (this.state.discoveredAnomalyIds.length >= ANOMALIES.length) {
        this.unlockBadge(`Master ${ANOMALIES.length} Anomali`);
      }
    }
  }

  private loadEndlessBest(): number {
    try {
      return Number(gameStorage.getItem(STORAGE_KEY_ENDLESS_BEST) || '1') || 1;
    } catch {
      return 1;
    }
  }

  private saveEndlessBest(floorReached: number): void {
    if (floorReached > this.state.highestEndlessFloor) {
      this.state.highestEndlessFloor = floorReached;
      try {
        gameStorage.setItem(STORAGE_KEY_ENDLESS_BEST, String(floorReached));
      } catch {
        // ignore
      }
    }
  }

  private getStartFloorForMode(mode: GameMode): number {
    if (IS_DEMO) return DEMO_START_FLOOR;
    if (mode === 'sprint') return 6;
    if (mode === 'daily') return 8;
    if (mode === 'endless') return 1;
    return 13;
  }

  private createInitialState(
    discoveredIds: string[],
    mode: GameMode,
    challengeSeed: string
  ): GameState {
    const startFloor = this.getStartFloorForMode(mode);
    const activePerks = [...this.profile.activePerks];
    const radioIdx = this.audio.getRadioStation();
    const cameraQuota = activePerks.includes('perk_kamera_pro') ? 4 : 2;

    return {
      phase: 'start',
      team: createTeamState(hashSeedString(challengeSeed)),
      crisis: createCrisisState(),
      investigation: createInvestigationState(this.loadCaseArchive()),
      gameMode: mode,
      floor: startFloor,
      timeString: '23:00',
      sanity: 100,
      caffeine: 100,
      taskCompleted: false,
      coffeeDrunkOnFloor: false,
      vendingUsedOnFloor: false,
      fingerprintScannedOnFloor: false,
      cameraBattery: cameraQuota,
      photosTaken: 0,
      anomalyPhotosCaptured: 0,
      overtimeBonusRp: 0,
      speedBuffRemainingSec: 0,
      stressShieldActive: false,
      highestEndlessFloor: this.loadEndlessBest(),
      isSprinting: false,
      isFlashlightOn: true,
      isAudioMuted: this.audio?.getMuted() ?? false,
      challengeSeed,
      radioStationIndex: radioIdx,
      radioStationName: this.audio.getRadioStationName(),
      walletRp: this.profile.walletRp,
      careerTitle: this.profile.careerTitle,
      careerLevel: this.profile.careerLevel,
      unlockedBadges: [...this.profile.unlockedBadges],
      activePerks,
      jimatReviveAvailable: activePerks.includes('perk_jimat_hrd'),
      finalBossCompleted: false,
      npcTalkedOnFloor: false,
      dispenserUsedOnFloor: false,
      capturedPhotos: [],
      playerPos: { x: 0, z: 0, yaw: 0 },
      isTransitioning: false,
      lastPenaltyReason: undefined,
      hasAnomaly: false,
      activeAnomaly: null,
      discoveredAnomalyIds: [...discoveredIds],
      missedAnomalies: [],
      falseAlarms: 0,
      correctDecisions: 0,
      wrongDecisions: 0,
      revisionsCompleted: 0,
      coffeesConsumed: 0,
      totalFloorsVisited: 0,
      history: [],
      newlyUnlockedAchievements: [],
      hasMpusPettedOnFloor: false,
      dailyBestScore: this.profile.dailyBestScore
        ? { ...this.profile.dailyBestScore }
        : undefined,
      runDurationSec: 0,
      flashlightMode: 'normal',
      isUvLightOn: false,
      emfLevel: 0,
      correctStreak: 0,
      bestStreak: 0,
      phoneRinging: false,
      phoneAnsweredOnFloor: false,
      lockerLootedOnFloor: false,
      sidakActive: false,
      sidakWarningSec: 0,
      endingType: undefined,
    };
  }

  private computeTimeForFloor(floor: number, mode: GameMode): string {
    if (mode === 'endless') {
      const totalMinutes = 23 * 60 + ((floor - 1) * 19) % 420;
      const hours = Math.floor(totalMinutes / 60) % 24;
      const mins = totalMinutes % 60;
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    }
    const maxFloor = IS_DEMO ? DEMO_START_FLOOR : mode === 'sprint' ? 6 : mode === 'daily' ? 8 : 13;
    const progress = Math.max(0, Math.min(maxFloor - 1, maxFloor - floor));
    const stepMins = mode === 'sprint' ? 72 : mode === 'daily' ? 54 : 32;
    const totalMinutes = 23 * 60 + progress * stepMins;
    const hours = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  private sideChunks=new Map<SideChapter,Promise<void>>();
  private sideRetry=new Map<SideChapter,number>();
  private prepareSide(chapter:SideChapter):Promise<void>{
    const existing=this.sideChunks.get(chapter);if(existing)return existing;
    const loading=this.addSideWorld(chapter).then(()=>{cacheVisitedChapter(chapter);}).catch(error=>{
      this.sideChunks.delete(chapter);
      throw error;
    });
    this.sideChunks.set(chapter,loading);
    return loading;
  }
  private async addSideWorld(chapter:SideChapter){
    const scene=this.scene;
    let built: { colliders:THREE.Box3[]; interactables:Interactable[] };
    switch(chapter){
      case 'pottery': {
        const {buildPottery}=await import('./pottery-world');
        built=this.potteryWorld=buildPottery(scene,id=>this.usePottery(id));
        break;
      }
      case 'sign': {
        const {buildSign}=await import('./sign-world');
        built=this.signWorld=buildSign(scene,id=>this.useSign(id));
        break;
      }
      case 'library': {
        const {buildLibrary}=await import('./library-world');
        built=this.libraryWorld=buildLibrary(scene,id=>this.useLibrary(id));
        break;
      }
      case 'ice': {
        const {buildIce}=await import('./ice-world');
        built=this.iceWorld=buildIce(scene,id=>this.useIce(id));
        break;
      }
      case 'fair': {
        const {buildFair}=await import('./fair-world');
        built=this.fairWorld=buildFair(scene,id=>this.useFair(id));
        break;
      }
      case 'kite': {
        const {buildKite}=await import('./kite-world');
        built=this.kiteWorld=buildKite(scene,id=>this.useKite(id));
        break;
      }
      case 'auction': {
        const {buildAuction}=await import('./auction-world');
        built=this.auctionWorld=buildAuction(scene,id=>this.useAuction(id));
        break;
      }
      case 'batik': {
        const {buildBatik}=await import('./batik-world');
        built=this.batikWorld=buildBatik(scene,id=>this.useBatik(id));
        break;
      }
      case 'planet': {
        const {buildPlanet}=await import('./planet-world');
        built=this.planetWorld=buildPlanet(scene,id=>this.usePlanet(id));
        break;
      }
      case 'flats': {
        const {buildFlats}=await import('./flats-world');
        built=this.flatsWorld=buildFlats(scene,id=>this.useFlats(id));
        break;
      }
      case 'rally': {
        const {buildRally}=await import('./rally-world');
        built=this.rallyWorld=buildRally(scene,id=>this.useRally(id));
        break;
      }
      case 'daycare': {
        const {buildDaycare}=await import('./daycare-world');
        built=this.daycareWorld=buildDaycare(scene,id=>this.useDaycare(id));
        break;
      }
      case 'exhibit': {
        const {buildExhibit}=await import('./exhibit-world');
        built=this.exhibitWorld=buildExhibit(scene,id=>this.useExhibit(id));
        break;
      }
      case 'training': {
        const {buildTraining}=await import('./training-world');
        built=this.trainingWorld=buildTraining(scene,id=>this.useTrainingStation(id));
        break;
      }
    }
    this.planetWorld?.syncBarriers(this.episode.planet);
    this.rallyWorld?.syncBarriers(this.episode.rally);
    this.world.colliders.push(...built.colliders);
    this.world.interactables.push(...built.interactables);
    if(!this.hotel?.active&&!this.bus?.active&&!this.baggage?.active&&!this.terminal?.active&&this.state.phase!=='finale'){
      this.controls.setWorldData(this.world.colliders,this.world.interactables,this.world.roomBounds);
    }
  }
  private async loadSideChapters(chapters:SideChapter[]):Promise<boolean>{
    if(!chapters.length)return true;
    if(this.loadingChapter)return false;
    this.loadingChapter=true;
    this.chapterLoadingUI.open(chapters[0]);
    try{
      await Promise.all(chapters.map(key=>this.prepareSide(key)));
      return true;
    }catch{
      if(await this.chapterLoadingUI.failed())location.reload();
      else if(this.state.phase==='start')this.showStartWithProfile();
      return false;
    }finally{this.loadingChapter=false;this.chapterLoadingUI.close();}
  }

  private async loadChapterWorld(chapter: LoadableChapter, saveCurrent = true): Promise<boolean> {
    const ready = chapter === 'hotel' ? this.hotelWorld
      : chapter === 'baggage' ? this.baggageWorld
      : chapter === 'terminal' ? this.terminalWorld : this.busWorld;
    if (ready) { cacheVisitedChapter(chapter); return true; }
    if (this.loadingChapter) return false;
    if (saveCurrent && ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase) && !this.saveRunCheckpoint()) {
      this.ui.showToast('Progres belum dapat disimpan. Coba simpan lagi sebelum membuka bab lain.', 5000);
      return false;
    }
    this.loadingChapter = true;
    this.controls.clearInput();
    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.syncSessionClocksPaused();
    this.chapterLoadingUI.open(chapter);
    try {
      // Let the loading status paint before preparing synchronous scene geometry.
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      switch (chapter) {
        case 'bus': {
          const { buildBusWorld, BusChapterUI } = await import('./bus-chapter-world');
          this.chapterLoadingUI.preparing();
    this.busWorld=buildBusWorld(this.camera,{onAction:id=>this.handleBusAction(id)});
          this.busUI ??= new BusChapterUI({onAction:id=>this.handleBusAction(id),onExit:()=>this.exitBus(),onReplay:()=>this.queueBus(),onContinue:()=>void this.travelOnward('terminal'),onModalChange:open=>this.handleCrewModalChange(open)});
          this.busWorld.setQuality(this.config.graphicsQuality!);
          break;
        }
        case 'terminal': {
          const { buildTerminalWorld, TerminalChapterUI } = await import('./terminal-chapter-world');
          this.chapterLoadingUI.preparing();
    this.terminalWorld=buildTerminalWorld(this.camera,{onAction:id=>this.handleTerminalAction(id),onBaggage:at=>this.enterBaggageFromTerminal(at),onHotel:()=>this.enterHotelFromTerminal()});
          this.terminalUI ??= new TerminalChapterUI({onAction:id=>this.handleTerminalAction(id),onExit:()=>this.exitTerminal(),onContinue:()=>void this.travelOnward('platform'),onModalChange:open=>this.handleCrewModalChange(open)});
          this.terminalWorld.setQuality(this.config.graphicsQuality!);
          break;
        }
        case 'baggage': {
          const { buildBaggageWorld } = await import('./baggage-world');
          this.chapterLoadingUI.preparing();
    this.baggageWorld=buildBaggageWorld(this.camera,{
      onAction:action=>this.handleBaggageAction(action),onExit:at=>this.exitBaggage(at),
      onWarning:message=>this.ui?.showDanger(message,6500),
      onModalChange:open=>this.handleCrewModalChange(open),
      onCue:(cue,position)=>this.baggageSpatial?.play({type:cue==='step'?'footstep':cue==='appear'?'cloth':cue==='door'?'door':cue==='bell'?'ring':'knock',position,source:'baggage26',intensity:.8}),
      onAim:target=>{const pose=this.controls.getPlayerPos();this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),Math.atan2(pose.x-target.x,pose.z-target.z));},
      onCaught:(pose,penalty)=>{this.state.sanity=Math.max(1,this.state.sanity-penalty);this.controls.resetPose(new THREE.Vector3(pose.x,1.65,pose.z),pose.yaw);this.state.playerPos=this.controls.getPlayerPos();this.requestCheckpoint();},
      onEvidence:(id,title,note)=>{this.ui.showStory(note, title, albumClueId(this.runId, `${this.runId}:${id}`));this.recordAlbumClue({id:`${this.runId}:${id}`,runId:this.runId,title,body:note,room:'Bagasi Tanpa Pemilik',timestamp:this.state.timeString});this.requestCheckpoint();}
    });
          this.baggageSpatial = new SpatialAudio(this.audio, this.baggageWorld.colliders);
          this.baggageWorld.setQuality(this.config.graphicsQuality!);
          break;
        }
        case 'hotel': {
          const { buildHotelWorld } = await import('./hotel-world');
          this.chapterLoadingUI.preparing();
    this.hotelWorld = buildHotelWorld(this.camera, {
      pinned:()=>this.pinned,
      onAction: action => this.handleHotelAction(action),
      onExit: at => this.exitHotel(at),
      onWarning: message => this.ui?.showDanger(message, 5000),
      onMachineCue:(type,position)=>this.hotelSpatial?.play({type,position,source:'typist',intensity:type==='typekey'?.58:.82}),
      onCue: (cue, position) => this.hotelSpatial?.play({
        type: cue === 'bell' ? 'ring' : cue === 'step' || cue === 'departure' ? 'footstep' : cue === 'door' ? 'door' : cue === 'appear' ? 'cloth' : 'knock',
        position, source: 'hotel27', intensity: .8, singleKnock: cue === 'knock',
      }),
      onEvidence: (id, title, note, inDocument) => {
        if(this.hotel?.transit.reported)this.state.timeString='14:00';
        else if(this.hotel?.transit.reference||this.hotel?.bottle.reported)this.state.timeString='13:45';
        else if(this.hotel?.bottle.reference||this.hotel?.pias.reported)this.state.timeString='13:30';
        else if(this.hotel?.pias.reference||this.hotel?.dock.reported)this.state.timeString='13:15';
        else if(this.hotel?.dock.reference||this.hotel?.screen.reported)this.state.timeString='13:00';
        else if(this.hotel?.screen.reference||this.hotel?.gauge.reported)this.state.timeString='12:45';
        else if(this.hotel?.gauge.reference||this.hotel?.patrol.reported)this.state.timeString='12:30';
        else if(this.hotel?.patrol.reference||this.hotel?.keyroom.reported)this.state.timeString='12:15';
        else if(this.hotel?.keyroom.reference||this.hotel?.workshop.reported)this.state.timeString='12:00';
        else if(this.hotel?.workshop.reference||this.hotel?.queue.reported)this.state.timeString='11:45';
        else if(this.hotel?.queue.reference||this.hotel?.complaint.reported)this.state.timeString='11:30';
        else if(this.hotel?.complaint.reference||this.hotel?.payroll.reported)this.state.timeString='11:15';
        else if(this.hotel&&(this.hotel.payroll.reference||this.hotel.payroll.attendance))this.state.timeString='11:00';
        else if(this.hotel?.payroll.warehouse)this.state.timeString='10:45';
        else if(this.hotel?.recording.reported)this.state.timeString='10:45';
        else if(this.hotel?.recording.started)this.state.timeString='10:30';
        else if(this.hotel?.renovation.reported)this.state.timeString='10:30';
        else if(this.hotel?.renovation.started)this.state.timeString='10:15';
        else if(this.hotel?.film.reported)this.state.timeString='10:15';
        else if(this.hotel?.film.started)this.state.timeString='10:00';
        else if(this.hotel?.bureau.reported)this.state.timeString='10:00';
        else if(this.hotel?.bureau.started)this.state.timeString='09:45';
        else if(this.hotel?.print.reportRead)this.state.timeString='09:45';
        else if(this.hotel?.print.started)this.state.timeString='09:30';
        else if(this.hotel?.shred.reportRead)this.state.timeString='09:30';
        else if(this.hotel?.shred.started)this.state.timeString='09:15';
        else if (this.hotel?.loft.reportRead) this.state.timeString='09:15';
        else if (this.hotel?.loft.started) this.state.timeString='09:00';
        else if (this.hotel?.collar.reportRead) this.state.timeString='09:00';
        else if (this.hotel?.collar.started) this.state.timeString='08:45';
        else if (this.hotel?.meal.reportRead) this.state.timeString='08:45';
        else if (this.hotel?.meal.started) this.state.timeString='08:30';
        else if (this.hotel?.witness.reportRead) this.state.timeString='08:30';
        else if (this.hotel?.witness.started) this.state.timeString='08:15';
        else if (this.hotel?.trail.reportRead) this.state.timeString='08:15';
        else if (this.hotel?.trail.started) this.state.timeString='08:00';
        else if (this.hotel?.magnet.reportRead) this.state.timeString='08:00';
        else if (this.hotel?.magnet.started) this.state.timeString='07:45';
        else if (this.hotel?.clock.reportRead) this.state.timeString='07:45';
        else if (this.hotel?.clock.started) this.state.timeString='07:30';
        else if (this.hotel?.turn.reportRead) this.state.timeString='07:30';
        else if (this.hotel?.turn.started) this.state.timeString='07:15';
        else if (this.hotel?.shade.reportRead) this.state.timeString='07:15';
        else if (this.hotel?.shade.started) this.state.timeString='07:00';
        else if (this.hotel?.brake.reportRead) this.state.timeString='07:00';
        else if (this.hotel?.brake.started) this.state.timeString='06:45';
        else if (this.hotel?.rope.reportRead) this.state.timeString='06:45';
        else if (this.hotel?.rope.started) this.state.timeString='06:30';
        else if (this.hotel?.mail.reportRead) this.state.timeString='06:30';
        else if (this.hotel?.mail.started) this.state.timeString='06:15';
        else if (this.hotel?.water.reportRead) this.state.timeString='06:15';
        else if(id==='shutter_dawn32'||id==='shutter_report32')this.state.timeString='06:00';
        this.ui.showStory(note, title, albumClueId(this.runId, `${this.runId}:${id}`),inDocument);
        this.recordAlbumClue({ id: `${this.runId}:${id}`, runId: this.runId, title, body: note, room: 'Penginapan Transit', timestamp: this.state.timeString });
        if(id.startsWith('print_') || id.startsWith('shred_') || id.startsWith('loft_') || id.startsWith('collar_') || id.startsWith('meal_') || id.startsWith('witness_') || id.startsWith('trail_') || id.startsWith('magnet_') || id.startsWith('clock_') || id.startsWith('turn_') || id.startsWith('shade_') || id.startsWith('brake_') || id.startsWith('rope_') || id.startsWith('mail_') || id.startsWith('water_') || id.startsWith('shutter_'))this.lastEvent24={chapter:'hotel',title:title+' · '+note.split('\n').slice(-1)[0].slice(0,150)};
        if(id.startsWith('echo_'))this.lastEvent24={chapter:'hotel',title:title+' · '+note.split('\n').slice(-1)[0].slice(0,150)};
        if(id.startsWith('platform_'))this.lastEvent24={chapter:'hotel',title:title+' · '+note.split('\n').slice(-1)[0].slice(0,150)};
        if (id === 'vent_guard29' || id === 'vent_technician29') {
          this.lastEvent24 = { chapter: 'hotel', title: id === 'vent_technician29'
            ? 'Teknisi kembali dan penerangan lobi pulih.' : 'Aturan tarikan kisi sudah diamati dari balik pagar.' };
        }
        this.requestCheckpoint();
      },
      onModalChange: open => this.handleCrewModalChange(open),
      onCaught: (pose, penalty) => {
        this.state.sanity = Math.max(1, this.state.sanity - penalty);
        this.controls.resetPose(new THREE.Vector3(pose.x, 1.65, pose.z), pose.yaw);
        this.controls.setGroundHeight(this.hotelWorld.groundHeightAt(pose));
        this.state.playerPos = this.controls.getPlayerPos();
        this.requestCheckpoint();
      },
      onTransport: target => {
        const previous=this.controls.getPlayerPos();
        this.controls.applyWorldDisplacement({x:target.x-previous.x,z:target.z-previous.z});
        this.controls.setGroundHeight(target.y);
        this.state.playerPos=this.controls.getPlayerPos();
        return {...this.state.playerPos,y:target.y};
      },
      onCarry: delta => {
        this.controls.applyWorldDisplacement(delta);
        this.state.playerPos=this.controls.getPlayerPos();
        return this.state.playerPos;
      },
      onReadingChange:()=>this.requestCheckpoint(),
      onLook:target=>this.controls.lookTowards(target),
      manualPatrolCamera:()=>this.comfortUI.getSettings().patrolCamera==='manual',
      onAim: target => {
        const pose = this.controls.getPlayerPos();
        this.controls.resetPose(new THREE.Vector3(pose.x, 1.65, pose.z), Math.atan2(pose.x - target.x, pose.z - target.z));
        this.controls.setGroundHeight(this.hotelWorld.groundHeightAt(pose));
      },
    });
          this.hotelWorld.setAreaMode(readAreaRenderPreference());
          this.hotelSpatial = new SpatialAudio(this.audio, this.hotelWorld.colliders);
          this.hotelWorld.setQuality(this.config.graphicsQuality!);
          this.hotelWorld.setBatterySaver(this.comfortUI.getSettings().batterySaver);
          break;
        }
      }
      cacheVisitedChapter(chapter);
      return true;
    } catch {
      if (await this.chapterLoadingUI.failed()) location.reload();
      return false;
    } finally {
      this.loadingChapter = false;
      this.chapterLoadingUI.close();
      this.syncSessionClocksPaused();
      this.controls.enabled = this.canEnableControls();
      this.clock.getDelta();
    }
  }

  private chooseNewRun(config:CustomConfig,entrance?:SideChapter):void {
    if(IS_DEMO){this.startGame(config);return;}
    this.pendingReplay=null;this.pendingBus=null;this.pendingTerminal=null;this.pendingBaggage=null;this.pendingHotel=null;
    this.pendingNewConfig={...config,entrance};
    if(config.episodeMode&&this.slots.list().every(slot=>slot.status==='empty')){
      void this.startInSlot(this.slots.activeId,false);
    }else this.slotsUI.open('new');
  }
  private saveBeforeSlotChange(): boolean {
    if ((!this.isActiveGameplayPhase() && !this.journey.pending) || this.saveRunCheckpoint()) return true;
    const reason = 'Perjalanan belum tersimpan. Kosongkan ruang penyimpanan lalu coba lagi.';
    if (this.sessionPaused) this.sessionUI.showPause(reason, false);
    else this.ui.showToast(reason, 4000);
    return false;
  }
  private slotStillReviewed(id: SaveSlotId, reviewed?: SlotContents): boolean {
    if (!reviewed || sameSlotContents(this.slots.contents(id), reviewed)) return true;
    this.slotsUI.reviewChangedSlot(id);
    return false;
  }
  private async startInSlot(id:SaveSlotId,overwrite:boolean,reviewed:SlotContents = {primary:null,backup:null}):Promise<void> {
    if (!this.slotStillReviewed(id, reviewed)) return;
    const {entrance,...config}=this.pendingNewConfig??{...this.config};
    const replay=this.pendingReplay,bus=this.pendingBus,terminal=this.pendingTerminal,baggage=this.pendingBaggage,hotel=this.pendingHotel;
    const chapter = hotel ? 'hotel' : baggage ? 'baggage' : terminal ? 'terminal' : bus ? 'bus' : null;
    // Keep the outgoing shift live until commit. Saving over the reviewed target
    // would rotate its backup and replace the bytes the player just approved.
    const otherSlot = id !== this.slots.activeId;
    if (chapter && !await this.loadChapterWorld(chapter, otherSlot)) return;
    if(entrance&&!await this.loadSideChapters([entrance]))return;
    if (!this.slotStillReviewed(id, reviewed)) return;
    if (hotel) this.importBaggageOutcomes();
    if ((otherSlot || !overwrite) && !this.saveBeforeSlotChange()) return;
    const created = this.slots.createNew(id, overwrite, reviewed);
    if (!created.ok) {
      if (created.needsOverwrite) this.slotsUI.reviewChangedSlot(id);
      else this.ui.showToast(this.slots.lastError || 'Slot belum dapat disiapkan untuk perjalanan baru.', 3500);
      return;
    }
    if (this.state.phase !== 'start') this.restartToStartScreen(false);
    this.pendingNewConfig=null;this.startingReplay=!!replay;
    try{this.startGame(config);
      if(entrance==='pottery'){
        this.moveCasePlayer(potteryOffice.x,potteryOffice.z,0);this.controls.lookTowards(potterySites.entry);
        this.ui.clearNotices();this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='sign'){
        this.moveCasePlayer(signOffice.x,signOffice.z,0);this.controls.lookTowards(signSites.entry);
        this.ui.clearNotices();this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='library'){
        this.moveCasePlayer(libraryClinic.x,libraryClinic.z,0);this.controls.lookTowards(librarySites.entry);
        this.ui.clearNotices();this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='ice'){
        this.moveCasePlayer(iceOffice.x,iceOffice.z,Math.PI);this.controls.lookTowards(iceSites.entry);
        this.ui.clearNotices();this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='fair'){
        this.moveCasePlayer(8.9,41.95,Math.PI);this.controls.lookTowards(fairSites.tracks);this.ui.clearNotices();this.ui.showToast(fairLine('h1'),3200);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='kite'){
        this.moveCasePlayer(16.35,27.48,Math.PI);this.controls.lookTowards(kiteSites.spool);this.ui.clearNotices();this.ui.showToast(kiteLine('h1'),3200);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='auction'){
        this.moveCasePlayer(21.2,42.23,Math.PI);this.controls.lookTowards(auctionSites.lid);this.ui.clearNotices();this.ui.showToast(auctionLine('h1'),3200);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='batik'){
        this.moveCasePlayer(14.20,-17.62,-Math.PI/2);this.ui.clearNotices();this.ui.showToast(batikLine('frame'),3000);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='planet'){
        this.moveCasePlayer(24.3,-17.4,-Math.PI/2);this.ui.clearNotices();this.ui.showToast(planetLine('entry'),3200);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='flats'){
        this.moveCasePlayer(-19.54,18.55,Math.PI/2);this.ui.clearNotices();this.ui.showToast(flatsLine('call'),4500);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='rally'){
        this.moveCasePlayer(-.8,43.55,Math.PI);this.ui.clearNotices();this.ui.showToast(rallyLine('sound'),4700);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='daycare'){
        this.moveCasePlayer(-12.8,15.42,0);this.ui.clearNotices();this.ui.showToast(dayLine('ding'),5000);this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='exhibit'){
        this.moveCasePlayer(-.3,16.70,0);this.ui.clearNotices();this.ui.showToast(exhibitLine('h1'),5500);
        this.updateEpisodeUI(true);this.requestCheckpoint();
      }else if(entrance==='training'){
        this.moveCasePlayer(3.3,-7.5,0);this.ui.clearNotices();this.ui.showToast(trainingLine('h1'),5500);
        this.updateEpisodeUI(true);this.requestCheckpoint();
      }
      if(replay)this.beginReplay(replay);else if(bus)this.beginBus(createBusState(bus.seed,bus.difficulty));else if(terminal)this.beginTerminal(createTerminalState(terminal.ending,terminal.seed,this.config.difficulty));else if(hotel)this.beginHotel(this.newHotelCase(hotel.seed,hotel.difficulty,hotel.entry));else if(baggage)this.beginBaggage(createBaggageCase(baggage.seed,baggage.difficulty));}
    finally{this.startingReplay=false;this.pendingReplay=null;this.pendingBus=null;this.pendingTerminal=null;this.pendingBaggage=null;this.pendingHotel=null;}
  }
  private async activateSaveSlot(id: SaveSlotId, backup = false, reviewed?: SlotContents): Promise<void> {
    if (!this.slotStillReviewed(id, reviewed)) return;
    this.profile = this.loadPlayerProfile();
    const options = { profileStamp: checkpointProfileStamp(this.profile), anomalyIds: ANOMALIES.map(a => a.id) };
    const candidate = this.slots.read(id, { ...options, backupOnly: backup });
    if (!candidate) {
      this.ui.showToast('Simpanan tidak dapat dimuat.', 4000);
      return;
    }
    const extras = candidate.extras;
    const chapter = normalizeHotelCase(extras.hotel)?.active ? 'hotel'
      : normalizeBaggageCase(extras.baggage)?.active ? 'baggage'
      : normalizeTerminalState(extras.terminal)?.active ? 'terminal'
      : normalizeBusState(extras.bus)?.active ? 'bus' : null;
    const discardingCurrentForBackup = backup && id === this.slots.activeId;
    if (chapter && !await this.loadChapterWorld(chapter, !discardingCurrentForBackup)) return;
    if (!this.slotStillReviewed(id, reviewed)) return;
    if (this.state.phase !== 'start') {
      if (!discardingCurrentForBackup && !this.saveBeforeSlotChange()) return;
      if (!backup) this.restartToStartScreen();
    }
    const checkpoint = backup ? this.slots.recover(id, options, reviewed) : this.slots.activate(id, options);
    if (!checkpoint) {
      if (!this.slotStillReviewed(id, reviewed)) return;
      this.ui.showToast(this.slots.lastError || 'Simpanan tidak dapat dimuat.', 4000);
      return;
    }
    if (backup && this.state.phase !== 'start') this.restartToStartScreen(false);
    this.currentCheckpoint = checkpoint;
    this.pendingNewConfig = null;
    await this.continueCheckpoint();
  }
  private openSaveSlots():void {
    this.pendingNewConfig=null;this.pendingReplay=null;this.pendingBus=null;this.pendingTerminal=null;this.pendingBaggage=null;this.pendingHotel=null;
    if(this.state.phase!=='start'){this.pauseSession('Perjalanan disimpan sebelum memilih slot.');this.sessionUI.closePause();}
    this.slotsUI.open('manage');
  }
  private evidenceDestination(entry: AlbumPhoto): RoomId | null {
    if (entry.kind !== 'clue' || entry.runId !== this.runId || !this.episode.enabled ||
        (this.replayRun && replayRules(this.replayRun.config).hideWaypoints) ||
        this.bus?.active || this.terminal?.active || this.hotel?.active || this.baggage?.active || this.state.phase === 'start') return null;
    const destinations: Partial<Record<string, RoomId>> = {register:'storage', fuse_a:'genset', fuse_b:'genset',
      install:'atrium', evidence_seal:'parking', evidence_copy:'loading'};
    for (const station of EPISODE_STATIONS) {
      const room = destinations[station.id];
      if (room && entry.id === albumClueId(this.runId, `${this.runId}:${station.action}:${station.id}`)) return room;
    }
    return null;
  }
  private rememberMessage(message: ShiftMessage): void {
    if (!this.runId || this.restoringCheckpoint || !this.isActiveGameplayPhase()) return;
    const previous = this.messages[this.messages.length - 1];
    if (previous?.source === message.source && previous.text === message.text && previous.evidenceId === message.evidenceId) return;
    this.messages.push(message);
    if (this.messages.length > MESSAGE_LIMIT) this.messages.shift();
    this.requestCheckpoint();
  }
  private openGhostNotebook():void {
    const canMark=this.state.phase==='playing'&&!this.sessionPaused&&this.episode.enabled&&!this.hotel?.active&&!this.bus?.active&&!this.baggage?.active&&!this.terminal?.active;
    this.ghostNotebook.open(canMark);
  }
  private openConversationHistory():void {
    if(!this.sessionPaused)this.pauseSession('Riwayat percakapan');
    this.sessionUI.openHistory();
  }
  private recordAlbumClue(input: Parameters<InvestigationAlbumStore['upsertClue']>[0]): void {
    void this.album.write(() => this.album.upsertClue(input));
  }
  private openAlbum():void {
    this.albumUI.open(this.runId||undefined);
  }
  private mountExpansionHome():void {
    if(IS_DEMO||!this.replayUI)return;this.replayStore.syncProfile(this.profile);
    const anchor=document.querySelector('.lt-home-launch');if(!anchor)return;
    let section=document.getElementById('lt22-expansion-home');if(!section){section=document.createElement('details');section.id='lt22-expansion-home';section.style.cssText='margin:16px 0;padding:12px;border:1px solid #839679;border-radius:6px;background:#213a2d;color:#cedbb8;font:11px/1.7 monospace;';anchor.append(section);}
    const busUnlocked=this.replayStore.canStartBus();
    const endings=this.replayStore.completedBusEndings();
    section.innerHTML=`<summary>Pilih Bab · Arsip Ekspansi (52+ Kasus)</summary><div class="lt-home-chapters"><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="lt65-transit-open">Mulai Lorong yang Bergeser</button><button type="button" id="lt64-bottle-open">Mulai Botol yang Naik Sendiri</button><button type="button" id="lt63-pias-open">Mulai Tiga Menit Tanpa Tinta</button><button type="button" id="lt62-dock-open">Mulai Ketukan di Bawah Dermaga</button><button type="button" id="lt61-screen-open">Mulai Daun yang Kembali ke Hulu</button><button type="button" id="lt60-gauge-open">Mulai Garis Air di Pintu Bawah</button><button type="button" id="lt59-patrol-open">Mulai Cap di Gardu Kosong</button><button type="button" id="lt58-keyroom-open">Mulai Kunci yang Pulang Dua Kali</button><button type="button" id="lt57-workshop-open">Mulai Satu Takik Tanpa Bunyi</button><button type="button" id="lt56-queue-open">Mulai Nomor yang Dilewati</button><button type="button" id="lt55-complaint-open">Mulai Tembusan yang Tertinggal</button><button type="button" id="lt54-payroll-open">Mulai Upah yang Tertahan</button><button type="button" id="lt53-warehouse-open">Mulai Halaman Sisipan</button><button type="button" id="lt52-recording-open">Mulai Sudut yang Hilang</button><button type="button" id="lt51-renovation-open">Mulai Dinding yang Tidak Tercatat</button><button type="button" id="lt50-film-open">Mulai Bingkai yang Kosong</button><button type="button" id="lt49-bureau-open">Mulai Tabung Tanpa Pengirim</button><button type="button" id="lt47-print-open">Mulai Cetakan yang Terbalik</button><button type="button" id="lt46-shred-open">Mulai Sobekan yang Kembali</button><button type="button" id="lt45-loft-open">Mulai Langkah di Atas</button><button type="button" id="lt44-collar-open">Mulai Nama di Kerah</button><button type="button" id="lt43-meal-open">Mulai Bekal Meja Empat</button><button type="button" id="lt42-witness-open">Mulai Saksi yang Disela</button><button type="button" id="lt41-trail-open">Mulai Jejak yang Menunggu</button><button type="button" id="lt40-magnet-open">Mulai Kutub Berlawanan</button><button type="button" id="lt39-clock-open">Mulai Detik yang Tertinggal</button><button type="button" id="lt38-turn-open">Mulai Putaran Terakhir</button><button type="button" id="lt37-shade-open">Mulai Bayangan Kedua</button><button type="button" id="lt36-brake-open">Mulai Rem Terakhir</button><button type="button" id="lt35-rope-open">Mulai Ujung Tali</button><button type="button" id="lt34-mail-open">Mulai Alamat yang Hilang</button><button type="button" id="lt33-water-open">Mulai Genangan Terakhir</button><button type="button" id="lt27-hotel-open">Pintu Setengah</button><button type="button" id="lt31-echo-open">Ruang Gema</button><button type="button" id="lt30-platform-open">Penumpang Tanpa Berat</button><button type="button" id="lt30-hotel-legacy">Kisah Kamar 307 &amp; Servis Hotel</button><button type="button" id="lt26-baggage-open">Mulai Bagasi Tanpa Pemilik</button><button type="button" id="lt22-replay-open">Ulang Bab & Aturan Khusus</button><button type="button" id="lt22-bus-open" ${busUnlocked?'':'disabled'}>Bus Terakhir${busUnlocked?'':' · Terkunci'}</button></div><p>${busUnlocked?'Bus, warung persinggahan, dan depo menunggu setelah kisah gedung.':'Tamatkan Penunggu Jam Nol untuk membuka Bus Terakhir.'}</p><label for="lt23-terminal-history">Lanjutkan riwayat Bus Terakhir</label><select id="lt23-terminal-history" ${endings.length?'':'disabled'}>${endings.length?endings.map(ending=>`<option value="${ending}">${busEndingTitle(ending)}</option>`).join(''):'<option>Tamatkan Bus Terakhir dahulu</option>'}</select><button type="button" id="lt23-terminal-open" ${endings.length?'':'disabled'}>Terminal Sebelum Subuh${endings.length?'':' · Terkunci'}</button></div>`;
    for(const element of section.querySelectorAll<HTMLElement>('button,select'))element.style.cssText='min-height:42px;padding:10px;margin:4px 4px 4px 0;border:1px solid #b4be98;border-radius:4px;background:#3e6148;color:#f0ebc8;font:11px monospace;max-width:100%';
    section.querySelector('#lt65-transit-open')!.addEventListener('click',()=>this.queueHotel('transit'));
    section.querySelector('#lt64-bottle-open')!.addEventListener('click',()=>this.queueHotel('bottle'));
    section.querySelector('#lt63-pias-open')!.addEventListener('click',()=>this.queueHotel('pias'));
    section.querySelector('#lt62-dock-open')!.addEventListener('click',()=>this.queueHotel('dock'));
    section.querySelector('#lt61-screen-open')!.addEventListener('click',()=>this.queueHotel('screen'));
    section.querySelector('#lt60-gauge-open')!.addEventListener('click',()=>this.queueHotel('gauge'));
    section.querySelector('#lt59-patrol-open')!.addEventListener('click',()=>this.queueHotel('patrol'));
    section.querySelector('#lt58-keyroom-open')!.addEventListener('click',()=>this.queueHotel('keyroom'));
    section.querySelector('#lt57-workshop-open')!.addEventListener('click',()=>this.queueHotel('workshop'));
    section.querySelector('#lt56-queue-open')!.addEventListener('click',()=>this.queueHotel('queue'));
    section.querySelector('#lt55-complaint-open')!.addEventListener('click',()=>this.queueHotel('complaint'));
    section.querySelector('#lt54-payroll-open')!.addEventListener('click',()=>this.queueHotel('payroll'));
    section.querySelector('#lt53-warehouse-open')!.addEventListener('click',()=>this.queueHotel('warehouse'));
    section.querySelector('#lt52-recording-open')!.addEventListener('click',()=>this.queueHotel('recording'));
    section.querySelector('#lt51-renovation-open')!.addEventListener('click',()=>this.queueHotel('renovation'));
    section.querySelector('#lt50-film-open')!.addEventListener('click',()=>this.queueHotel('film'));
    section.querySelector('#lt49-bureau-open')!.addEventListener('click',()=>this.queueHotel('bureau'));
    section.querySelector('#lt47-print-open')!.addEventListener('click',()=>this.queueHotel('print'));
    section.querySelector('#lt46-shred-open')!.addEventListener('click',()=>this.queueHotel('shred'));
    section.querySelector('#lt45-loft-open')!.addEventListener('click', () => this.queueHotel('loft'));
    section.querySelector('#lt44-collar-open')!.addEventListener('click', () => this.queueHotel('collar'));
    section.querySelector('#lt43-meal-open')!.addEventListener('click', () => this.queueHotel('meal'));
    section.querySelector('#lt42-witness-open')!.addEventListener('click', () => this.queueHotel('witness'));
    section.querySelector('#lt41-trail-open')!.addEventListener('click', () => this.queueHotel('trail'));
    section.querySelector('#lt40-magnet-open')!.addEventListener('click', () => this.queueHotel('magnet'));
    section.querySelector('#lt39-clock-open')!.addEventListener('click', () => this.queueHotel('clock'));
    section.querySelector('#lt38-turn-open')!.addEventListener('click', () => this.queueHotel('turn'));
    section.querySelector('#lt37-shade-open')!.addEventListener('click', () => this.queueHotel('shade'));
    section.querySelector('#lt36-brake-open')!.addEventListener('click', () => this.queueHotel('brake'));
    section.querySelector('#lt35-rope-open')!.addEventListener('click', () => this.queueHotel('rope'));
    section.querySelector('#lt34-mail-open')!.addEventListener('click', () => this.queueHotel('mail'));
    section.querySelector('#lt33-water-open')!.addEventListener('click', () => this.queueHotel('water'));
    section.querySelector('#lt27-hotel-open')!.addEventListener('click', () => this.queueHotel());
    section.querySelector('#lt31-echo-open')!.addEventListener('click', () => this.queueHotel('echo'));
    section.querySelector('#lt30-platform-open')!.addEventListener('click', () => this.queueHotel('platform'));
    section.querySelector('#lt30-hotel-legacy')!.addEventListener('click', () => this.queueHotel('hotel'));
    section.querySelector('#lt26-baggage-open')!.addEventListener('click',()=>this.queueBaggage());
    section.querySelector('#lt22-replay-open')!.addEventListener('click',()=>this.replayUI.open());
    section.querySelector('#lt22-bus-open')!.addEventListener('click',()=>this.queueBus());
    section.querySelector('#lt23-terminal-open')!.addEventListener('click',()=>{const selected=(section!.querySelector('#lt23-terminal-history') as HTMLSelectElement).value as BusEnding;this.queueTerminal(selected);});
    const slot=this.currentCheckpoint?this.slots.list().find(s=>s.active):null;
    addChapterSearch(section,normalizeEpisode(this.currentCheckpoint?.extras.episode),slot?slot.label+' · '+slot.chapterTitle:null,()=>void this.continueCheckpoint(),normalizeHotelCase(this.currentCheckpoint?.extras.hotel));
    anchor.querySelector('#lt-home-adventure')?.before(section);
    const shared=decodeReplayConfig(new URL(window.location.href).searchParams.get('replay')??'');if(shared&&!this.sharedReplayHandled){this.sharedReplayHandled=true;queueMicrotask(()=>this.replayUI.open(shared));}
    if(!document.getElementById('lt22-integration-style')){const style=document.createElement('style');style.id='lt22-integration-style';style.textContent='body.is-printworks23 #lt20-objective{display:none!important}body.is-bus22 #lt-crew-toggle,body.is-bus22 #lt-crisis-toggle,body.is-bus22 #lt-investigation-toggle,body.is-bus22 #lt-nightwatch-toggle,body.is-bus22 .lt-crew-widget,body.is-bus22 .lt-crisis-widget,body.is-bus22 .lt-nightwatch-widget,body.is-bus22 #lt-tutorial-chip,body.is-bus22 #lt20-objective,body.is-bus22:not(.is-hotel27) #lt-stealth21,body.is-bus22 #lt-ghost-guide,body.is-bus22 #lt-hide22,body.is-bus22 #lt-finale-objective,body.is-bus22 .lt-led-board,body.is-bus22 #lt-hud-seed{display:none!important}#lt22-replay-run{position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:31;max-width:60vw;padding:5px 8px;border:1px solid #91a282;border-radius:4px;background:#18362be8;color:#e3dfba;font:9px/1.5 monospace;pointer-events:none}@media(max-height:500px){#lt22-replay-run{top:auto;bottom:3px;max-width:45vw}}';document.head.append(style);}
  }
  private queueReplay(config:ReplayConfig):void {
    this.pendingHotel = null; this.pendingBaggage = null;
    this.replayUI.close();if(!this.replayStore.unlockedChapters().includes(config.chapter)){this.ui.showToast('Capai bab itu dalam perjalanan utama terlebih dahulu.',4000);return;}
    this.pendingReplay=config;this.pendingBus=null;this.pendingTerminal=null;this.pendingNewConfig={...this.config,episodeMode:true,difficulty:config.difficulty,challengeSeed:config.seed,gameMode:'normal',activePerks:[]};this.slotsUI.open('new');
  }
  private queueBus():void {
    this.pendingHotel = null; this.pendingBaggage = null;
    if(!this.replayStore.canStartBus()){this.ui.showToast('Tamatkan episode Penunggu Jam Nol untuk membuka Bus Terakhir.',4500);return;}
    this.pendingReplay=null;this.pendingBus={seed:generateRandomSeed(),difficulty:this.config.difficulty??'story'};this.pendingNewConfig={...this.config,episodeMode:true,gameMode:'normal',challengeSeed:this.pendingBus.seed,activePerks:[]};this.slotsUI.open('new');
  }
  private beginReplay(config:ReplayConfig):void {
    const run=this.replayStore.createRun(config);if(!run){this.ui.showToast(this.replayStore.lastError,5000);this.restartToStartScreen();return;}
    const prepared=buildReplayStart(config);if(!prepared){this.ui.showToast('Konfigurasi bab tidak dapat dipersiapkan.',4000);this.restartToStartScreen();return;}
    this.opening=createEpisodeOpening(true);
    this.replayRun=run;this.runId=run.id;this.episode=prepared.episode;this.outdoor=prepared.outdoor;
    this.state.cameraBattery=prepared.equipment.initialCamera;this.state.caffeine=prepared.equipment.initialCaffeine;this.state.sanity=100;this.episode.bolts=prepared.equipment.initialBolts;
    this.state.anomalyPhotosCaptured=this.episode.photos.length;this.state.activePerks=[];
    const doors=this.world.getRoomDoorStates?.()??[];this.world.restoreRoomDoorStates?.(doors.map(d=>prepared.openDoors.includes(d.id)?{...d,open:true,amount:1}:d));
    this.syncEpisodeWorld();this.controls.setWorldData(this.world.colliders,this.world.interactables,this.world.roomBounds);this.controls.resetPose(new THREE.Vector3(prepared.pose.x,1.65,prepared.pose.z),prepared.pose.yaw);this.state.playerPos=this.controls.getPlayerPos();this.episodeHorror.reset(this.episode.seed,this.episode.elapsed);this.episodeHorror.grantCalm('lift');
    this.ui.showToast('Tantangan bab dimulai. Skor dan aturan tersimpan terpisah; hadiah profil tidak dibayar dari pengulangan bab.',6000);this.requestCheckpoint();
  }
  private replayBoundaryReached():boolean {
    if(!this.replayRun||this.replayRun.finished)return false;const chapter=this.replayRun.config.chapter;
    return chapter==='office'?this.episode.card:chapter==='basement'?this.episode.report:chapter==='rooftop'?this.episode.finished:this.outdoor.finished;
  }
  private finishReplay():void {
    if(!this.replayRun)return;const result=this.replayStore.completeRun(this.replayRun);if(result.ok)this.clearRunCheckpoint();
    this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();this.state.phase='victory';this.audio.setAmbientTension(false);this.replayUI.showResult(result);
  }
  private enterJourneyStop(stop: JourneyStop): void {
    // The next scene always inherits this slot's seed, choices and difficulty.
    this.state.floor = this.state.team.floor;
    if (stop === 'bus') {
      this.beginBus(this.bus ?? createBusState(this.episode.seed, this.episode.difficulty));
    } else {
      const bus = this.bus;
      const terminal = this.terminal ?? (bus?.ending && createTerminalState(bus.ending, bus.seed, bus.difficulty));
      if (!terminal) return;
      this.terminalUI?.closeEnding();
      this.beginTerminal(terminal, stop === 'platform' ? { x: 3, z: -7.9, yaw: Math.PI } : undefined);
    }
    this.journey.pending = null;
    this.syncSessionClocksPaused();
    this.requestCheckpoint();
  }

  private async travelOnward(stop: JourneyStop): Promise<void> {
    if (this.journeyTravelBusy) return;
    this.journeyTravelBusy = true;
    try {
      if (!this.saveRunCheckpoint()) {
        this.ui.showToast('Simpanan belum dapat ditulis. Coba simpan lagi.', 4500);
        return;
      }
      if (!await this.loadChapterWorld(stop === 'bus' ? 'bus' : 'terminal')) return;
      this.enterJourneyStop(stop);
    } finally { this.journeyTravelBusy = false; }
  }

  private beginBus(saved:BusState,pose?:{x:number;z:number;yaw:number}):void {
    if (this.hotel) this.hotel.active = false;
    if (this.baggage) this.baggage.active = false;
    this.hotelWorld?.reset(); this.hotelSpatial?.stopAll();
    this.baggageWorld?.reset(); this.baggageSpatial?.stopAll();
    document.body.classList.remove('is-hotel27','is-baggage26','is-terminal23');
    this.closeFinale();this.episodeUI.close();this.routingUI.close();this.cleanupCurrentAnomaly();this.state.activeAnomaly=null;this.state.hasAnomaly=false;
    this.bus=saved;this.replayRun=null;this.episode.enabled=false;this.outdoor.active=false;this.state.phase='playing';this.state.timeString='04:20';this.state.phoneRinging=false;this.state.sidakActive=false;if(!pose){this.state.sanity=Math.max(50,this.state.sanity);this.state.caffeine=Math.max(60,this.state.caffeine);}
    this.busWorld?.setState(saved);this.syncEpisodeWorld();this.controls.setWorldData(this.busWorld?.colliders,this.busWorld?.interactables,this.busWorld?.bounds);
    const safe=pose&&this.busWorld?.isFree(pose);this.controls.resetPose(safe?new THREE.Vector3(pose.x,1.65,pose.z):this.busWorld?.spawn,safe?pose.yaw:this.busWorld?.spawnRotationY);
    this.state.playerPos=this.controls.getPlayerPos(); localFloorMap.update('bus', this.state.playerPos);this.controls.enabled=this.canEnableControls();document.body.classList.add('is-bus22');this.roomsUI.setObjective(null);this.ui.showHUD(this.state,this.config);this.busUI.update(saved,true,this.state.playerPos);
    this.ui.showToast('Bus Terakhir · Baca manifest di bangku bus, cari karcis di warung, lalu cocokkan trayek di depo. T: tunjukkan karcis. I: catatan.',6500);this.requestCheckpoint();
  }
  private handleBusAction(id:BusAction):void {
    if(!this.bus?.active||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    if(id!=='show_ticket'&&id!=='hint'){const station=BUS_STATIONS.find(s=>s.id===id),p=this.controls.getPlayerPos();if(!station||Math.hypot(p.x-station.x,p.z-station.z)>station.radius+.2)return;}
    const before=JSON.stringify(this.bus);
    const effect=busAction(this.bus,id);if(id!=='hint'&&id!=='show_ticket')this.rememberChange(before,this.bus,effect.message);this.ui.showToast(effect.message,6000);this.busWorld?.setState(this.bus);this.busUI.update(this.bus,true,this.controls.getPlayerPos());this.requestCheckpoint();
    if(effect.cue)this.audio.play(effect.cue==='bell'?'phone_ring':'radio_switch');
    if(effect.finish){
      this.replayStore.recordBusEnding(this.bus.ending!);
      this.journey.pending='terminal'; this.state.phase='victory';
      this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();
      this.saveRunCheckpoint(); this.busUI.showEnding(this.bus);
    }
  }
  private exitBus():void {
    if(this.bus?.active&&!this.saveRunCheckpoint()){this.ui.showToast('Perjalanan belum tersimpan. Coba lagi setelah ruang penyimpanan tersedia.',4500);return;}this.restartToStartScreen();
  }
  private importBaggageOutcomes(): void {
    for (const slot of this.slots.list()) {
      if (slot.status === 'empty' || slot.status === 'corrupt') continue;
      const checkpoint = this.slots.read(slot.id);
      const baggage = normalizeBaggageCase(checkpoint?.extras.baggage);
      if (!checkpoint || !baggage?.finished || !baggage.ending) continue;
      this.journeyOutcomes.recordBaggage({
        runId: checkpoint.runId, seed: baggage.seed, ending: baggage.ending,
      }, checkpoint.savedAt);
    }
  }

  private newHotelCase(seed: string, difficulty: HotelState['difficulty'], entry: 'transit' | 'bottle' | 'pias' | 'dock' | 'screen' | 'gauge' | 'patrol' | 'keyroom' | 'workshop' | 'queue' | 'complaint' | 'warehouse' | 'payroll' | 'recording' | 'renovation' | 'film' | 'bureau' | 'print' | 'shred' | 'loft' | 'collar' | 'meal' | 'witness' | 'trail' | 'magnet' | 'clock' | 'turn' | 'shade' | 'brake' | 'rope' | 'mail' | 'water' | 'shutter' | 'echo' | 'platform' | 'hotel' = 'hotel'): HotelState {
    this.importBaggageOutcomes();
    const hotel = createHotelCase(seed, difficulty);
    hotel.platform.started = entry === 'platform';
    hotel.echo.started = entry === 'echo';
    hotel.shutter.started = entry === 'shutter';
    hotel.water.started = entry === 'water';
    hotel.mail.started = entry === 'mail';
    hotel.rope.started = entry === 'rope';
    hotel.brake.started = entry === 'brake';
    hotel.shade.started = entry === 'shade';
    hotel.turn.started = entry === 'turn';
    hotel.clock.started = entry === 'clock';
    hotel.transit.reference=entry==='transit';hotel.transit.entered=hotel.transit.reference;
    hotel.bottle.reference=entry==='bottle';
    hotel.pias.reference=entry==='pias';
    hotel.dock.reference=entry==='dock';
    hotel.screen.reference=entry==='screen';
    hotel.gauge.reference=entry==='gauge';
    hotel.patrol.reference=entry==='patrol';
    hotel.keyroom.reference=entry==='keyroom';
    hotel.workshop.reference=entry==='workshop';
    hotel.queue.reference=entry==='queue';
    hotel.complaint.reference=entry==='complaint';
    hotel.payroll.warehouse=entry==='warehouse';
    hotel.payroll.reference=entry==='payroll';
    hotel.recording.started=entry==='recording';
    hotel.renovation.started=entry==='renovation';
    hotel.film.started=entry==='film';
    hotel.bureau.started=entry==='bureau';
    hotel.print.started=entry==='print';
    hotel.shred.started=entry==='shred';
    hotel.loft.started = entry === 'loft';
    hotel.collar.started = entry === 'collar';
    hotel.meal.started = entry === 'meal';
    hotel.witness.started = entry === 'witness';
    hotel.trail.started = entry === 'trail';
    hotel.magnet.started = entry === 'magnet';
    hotel.focus = entry === 'hotel' ? 'auto' : entry;
    hotel.baggageOutcome = this.baggage?.finished && this.baggage.ending
      ? this.baggage.ending : this.journeyOutcomes.getBaggage()?.ending ?? null;
    return hotel;
  }

  private queueHotel(entry: 'transit' | 'bottle' | 'pias' | 'dock' | 'screen' | 'gauge' | 'patrol' | 'keyroom' | 'workshop' | 'queue' | 'complaint' | 'warehouse' | 'payroll' | 'recording' | 'renovation' | 'film' | 'bureau' | 'print' | 'shred' | 'loft' | 'collar' | 'meal' | 'witness' | 'trail' | 'magnet' | 'clock' | 'turn' | 'shade' | 'brake' | 'rope' | 'mail' | 'water' | 'shutter' | 'echo' | 'platform' | 'hotel' = 'shutter'): void {
    this.importBaggageOutcomes();
    this.pendingReplay = null; this.pendingBus = null; this.pendingTerminal = null; this.pendingBaggage = null;
    const home = this.ui.getStartConfig();
    this.pendingHotel = { seed: home.challengeSeed ?? generateRandomSeed(), difficulty: home.difficulty ?? 'story', entry };
    this.pendingNewConfig = { ...home, episodeMode: false, gameMode: 'normal', challengeSeed: this.pendingHotel.seed, activePerks: [] };
    this.slotsUI.open('new');
  }

  private async enterHotelFromTerminal(): Promise<void> {
    if (!this.terminal?.active || !this.canEnableControls() || this.terminal.era !== 'present' || !this.terminal.latch) return;
    if (!await this.loadChapterWorld('hotel')) return;
    const hotel = this.hotel ?? createHotelCase(this.terminal.seed, this.terminal.difficulty);
    hotel.baggageOutcome = this.baggage?.ending ?? null;
    hotel.returnTo = 'terminal';
    this.beginHotel(hotel);
  }

  private beginHotel(saved: HotelState, pose?: { x: number; z: number; yaw: number }, crouching = false): void {
    this.closeFinale(); this.episodeUI.close(); this.routingUI.close(); this.terminalUI?.closeNotes();
    this.busUI?.reset(); this.replayRun = null;
    this.baggageWorld?.close(); this.baggageWorld?.reset(); this.baggageSpatial?.stopAll();
    if (this.baggage) this.baggage.active = false;
    this.cleanupCurrentAnomaly(); this.state.activeAnomaly = null; this.state.hasAnomaly = false;
    this.hotel = saved; saved.active = true;
    if (saved.returnTo !== 'terminal') { this.terminalUI?.reset(); this.terminal = null; }
    this.episode.enabled = false; this.episode.hiding = null; this.outdoor.active = false;
    this.state.phase = 'playing'; this.state.timeString = saved.transit.reported?'14:00':saved.transit.reference||saved.bottle.reported?'13:45':saved.bottle.reference||saved.pias.reported?'13:30':saved.pias.reference||saved.dock.reported?'13:15':saved.dock.reference||saved.screen.reported?'13:00':saved.screen.reference||saved.gauge.reported?'12:45':saved.gauge.reference||saved.patrol.reported?'12:30':saved.patrol.reference||saved.keyroom.reported?'12:15':saved.keyroom.reference||saved.workshop.reported?'12:00':saved.workshop.reference||saved.queue.reported?'11:45':saved.queue.reference||saved.complaint.reported?'11:30':saved.complaint.reference||saved.payroll.reported?'11:15':saved.payroll.reference||saved.payroll.attendance?'11:00':saved.payroll.warehouse?'10:45':saved.recording.reported?'10:45':saved.recording.started?'10:30':saved.renovation.reported?'10:30':saved.renovation.started?'10:15':saved.film.reported?'10:15':saved.film.started?'10:00':saved.bureau.reported?'10:00':saved.bureau.started?'09:45':saved.print.reportRead?'09:45':saved.print.started?'09:30':saved.shred.reportRead?'09:30':saved.shred.started?'09:15':saved.loft.reportRead ? '09:15' : saved.loft.started ? '09:00' : saved.collar.reportRead ? '09:00' : saved.collar.started ? '08:45' : saved.meal.reportRead ? '08:45' : saved.meal.started ? '08:30' : saved.witness.reportRead ? '08:30' : saved.witness.started ? '08:15' : saved.trail.reportRead ? '08:15' : saved.trail.started ? '08:00' : saved.magnet.reportRead ? '08:00' : saved.magnet.started ? '07:45' : saved.clock.reportRead ? '07:45' : saved.clock.started ? '07:30' : saved.turn.reportRead ? '07:30' : saved.turn.started ? '07:15' : saved.shade.reportRead ? '07:15' : saved.shade.started ? '07:00' : saved.brake.reportRead ? '07:00' : saved.brake.started ? '06:45' : saved.rope.reportRead ? '06:45' : saved.rope.started ? '06:30' : saved.mail.reportRead ? '06:30' : saved.mail.started ? '06:15' : saved.water.reportRead ? '06:15' : (saved.shutter.dawn || saved.water.started) ? '06:00' : '05:00';
    this.state.phoneRinging = false; this.state.sidakActive = false;
    this.allocatePrintPhotoAllowance();
    this.hotelWorld?.setState(saved); this.syncEpisodeWorld();
    this.controls.setWorldData(this.hotelWorld?.colliders, this.hotelWorld?.interactables, this.hotelWorld?.bounds, this.hotelWorld?.walkable);
    const safe = pose && this.hotelWorld?.isFree(pose, crouching);
    const cashSpawn=saved.dock.aboard?{x:saved.dock.x,z:boatZ,yaw:pose?.yaw??0}:saved.transit.entered?transitEntry:saved.bottle.reference||saved.bottle.entered?bottleEntry:saved.pias.reference||saved.pias.entered?piasEntry:saved.dock.reference||saved.dock.entered?dockEntry:saved.screen.reference||saved.screen.entered?screenEntry:saved.gauge.reference||saved.gauge.entered?gaugeEntry:saved.patrol.reference||saved.patrol.entered?patrolEntry:saved.keyroom.reference||saved.keyroom.entered?keyEntry:saved.workshop.reference||saved.workshop.entered?workshopEntry:saved.queue.reference||saved.queue.entered?queueEntry:saved.complaint.reference||saved.complaint.started?complaintEntry:saved.payroll.reference||saved.payroll.attendance?payrollEntry:saved.payroll.warehouse?warehouseEntry:null;
    const entryYaw = cashSpawn?cashSpawn.yaw:saved.recording.started?this.hotelWorld.recordingSpawn.yaw:saved.renovation.started?this.hotelWorld.renovationSpawn.yaw:saved.film.started?this.hotelWorld.filmSpawn.yaw:saved.bureau.started?this.hotelWorld.bureauSpawn.yaw:saved.print.started?this.hotelWorld.printSpawn.yaw:saved.shred.started?this.hotelWorld.shredSpawn.yaw:saved.loft.started ? this.hotelWorld.loftSpawn.yaw : saved.collar.started ? this.hotelWorld.collarSpawn.yaw : saved.meal.started ? this.hotelWorld.mealSpawn.yaw : saved.witness.started ? this.hotelWorld.witnessSpawn.yaw : saved.trail.started ? this.hotelWorld.trailSpawn.yaw : saved.magnet.started ? this.hotelWorld.magnetSpawn.yaw : saved.clock.started ? this.hotelWorld.clockSpawn.yaw : saved.turn.started ? this.hotelWorld.turnSpawn.yaw : saved.shade.started ? this.hotelWorld.shadeSpawn.yaw : saved.brake.started ? this.hotelWorld.brakeSpawn.yaw : saved.rope.started ? this.hotelWorld.ropeSpawn.yaw : saved.mail.started ? this.hotelWorld.mailSpawn.yaw : saved.water.started ? this.hotelWorld.waterSpawn.yaw : saved.shutter.started ? Math.atan2(30 - 35, 11 - 9) : saved.echo.started ? Math.atan2(30 - 31, 11 - 0) : saved.platform.started ? Math.atan2(30 - 35, 11 - 9) : this.hotelWorld?.spawnRotationY;
    this.controls.resetPose(safe ? new THREE.Vector3(pose.x, 1.65, pose.z) : cashSpawn?new THREE.Vector3(cashSpawn.x,1.65,cashSpawn.z):saved.recording.started?new THREE.Vector3(this.hotelWorld.recordingSpawn.x,1.65,this.hotelWorld.recordingSpawn.z):saved.renovation.started?new THREE.Vector3(this.hotelWorld.renovationSpawn.x,1.65,this.hotelWorld.renovationSpawn.z):saved.film.started?new THREE.Vector3(this.hotelWorld.filmSpawn.x,1.65,this.hotelWorld.filmSpawn.z):saved.bureau.started?new THREE.Vector3(this.hotelWorld.bureauSpawn.x,1.65,this.hotelWorld.bureauSpawn.z):saved.print.started?new THREE.Vector3(this.hotelWorld.printSpawn.x,1.65,this.hotelWorld.printSpawn.z):saved.shred.started?new THREE.Vector3(this.hotelWorld.shredSpawn.x,1.65,this.hotelWorld.shredSpawn.z):saved.loft.started ? new THREE.Vector3(this.hotelWorld.loftSpawn.x,1.65,this.hotelWorld.loftSpawn.z) : saved.collar.started ? new THREE.Vector3(this.hotelWorld.collarSpawn.x,1.65,this.hotelWorld.collarSpawn.z) : saved.meal.started ? new THREE.Vector3(this.hotelWorld.mealSpawn.x,1.65,this.hotelWorld.mealSpawn.z) : saved.witness.started ? new THREE.Vector3(this.hotelWorld.witnessSpawn.x,1.65,this.hotelWorld.witnessSpawn.z) : saved.trail.started ? new THREE.Vector3(this.hotelWorld.trailSpawn.x,1.65,this.hotelWorld.trailSpawn.z) : saved.magnet.started ? new THREE.Vector3(this.hotelWorld.magnetSpawn.x,1.65,this.hotelWorld.magnetSpawn.z) : saved.clock.started ? new THREE.Vector3(this.hotelWorld.clockSpawn.x,1.65,this.hotelWorld.clockSpawn.z) : saved.turn.started ? new THREE.Vector3(this.hotelWorld.turnSpawn.x,1.65,this.hotelWorld.turnSpawn.z) : saved.shade.started ? new THREE.Vector3(this.hotelWorld.shadeSpawn.x,1.65,this.hotelWorld.shadeSpawn.z) : saved.brake.started ? new THREE.Vector3(this.hotelWorld.brakeSpawn.x,1.65,this.hotelWorld.brakeSpawn.z) : saved.rope.started ? new THREE.Vector3(this.hotelWorld.ropeSpawn.x,1.65,this.hotelWorld.ropeSpawn.z) : saved.mail.started ? new THREE.Vector3(this.hotelWorld.mailSpawn.x,1.65,this.hotelWorld.mailSpawn.z) : saved.water.started ? new THREE.Vector3(this.hotelWorld.waterSpawn.x, 1.65, this.hotelWorld.waterSpawn.z) : this.hotelWorld?.spawn, safe ? pose.yaw : entryYaw);
    this.controls.setGroundHeight(this.hotelWorld?.groundHeightAt(this.controls.getPlayerPos()));
    this.state.playerPos = this.controls.getPlayerPos(); localFloorMap.update('hotel', this.state.playerPos, this.hotelWorld?.getCurrentFloor(),saved.loft); this.controls.enabled = this.canEnableControls();
    document.body.classList.add('is-bus22', 'is-hotel27');
    document.body.classList.remove('is-terminal23', 'is-baggage26');
    this.roomsUI.setObjective(null); this.ui.showHUD(this.state, this.config);
    this.hotelWorld?.update(0, this.simulationElapsed, { active: true, player: this.state.playerPos, flashlight: this.state.flashlightMode !== 'off', crouching: this.controls.isCrouching(), reduced: this.reducedEffects, manualLook: this.controls.getLookRevision() });
    const compactResume=pose&&saved.focus==='screen'&&this.focusUI.compactTouch;
    if(compactResume)this.focusUI.repeatObjective();
    else this.ui.showToast(pose ? hotelCaseTitle(saved)+' · '+hotelObjective(saved).detail : cashSpawn?hotelObjective(saved).detail:saved.recording.started?'Sudut yang Hilang · Baca daftar rekaman di ujung ruang simpan S-4.':saved.renovation.started?'Dinding yang Tidak Tercatat · Periksa catatan Ratri di dekat pintu servis Loket B.':saved.film.started?'Bingkai yang Kosong · Periksa indeks Loket B di meja pertama.':saved.bureau.started?'Tabung Tanpa Pengirim · Periksa salinan register di loket penerimaan.':saved.print.started?'Cetakan yang Terbalik · Baca petunjuk relief serta spesimen, lalu amati Juru Cetak dari sisi aman.':saved.shred.started?'Sobekan yang Kembali · Baca rujukan dan aturan mode servis. Amati Penjaga melalui pos aman sebelum mengoperasikan baki.':saved.loft.started ? 'Langkah di Atas · Baca penerimaan dan petunjuk tangga. Amati Penunggu Balok dari pos bawah sebelum naik.' : saved.collar.started ? 'Nama di Kerah · Baca tugas penerimaan, periksa manset serta tambalan dan kenakan seragam sebelum memanggil Pemeriksa.' : saved.meal.started ? 'Bekal Meja Empat · Baca kupon dan catatan dapur, lalu amati sajian terbuka serta tertutup dari sisi aman.' : saved.witness.started ? 'Saksi yang Disela · Baca tugas penerimaan dan amati Saksi Pucat dari balik kaca. Wawancara dapat dibaca dan diulang tanpa batas waktu.' : saved.trail.started ? 'Jejak yang Menunggu · Baca pos penitipan dan amati Pemungut Jejak dari pagar sebelum menyusun tapak basah.' : saved.magnet.started ? 'Kutub Berlawanan · Baca tugas pos kumparan dan amati tarik–tolak dari balik pagar sebelum memasuki rel.' : saved.clock.started ? 'Detik yang Tertinggal · Baca tugas pos jam dan amati Penjaga dari balik pagar sebelum menjalankan pendulum.' : saved.turn.started ? 'Putaran Terakhir · Baca tugas di lobi barat dan amati kompartemen dua sebelum masuk lantai putar.' : saved.shade.started ? 'Bayangan Kedua · Baca tugas di pos kanopi dan amati batas teduh dari sisi terang.' : saved.brake.started ? 'Rem Terakhir · Baca buku pos dan amati gerobak dari balik kaca sebelum masuk lintasan.' : saved.rope.started ? 'Ujung Tali · Baca papan pos pengerek dan amati tali dari pagar aman sebelum masuk balai.' : saved.mail.started ? 'Alamat yang Hilang · Bawa surat ke loket masuk. Amati sosok dari bilik aman sebelum mengubah nomor tujuan.' : saved.water.started ? 'Genangan Terakhir · Ikuti bunyi bel ke titian inspeksi. Amati air dari beton kering.' : saved.shutter.started ? 'Pintu Setengah · Masuk pos lalu lewati pintu utara. Ikuti penyeberangan ke timur menuju bengkel. Baca papan perkakas di dalam.' : saved.echo.started ? 'Ruang Gema · Ikuti gang samping pos ke penyeberangan utara. Masuk sayap arsip dan ambil perekam dari bilik aman.' : saved.platform.started ? 'Penumpang Tanpa Berat · Ikuti papan POS PEMERIKSAAN di peron. Amati papan pijak dari balik pagar sebelum membuka palang.' : 'Tamu Kamar 307 · Seberangi gang ke penginapan. Baca buku tamu di lobi.', 5000);
    this.requestCheckpoint();
  }

  /** The next hotel chapter gets its own shot allowance, once per saved run. */
  private allocatePrintPhotoAllowance(): void {
    if (!this.hotel?.active || !this.hotel.print.briefed) return;
    const owner = this.runId + ':hotel_print47';
    if (this.hotelPhotoQuotaOwner === owner) return;
    this.hotelPhotoQuotaOwner = owner;
    this.state.cameraBattery = this.hasPerk('perk_kamera_pro') ? 4 : 2;
    this.state.photosTaken = 0;
    this.syncCameraModeReady();
  }

  private handleHotelAction(action: HotelAction): void {
    const allowed = this.state.phase === 'playing' || this.state.phase === 'conversation' && this.hotelWorld?.isOpen();
    if (!this.hotel?.active || !allowed || this.sessionPaused || this.uiOverlayOpen || this.isTransitioningFloor) return;
    const before = JSON.stringify(this.hotel);
    const effect = this.hotelWorld?.interact(action);
    if (effect.ok && action.kind === 'print' && action.action === 'briefing') this.allocatePrintPhotoAllowance();
    if (effect.ok && action.kind !== 'hint' && (!['recording','payroll','complaint','queue','workshop','keyroom','patrol','gauge','screen','dock','pias','bottle','transit'].includes(action.kind)||effect.message)) this.rememberChange(before, this.hotel, effect.message);
    const reflectionHint=effect.ok&&action.kind==='dock'&&action.action==='shutter'&&this.hotel.dock.signal.phantom&&this.focusUI.compactTouch;
    if(reflectionHint)this.focusUI.showBriefHint('Lihat air di kiri lentera');
    const wellWindow=effect.ok&&action.kind==='bottle'&&(action.action==='upper'||action.action==='lower')&&this.focusUI.compactTouch;
    if(wellWindow){
      const v=this.hotel.bottle;
      const hint=action.action==='lower'&&v.haunt==='rising'?'Botol naik · ikuti ke kaca atas':action.action==='upper'&&v.haunt==='seen'?'Tangan basah di balik botol':(action.action==='upper'?'Rahang atas · takik 1':'Rahang bawah · takik 4')+' · Keranjang '+v.notch;
      this.focusUI.showBriefHint(hint);
    }
    if (effect.message && !wellWindow && !reflectionHint && !(action.kind === 'echo' && ['record','stop','play'].includes(action.action)) && action.kind !== 'focus' && !((action.kind==='transit'||action.kind==='bottle'||action.kind==='pias'||action.kind==='dock'||action.kind==='screen'||action.kind==='gauge'||action.kind==='patrol'||action.kind==='keyroom'||action.kind==='workshop'||action.kind==='queue'||action.kind==='complaint'||action.kind==='payroll'||action.kind==='film'||action.kind==='renovation'||action.kind==='recording')&&this.hotelWorld?.isOpen())) this.ui.showToast(effect.message, 5000);
    if (effect.ok || (action.kind==='witness'||action.kind==='meal'||action.kind==='collar'||action.kind==='loft'||action.kind==='shred'||action.kind==='print')&&before!==JSON.stringify(this.hotel)) this.requestCheckpoint();
  }

  private async exitHotel(at?: 'peron'): Promise<void> {
    if (!this.hotel?.active) return;
    if (!at) {
      if (this.saveRunCheckpoint()) this.restartToStartScreen();
      else this.ui.showToast('Simpanan belum dapat ditulis. Coba simpan lagi.', 4500);
      return;
    }
    if (this.hotel.returnTo === 'terminal' && this.terminal) {
      if (!await this.loadChapterWorld('terminal')) return;
      this.hotelWorld?.close(); this.hotel.active = false;
      this.beginTerminal(this.terminal, { x: 3, z: -7.9, yaw: Math.PI });
      this.requestCheckpoint();
      return;
    }
    await this.travelOnward('bus');
  }

  private queueBaggage():void {
    this.pendingHotel = null; this.pendingBaggage = null;
    this.pendingReplay=null;this.pendingBus=null;this.pendingTerminal=null;
    const home=this.ui.getStartConfig();
    this.pendingBaggage={seed:home.challengeSeed??generateRandomSeed(),difficulty:home.difficulty??'story'};
    this.pendingNewConfig={...home,episodeMode:false,gameMode:'normal',challengeSeed:this.pendingBaggage.seed,activePerks:[]};this.slotsUI.open('new');
  }
  private async enterBaggageFromTerminal(at:'waiting'|'peron'):Promise<void> {
    if(!this.terminal?.active||!this.canEnableControls())return;
    if (!await this.loadChapterWorld('baggage')) return;
    const state=this.baggage??createBaggageCase(this.terminal.seed,this.terminal.difficulty);state.returnTo='terminal';state.active=true;
    const pose=at==='peron'?{x:4,z:-11,yaw:Math.PI}:this.baggageWorld?.terminalEntrance;
    this.beginBaggage(state,pose);
  }
  private beginBaggage(saved:BaggageState,pose?:{x:number;z:number;yaw:number}):void {
    if (this.hotel) this.hotel.active = false; this.hotelWorld?.reset(); this.hotelSpatial?.stopAll(); document.body.classList.remove('is-hotel27');
    this.closeFinale();this.episodeUI.close();this.routingUI.close();this.terminalUI?.closeNotes();this.busUI?.reset();this.replayRun=null;
    this.cleanupCurrentAnomaly();this.state.activeAnomaly=null;this.state.hasAnomaly=false;this.baggage=saved;this.baggage.active=true;
    if(saved.returnTo!=='terminal'){this.terminalUI?.reset();this.terminal=null;}
    this.episode.enabled=false;this.episode.hiding=null;this.outdoor.active=false;this.state.phase='playing';this.state.timeString='04:55';this.state.phoneRinging=false;this.state.sidakActive=false;
    this.baggageWorld?.setState(saved);this.syncEpisodeWorld();
    this.controls.setWorldData(this.baggageWorld?.colliders,this.baggageWorld?.interactables,this.baggageWorld?.bounds,this.baggageWorld?.walkable);
    const safe=pose&&this.baggageWorld?.isFree(pose);
    this.controls.resetPose(safe?new THREE.Vector3(pose.x,1.65,pose.z):this.baggageWorld?.spawn,safe?pose.yaw:this.baggageWorld?.spawnRotationY);
    this.state.playerPos=this.controls.getPlayerPos(); localFloorMap.update('baggage', this.state.playerPos);this.controls.enabled=this.canEnableControls();
    document.body.classList.add('is-bus22','is-baggage26');document.body.classList.remove('is-terminal23');
    this.roomsUI.setObjective(null);this.ui.showHUD(this.state,this.config);
    this.baggageWorld?.update(0,this.simulationElapsed,{active:true,player:this.state.playerPos,flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects});
    this.ui.showToast('Bagasi Tanpa Pemilik · Masuki loket klaim dan baca manifest. I membuka catatan, E memeriksa benda di dekatmu.',6500);this.requestCheckpoint();
  }
  private handleBaggageAction(action:BaggageAction):void {
    const phaseAllowed=this.state.phase==='playing'||this.state.phase==='conversation'&&this.baggageWorld?.isOpen();
    if(!this.baggage?.active||!phaseAllowed||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const before=JSON.stringify(this.baggage),effect=this.baggageWorld?.interact(action);
    if(effect.ok&&action.kind!=='hint')this.rememberChange(before,this.baggage,effect.message);
    if (effect.ok && this.baggage.finished && this.baggage.ending && ['deliver_rini', 'deliver_clerk'].includes(action.kind)) {
      if (this.hotel) this.hotel.baggageOutcome = this.baggage.ending;
      if (!this.journeyOutcomes.recordBaggage({
        runId: this.runId, seed: this.baggage.seed, ending: this.baggage.ending,
      })) this.ui.showToast('Pilihan tersimpan di perjalanan ini. Riwayat antarbab belum dapat ditulis.', 5000);
    }
    this.ui.showToast(effect.message,6500);if(effect.ok)this.requestCheckpoint();
  }
  private async exitBaggage(at?:'waiting'|'peron'):Promise<void> {
    if(!this.baggage?.active)return;
    if(at&&this.baggage.returnTo==='terminal'&&this.terminal){
      if (!await this.loadChapterWorld('terminal')) return;
      this.baggageWorld?.close();this.hotelWorld?.close();this.baggage.active=false;
      const pose=at==='peron'&&this.terminal.latch?{x:7.5,z:-5.1,yaw:Math.PI/2}:{x:7.5,z:7.7,yaw:Math.PI/2};
      this.beginTerminal(this.terminal,pose);this.requestCheckpoint();return;
    }
    if (at) { await this.travelOnward('bus'); return; }
    if(!this.saveRunCheckpoint()){this.ui.showToast('Simpanan belum dapat ditulis. Coba simpan lagi.',4500);return;}
    this.restartToStartScreen();
  }
  private queueTerminal(ending:BusEnding):void {
    this.pendingHotel = null; this.pendingBaggage = null;
    if(!this.replayStore.completedBusEndings().includes(ending))return;
    this.pendingReplay=null;this.pendingBus=null;
    this.pendingTerminal={ending,seed:generateRandomSeed()};
    this.pendingNewConfig={...this.config,episodeMode:false,gameMode:'normal',challengeSeed:this.pendingTerminal.seed};
    this.slotsUI.open('new');
  }
  private beginTerminal(saved:TerminalState,pose?:{x:number;z:number;yaw:number}):void {
    if (this.hotel) this.hotel.active = false; this.hotelWorld?.reset(); this.hotelSpatial?.stopAll(); document.body.classList.remove('is-hotel27');
    if(this.baggage)this.baggage.active=false;this.baggageWorld?.reset();this.baggageSpatial?.stopAll();document.body.classList.remove('is-baggage26');
    this.closeFinale();this.episodeUI.close();this.routingUI.close();this.cleanupCurrentAnomaly();
    this.state.activeAnomaly=null;this.state.hasAnomaly=false;
    this.busUI?.reset();this.replayRun=null;this.terminal=saved;saved.active=true;
    this.episode.enabled=false;this.outdoor.active=false;this.state.phase='playing';
    this.state.timeString='04:45';this.state.phoneRinging=false;this.state.sidakActive=false;
    this.terminalWorld?.setState(saved);this.syncEpisodeWorld();
    this.controls.setWorldData(this.terminalWorld?.colliders,this.terminalWorld?.interactables,this.terminalWorld?.bounds);
    const safe=pose&&this.terminalWorld?.isFree(pose);
    this.controls.resetPose(safe?new THREE.Vector3(pose.x,1.65,pose.z):this.terminalWorld?.spawn,safe?pose.yaw:this.terminalWorld?.spawnRotationY);
    this.state.playerPos=this.controls.getPlayerPos(); localFloorMap.update('terminal', this.state.playerPos);this.controls.enabled=this.canEnableControls();
    document.body.classList.add('is-bus22','is-terminal23');
    this.roomsUI.setObjective(null);this.ui.showHUD(this.state,this.config);
    this.terminalUI.update(saved,true,this.state.playerPos);
    this.ui.showToast(saved.finished ? terminalObjective(saved).detail : 'Terminal Sebelum Subuh · Ikuti petunjuk pembuka di ruang tunggu. I membuka catatan perjalanan.',5500);
    this.requestCheckpoint();
  }
  private handleTerminalAction(id:TerminalAction):void {
    if(!this.terminal?.active||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const player=this.controls.getPlayerPos();
    if(id!=='hint'){
      const station=TERMINAL_STATIONS.find(station=>station.id===id);
      const target=id==='rini'?this.terminal.companion:station;
      if(!station||!target||Math.hypot(player.x-target.x,player.z-target.z)>station.radius+.2)return;
    }
    if (id === 'depart' && this.terminal.finished) { this.visitOffice(); return; }
    const before=JSON.stringify(this.terminal);
    const effect=terminalAction(this.terminal,id,player);
    if(id!=='hint')this.rememberChange(before,this.terminal,effect.message);
    this.terminalWorld?.setState(this.terminal);
    if(effect.recovery)this.controls.resetPose(new THREE.Vector3(effect.recovery.x,1.65,effect.recovery.z),effect.recovery.yaw);
    this.state.playerPos=this.controls.getPlayerPos();
    this.ui.showToast(effect.message,6000);this.terminalUI.update(this.terminal,true,this.state.playerPos);
    this.requestCheckpoint();
    if(effect.finish){
      this.journey.pending='platform';this.state.phase='victory';this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();
      this.saveRunCheckpoint();this.terminalUI.showEnding(this.terminal);
    }
  }
  private handleTikTokLiveEvent(ev: LiveEventPayload): void {
    if (this.state.phase !== 'playing' || this.sessionPaused) return;
    if (ev.action === 'blackout') {
      this.horrorFearPulse = this.reducedEffects ? 0 : 0.7;
      this.audio.play('weird_hum');
      if (this.controls.getFlashlightMode() !== 'off') this.controls.toggleFlashlight();
      this.ui.showDanger(`📺 @${ev.viewer}: ${ev.triggerLabel}`, 3400);
    } else if (ev.action === 'boss_call') {
      this.state.sanity = Math.max(5, this.state.sanity - 8);
      this.audio.play('phone_ring');
      this.ui.showDanger(`📺 @${ev.viewer}: ${ev.triggerLabel} (−8% Kewarasan)`, 3600);
    } else if (ev.action === 'spawn_ghost') {
      this.state.sanity = Math.max(5, this.state.sanity - 12);
      this.horrorFearPulse = this.reducedEffects ? 0 : 1;
      this.audio.play('jumpscare');
      this.ui.triggerGhostAmbushFlash(`LIVE @${ev.viewer}`, this.reducedEffects);
      this.ui.showDanger(`📺 @${ev.viewer}: ${ev.triggerLabel} (−12% Kewarasan)`, 3800);
    } else if (ev.action === 'help_rescue') {
      this.state.caffeine = Math.min(100, this.state.caffeine + 20);
      this.state.sanity = Math.min(100, this.state.sanity + 12);
      this.state.cameraBattery += 1;
      this.audio.play('vending_buy');
      this.ui.showToast(`📺 @${ev.viewer}: ${ev.triggerLabel}`, 3400);
    }
    this.ui.updateHUD(this.state, this.config);
  }
  /** Free chapter scenes that the next shift will not use. `keep` is the chapter a new slot is about to enter. */
  private disposeDetachedChapterWorlds(keep: LoadableChapter | null = null): void {
    if (this.hotelWorld && keep !== 'hotel') {
      this.hotelWorld.reset();
      disposeObject3D(this.hotelWorld.scene);
      this.hotelWorld = undefined as unknown as typeof this.hotelWorld;
    }
    if (this.baggageWorld && keep !== 'baggage') {
      this.baggageWorld.reset();
      disposeObject3D(this.baggageWorld.scene);
      this.baggageWorld = undefined as unknown as typeof this.baggageWorld;
    }
    if (this.terminalWorld && keep !== 'terminal') {
      this.terminalWorld.reset();
      disposeObject3D(this.terminalWorld.scene);
      this.terminalWorld = undefined as unknown as typeof this.terminalWorld;
    }
    if (this.busWorld && keep !== 'bus') {
      this.busWorld.reset();
      disposeObject3D(this.busWorld.scene);
      this.busWorld = undefined as unknown as typeof this.busWorld;
    }
  }
  private exitTerminal():void {
    if(this.terminal?.active&&!this.saveRunCheckpoint()){this.ui.showToast('Perjalanan belum tersimpan. Coba simpan lagi.',4000);return;}
    this.restartToStartScreen();
  }
  private startGame(customConfig: CustomConfig): void {
    this.journey = readJourney();
    localFloorMap.restore(null);
    this.saveFeedback.restore(null); this.nextAutosaveAttempt = 0;
    this.hotelSpatial?.stopAll(); this.hotel = null; document.body.classList.remove('is-hotel27');
    this.baggage=null;this.baggageSpatial?.stopAll();document.body.classList.remove('is-baggage26');
    this.terminalUI?.reset();this.terminal=null;document.body.classList.remove('is-terminal23');
    this.busUI?.reset();this.bus=null;this.replayRun=null;this.replayNoiseAt=-100;document.body.classList.remove('is-bus22');
    // startInSlot loads the chosen chapter's world before calling startGame; keep that one alive.
    this.disposeDetachedChapterWorlds(this.pendingHotel ? 'hotel' : this.pendingBaggage ? 'baggage'
      : this.pendingTerminal ? 'terminal' : this.pendingBus ? 'bus' : null);
    if (IS_DEMO) customConfig = { ...customConfig, gameMode: 'sprint', challengeSeed: DEMO_SEED, activePerks: [] };
    this.sessionPaused = false; this.uiOverlayOpen = false; this.pendingPauseReason = null;
    this.sessionUI?.closePause(); this.syncSessionClocksPaused(); this.audio.setSessionPaused(false);
    this.clearRunCheckpoint();
    this.setPin(null);
    this.messages = [];
    this.ui.clearNotices();
    this.runId = `shift-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    this.controls.setFlashlightTint(getEquippedSkinDef().colorHex);
    if (document.body.dataset.tiktokLive === '1') this.tiktokLive.start();
    else this.tiktokLive.stop();
    monetization.gameplayStart();
    this.simulationElapsed = 0; this.checkpointElapsed = 0;
    const mode: GameMode = customConfig.gameMode || 'normal';
    const explicitSeed = customConfig.challengeSeed?.trim().toUpperCase();
    const resolvedSeed =
      mode === 'daily'
        ? getDailyChallengeSeed()
        : explicitSeed || generateRandomSeed();
    if (!explicitSeed) {
      this.urlChallengeLocked = false;
    }

    // Reload profile so any perk purchases made in Start Screen are synchronized
    this.profile = this.loadPlayerProfile();
    if (Array.isArray(customConfig.activePerks)) {
      this.profile.activePerks = customConfig.activePerks.filter((id) =>
        this.profile.ownedPerks.includes(id)
      );
      this.savePlayerProfile();
    }

    const radioStation =
      typeof customConfig.radioStation === 'number'
        ? customConfig.radioStation
        : this.audio.getRadioStation();
    const radioState = this.audio.setRadioStation(radioStation, false);

    const graphicsQuality: GraphicsQuality =
      customConfig.graphicsQuality || this.config.graphicsQuality || 'medium';

    this.config = {
      companyName: customConfig.companyName.trim() || 'PT Mencari Cinta Sejati Tbk',
      bossName: customConfig.bossName.trim() || 'Pak Bambang (Head of Urgent)',
      playerName: customConfig.playerName.trim() || 'Agus (Staff Korban Revisi)',
      gameMode: mode,
      lookSensitivity: customConfig.lookSensitivity ?? this.config.lookSensitivity ?? 1.0,
      audioMuted: customConfig.audioMuted ?? this.audio.getMuted(),
      challengeSeed: resolvedSeed,
      radioStation: radioState.index,
      activePerks: [...this.profile.activePerks],
      graphicsQuality,
      episodeMode: !IS_DEMO && (customConfig.episodeMode ?? EPISODE_DEFAULT),
      difficulty: customConfig.difficulty ?? 'story',
    };
    this.episodeUI.close();
    this.episode = createEpisode(resolvedSeed, this.config.difficulty, this.config.episodeMode);
    if(this.episode.enabled)this.episode.campaignLength=50;
    this.outdoor=createOutdoor();this.routing=createEpisodeRouting();this.routingUI.close();this.episodeHorror.reset(resolvedSeed);
    this.letterUI?.close();this.letter=createLetterPuzzle();
    this.aula=createAulaCase();this.aulaWorld.setState(this.aula);this.aulaLayout.setState(this.aula);
    this.telephone=createTelephoneCase();this.telephoneWorld.setState(this.telephone);
    this.chalk=createChalkMarks();this.chalkWorld.setState(this.chalk);this.roomsUI.setChalkState(this.chalk);
    this.lastEvent24=null;
    this.opening=createEpisodeOpening();
    this.roomsUI.restoreDestination(null);
    this.printworks=createPrintworksState();this.printWorld.setState(this.printworks);
    this.physicalStealth=createEpisodeStealth();this.physicalWorld.setState(this.physicalStealth);this.physicalWorld.update(0);
    this.mimic=createMimic();this.mimicWorld.setState(this.mimic);this.mimicWorld.update(0);
    this.episodeCaughtAt=-100;this.episodeNoise=undefined;this.episodeRouteKey='';this.episodeRouteAt=-100;
    this.syncEpisodeWorld();

    this.applyGraphicsQuality(graphicsQuality, false);

    if (typeof customConfig.lookSensitivity === 'number') {
      this.controls.setLookSensitivity(customConfig.lookSensitivity);
    }
    if (typeof customConfig.audioMuted === 'boolean') {
      this.audio.setMuted(customConfig.audioMuted);
    }

    this.clearFloorTransitionTimeouts();
    this.isTransitioningFloor = false;
    this.isFinalBossActive = false;
    this.elevatorShakeRemaining = 0;

    // Reset v5.0 & v6.0 run telemetry
    this.runElapsedSec = 0;
    this.masDikaTalkFloors.clear();
    this.minSanityInRun = 100;
    this.penaltiesInRun = 0;
    this.bossPassedCount = 0;
    this.anomalyFocusPoint = null;
    this.emfBeepTimer = 0;
    this.phoneRingTimer = 0;
    this.sidakDelayTimer = -1;
    this.sidakGraceSec = 0;
    this.sidakPenaltyAppliedOnFloor = false;

    this.audio.startAmbientHum();
    this.audio.play('elevator_ding');

    this.roomActivitiesUI.close();
    this.roomActivities = createRoomActivitiesState();
    this.fieldUI.close();this.fieldPuzzles=createFieldPuzzlesState(resolvedSeed);
    this.story = createStoryState();
    this.runUsedAnomalyIds.clear();
    this.powerUI.close();
    this.power = createPowerState();
    this.powerWorld.reset();
    this.securityUI.close();
    this.security = createSecurityState();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI.close();
    this.nightwatch = createNightwatchState();
    this.state = this.createInitialState(
      this.state.discoveredAnomalyIds,
      mode,
      resolvedSeed
    );
    this.state.phase = 'playing';
    if (this.state.investigation.completed) this.unlockAchievement('arsip_jam_nol');
    this.controls.setFlashlightMode('normal', true);
    this.syncFlashlightState('normal');
    this.updateSanityVignette();
    this.updateSidakVisuals(false);

    this.world.updateConfigTexts(this.config);
    this.world.updateRadioDisplay?.(radioState.index, radioState.name);

    const initialFloor = this.getStartFloorForMode(mode);
    this.tutorial.beginShift(initialFloor);
    this.setupFloor(initialFloor, true);
    this.world.animateElevatorDoors?.(true);

    this.ui.showHUD(this.state, this.config);
    this.syncJournal();
    this.controls.enabled = this.canEnableControls();
    if (this.controls.enabled) this.controls.requestPointerLock();

    const modeTitle = this.episode.enabled ? 'Penunggu Jam Nol' : IS_DEMO ? 'Demo · 4 keputusan' :
      mode === 'sprint'
        ? 'Shift Kilat Commuter (6 Lantai)'
        : mode === 'daily'
        ? 'Shift Harian Nasional (8 Lantai)'
        : mode === 'endless'
        ? 'Lembur Abadi (Endless Overtime)'
        : 'Shift Normal (13 Lantai)';

    const perkSummary =
      this.state.activePerks.length > 0
        ? ` | Perk Aktif: ${this.state.activePerks.length} item`
        : '';

    if (!this.episode.enabled && !this.pendingHotel && !this.pendingBaggage && !this.pendingBus && !this.pendingTerminal) this.ui.showWhatsApp(
      'Mas Dika (Senior IT — Panduan Shift)',
      this.episode.enabled ? 'Penunggu Jam Nol: foto kuntilanak di depanmu jika siap, lalu baca CATATAN ABSEN di resepsionis. Ikuti tujuan di kiri. M menandai rute, I membuka tas. Lift B2 dan rooftop ada di genset. Pulihkan kamera dan tenaga di kantin.' : IS_DEMO ? 'Demo: amati kantor utama dari lantai 5 sampai lobi. Lantai pertama aman. Normal → revisi laptop lalu lift. Ada anomali → langsung pintu darurat. Misi rekan dan ruangan lain opsional.' :
      HAUNTED_OPENING ? 'Kuntilanak ada tepat di depanmu di ATRIUM. Ia tetap terlihat saat disorot. C untuk foto; tombol Hadap pada petunjuk bawah mengarahkan pandangan ke hantu. Setelah melihatnya, kembali lewat lorong ke kantor lalu gunakan pintu darurat untuk melapor.' :
      `[${modeTitle} · #${resolvedSeed}${perkSummary}] Bro ${this.config.playerName}, mulai dari revisi laptop. Lantai ${initialFloor} aman untuk pembanding. Jelajahi kompleks selatan lewat pintu ATRIUM di dinding selatan kantor: taman, kantin, resepsionis, satpam, parkir, dan loading dock. M untuk denah. Ronda empat titik bersifat opsional.`
    );
    this.requestCheckpoint();
  }

  private restartToStartScreen(savePendingJourney = true): void {
    if (savePendingJourney && this.journey.pending && this.state.phase === 'victory' && !this.saveRunCheckpoint()) {
      this.ui.showToast('Simpanan belum dapat ditulis. Coba simpan lagi.', 4500);
      return;
    }
    this.journey = readJourney();
    this.ghostNotebook.close();
    this.potteryUI?.close();this.potteryMotion.last=null;
    this.signUI?.close();
    this.libraryUI?.close();
    this.libraryMotion=newLibraryMotion();
    this.iceUI?.close();
    this.fairUI?.close();
    this.kiteUI?.close();
    this.auctionUI?.close();
    this.batikUI?.close();
    this.planetUI?.close();
    this.flatsUI?.close();
    this.rallyUI?.close();
    this.daycareUI?.close();
    this.exhibitUI?.close();
    this.ui.clearNotices();
    this.setPin(null);
    this.messages = [];
    this.hotelWorld?.reset(); this.hotelSpatial?.stopAll(); this.hotel = null; document.body.classList.remove('is-hotel27');
    this.routingUI.close();
    this.letterUI.close();this.telephoneWorld.close();this.aulaWorld.close();this.baggageWorld?.close();this.hotelWorld?.close();
    this.openingWorld.release();
    this.baggageWorld?.reset();this.baggage=null;this.baggageSpatial?.stopAll();document.body.classList.remove('is-baggage26');
    this.terminalUI?.reset();this.terminal=null;this.terminalWorld?.reset();document.body.classList.remove('is-terminal23');
    this.busUI?.reset();this.bus=null;this.busWorld?.reset();this.replayUI.close();this.replayRun=null;document.body.classList.remove('is-bus22');document.getElementById('lt22-replay-run')?.remove();
    this.closeFinale();
    this.fieldUI.close(); this.fieldWorld.setActive(false);
    this.shiftShopUI?.close();
    this.storyUI?.close();
    this.journalUI?.close();
    this.horrorWorld?.reset();
    this.horrorFearPulse = 0;
    this.resetUvForensicsWorld(true);
    this.roomActivitiesUI?.close();
    this.spatial?.stopAll();
    this.powerUI.close();
    this.power = createPowerState();
    this.powerWorld.reset();
    this.securityUI.close();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI.close();
    abandonNightwatch(this.nightwatch);
    this.nightwatchWorld.reset();
    this.crewUI.close();
    this.crisisUI.close();
    this.investigationUI.close();
    this.roomsUI.close();
    clearCrisis(this.state.crisis);
    this.world.setCrisisState?.(this.state.crisis);
    this.clearFloorTransitionTimeouts();
    this.sessionPaused = false;
    this.uiOverlayOpen = false;
    this.pendingPauseReason = null;
    this.syncSessionClocksPaused();
    this.isTransitioningFloor = false;
    this.isFinalBossActive = false;
    this.state.isTransitioning = false;
    this.elevatorShakeRemaining = 0;
    this.sidakDelayTimer = -1;
    this.state.sidakActive = false;
    this.state.sidakWarningSec = 0;
    this.state.phoneRinging = false;
    this.updateSidakVisuals(false);
    this.clearBlackout(false);
    this.cleanupCurrentAnomaly();
    this.westActionsUsedOnFloor = [];
    this.campusPatrol = [];
    this.world.setCampusPatrol?.([]);
    this.world.setFinalBossMode?.(false);
    this.world.setEmergencyGlow?.(false);
    this.world.setCctvAlert?.(false);
    this.world.setPhoneRinging?.(false);
    this.world.setUvMode?.(false);
    this.world.resetOfficeWorld();
    this.controls.setFlashlightMode('normal', true);
    this.syncFlashlightState('normal');
    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.audio.stopRadio();
    this.state.phase = 'start';
    this.updateSanityVignette();
    this.syncCameraModeReady();
    this.syncVisualMood(0);
    this.showStartWithProfile();
  }

  private syncFlashlightState(mode: FlashlightMode): void {
    this.state.flashlightMode = mode;
    this.state.isFlashlightOn = mode !== 'off';
    const isUv = mode === 'uv';
    this.state.isUvLightOn = isUv;
    this.world?.setUvMode?.(isUv);
    const container = document.getElementById('game-container');
    container?.classList.toggle('is-uv-mode', isUv && this.state.phase === 'playing');
    this.syncVisualMood(this.simulationElapsed);
  }

  private floorSeed(): number {
    return (
      this.floorSeedNonce ||
      hashSeedString(
        `${this.state.challengeSeed}|${this.state.gameMode}|v${this.state.totalFloorsVisited}|f${this.state.floor}`
      )
    );
  }

  private scaleSanityPenalty(amount: number): number {
    if (amount <= 0) return 0;
    const mult = this.hasPerk('perk_kacamata_anti_radiasi') ? 0.75 : 1;
    return Math.max(1, Math.round(amount * mult));
  }

  private ensureUvForensicsWorld(): UvForensicsWorld {
    if (this.uvWorldDisposed || !this.uvForensicsWorld) {
      if (this.uvForensicsWorld?.group?.parent === this.scene) {
        this.scene.remove(this.uvForensicsWorld.group);
      }
      this.uvForensicsWorld = createUvForensicsWorld();
      this.scene.add(this.uvForensicsWorld.group);
      this.uvWorldDisposed = false;
    }
    return this.uvForensicsWorld;
  }

  private resetUvForensicsWorld(dispose = false): void {
    this.uvCluePlan = null;
    this.uvPlaqueDingedOnFloor = false;
    if (!this.uvForensicsWorld) return;
    this.uvForensicsWorld.update(0, 0);
    this.uvForensicsWorld.group.visible = false;
    if (dispose && !this.uvWorldDisposed) {
      this.uvForensicsWorld.dispose();
      if (this.uvForensicsWorld.group.parent === this.scene) {
        this.scene.remove(this.uvForensicsWorld.group);
      }
      this.uvWorldDisposed = true;
    }
  }

  private syncCameraModeReady(): void {
    const ready =
      this.state?.phase === 'playing' &&
      !this.isTransitioningFloor &&
      !this.sessionPaused &&
      !this.uiOverlayOpen &&
      !this.securityUI?.isOpen() &&
      !this.powerUI?.isOpen() &&
      this.state.cameraBattery > 0;
    (this.ui as unknown as { setCameraModeReady?: (active: boolean) => void })?.setCameraModeReady?.(ready);
  }

  private syncVisualMood(elapsed = this.simulationElapsed): void {
    if (!this.visuals) return;
    const inOffice =
      ['playing', 'conversation', 'minigame'].includes(this.state.phase) &&
      !this.isTransitioningFloor;
    const glareImmune = this.hasPerk('perk_kacamata_anti_radiasi');
    const sanityStress = inOffice
      ? THREE.MathUtils.clamp((65 - this.state.sanity) / 65, 0, 1)
      : 0;
    const uvActive = inOffice && this.state.phase === 'playing' && this.state.isUvLightOn ? 1 : 0;
    const blackout = inOffice && this.blackoutActiveRemaining > 0 ? 1 : 0;
    const sidakPulse = inOffice && this.state.sidakActive && !glareImmune ? 0.85 : 0;
    const chasePulse = inOffice && this.nightwatch.threat.mode === 'chase' ? 0.75 : 0;
    const bossPulse = inOffice && this.isFinalBossActive ? 0.65 : 0;
    const horrorPulse = inOffice && !glareImmune ? this.horrorFearPulse : 0;
    const fearPulse = Math.max(sidakPulse, chasePulse, bossPulse, horrorPulse);

    this.visuals.setMoodState?.({
      sanityStress,
      uvActive,
      fearPulse,
      blackout,
      reducedEffects: this.reducedEffects,
      tension: this.dread,
    });
    this.visuals.updateTime?.(elapsed);
  }

  private updateSidakVisuals(active: boolean): void {
    this.world?.setCctvAlert?.(active);
    this.controls?.setAutoSprintSuppressed?.(active);
    const container = document.getElementById('game-container');
    container?.classList.toggle('is-sidak-alert', active);
  }

  private cleanupCurrentAnomaly(): void {
    this.clearBlackout(false);
    this.anomalyFocusPoint = null;
    this.resetUvForensicsWorld(false);
    if (this.anomalyCleanup) {
      try {
        this.anomalyCleanup();
      } catch (e) {
        console.warn('Anomaly cleanup error:', e);
      }
      this.anomalyCleanup = null;
    }
    this.anomalyUpdateHooks = [];
    this.disposeAnomalyContainerChildren();

    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.FogExp2(0x090d16, 0.035);
    this.audio.setAmbientTension(false);
  }

  private triggerBlackout(): void {
    if (this.blackoutActiveRemaining > 0 || this.isTransitioningFloor) return;
    this.savedBlackoutLights.clear();

    const lightKeys = [
      'ambient',
      'mainCeiling0',
      'mainCeiling1',
      'mainCeiling2',
      'mainCeiling3',
      'pantryLight',
      'meetingLight',
      'elevatorLight',
    ];
    for (const key of lightKeys) {
      const l = this.world.lights[key];
      if (l) {
        this.savedBlackoutLights.set(key, l.intensity);
        l.intensity = key === 'ambient' ? 0.06 : 0;
      }
    }

    this.blackoutActiveRemaining = 5.0;
    this.world.setEmergencyGlow?.(true);
    this.audio.play('power_outage');
    this.ui.showToast(
      '⚡ MATI LAMPU SESAAT (5 Detik)! Ikuti panah hijau glow-in-the-dark di lantai & nyalakan Senter HP [F]!',
      4200
    );
  }

  private clearBlackout(notifyRestore = true): void {
    this.blackoutDelayTimer = -1;
    if (this.blackoutActiveRemaining <= 0 && this.savedBlackoutLights.size === 0) {
      return;
    }
    this.blackoutActiveRemaining = 0;
    for (const [key, intensity] of this.savedBlackoutLights.entries()) {
      const l = this.world.lights[key];
      if (l) {
        l.intensity = intensity;
      }
    }
    this.savedBlackoutLights.clear();
    if (!this.isFinalBossActive) {
      this.world.setEmergencyGlow?.(false);
    }

    if (notifyRestore && this.state.phase === 'playing') {
      this.audio.play('ui_click');
      this.ui.showToast('💡 Listrik PLN kembali menyala! Lanjutkan cek ruangan.', 2500);
    }
  }

  private pickSeededAnomaly(floorRng: () => number): AnomalyDef {
    const unusedInRun = ANOMALIES.filter((a) => !this.runUsedAnomalyIds.has(a.id));
    const pool = unusedInRun.length > 0 ? unusedInRun : ANOMALIES;
    const idx = Math.floor(floorRng() * pool.length);
    const chosen = pool[idx] || getRandomAnomaly(this.state.discoveredAnomalyIds);
    this.runUsedAnomalyIds.add(chosen.id);
    return chosen;
  }

  private snapshotPropTransforms(): Map<
    string,
    { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; visible: boolean }
  > {
    const snap = new Map<
      string,
      { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; visible: boolean }
    >();
    for (const [key, obj] of Object.entries(this.world.props)) {
      if (!obj || key === 'anomalyContainer' || key === 'ambientDust') continue;
      snap.set(key, {
        pos: obj.position.clone(),
        rot: obj.rotation.clone(),
        scale: obj.scale.clone(),
        visible: obj.visible,
      });
    }
    return snap;
  }

  private resolveAnomalyFocusPoint(
    anomaly: AnomalyDef,
    beforeSnap: Map<
      string,
      { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; visible: boolean }
    >
  ): THREE.Vector3 {
    if (this.anomalyFocusPoint) {
      return this.anomalyFocusPoint.clone();
    }
    const worldPoint = this.world.getAnomalyFocusPoint?.();
    if (worldPoint) {
      return worldPoint.clone();
    }

    const container = this.world.props['anomalyContainer'];
    if (container && container.children.length > 0) {
      const box = new THREE.Box3().setFromObject(container);
      if (!box.isEmpty()) {
        const size = box.getSize(new THREE.Vector3());
        if (size.x < 12 && size.z < 12) {
          return box.getCenter(new THREE.Vector3());
        }
        const firstChild = container.children[0];
        const wp = new THREE.Vector3();
        firstChild.getWorldPosition(wp);
        if (wp.lengthSq() > 0.01) return wp;
      }
    }

    for (const [key, prev] of beforeSnap.entries()) {
      const obj = this.world.props[key];
      if (!obj) continue;
      const changed =
        obj.visible !== prev.visible ||
        obj.position.distanceToSquared(prev.pos) > 0.0004 ||
        obj.scale.distanceToSquared(prev.scale) > 0.0004 ||
        Math.abs(obj.rotation.x - prev.rot.x) > 0.01 ||
        Math.abs(obj.rotation.y - prev.rot.y) > 0.01 ||
        Math.abs(obj.rotation.z - prev.rot.z) > 0.01;
      if (changed) {
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        return wp;
      }
    }

    const id = anomaly.id.toLowerCase();
    const keywordToProp: Array<[string[], string]> = [
      [['telepon', 'phone'], 'officePhone'],
      [['loker', 'locker'], 'officeLocker'],
      [['cctv'], 'officeCctv'],
      [['lukisan', 'direktur', 'director'], 'directorPainting'],
      [['jam', 'clock'], 'wallClock'],
      [['spanduk', 'banner', 'motivasi'], 'motivationBanner'],
      [['whiteboard', 'papan_tulis', 'tenda', 'meeting', 'hajatan'], 'meetingTable'],
      [['dispenser', 'galon', 'mie'], 'waterDispenser'],
      [['kopi', 'coffee', 'mug'], 'coffeeMug'],
      [['kulkas', 'fridge'], 'pantryFridge'],
      [['mpus', 'kucing', 'cat'], 'officeCat'],
      [['dika', 'colleague'], 'seniorColleague'],
      [['server'], 'serverRack'],
      [['printer'], 'officePrinter'],
      [['vending'], 'vendingMachine'],
      [['fingerprint', 'absen'], 'fingerprintScanner'],
      [['radio'], 'officeRadio'],
      [['jendela', 'scbd', 'bulan', 'jakarta'], 'jakartaWindow'],
      [['standee', 'hrd'], 'hrdStandee'],
      [['laptop', 'bsod', 'monitor', 'layar'], 'playerLaptop'],
      [['lift', 'elevator'], 'elevatorFrame'],
      [['darurat', 'emergency'], 'emergencyDoor'],
      [['mushola', 'sajadah', 'prayer'], 'prayerCorner'],
      [['kipas', 'fan'], 'standingFan'],
      [['karyawan_terbaik', 'best'], 'bestEmployeeBoard'],
      [['troli', 'trolley'], 'documentTrolley'],
      [['sampah', 'trash'], 'officeTrashBin'],
      [['tanaman', 'plant'], 'pottedPlant0'],
      [['kursi', 'chair'], 'chair0'],
    ];

    for (const [keywords, propKey] of keywordToProp) {
      if (keywords.some((kw) => id.includes(kw)) && this.world.props[propKey]) {
        const wp = new THREE.Vector3();
        this.world.props[propKey].getWorldPosition(wp);
        return wp;
      }
    }

    return new THREE.Vector3(0, 1.2, 0);
  }

  private setupFloor(targetFloor: number, isFirstFloor = false, resumeAnomalyId?: string | null): void {
    this.fieldUI?.close();
    this.shiftShopUI?.close();
    this.storyUI?.close();
    this.journalUI?.close();
    this.horrorWorld?.reset();
    this.roomActivitiesUI?.close();
    this.spatial?.stopAll();
    this.powerUI?.close();
    this.powerWorld.reset();
    this.securityUI?.close();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI?.close();
    this.crewUI?.close();
    this.crisisUI?.close();
    this.investigationUI?.close();
    this.roomsUI?.close();
    const abandonedCrisis = endCrisisFloor(this.state.crisis);
    if (abandonedCrisis) {
      this.applyCrisisEffect(abandonedCrisis);
      if (this.state.phase === 'gameover') return;
    }
    this.cleanupCurrentAnomaly();
    this.world.setFinalBossMode?.(false);
    this.world.setEmergencyGlow?.(false);
    this.world.setCctvAlert?.(false);
    this.world.setPhoneRinging?.(false);
    this.world.resetOfficeWorld();
    this.fieldWorld.reset(); this.fieldWorld.setActive(true); this.fieldWorld.update(0,this.simulationElapsed,this.fieldPuzzles);
    this.syncInvestigationState();
    this.world.setPlayerLaptopDone?.(false);
    this.world.setUvMode?.(this.state.flashlightMode === 'uv');
    this.world.updateRadioDisplay?.(
      this.state.radioStationIndex,
      this.state.radioStationName
    );

    this.state.floor = targetFloor;
    beginStoryFloor(this.story, { floor: targetFloor, mode: this.state.gameMode });
    this.horror.reset(this.state.challengeSeed, targetFloor);
    beginRoomActivitiesFloor(this.roomActivities, targetFloor, this.state.challengeSeed);
    beginSecurityFloor(this.security, targetFloor);
    beginNightwatchFloor(this.nightwatch, targetFloor, this.state.challengeSeed);
    beginPowerFloor(this.power, targetFloor, this.state.challengeSeed);
    if (isPowerChallengeUnresolved(this.power)) resumeNightwatchForPower(this.nightwatch);
    this.nightwatchWorld.setVariant(this.nightwatch.variant);
    this.nightwatchWorld.update(0, this.simulationElapsed, this.nightwatch);
    this.nightwatchAudioSec = 0;
    beginTeamFloor(this.state.team, targetFloor, hashSeedString(this.state.challengeSeed));
    this.syncCrewState();
    this.syncRoutineContext();
    beginCrisisFloor(this.state.crisis, {
      floor: targetFloor,
      seed: this.state.challengeSeed,
      mode: this.state.gameMode,
      baseline: IS_DEMO || targetFloor === this.getStartFloorForMode(this.state.gameMode),
    });
    this.syncCrisisState();
    if (this.state.gameMode === 'endless') {
      this.saveEndlessBest(targetFloor);
      if (targetFloor >= 15) {
        this.unlockAchievement('endless_survivor');
      }
    }

    this.state.timeString = this.computeTimeForFloor(targetFloor, this.state.gameMode);
    this.state.taskCompleted = false;
    this.state.coffeeDrunkOnFloor = false;
    this.state.vendingUsedOnFloor = false;
    this.state.fingerprintScannedOnFloor = false;
    this.state.npcTalkedOnFloor = false;
    this.state.hasMpusPettedOnFloor = false;
    this.state.dispenserUsedOnFloor = false;
    this.freeWaterUsedOnFloor = false;
    this.westActionsUsedOnFloor = [];
    this.campusPatrol = [];
    this.world.setCampusPatrol?.([]);
    this.uvPlaqueDingedOnFloor = false;
    this.horrorFearPulse = 0;
    this.state.phoneAnsweredOnFloor = false;
    this.state.lockerLootedOnFloor = false;
    this.state.phoneRinging = false;
    this.state.sidakActive = false;
    this.state.sidakWarningSec = 0;
    this.state.emfLevel = 0;
    this.emfBeepTimer = 0;
    this.phoneRingTimer = 0;
    this.sidakDelayTimer = -1;
    this.sidakGraceSec = 0;
    this.sidakPenaltyAppliedOnFloor = false;
    this.updateSidakVisuals(false);

    this.state.cameraBattery = this.hasPerk('perk_kamera_pro') ? 4 : 2;
    this.photoBonusClaimedOnFloor = false;
    this.state.totalFloorsVisited += 1;

    // Reset player position in front of the arrival elevator
    this.controls.resetPose(this.world.spawnPoint, this.world.spawnRotationY);
    this.state.playerPos = this.controls.getPlayerPos();
    // Sync interactables & colliders in case world rebuilt any
    // Colliders keep their identity; retain the bounded voice manager across floors.
    this.spatial.stopAll();

    this.controls.setWorldData(this.world.colliders, this.world.interactables, this.world.roomBounds);

    const floorSeedKey = `${this.state.challengeSeed}|${this.state.gameMode}|v${this.state.totalFloorsVisited}|f${targetFloor}`;
    this.floorSeedNonce = hashSeedString(floorSeedKey);

    // Deterministic seeded PRNG per floor visit so Challenge Link friends get identical anomaly order
    const floorRng = createSeededRng(floorSeedKey);

    // Ordinary shifts begin on a safe comparison floor; the optional haunted opening explicitly starts with a ghost.
    const startFloor = this.getStartFloorForMode(this.state.gameMode);
    const isBaselineFloor = targetFloor === startFloor;
    const curatedAnomalyId = IS_DEMO ? demoAnomalyForFloor(targetFloor) : undefined;
    const hauntedOpeningId = HAUNTED_OPENING && isBaselineFloor ? 'hantu_kuntilanak_atrium' : undefined;
    const shouldSpawnAnomaly = this.episode.enabled ? true : resumeAnomalyId !== undefined ? resumeAnomalyId !== null
      : IS_DEMO ? curatedAnomalyId !== null : hauntedOpeningId ? true : isBaselineFloor ? false : floorRng() < 0.68;

    this.state.hasAnomaly = shouldSpawnAnomaly;
    this.state.activeAnomaly = null;

    // Rare 5-second Blackout event on Normal/Endless non-baseline floors
    this.blackoutDelayTimer =
      this.state.gameMode !== 'sprint' &&
      !isBaselineFloor &&
      this.state.totalFloorsVisited >= 2 &&
      floorRng() < 0.22
        ? 4.5 + floorRng() * 3.5
        : -1;

    // v6.0 Event: Sidak CCTV Pak Bos on middle floors (Lantai 10–3) for 7 seconds
    this.sidakDelayTimer =
      !IS_DEMO && !isBaselineFloor &&
      targetFloor >= 3 &&
      targetFloor <= 10 &&
      floorRng() < 0.35
        ? 4.5 + floorRng() * 5.0
        : -1;

    // v6.0 Deterministic Office Phone Ringing on some non-baseline floors
    let shouldRingPhone = !IS_DEMO && !isBaselineFloor && floorRng() < 0.4;

    this.world.updateFloorDisplay(this.state.floor, this.state.timeString);

    if (shouldSpawnAnomaly) {
      const chosenAnomaly = this.episode.enabled ? GHOST_ANOMALIES[0] : resumeAnomalyId !== undefined
        ? ANOMALIES.find((anomaly) => anomaly.id === resumeAnomalyId)!
        : IS_DEMO ? ANOMALIES.find(anomaly => anomaly.id === curatedAnomalyId)!
        : hauntedOpeningId ? ANOMALIES.find(anomaly => anomaly.id === hauntedOpeningId)!
        : this.pickSeededAnomaly(floorRng);
      this.state.activeAnomaly = chosenAnomaly;
      this.audio.setAmbientTension(true);
      if (chosenAnomaly.id === 'telepon_meja_berdarah_dan_berbisik') {
        shouldRingPhone = true;
      }

      const beforeSnap = this.snapshotPropTransforms();

      const ctx: OfficeContext = {
        scene: this.scene,
        camera: this.camera,
        config: this.config,
        props: this.world.props,
        lights: this.world.lights,
        textures: this.world.textures,
        interactables: this.world.interactables,
        colliders: this.world.colliders,
        getEncounterSettings: () => ({ active: this.state.phase === 'playing' && !this.sessionPaused && !this.uiOverlayOpen && !this.isTransitioningFloor,
          reducedEffects: this.reducedEffects, flashlightMode: this.state.flashlightMode, posture:this.controls.getStealthState(), episode: this.episode, noise:this.episodeNoise, hidden:!!this.episode.hiding }),
        getGhostHideOrder:id=>this.physicalWorld.getGhostHideOrder(id),
        getGhostPacing:(id,distance,clear)=>{const pacing=this.episodeHorror.sense(id,distance,clear);return {...pacing,canAttack:pacing.canAttack&&!this.telephoneWorld.isThreatActive()&&!this.aulaWorld.isThreatActive()&&!this.mimicWorld.isThreatActive()&&!episodeBranchDanger(this.episode)&&!isEpisodeOpeningActive(this.opening)&&!inPrintworks(this.controls.getPlayerPos()),speedScale:pacing.speedScale*episodeThreatMultiplier(this.episode)};},
        onGhostCaught:kind=>this.handleEpisodeCaught(kind),
        showEncounterCue: message => this.focusUI.showEncounterCue(message),
        playGhostCue: (cue,position) => {
          const type=cue==='land'?'landing':cue==='step'?'footstep':cue==='laugh'?'laugh':cue==='cloth'?'cloth':'whisper';
          if(position)this.spatial.play({type,position,intensity:this.reducedEffects?.25:.6,source:`ghost:${cue}`});
          else this.audio.play(cue==='whisper'?'whisper_stinger':'weird_hum');
          if(cue!=='step'&&cue!=='land'&&!this.reducedEffects)this.horrorFearPulse=Math.max(this.horrorFearPulse,.3);
        },
        onUpdate: (fn) => {
          this.anomalyUpdateHooks.push(fn);
        },
        triggerJumpscare: (msg: string) => {
          this.audio.play('jumpscare');
          this.ui.triggerJumpscareOverlay(msg);
        },
        playSound: (type: SoundType) => {
          this.audio.play(type);
        },
        showToast: (msg: string) => {
          this.ui.showToast(msg, 3200);
        },
        showWhatsApp: (sender: string, message: string) => {
          this.audio.play('wa_notif');
          this.ui.showWhatsApp(sender, message);
        },
        setTaskCompleted: () => {
          this.state.taskCompleted = true;
          this.world.setPlayerLaptopDone?.(true);
          this.ui.updateHUD(this.state, this.config);
        },
        setAnomalyFocusPoint: (pt: THREE.Vector3 | null) => {
          this.anomalyFocusPoint = pt ? pt.clone() : null;
        },
      };

      try {
        const maybeCleanup = chosenAnomaly.apply(ctx);
        if (typeof maybeCleanup === 'function') {
          this.anomalyCleanup = maybeCleanup;
        }
        if(this.episode.enabled)for(const ghost of GHOST_ANOMALIES.slice(1))ghost.apply(ctx);
        this.anomalyFocusPoint = this.resolveAnomalyFocusPoint(chosenAnomaly, beforeSnap);
      } catch (err) {
        console.error('Error applying anomaly:', chosenAnomaly.id, err);
        this.anomalyCleanup = null;
        this.anomalyUpdateHooks = [];
        this.anomalyFocusPoint = null;
        this.disposeAnomalyContainerChildren();
        this.state.activeAnomaly = null;
      }
    }

    // Only a fresh haunted opening moves the player. Resuming always keeps the saved pose.
    if (isFirstFloor && hauntedOpeningId && resumeAnomalyId === undefined) {
      this.controls.resetPose(new THREE.Vector3(3.3,1.65,this.episode.enabled?6.5:15.4),Math.PI);
      this.state.playerPos=this.controls.getPlayerPos();
    }

    if (shouldRingPhone) {
      this.state.phoneRinging = true;
      this.world.setPhoneRinging?.(true);
      this.phoneRingTimer = 0.85;
    }

    const uvWorld = this.ensureUvForensicsWorld();
    this.uvCluePlan = createUvCluePlan({
      floor: targetFloor,
      seed: this.floorSeed(),
      hasAnomaly: this.state.hasAnomaly,
      focusPoint: this.anomalyFocusPoint,
    });
    uvWorld.setPlan(this.uvCluePlan);
    uvWorld.group.visible = true;
    uvWorld.update(this.state.isUvLightOn ? 1 : 0, this.simulationElapsed);

    if (this.power.tripped && isPowerChallengeUnresolved(this.power)) this.audio.setAmbientTension(true);

    this.syncEpisodeWorld();
    this.syncCameraModeReady();
    this.syncVisualMood(this.simulationElapsed);
    this.ui.updateHUD(this.state, this.config);
    this.requestCheckpoint();
    if (this.pendingPauseReason && !this.isTransitioningFloor) this.pauseSession(this.pendingPauseReason);

    if(this.episode.enabled){
      // The persistent objective and optional ghost guide supply this introduction.
    } else if (hauntedOpeningId && this.state.activeAnomaly?.id === hauntedOpeningId) {
      this.ui.showDanger('KUNTILANAK DI DEPANMU · C untuk foto. Petunjuk PENAMPAKAN di bawah menunjukkan posisi hantu.', 5000);
    } else if (isBaselineFloor && !this.state.hasAnomaly) {
      this.ui.showToast(
        isFirstFloor && this.state.totalFloorsVisited === 1
          ? `📍 LANTAI ${this.state.floor} AMAN · Ingat kondisi kantor sebagai patokan.`
          : `📍 LANTAI ${this.state.floor} AMAN · Ini patokan kondisi normal kantor.`,
        3000
      );
    } else if (this.state.gameMode !== 'endless' && targetFloor === 2) {
      // Floor 2 Climax: Sidang Exit Interview / Audit Terakhir HRD
      this.audio.play('wa_notif');
      this.ui.showWhatsApp(
        this.config.bossName,
        `🚨 AUDIT TERAKHIR HRD (LANTAI 2)! Tunggu dulu! Sebelum turun ke Lobi Merdeka Lantai 1, tanda tangani Berkas Lembur Terakhir di Laptop & pastikan ruangan 100% bersih!`
      );
      this.ui.showToast(
        `⚖️ LANTAI 2 — SIDANG AUDIT TERAKHIR HRD! Bereskan laptop & pastikan tidak ada anomali sebelum turun ke Lobi!`,
        4800
      );
    } else {
      this.maybeTriggerFloorWhatsApp();
    }
  }

  private moveCasePlayer(x:number,z:number,yaw:number):void {
    this.controls.resetPose(new THREE.Vector3(x,1.65,z),yaw);
    this.state.playerPos=this.controls.getPlayerPos();
    this.episodeHorror.grantCalm('lift');
    this.episodeRouteKey='';
  }
  private speakCaseLine(text:string,previous:SpeechSynthesisUtterance|null,echo:boolean,end:(phrase:SpeechSynthesisUtterance)=>void){
    if(this.audio.getMuted()||this.audio.getSessionPaused()||!this.audio.getVolumes().effects||!('speechSynthesis' in window))return previous;
    const lang=document.documentElement.lang==='en'?'en':'id';
    const synth=window.speechSynthesis,voice=synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang));
    if(!voice)return previous;
    if(previous)synth.cancel();
    const phrase=new SpeechSynthesisUtterance(displayText(text));phrase.voice=voice;phrase.lang=voice.lang;
    phrase.rate=echo?.92:1;phrase.pitch=echo?.88:1;phrase.volume=this.audio.getVolumes().effects*(echo?.73:.85);
    phrase.onend=phrase.onerror=()=>end(phrase);synth.speak(phrase);return phrase;
  }
  private speakFlats(key:FlatsCopy,echo=false):void{
    this.flatsVoice=this.speakCaseLine(flatsLine(key),this.flatsVoice,echo,phrase=>{if(this.flatsVoice===phrase)this.flatsVoice=null;});
  }
  private fairPath:{x:number;z:number}[]=[];
  private fairNavTime=0;
  private fairFloorboard=Infinity;
  private fairGoal={x:Infinity,z:Infinity};
  private moveFour(to:{x:number;z:number},dt:number){
    const s=this.episode.fair;this.fairNavTime-=dt;
    if(this.fairNavTime<=0||Math.hypot(to.x-this.fairGoal.x,to.z-this.fairGoal.z)>1.75){
      this.fairPath=this.navigator.path(s,to);this.fairGoal={...to};this.fairNavTime=.42;
    }
    const next=this.fairPath[0];if(!next)return;
    const dx=next.x-s.x,dz=next.z-s.z,len=Math.hypot(dx,dz),stride=Math.min(len,dt*4.6);
    if(len>.001){s.x+=dx*stride/len;s.z+=dz*stride/len;s.yaw=Math.atan2(dx,dz);}
    if(len<=stride+.025)this.fairPath.shift();
  }
  private fairKnocks(){
    const run=this.runId,room=getRoomAt(this.camera.position.x,this.camera.position.z),position=room==='parking'?fairSites.relic:fairSites.plate;
    for(let i=0;i<4;i++)window.setTimeout(()=>{if(this.runId===run&&!this.sessionPaused&&this.episode.enabled&&getRoomAt(this.camera.position.x,this.camera.position.z)===room)this.spatial.play({type:'knock',singleKnock:true,position,intensity:.70});},i*225);
  }
  private moveLibraryActor(actor:'fold'|'monitor',to:LibraryPosition,speed:number,dt:number){
    const from=this.libraryMotion[actor],nav=this.libraryPaths[actor];nav.wait-=dt;
    if(nav.wait<=0||Math.hypot(nav.goal.x-to.x,nav.goal.z-to.z)>1.35){
      nav.points=this.navigator.path(from,to);nav.goal={...to};nav.wait=.38;
    }
    const next=nav.points[0];if(!next)return;
    const dx=next.x-from.x,dz=next.z-from.z,d=Math.hypot(dx,dz),step=Math.min(d,speed*dt);
    if(step>.0001){from.x+=dx*step/d;from.z+=dz*step/d;}
    if(d<=step+.018)nav.points.shift();
  }
  private useLibrary(id:LibrarySite){
    const s=this.episode.library,t=librarySites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!libraryAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(libraryChoices(s,id).length){this.libraryUI.open(id);return;}
    this.playLibrary(id,'use');
  }
  private playLibrary(id:LibrarySite,key:LibraryCopy){
    const s=this.episode.library,step=s.step;
    this.libraryResult(step,libraryAct(s,id,key,this.episode.difficulty==='explore'));
  }
  private useLibraryBook(key:LibraryCopy){
    if(!this.canEnableControls('playing')||!this.episode.enabled||!inLibrary(getRoomAt(this.camera.position.x,this.camera.position.z)))return;
    const s=this.episode.library,step=s.step;this.libraryResult(step,libraryPortable(s,key));
  }
  private libraryResult(before:number,r:LibraryResult){
    const s=this.episode.library,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.seen)this.ghostNotebook.see('library85_'+r.seen,ROOM_DEFINITIONS.find(item=>item.id===room)?.name??room,r.learn);
    if(r.audio==='catch')this.audio.play('whisper_stinger');
    else if(r.audio==='paper')this.audio.play('radio_switch');
    else if(r.audio==='stamp'||r.audio==='turn')this.spatial.play({type:'knock',singleKnock:true,position:p,intensity:r.audio==='stamp'?.76:.4});
    if(r.voice)this.libraryVoice=this.speakCaseLine(libraryLine(r.voice),this.libraryVoice,r.voice!=='storyLine',phrase=>{if(this.libraryVoice===phrase)this.libraryVoice=null;});
    if(r.close||r.travel)this.libraryUI.close();
    const move=(spawn:LibraryPosition,toward:LibrarySite)=>{
      this.moveCasePlayer(spawn.x,spawn.z,0);this.controls.lookTowards(librarySites[toward]);
    };
    if(r.travel==='garage')move(libraryGarage,'van');
    if(r.travel==='clinic')move(libraryClinic,'entry');
    if(r.travel==='terrace')move(libraryTerrace,'choice');
    if(r.travel==='shelter'){
      const id=librarySafeSite(s,room),safe=librarySites[id],spawn={x:safe.x,z:safe.z+(id==='nookNear'||id==='nookFar'?0:.86)};
      move(spawn,id);
    }
    if(!r.changed&&!r.travel)return;
    if(r.msg)libraryRecord(s,r.msg);
    if(s.step!==before||r.travel||r.msg==='closedRoute'||r.msg==='stackOpen'||r.msg==='porchOpen'||r.msg==='tableDone'||r.msg==='porchReady'){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const door of libraryDoors)if(libraryGate(s,door.id)&&!doors.find(value=>value.id===door.id)?.open)this.world.toggleRoomDoor?.(door.id);
      this.roomsUI.restoreDestination(libraryObjective(s,getRoomAt(this.camera.position.x,this.camera.position.z)).room);
    }
    let evidence:string|undefined;
    if(r.clue){
      const id=this.runId+':library85:'+r.clue;
      this.recordAlbumClue({id,runId:this.runId,room,title:libraryLine(r.clue),body:libraryLine(r.msg??r.clue),timestamp:this.state.timeString});
      evidence=albumClueId(this.runId,id);
    }
    if(r.msg&&s.step!==before){
      this.rememberChange(String(before),s.step,libraryLine(r.msg));
      this.ui.showStory(libraryLine(r.msg),libraryLine('title'),evidence,true);
      this.audio.play('success');
    }
    if(r.msg&&this.libraryUI.isOpen)this.libraryUI.notice(r.msg);
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private carryPottery(key:'level'|'put'){
    if(!this.canEnableControls('playing')||!this.episode.enabled)return;
    const p=this.controls.getPlayerPos(),s=this.episode.pottery,room=getRoomAt(p.x,p.z);
    if(inPottery(room))this.potteryResult(s.step,potteryPortable(s,key,room,p));
  }
  private usePottery(id:PotterySite){
    const s=this.episode.pottery,t=potterySites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!potteryAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(potteryChoices(s,id).length){this.potteryUI.open(id);return;}
    this.playPottery(id,'use');
  }
  private playPottery(id:PotterySite,key:PotteryCopy){
    const s=this.episode.pottery,step=s.step;
    this.potteryResult(step,potteryAct(s,id,key));
  }
  private potteryResult(before:number,r:PotteryResult){
    const s=this.episode.pottery,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.seen){
      const location=ROOM_DEFINITIONS.find(item=>item.id===room)?.name??room;
      this.ghostNotebook.see('pottery87_'+r.seen,location,r.learn);
    }
    if(r.sound==='board')this.audio.playDoorAccent('wood');
    if(r.sound==='chain')this.audio.playDoorAccent('metal');
    if(r.sound==='step')this.spatial.play({type:'knock',singleKnock:true,position:p,intensity:.68});
    if(r.close||r.travel)this.potteryUI.close();
    const move=(spawn:{x:number;z:number},toward:PotterySite)=>{
      this.moveCasePlayer(spawn.x,spawn.z,0);this.controls.lookTowards(potterySites[toward]);
    };
    if(r.travel==='porch')move(potteryPorch,'rack');
    if(r.travel==='office')move(potteryOffice,'entry');
    if(r.travel==='yard')move(potteryYard,'place');
    if(r.travel==='safe'){
      const safe=potterySites[s.safe];move({x:safe.x,z:safe.z+.78},s.safe);
    }
    if(!r.changed&&!r.travel)return;
    if(r.msg)potteryRecord(s,r.msg);
    if(s.step!==before||r.travel||r.clue){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const door of potteryDoors)if(potteryGate(s,door.id)&&!doors.find(value=>value.id===door.id)?.open)this.world.toggleRoomDoor?.(door.id);
      const goal=potteryObjective(s,getRoomAt(this.camera.position.x,this.camera.position.z));
      if(s.step===12&&s.evidence!==3)localFloorMap.markKnown('o:pottery87/'+goal.site);
      this.roomsUI.restoreDestination(goal.room);
    }
    let evidence:string|undefined;
    if(r.clue){
      const key=this.runId+':pottery87:'+r.clue;
      this.recordAlbumClue({id:key,runId:this.runId,room,title:potteryLine(r.clue),body:potteryLine(r.msg??r.clue),timestamp:this.state.timeString});
      evidence=albumClueId(this.runId,key);
    }
    if(r.msg&&s.step!==before){
      this.rememberChange(String(before),s.step,potteryLine(r.msg));
      this.ui.showStory(potteryLine(r.msg),potteryLine('title'),evidence,true);
      this.audio.play('success');
    }
    if(r.msg)this.potteryUI.notice(r.msg);
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private useSign(id:SignSite){
    const s=this.episode.sign,t=signSites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!signAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(signChoices(s,id).length){this.signUI.open(id);return;}
    this.playSign(id,'use');
  }
  private playSign(id:SignSite,key:SignCopy){
    const s=this.episode.sign,step=s.step;
    this.signResult(step,signAct(s,id,key,this.episode.difficulty==='explore'));
  }
  private signResult(before:number,r:SignResult){
    const s=this.episode.sign,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.seen){
      const location=ROOM_DEFINITIONS.find(item=>item.id===room)?.name??room;
      this.ghostNotebook.see('sign86_'+r.seen,location,r.learn);
    }
    if(r.sound==='board')this.audio.playDoorAccent('wood');
    if(r.sound==='chain')this.audio.playDoorAccent('metal');
    if(r.sound==='step')this.spatial.play({type:'knock',singleKnock:true,position:p,intensity:.68});
    if(r.close||r.travel)this.signUI.close();
    const move=(spawn:{x:number;z:number},toward:SignSite)=>{
      this.moveCasePlayer(spawn.x,spawn.z,0);this.controls.lookTowards(signSites[toward]);
    };
    if(r.travel==='counter')move(signCounter,'loan');
    if(r.travel==='office')move(signOffice,'entry');
    if(r.travel==='yard')move(signYard,'decision');
    if(r.travel==='shelter'){
      const id=signSafeSite(s,room),safe=signSites[id];
      move({x:safe.x,z:safe.z+(id==='latchA'?-.72:0)},room==='gallery86'?'latchA':'signA');
    }
    if(!r.changed&&!r.travel)return;
    if(r.msg)signRecord(s,r.msg);
    if(s.step!==before||r.travel||r.msg==='passageOpen'||r.msg==='galleryOpen'||r.msg==='relaySet'||r.msg==='turnNext'){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const door of signDoors)if(signGate(s,door.id)&&!doors.find(value=>value.id===door.id)?.open)this.world.toggleRoomDoor?.(door.id);
      this.roomsUI.restoreDestination(signObjective(s,getRoomAt(this.camera.position.x,this.camera.position.z)).room);
    }
    let evidence:string|undefined;
    if(r.clue){
      const key=this.runId+':sign86:'+r.clue;
      this.recordAlbumClue({id:key,runId:this.runId,room,title:signLine(r.clue),body:signLine(r.msg??r.clue),timestamp:this.state.timeString});
      evidence=albumClueId(this.runId,key);
    }
    if(r.msg&&s.step!==before){
      this.rememberChange(String(before),s.step,signLine(r.msg));
      this.ui.showStory(signLine(r.msg),signLine('title'),evidence,true);
      this.audio.play('success');
    }
    if(r.msg&&this.signUI.isOpen)this.signUI.notice(r.msg);
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private useIce(id:IceSite){
    const s=this.episode.ice,t=iceSites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!iceAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(iceChoices(s,id).length||id==='returns'||id==='handoff'&&s.step===11){this.iceUI.open(id);return;}
    this.playIce(id,'use');
  }
  private playIce(id:IceSite,key:IceCopy){
    const s=this.episode.ice,before=s.step;
    this.iceResult(before,iceAct(s,id,key,this.episode.difficulty==='explore'));
  }
  private iceResult(before:number,r:IceResult){
    const s=this.episode.ice,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.seen)this.ghostNotebook.see('ice84_'+r.seen,ROOM_DEFINITIONS.find(item=>item.id===room)?.name??room,r.learn);
    if(r.sound){
      if(r.msg==='caught')this.audio.play('whisper_stinger');
      else if(r.msg==='knockBoard'||r.msg==='mayaKnock'||r.msg==='waitingMaya')this.audio.playDoorAccent('metal');
    }
    if(r.close||r.travel)this.iceUI.close();
    const move=(spawn:{x:number;z:number},toward:IceSite)=>{
      this.moveCasePlayer(spawn.x,spawn.z,0);this.controls.lookTowards(iceSites[toward]);
    };
    if(r.travel==='ice')move(iceIntake,'intakeDesk');
    if(r.travel==='dock')move(iceOffice,s.step===11&&s.tray===1?'dockTray':'entry');
    if(r.travel==='yard')move(iceYard,s.step===11?'handoff':'latch');
    if(r.travel==='shelter'){
      const safe=iceSites[iceSafeSite(s,room)];
      this.moveCasePlayer(safe.x,safe.z,room==='steam84'?Math.PI:0);
    }
    if(!r.changed&&!r.travel)return;
    if(r.msg)iceRecord(s,r.msg);
    const doors=this.world.getRoomDoorStates?.()??[];
    for(const door of iceDoors)if(iceGate(s,door.id)&&!doors.find(value=>value.id===door.id)?.open)this.world.toggleRoomDoor?.(door.id);
    if(s.step!==before||r.travel||r.clue||r.msg==='railOpen'||r.msg==='steamOpen'||r.msg==='dockTray'||r.msg==='trayBack')
      this.roomsUI.restoreDestination(iceObjective(s,getRoomAt(this.camera.position.x,this.camera.position.z)).room);
    let evidence:string|undefined;
    if(r.clue){
      const id=this.runId+':ice84:'+r.clue;
      this.recordAlbumClue({id,runId:this.runId,room,title:iceLine(r.clue),body:iceLine(r.msg??r.clue),timestamp:this.state.timeString});
      evidence=albumClueId(this.runId,id);
    }
    if(r.msg&&s.step!==before){
      this.rememberChange(String(before),s.step,iceLine(r.msg));
      this.ui.showStory(iceLine(r.msg),iceLine('title'),evidence,true);
      this.audio.play('success');
    }else if(r.msg&&this.iceUI.isOpen)this.iceUI.notice(r.msg);
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private useFair(id:FairSite){
    const s=this.episode.fair,t=fairSites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!fairAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(fairChoices(s,id).length){this.fairUI.open(id);return;}this.playFair(id,'use');
  }
  private playFair(id:FairSite,key:FairCopy|'use'){
    const s=this.episode.fair,before=s.step;
    if(id==='palm'&&key==='hand'&&s.arrived){
      const p=this.controls.getPlayerPos(),dx=p.x-s.x,dz=p.z-s.z;
      if(Math.hypot(dx,dz)>2.65||Math.abs(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))<.34){
        this.fairResult(before,{msg:'closer',changed:true,close:true});return;
      }
    }
    const r=fairAct(s,id,key);if(id==='relic'&&s.choice==='rest'||r.msg==='found')this.fairKnocks();this.fairResult(before,r);
  }
  private callFair(){if(!this.canEnableControls('playing')||!this.episode.enabled)return;const s=this.episode.fair;this.fairResult(s.step,callFour(s,this.controls.getPlayerPos()));}
  private fairResult(before:number,r:FairResult){
    const s=this.episode.fair,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    const choosingRoute=before===5&&s.step===6&&this.fairUI.isOpen;
    if(r.travel||r.close&&!choosingRoute)this.fairUI.close();
    if(choosingRoute)this.fairUI.notice('safe');
    if(r.travel==='fair'){this.moveCasePlayer(-26,-202.6,0);this.controls.lookTowards(fairSites.rack);}
    if(r.travel==='parking'){this.moveCasePlayer(8.9,41.95,Math.PI);this.controls.lookTowards(s.step===12?fairSites.relic:fairSites.entry);}
    if(r.msg)fairLog(s,r.msg);
    if(r.changed||r.travel){
      if(s.step!==before||r.msg==='repeat'||r.msg==='loom'){
        const doors=this.world.getRoomDoorStates?.()??[];for(const d of fairDoors)if(fairGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
      }
      this.roomsUI.restoreDestination(s.step===12?null:fairObjective(s,room).room);
      let evidence:string|undefined;if(r.clue){const id=this.runId+':fair82:'+r.clue;this.recordAlbumClue({id,runId:this.runId,room,title:fairLine(r.clue),body:fairLine(r.msg??r.clue),timestamp:this.state.timeString});evidence=albumClueId(this.runId,id);}
      if(r.msg&&s.step!==before){this.rememberChange(String(before),s.step,fairLine(r.msg));this.ui.showStory(fairLine(r.msg),fairLine('title'),evidence,this.fairUI.isOpen);this.audio.play('success');}
      else if(r.msg){if(this.fairUI.isOpen)this.fairUI.notice(r.msg);else this.ui.showToast(fairLine(r.msg),3600);}
      this.updateEpisodeUI(true);this.requestCheckpoint();
    }
  }
  private useKite(id:KiteSite){
    const s=this.episode.kite,t=kiteSites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!kiteAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(kiteChoices(s,id).length||id==='vane'||id==='demo'||id==='chair'){this.kiteUI.open(id);return;}this.playKite(id,'use');
  }
  private playKite(id:KiteSite,key:KiteCopy|'use'){
    const s=this.episode.kite,before=s.step;this.kiteResult(before,kiteAct(s,id,key));
  }
  private flyKite(key:'ease'|'reel'|'hold'|'decoy'|'look'){
    if(!this.canEnableControls('playing')||!this.episode.enabled)return;
    if(key==='look'){if(this.kiteWorld)this.controls.lookTowards(this.kiteWorld.birdPosition());return;}
    const s=this.episode.kite,p=this.controls.getPlayerPos(),before=s.step;this.kiteResult(before,kiteFly(s,key,getRoomAt(p.x,p.z),p));
  }
  private kiteResult(before:number,r:KiteResult){
    const s=this.episode.kite,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.close||r.travel)this.kiteUI.close();
    if(r.travel==='shelter'){
      const safe=[kiteSites.roofGhost,kiteSites.nook1,kiteSites.nook2][Math.min(s.recess,2)];
      this.moveCasePlayer(safe.x,safe.z+.83,-Math.PI/2);
    }
    if(r.travel==='lane'){this.moveCasePlayer(-26,-159.6,0);this.controls.lookTowards(kiteSites.lesson);}
    if(r.travel==='office'){this.moveCasePlayer(16.35,27.48,Math.PI);this.controls.lookTowards(s.step===12?kiteSites.relic:kiteSites.entry);}
    if(before===11&&s.step===12){
      const kitchen=s.choice==='kitchen',x=kitchen?10.1:-26.1;
      this.moveCasePlayer(x,kitchen?-147.48:-147.9,Math.PI);this.controls.lookTowards({x,y:1.15,z:kitchen?-144.0:-144.3});
    }
    if(r.msg)s.last=r.msg;
    if(s.step!==before){
      const doors=this.world.getRoomDoorStates?.()??[];for(const d of kiteDoors)if(kiteGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
      this.roomsUI.restoreDestination(s.step===12?null:kiteObjective(s,room).room);
    }
    let ev:string|undefined;if(r.clue){const id=this.runId+':kite81:'+r.clue;this.recordAlbumClue({id,runId:this.runId,room,title:kiteLine(r.clue),body:kiteLine(r.msg??r.clue),timestamp:this.state.timeString});ev=albumClueId(this.runId,id);}
    if(s.step!==before&&r.msg){if(s.step===12)this.ui.clearNotices();this.rememberChange(String(before),s.step,kiteLine(r.msg));this.ui.showStory(kiteLine(r.msg),kiteLine('title'),ev,this.kiteUI.isOpen);this.audio.play('success');}
    else if(r.msg){if(this.kiteUI.isOpen)this.kiteUI.notice(r.msg);else this.ui.showToast(kiteLine(r.msg),3900);}
    if(r.msg==='warn'||r.msg==='lured'||r.msg==='stolen')this.spatial.play({type:'knock',position:s.route==='roof'?kiteSites.roofGhost:kiteSites.lowGhost,intensity:.52});
    if(r.look&&!this.reducedEffects)requestAnimationFrame(()=>{if(this.episode.kite.flying&&this.controls.enabled&&this.kiteWorld)this.controls.lookTowards(this.kiteWorld.birdPosition());});
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useAuction(id:AuctionSite){
    const t=auctionSites[id],s=this.episode.auction,p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!auctionAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(id==='signal'&&auctionHeight(t.room,p)<.55){this.ui.showToast(auctionLine('upper'),3500);return;}
    if(auctionChoices(s,id).length){this.auctionUI.open(id);return;}this.playAuction(id,'use');
  }
  private playAuction(id:AuctionSite,key:AuctionAct){
    const s=this.episode.auction,before=s.step;this.auctionResult(before,auctionAct(s,id,key));
  }
  private auctionResult(before:number,r:AuctionResult){
    const s=this.episode.auction,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.close||r.travel)this.auctionUI.close();
    if(r.travel==='market'){this.moveCasePlayer(-26,-132,-Math.PI/2);this.controls.lookTowards({x:-20,y:1.45,z:-132});}
    if(r.travel==='bay')this.moveCasePlayer(13.95,-121.42,Math.PI/2);
    if(r.travel==='dock'){this.moveCasePlayer(21.2,42.23,Math.PI);this.controls.lookTowards(s.step===12?auctionSites.keepsake:auctionSites.entry);}
    if(s.step===12&&before===11){
      this.ui.clearNotices();this.moveCasePlayer(-14.4,-119.3,Math.PI);this.controls.lookTowards({x:-14.45,y:1.00,z:-115.35});
    }
    if(r.msg){s.last=r.msg;if(['tutor','bidOk','nine','turned','net','moving','caught','askProof','story','lotA'].includes(r.msg))s.speech=r.msg;}
    if(s.step!==before||r.msg==='shortcut'){
      const doors=this.world.getRoomDoorStates?.()??[];for(const d of auctionDoors)if(auctionGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
    }
    let evidence:string|undefined;
    if(r.clue){const id=this.runId+':auction80:'+r.clue;this.recordAlbumClue({id,runId:this.runId,room,title:auctionLine(r.clue),body:auctionLine(r.msg??r.clue),timestamp:this.state.timeString});evidence=albumClueId(this.runId,id);}
    if(s.step!==before){this.roomsUI.restoreDestination(s.step===12?null:auctionObjective(s,room).room);
      if(r.msg){this.rememberChange(String(before),s.step,auctionLine(r.msg));this.ui.showStory(auctionLine(r.msg),auctionLine('title'),evidence,this.auctionUI.isOpen);}this.audio.play('success');
    }else if(r.msg){if(this.auctionUI.isOpen)this.auctionUI.notice(r.msg);else this.ui.showToast(auctionLine(r.msg),4500);}
    if(r.msg==='repeat'||r.msg==='wheel'||r.msg==='sold'||r.msg==='moving')this.spatial.play({type:'knock',position:r.msg==='wheel'||r.msg==='moving'?auctionSites.flag:auctionSites.rostrum,intensity:.6});
    if(r.msg==='opened')this.controls.lookTowards(auctionSites.entry);
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useBatik(id:BatikSite){
    const s=this.episode.batik,t=batikSites[id],p=this.controls.getPlayerPos();
    if(!this.canEnableControls('playing')||!this.episode.enabled||!batikAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2)return;
    if(batikDeskSite(id)&&!(id==='frame'&&s.step===12)){this.batikUI.open(id);return;}this.playBatik(id,'use');
  }
  private playBatik(id:BatikSite,k:BatikAct){const s=this.episode.batik,before=s.step;this.batikResult(before,batikAct(s,id,k));}
  private batikResult(before:number,r:BatikResult){
    const s=this.episode.batik,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.close||r.travel)this.batikUI.close();
    if(r.travel==='hrd'&&s.ending)this.ui.clearNotices();
    if(r.travel){const [x,z,yaw]={lobby:[-26,-103.7,0],hrd:s.ending?[13.29,-16.00,-Math.PI/2]:[14.20,-17.62,-Math.PI/2],dry:[7.25,-103.35,-Math.PI/2]}[r.travel];this.moveCasePlayer(x,z,yaw);}
    if(r.msg)s.last=r.msg;
    if(r.changed){
      const doors=this.world.getRoomDoorStates?.()??[];
      if(s.step!==before||r.msg==='unfolded')for(const d of batikDoors)if(batikGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
    }
    let note:string|undefined;if(r.clue){const id=this.runId+':batik79:'+r.clue;
      this.recordAlbumClue({id,runId:this.runId,room,title:batikLine(r.clue),body:batikLine(r.msg??r.clue),timestamp:this.state.timeString});note=albumClueId(this.runId,id);}
    if(s.step!==before){this.roomsUI.restoreDestination(s.step===12?null:batikObjective(s,room).room);
      if(r.msg){this.rememberChange(String(before),s.step,batikLine(r.msg));this.ui.showStory(batikLine(r.msg),batikLine('title'),note,this.batikUI.isOpen);}this.audio.play('success');
    }else if(r.msg){if(this.batikUI.isOpen)this.batikUI.notice(r.msg);else this.ui.showToast(batikLine(r.msg),4000);}
    if(r.msg==='returned'||r.msg==='knock')this.spatial.play({type:'knock',position:r.msg==='returned'?batikSites.cabinet:batikSites.stitch,intensity:.64});
    if(r.travel==='hrd'&&s.ending)this.controls.lookTowards({x:15.04,y:1.45,z:s.ending==='framed'?-17.67:-16.55});
    if(r.msg==='found')this.controls.lookTowards(batikSites.entry);
    if(s.hung&&s.step===10&&r.msg==='waiting')this.controls.lookTowards({x:-25.45,y:1.10,z:-87.85});
    if(r.changed||r.travel||r.msg){if(s.step!==before||r.travel||r.msg)this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private usePlanet(id:PlanetSite):void{
    const s=this.episode.planet,p=this.controls.getPlayerPos(),t=planetSites[id];
    if(!this.canEnableControls('playing')||!this.episode.enabled||!planetAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(p.x-t.x,p.z-t.z)>2)return;
    if(planetChoices(s,id).length){this.planetUI.open(id);if(id==='crank')this.controls.lookTowards({x:43.1,y:1.43,z:-72.6});return;}
    this.playPlanet(id,'use');
  }
  private playPlanet(id:PlanetSite,key:PlanetCopy|'use'){
    const s=this.episode.planet,before=s.step,p=this.controls.getPlayerPos();
    if(id==='trial'&&key==='resetPractice'&&p.x>=29.35&&p.x<=35.85&&Math.abs(p.z+72)<1.1){this.planetUI.notice('pinBase');return;}
    this.planetResult(before,planetAct(s,id,key));
  }
  private planetResult(before:number,r:PlanetResult){
    const s=this.episode.planet,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.close||r.travel)this.planetUI.close();
    if(r.travel){const [x,z,yaw]={creative:[24.3,-17.4,-Math.PI/2],foyer:[21.3,-72.8,0],terrace:[40.6,-51.8,Math.PI],stairs:[23.3,-68.1,0],catch:[...safeLanding(s),Math.PI]}[r.travel];
      this.moveCasePlayer(x,z,yaw);}
    let note:string|undefined;if(r.clue){const id=this.runId+':planet78:'+r.clue;
      this.recordAlbumClue({id,runId:this.runId,room,title:planetLine(r.clue),body:planetLine(r.msg??r.clue),timestamp:this.state.timeString});note=albumClueId(this.runId,id);}
    if(s.step!==before){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const d of planetDoors)if(planetGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
      this.roomsUI.restoreDestination(s.step===12?null:planetObjective(s,room).room);
      if(r.msg){this.rememberChange(String(before),s.step,planetLine(r.msg));this.ui.showStory(planetLine(r.msg),planetLine('title'),note,this.planetUI.isOpen);}
      this.audio.play('success');
    }else if(r.msg){if(this.planetUI.isOpen)this.planetUI.notice(r.msg);else this.ui.showToast(planetLine(r.msg),4000);}
    if(r.msg==='loop')this.controls.lookTowards({x:56,y:1.25,z:-58});
    if(r.msg==='day')this.controls.lookTowards({x:42.8,y:.74,z:-72.6});
    if(r.msg==='firstPin'||r.msg==='bothPins'||r.msg==='cut')this.audio.play('click');
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useFlats(id:FlatsSite):void{
    const s=this.episode.flats,p=this.controls.getPlayerPos(),t=flatsSites[id];
    if(!this.canEnableControls('playing')||!this.episode.enabled||!flatsAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(p.x-t.x,p.z-t.z)>2)return;
    if(id===ropeSite(s)||flatsChoices(s,id).length){this.flatsUI.open(id);return;}
    this.playFlats(id,'use');
  }
  private playFlats(id:FlatsSite,key:FlatsCopy|'use'):void{
    const s=this.episode.flats,before=s.step,result=flatsAct(s,id,key);this.flatsResult(before,result);
  }
  private flatsResult(before:number,r:FlatsResult){
    const s=this.episode.flats,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.close||r.travel)this.flatsUI.close();
    if(r.travel){const pos={post:[-42.2,-52.65,0],canteen:[-19.54,18.55,Math.PI/2],yard:[-25.25,-52.75,0],landing:[-2.35,-52.95,0]}[r.travel];this.moveCasePlayer(pos[0],pos[1],pos[2]);}
    let note:string|undefined;
    if(r.clue){const id=this.runId+':flats77:'+r.clue;
      this.recordAlbumClue({id,runId:this.runId,room,title:flatsLine(r.clue),body:flatsLine(r.clue),timestamp:this.state.timeString});note=albumClueId(this.runId,id);}
    if(s.step!==before){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const d of flatsDoors)if(flatsGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
      this.roomsUI.restoreDestination(s.step===12?null:flatsObjective(s,room).room);
      if(r.msg){if(this.flatsUI.isOpen)this.flatsUI.notice(r.msg);this.rememberChange(String(before),s.step,flatsLine(r.msg));this.ui.showStory(flatsLine(r.msg),flatsLine('title'),note,this.flatsUI.isOpen);}
      this.audio.play('success');
    }else if(r.msg){this.flatsUI.notice(r.msg);if(!this.flatsUI.isOpen&&!this.flatsUI.hauling)this.ui.showToast(flatsLine(r.msg),3000);}
    if(r.msg==='echo'||r.sound==='answerKnock'){const t=r.msg==='echo'?flatsSites.doorA:flatsSites.doorB;this.spatial.play({type:'knock',position:t,intensity:.7});}
    if(s.lastWords&&(r.msg==='yourCall'||r.msg==='echoTurn'||r.msg==='echoCall')){
      const echo=r.msg!=='yourCall';if(echo)this.spatial.play({type:'whisper',position:flatsSites.doorA,intensity:.42});
      this.speakFlats(s.lastWords,echo);
    }
    if(r.msg==='sitting')this.controls.lookTowards({x:8,y:3.95,z:-63.12});
    if(r.msg==='moving'||r.msg==='sent')this.audio.play('click');
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useRally(id:RallySite):void{
    const p=this.controls.getPlayerPos(),t=rallySites[id],s=this.episode.rally;
    if(!this.canEnableControls('playing')||!this.episode.enabled||!rallyAvailable(s,id)||getRoomAt(p.x,p.z)!==t.room||Math.hypot(p.x-t.x,p.z-t.z)>2)return;
    if(rallyChoices(s,id).length){this.rallyUI.open(id);return;}this.applyRally(id,'use');
  }
  private applyRally(id:RallySite,key:RallyCopy|'use'):string{
    const s=this.episode.rally,before=s.step,result=rallyAct(s,id,key,this.controls.getPlayerPos());
    if((id==='serve'||id==='match')&&s.playing){this.ui.clearNotices();this.controls.lookTowards({x:id==='serve'?-10:18,z:59.1,y:.36});this.audio.racketTap(-.48);}
    return this.rallyResult(before,result);
  }
  private rallyInput(key:'swing'|'auto'|RallySide):void{
    if(!this.canEnableControls('playing')||!this.episode.enabled)return;
    const s=this.episode.rally,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(room!=='warm76'&&room!=='final76')return;
    if(key==='auto')s.auto=!s.auto;else if(key==='left'||key==='right')s.aim=key;
    else{this.rallyResult(s.step,rallySwing(s,p,room));return;}
    this.requestCheckpoint();
  }
  private rallyResult(before:number,r:RallyResult):string{
    const s=this.episode.rally,advanced=s.step!==before,p=this.controls.getPlayerPos(),room=getRoomAt(p.x,p.z);
    if(r.changed)this.rallyWorld?.syncBarriers(s);
    if(advanced||r.clue){const doors=this.world.getRoomDoorStates?.()??[];
      for(const d of rallyDoors)if(rallyGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);
    }
    if(r.travel){
      this.rallyUI.close();
      const dest={hall:[-29.8,65.55,0],parking:[-3.15,43.55,0],warm:[-6.55,65.65,0],booth:[6.35,65.65,0],safe:[s.safeEast?2.55:-2.65,64.1,s.safeEast?Math.PI/2:-Math.PI/2]}[r.travel];
      this.moveCasePlayer(dest[0],dest[1],dest[2]);
    }
    const note=(key:RallyCopy,title:RallyCopy=key)=>{
      const id=this.runId+':rally76:'+key;
      this.recordAlbumClue({id,runId:this.runId,room,title:rallyLine(title),body:rallyLine(key),timestamp:this.state.timeString});
      return albumClueId(this.runId,id);
    };
    if(r.clue){note(r.clue);if(s.seen===3&&(r.clue==='aboveFact'||r.clue==='belowFact'))note('albumMap');}
    const msg=r.msg?rallyLine(r.msg):'';
    if(advanced&&r.msg){const clue=note(r.msg,('m'+s.step) as RallyCopy);this.rememberChange(String(before),s.step,msg);
      this.roomsUI.restoreDestination(s.step===12?null:rallyObjective(s,room).room);this.ui.showStory(msg,rallyLine('title'),clue,this.rallyUI.isOpen);this.audio.play('success');
    }else if(msg&&!this.rallyUI.isOpen){
      if(s.playing&&r.msg){if(r.msg==='demo'||r.msg==='shadow')this.ui.showStory(msg,rallyLine('title'),undefined,true);
        if(r.msg!=='shadow')this.rallyUI.flash(r.msg);}
      else this.ui.showToast(msg,3400);
    }
    if(s.playing&&s.returning&&r.changed)this.audio.racketTap(s.lastAim==='left'?-.72:.72);
    if(r.msg==='knock'||r.msg==='f9')this.spatial.play({type:'knock',position:{x:23.68,z:62},intensity:.85});
    if(r.msg==='f11')this.audio.racketTap(.25);
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}return msg;
  }
  private useDaycare(id:DayInteraction):void{
    if(!this.canEnableControls('playing')||!this.episode.enabled)return;
    const s=this.episode.daycare,p=this.controls.getPlayerPos();
    if(id==='gesture'){if(!this.daycareWorld?.seesChild(this.camera,this.world.colliders))return;}
    else{const t=daySites[id];if(getRoomAt(p.x,p.z)!==t.room||Math.hypot(p.x-t.x,p.z-t.z)>2||!dayAvailable(s,id))return;}
    if(dayChoices(s,id).length){this.daycareUI.open(id);return;}this.applyDaycare(id,'use');
  }
  private applyDaycare(id:DayInteraction,key:DayCopy|'use'):string{
    const s=this.episode.daycare,before=s.step,result=dayAct(s,id,key,this.controls.getPlayerPos());
    return this.daycareResult(before,result);
  }
  private daycareResult(before:number,r:DayResult):string{
    const s=this.episode.daycare,advanced=s.step!==before,room=getRoomAt(this.controls.getPlayerPos().x,this.controls.getPlayerPos().z);
    if(advanced||r.clue==='napArt'||r.clue==='playArt'){
      const doors=this.world.getRoomDoorStates?.()??[];
      for(const d of dayDoors){if(dayGate(s,d.id)&&!doors.find(v=>v.id===d.id)?.open)this.world.toggleRoomDoor?.(d.id);}
    }
    if(r.travel){this.daycareUI.close();
      if(r.travel==='counter')this.moveCasePlayer(-53.5,-29.4,0);
      if(r.travel==='walk')this.moveCasePlayer(-18.6,-29.5,Math.PI);
      if(r.travel==='canteen')this.moveCasePlayer(-14.9,15.48,Math.PI);
    }
    const note=(key:DayCopy,title:DayCopy=key)=>{
      const id=this.runId+':daycare75:'+key;
      this.recordAlbumClue({id,runId:this.runId,room,title:dayLine(title),body:dayLine(key),timestamp:this.state.timeString});return albumClueId(this.runId,id);
    };
    if(r.clue){note(r.clue);if(s.art===3&&(r.clue==='playArt'||r.clue==='napArt'))note('spread');}
    const msg=r.message?dayLine(r.message):'';
    if(advanced&&r.message){const title=('m'+s.step) as DayCopy,clue=note(r.message,title);
      this.rememberChange(String(before),s.step,msg);this.audio.play('success');
      this.roomsUI.restoreDestination(s.step===12?null:dayObjective(s).room);this.ui.showStory(msg,dayLine('title'),clue,this.daycareUI.isOpen);
    }else if(msg){if(!this.daycareUI.isOpen)this.ui.showToast(msg,4600);this.audio.play(r.message==='ding'?'elevator_ding':r.message==='wood'?'footstep':'click');}
    if(r.changed||r.travel){this.updateEpisodeUI(true);this.requestCheckpoint();}
    return msg;
  }
  private useExhibit(id:ExhibitSpot):void {
    const p=this.controls.getPlayerPos(),target=exhibitSpots[id],s=this.episode;
    if(!this.canEnableControls('playing')||!s.enabled||getRoomAt(p.x,p.z)!==target.room||Math.hypot(p.x-target.x,p.z-target.z)>2)return;
    if(exhibitButtons(s.exhibit,id).length){this.exhibitUI.open(id as ExhibitConsole);return;}
    this.applyExhibit(id,'use');
  }
  private applyExhibit(id:ExhibitSpot,action:ExhibitAct):string{
    const s=this.episode,e=s.exhibit,before=exhibitObjective(e),status=exhibitDoors.map(d=>exhibitGate(e,d.id));
    const r=exhibitAction(e,id,action,s.training.step===10?s.training.passenger:null);
    exhibitDoors.forEach((d,i)=>{
      const open=exhibitGate(e,d.id);
      if(open!==status[i]&&this.world.getRoomDoorStates?.().find(v=>v.id===d.id)?.open!==open)this.world.toggleRoomDoor?.(d.id);
    });
    if(r.travel==='atrium')this.moveCasePlayer(-2.55,15.62,Math.PI);
    if(r.travel==='foyer')this.moveCasePlayer(-5.6,-29.3,-.2);
    if(r.travel==='gallery')this.moveCasePlayer(-2,-40.4,1.7);
    if(r.travel==='staff')this.moveCasePlayer(13.5,-31.7,1.7);
    if(id==='furniture'&&action==='check'&&!r.milestone){
      const item=e.bench!==2?'tapBench':e.table!==1?'tapTable':'tapFlask';
      this.exhibitWorld?.tap(item);this.audio.play('click');
    }else if(r.changed&&!r.milestone)this.audio.play(action==='push'||action==='pull'||id==='tiny'?'door_slide':'click');
    if(r.milestone){
      const clue=this.runId+':exhibit74:'+e.step;
      this.recordAlbumClue({id:clue,runId:this.runId,title:before.title,body:r.message,room:exhibitSpots[id].room,timestamp:this.state.timeString});
      this.rememberChange(String(e.step-1),e.step,r.message);this.audio.play('success');
      if(e.step===12)this.ui.clearNotices();
      this.ui.showStory(r.message,exhibitLine('title'),albumClueId(this.runId,clue),this.exhibitUI.isOpen);
    }else if(!this.exhibitUI.isOpen)this.ui.showToast(r.message||exhibitObjective(e).detail,5100);
    if(r.changed||r.travel){
      if(this.roomsUI.getDestination()===before.room||id==='tiny')this.roomsUI.restoreDestination(e.step===12?null:exhibitObjective(e).room);
      this.updateEpisodeUI(true);this.requestCheckpoint();
    }
    return r.message;
  }
  private useTrainingStation(id:TrainingStation):void {
    const p=this.controls.getPlayerPos(),target=trainingSites[id],s=this.episode,t=s.training;
    if(!this.canEnableControls()||this.state.phase!=='playing'||!s.enabled||getRoomAt(p.x,p.z)!==target.room||Math.hypot(p.x-target.x,p.z-target.z)>2)return;
    if(!this.trainingWorld)return;
    const before=trainingObjective(t),r=trainingAction(t,id,this.trainingWorld.senses);
    if(id==='listen'&&t.listened)this.trainingWorld.playback();
    if(r.travel==='reg73')this.moveCasePlayer(34.1,-30.6,-Math.PI/2);
    if(r.travel==='office')this.moveCasePlayer(2.6,-7.65,r.milestone?0:Math.PI);
    if(r.milestone){
      const clue=this.runId+':training73:'+id;
      this.recordAlbumClue({id:clue,runId:this.runId,title:target.label,body:r.message,room:target.room,timestamp:this.state.timeString});
      this.rememberChange(String(t.step-1),t.step,r.message);
      if(t.step===10)this.ui.clearNotices();
      this.ui.showStory(r.message,trainingLine('title'),albumClueId(this.runId,clue));
      this.audio.play('success');
    }else this.ui.showToast(r.message,5600);
    if(r.changed||r.travel){
      const marked=this.roomsUI.getDestination();
      if(marked===before.room||id==='invite')this.roomsUI.restoreDestination(t.step===10?null:trainingObjective(t).room);
      this.updateEpisodeUI(true);this.requestCheckpoint();
    }
  }
  private gardenFeedback(id:GardenStation,previousRoom:RoomId,message:string,milestone:boolean,changed:boolean):void {
    const s=this.episode,g=s.garden,p=this.controls.getPlayerPos();
    if(changed&&this.roomsUI.getDestination()===previousRoom)
      this.roomsUI.restoreDestination(g.ending?null:gardenObjective(g,s.seed,getRoomAt(p.x,p.z)).room);
    if(milestone){
      const n=gardenDone(g),clue=this.runId+':garden71:'+id;
      this.recordAlbumClue({id:clue,runId:this.runId,title:gardenStations[id].label,body:message,room:gardenStations[id].room,timestamp:this.state.timeString});
      this.rememberChange(String(n-1),n,message);this.audio.play('success');
      this.ui.showStory(message,GARDEN_TITLE,albumClueId(this.runId,clue));
    }else this.ui.showToast(message,4300);
    if(changed){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useGardenStation(id:GardenStation,stepped=false):void {
    const p=this.controls.getPlayerPos(),target=gardenStations[id],s=this.episode;
    if(!this.canEnableControls()||this.state.phase!=='playing'||!s.enabled||getRoomAt(p.x,p.z)!==target.room||Math.hypot(p.x-target.x,p.z-target.z)>2)return;
    if(!stepped&&(id==='leaf'||id==='shell'||id==='sun')){
      this.ui.showToast(s.garden.trail?'Jalur akar sudah pulih.':'Berjalanlah sampai ke tengah lambang di lantai. '+gardenObjective(s.garden,s.seed,target.room).detail,4500);return;
    }
    const previous=gardenObjective(s.garden,s.seed,target.room).room,r=gardenAction(s.garden,id,s.seed,this.state.flashlightMode==='uv');
    this.gardenFeedback(id,previous,r.message,r.milestone,r.changed);
  }
  private playCinemaCue(cue:Cue):void {
    this.audio.play(cue==='bell'?'elevator_ding':cue==='steps'?'footstep':'keyboard');
  }
  private recordCinema(id:CinemaStation,previousRoom:RoomId,message:string):void {
    const s=this.episode,target=cinemaStations[id],p=this.controls.getPlayerPos();
    if(this.roomsUI.getDestination()===previousRoom)
      this.roomsUI.restoreDestination(s.cinema.ending?null:cinemaObjective(s.cinema,s.seed,getRoomAt(p.x,p.z)).room);
    const completed=cinemaDone(s.cinema);
    this.rememberChange(String(completed-1),completed,message);
    const clueId=this.runId+':cinema70:'+id;
    this.recordAlbumClue({id:clueId,runId:this.runId,title:target.label,body:message,room:target.room,timestamp:this.state.timeString});
    this.ui.showStory(message,CINEMA_TITLE,albumClueId(this.runId,clueId));
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private useCinemaStation(id:CinemaStation):void {
    const p=this.controls.getPlayerPos(),target=cinemaStations[id],s=this.episode;
    if(!this.canEnableControls()||this.state.phase!=='playing'||!s.enabled||
      getRoomAt(p.x,p.z)!==target.room||Math.hypot(p.x-target.x,p.z-target.z)>2)return;
    const previous=cinemaObjective(s.cinema,s.seed,target.room);
    const result=cinemaAction(s.cinema,id,s.seed);
    if(id==='deck'&&s.cinema.ticket&&!s.cinema.ending)this.cinemaWorld.playGuide();
    if(id==='bell'||id==='keys'||id==='steps')this.playCinemaCue(id);
    if(result.milestone){this.recordCinema(id,previous.room,result.message);return;}
    this.ui.showToast(result.message,5500);
    if(result.changed){this.updateEpisodeUI(true);this.requestCheckpoint();}
  }
  private useUniformStation(id:UniformStation):void {
    const p=this.controls.getPlayerPos(),target=uniformStations[id],s=this.episode;
    if(!this.canEnableControls()||this.state.phase!=='playing'||!s.enabled||
      getRoomAt(p.x,p.z)!==target.room||Math.hypot(p.x-target.x,p.z-target.z)>2)return;
    const result=inspectUniform(s.uniformStep,id,s.seed,{elapsed:s.elapsed,crouching:this.controls.isCrouching(),light:this.state.flashlightMode!=='off'});
    if(result.step===s.uniformStep){this.ui.showToast(result.message,5500);return;}
    const previous=s.uniformStep;
    s.uniformStep=result.step;
    if(this.roomsUI.getDestination()===uniformObjective(previous,s.seed).room){
      this.roomsUI.restoreDestination(s.uniformStep===UNIFORM_STEPS?null:uniformObjective(s.uniformStep,s.seed).room);
    }
    const clueId=this.runId+':uniform69:'+id;
    this.recordAlbumClue({id:clueId,runId:this.runId,title:target.label,body:result.message,room:target.room,timestamp:this.state.timeString});
    this.rememberChange(String(previous),s.uniformStep,result.message);
    this.audio.play('success');this.ui.showStory(result.message,UNIFORM_TITLE,albumClueId(this.runId,clueId));
    this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private usePersonnelStudio(id:StudioStation):void {
    const p=this.controls.getPlayerPos(),[x,z]=studioPositions[id];
    if(!this.canEnableControls()||this.state.phase!=='playing'||!this.episode.enabled||!this.episode.report||
      getRoomAt(p.x,p.z)!=='personnel68'||Math.hypot(p.x-x,p.z-z)>2.25)return;
    const s=this.episode.personnelPhoto;
    const act=(a:PhotoAction)=>{
      const before=JSON.stringify(s),message=photoAction(s,a);
      if(before!==JSON.stringify(s)){
        if(s.version&&(a==='original'||a==='redacted')){
          const title='Jepretan Keempat · '+(s.version==='original'?'Cetakan asli':'Nama ditutup');
          const photo = {floor:this.state.floor,timestamp:this.state.timeString,anomalyTitle:title,hasAnomaly:false,imageDataUrl:personnelPrint(s.version==='redacted')};
          const context = {runId:this.runId,room:'Studio Foto Personalia'}, identity = 'studio68:'+s.version;
          void this.album.write(() => {
            const print = this.album.add(photo, context, identity);
            if (print.id) this.album.setNote(print.id, message, 'game');
            if (!print.ok) this.ui.showToast(print.warning || 'Album penuh. Versi lampiran tersimpan di berkas kasus.', 5000);
          });
        }
        if(a==='unplug')this.personnelWorld.depressPedal();
        this.personnelWorld.sync(s,true);this.rememberChange(before,s,message);this.requestCheckpoint();
      }
      return message;
    };
    if(id==='desk'){if(!s.slip)act('slip');openPrintDesk(s,act,open=>{this.handleCrewModalChange(open);if(!open)this.updateEpisodeUI(true);});return;}
    if(id==='mirror'){
      this.ui.showStory(s.haunt==='unplugged'||s.haunt==='mirror'?'Di kaca rias ada petugas di belakang tripod. Tengok ke arah kamera.':s.haunt==='imprint'?'Kaca kosong. Dua cekungan sepatu tertinggal dekat tripod.':'Di dalam kaca hanya terlihat tripod dan tirai studio.','Kaca rias');return;
    }
    this.ui.showStory(act(id),id==='unplug'?'Pedal tanpa kabel':'Latihan pemotretan');
  }
  private syncEpisodeWorld():void {
    this.personnelWorld?.sync(this.episode.personnelPhoto,this.episode.enabled&&this.episode.report);
    this.world.setEpisodeState?.(this.episode);
    this.world.setOutdoorState?.(this.outdoor);
    this.routingWorld?.setState(this.routing,this.episode.enabled,this.episode.powered);
    this.physicalWorld?.update(0);
    this.mimicWorld?.update(0);
    this.printWorld?.update(0,{active:false,enabled:this.episode.enabled,player:this.controls.getPlayerPos(),difficulty:this.episode.difficulty,reduced:this.reducedEffects});
    for(const [id,label,hint,action] of [
      ['campus_reception','Catatan Absen Jam Nol','Baca buku untuk menyelidiki Laras','BACA'],
      ['campus_canteen','Teh Hangat & Istirahat','Pulihkan tenaga di meja kantin','MINUM'],
    ] as const){
      const target=this.world.interactables.find(t=>t.id===id);
      if(!target)continue;
      if(!this.episodeStationLabels.has(id))this.episodeStationLabels.set(id,{label:target.label,hint:target.hint,shortLabel:target.shortLabel});
      Object.assign(target,this.episode.enabled?{label,hint,shortLabel:action}:this.episodeStationLabels.get(id));
    }
    document.body.classList.toggle('lt20-mode',this.episode.enabled);
    if(this.nightwatchWorld){const actors=this.nightwatchWorld.props.nightwatchActors;if(actors)actors.visible=!this.episode.enabled;
      for(const target of this.nightwatchWorld.interactables)target.enabled=!this.episode.enabled;}
  }
  private updateOpening(dt:number,active:boolean):void {
    const p=this.controls.getPlayerPos();
    const room=getRoomAt(p.x,p.z);
    const nearBatikFrame=room==='hrd'&&Math.hypot(p.x-15,p.z+17.65)<3;
    const nearAuctionBox=room==='loading'&&Math.hypot(p.x-auctionSites.lid.x,p.z-auctionSites.lid.z)<3;
    const nearKiteReel=room==='guard_post'&&Math.hypot(p.x-kiteSites.spool.x,p.z-kiteSites.spool.z)<3;
    const nearFair=room==='parking'&&Math.hypot(p.x-fairSites.tracks.x,p.z-fairSites.tracks.z)<3;
    const nearIce=room==='loading'&&Math.hypot(p.x-iceSites.entry.x,p.z-iceSites.entry.z)<3;
    const nearLibrary=room==='clinic'&&Math.hypot(p.x-librarySites.entry.x,p.z-librarySites.entry.z)<2.3;
    const nearPottery=room==='pantry'&&Math.hypot(p.x-potterySites.entry.x,p.z-potterySites.entry.z)<2.3;
    const nearSign=room==='storage'&&Math.hypot(p.x-signSites.entry.x,p.z-signSites.entry.z)<2.3;
    const needsBook=!nearPottery&&!inPottery(room)&&!nearSign&&!inSign(room)&&!nearLibrary&&!inLibrary(room)&&!nearIce&&!inIce(room)&&!nearFair&&!inFair(room)&&!nearKiteReel&&!inKite(room)&&!nearAuctionBox&&!inAuction(room)&&!nearBatikFrame&&!inBatik(room)&&!inPlanet(room)&&!inFlats(room)&&!inRally(room)&&!inDaycare(room)&&!inExhibit(room)&&!inTraining(room)&&!inGarden(room)&&!inCinema(room)&&!inUniformWing(room)&&active&&!this.sessionPaused&&this.state.phase==='playing'&&this.episode.enabled&&!this.episode.register&&!this.replayRun;
    if(needsBook&&this.opening.routeHelp==='none'&&this.episode.elapsed>=18){
      this.opening.routeHelp='offered';this.requestCheckpoint();
    }
    this.routeHelpOffer.hidden=!(needsBook&&this.opening.routeHelp==='offered');
    if(active&&this.episode.enabled&&this.episode.report&&getRoomAt(p.x,p.z)==='personnel68'){
      const photo=this.episode.personnelPhoto,note=this.personnelWorld.observe(photo,p);
      if(note){if(photo.haunt==='mirror')this.ghostNotebook.see('studio68','Studio Foto Personalia');this.personnelWorld.sync(photo,true);this.ui.showStory(note,'Si Pemotret');this.requestCheckpoint();}
    }
    const ghost=this.world.props.anomalyContainer.getObjectByName('hantu_kuntilanak_atrium');
    const door=this.world.getRoomDoorStates?.().find(door=>door.id==='atrium_reception');
    const effect=this.openingWorld.update(this.opening,dt,{enabled:this.episode.enabled,active,player:this.controls.getPlayerPos(),register:this.episode.register,receptionOpen:(door?.amount??0)>=.92,camera:this.camera,ghost});
    if(effect.started)this.ui.showToast('Laras melintasi taman menuju resepsionis. Ikuti plang RESEPSIONIS. Dekati pintu dan tekan Interaksi atau E.',5500);
    if(effect.started||effect.finished)this.requestCheckpoint();
  }
  private emitEpisodeNoise(point:{x:number;z:number},radius:number):void {
    if(this.episode.enabled)this.episodeNoise={...point,at:this.episode.elapsed,radius};
  }
  private episodeDanger():boolean {
    return this.aulaWorld?.isThreatActive()||this.telephoneWorld?.isThreatActive()||episodeBranchDanger(this.episode)||!!this.mimicWorld?.isThreatActive()||this.world.props.anomalyContainer.children.some(c=>c.userData.isGhostEncounter&&['chase','alert','telegraph'].includes(c.userData.ghostMode)&&c.position.distanceTo(this.camera.position)<12);
  }
  private applyPhysicalPose(pose:StealthPose):void {
    this.controls.resetPose(new THREE.Vector3(pose.x,pose.y,pose.z),pose.yaw);
    this.controls.restoreStealth({version:1,crouching:!!pose.crouching});this.camera.position.y=pose.y;
    this.controls.clearInput();this.state.playerPos=this.controls.getPlayerPos();
  }
  private openLetterPuzzle():void {
    if(!this.episode.enabled||!this.canEnableControls())return;
    const p=this.controls.getPlayerPos();
    if(Math.hypot(p.x-LETTER_STATION.x,p.z-LETTER_STATION.z)>LETTER_STATION.radius+.2)return;
    this.controls.unlockPointer();this.letterUI.open(this.letter);
  }
  private handleLetterAction(action:LetterPuzzleAction):void {
    if(!this.episode.enabled||!this.letterUI.isOpen()||this.sessionPaused||this.uiOverlayOpen)return;
    const before=JSON.stringify(this.letter),effect=letterPuzzleAction(this.letter,action);
    this.rememberChange(before,this.letter,effect.message);
    this.letterUI.update(this.letter,effect.message);this.ui.showStory(effect.message, 'Surat Laras');
    if(effect.revealed)this.recordAlbumClue({id:`${this.runId}:letter24`,runId:this.runId,title:'Surat Utuh Laras · Sisi Belakang',body:LETTER_BACK_TEXT,room:'print_room23',timestamp:this.state.timeString});
    if(effect.ok)this.requestCheckpoint();
  }
  private aulaSenses(active:boolean) {
    return {enabled:this.episode.enabled&&!this.bus?.active&&!this.terminal?.active,active,player:this.controls.getPlayerPos(),difficulty:this.episode.difficulty,reduced:this.reducedEffects,hidden:!!this.episode.hiding};
  }
  private handleAulaAction(id:AulaAction):void {
    const phaseAllowed=this.state.phase==='playing'||this.state.phase==='conversation'&&this.aulaWorld.isOpen();
    if(!this.episode.enabled||!phaseAllowed||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const before=JSON.stringify(this.aula),effect=this.aulaWorld.interact(id);
    this.aulaLayout.setState(this.aula);
    if(effect.ok&&id!=='hint_aula25'&&id!=='board_aula25')this.rememberChange(before,this.aula,effect.message);
    if(effect.unlockDoors)for(const door of effect.unlockDoors){if(!this.world.getRoomDoorStates?.().find(status=>status.id===door)?.open)this.world.toggleRoomDoor?.(door);}
    this.ui.showToast(effect.message,6500);
    if(effect.ok)this.requestCheckpoint();
  }
  private telephoneSenses(active:boolean) {
    return {enabled:this.episode.enabled,active,player:this.controls.getPlayerPos(),difficulty:this.episode.difficulty,reduced:this.reducedEffects,hidden:!!this.episode.hiding,letterReady:this.letter.read};
  }
  private handleTelephoneAction(id:TelephoneAction):void {
    const phaseAllowed=this.state.phase==='playing'||this.state.phase==='conversation'&&this.telephoneWorld.isOpen();
    if(!this.episode.enabled||!phaseAllowed||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const before=JSON.stringify(this.telephone),effect=this.telephoneWorld.interact(id);
    if(effect.ok&&id!=='phone_hint24')this.rememberChange(before,this.telephone,effect.message);
    this.ui.showToast(effect.message,5500);
    if(effect.ok)this.requestCheckpoint();
  }
  private handlePrintworksAction(id:PrintAction):void {
    if(!this.episode.enabled||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const before=JSON.stringify(this.printworks);
    const effect=this.printWorld.interact(id);this.rememberChange(before,this.printworks,effect.message);
    this.ui.showToast(effect.message,5500);
    if(effect.unlockDoors)for(const door of effect.unlockDoors){if(!this.world.getRoomDoorStates?.().find(status=>status.id===door)?.open)this.world.toggleRoomDoor?.(door);}
    if(effect.ok)this.requestCheckpoint();
  }
  private handlePhysicalStealth(id:EpisodeStealthAction):void {
    if(!this.episode.enabled||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const wasHidden=!!this.physicalStealth.activeSpot,effect=this.physicalWorld.interact(id);
    if(!effect.ok){this.ui.showToast(effect.message,3500);return;}
    if(effect.hidden!==undefined){
      if(effect.hidden&&!wasHidden)this.episodeHiddenFlashlight=this.state.flashlightMode;
      this.episode.hiding=effect.hidden;
      const light=effect.hidden?'off':this.episodeHiddenFlashlight;this.controls.setFlashlightMode(light,true);this.syncFlashlightState(light);
    }
    if(effect.pose)this.applyPhysicalPose(effect.pose);
    if(effect.noise)this.emitEpisodeNoise(effect.noise,effect.noise.radius);
    if(id==='bell22'&&!this.episode.named&&!this.episode.finished&&recallEpisodeOpening(this.opening))this.ui.showToast('Bel memanggil Laras kembali ke balik kaca resepsionis.',4500);
    if(effect.calm)this.episodeHorror.grantCalm('puzzle',effect.calm);
    if(effect.wedgeOpen&&!this.world.getRoomDoorStates?.().find(d=>d.id===effect.wedgeOpen)?.open)this.world.toggleRoomDoor?.(effect.wedgeOpen);
    this.controls.enabled=this.canEnableControls();if(this.episode.hiding)this.controls.unlockPointer();else if(this.controls.enabled)this.controls.requestPointerLock();
    this.ui.showToast(effect.message,5000);this.hideUI.update(this.physicalStealth,true);this.syncEpisodeWorld();this.requestCheckpoint();
  }
  private handleHideSearched(id:string,pose:StealthPose):void {
    this.episode.hiding=null;this.applyPhysicalPose(pose);this.controls.setFlashlightMode(this.episodeHiddenFlashlight,true);this.syncFlashlightState(this.episodeHiddenFlashlight);
    const penalty=DIFFICULTIES[this.episode.difficulty].penalty;if(penalty&&this.replayRun)recordReplayEvent(this.replayRun,'caught');this.episode.caught+=penalty?1:0;this.state.sanity=Math.max(1,this.state.sanity-penalty);this.penaltiesInRun+=penalty?1:0;
    this.episodeCaughtAt=this.episode.elapsed;this.episodeHorror.grantCalm('caught');this.controls.enabled=this.canEnableControls();
    this.ui.showToast(`${id.includes('satpam')?'Satpam':'Penunggu'} memeriksa jejakmu dan membuka persembunyian. ${penalty?'−'+penalty+' kewarasan. ':''}Pindah melalui sisi aman setelah memutus pandangan.`,5500);this.requestCheckpoint();
  }
  private handleMimicAction(id:MimicAction):void {
    if(!this.episode.enabled||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const effect=this.mimicWorld.interact(id);this.ui.showToast(effect.message,6500);
    if(effect.ok&&effect.calm)this.episodeHorror.grantCalm('puzzle',effect.calm);
    if(effect.ok){this.recordAlbumClue({id:`${this.runId}:${id}`,runId:this.runId,title:'Verifikasi Rekan · Kanal B2',body:effect.message,room:'basement_hall',timestamp:this.state.timeString});this.requestCheckpoint();}
  }
  private handleMimicCaught():void {
    if(!this.episode.enabled)return;const penalty=DIFFICULTIES[this.episode.difficulty].penalty;if(penalty&&this.replayRun)recordReplayEvent(this.replayRun,'caught');
    this.state.sanity=Math.max(1,this.state.sanity-penalty);this.episode.caught+=penalty?1:0;this.penaltiesInRun+=penalty?1:0;
    this.controls.resetPose(new THREE.Vector3(42,1.65,16.3),Math.PI);this.state.playerPos=this.controls.getPlayerPos();this.episodeHorror.grantCalm('caught');
    this.ui.showToast(`Panggilan palsu terputus. ${penalty?'−'+penalty+' kewarasan. ':''}Kembali ke radio T-03 untuk memeriksa tiga ketukan dan membatalkan panggilan peniru.`,6000);this.requestCheckpoint();
  }
  private handleEpisodeMenuAction(action:EpisodeAction):void {
    if(!this.episode.enabled||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    if(action==='hint' && this.episode.campaignLength===50 && this.episode.finished){this.ui.showToast(this.currentStoryMissions().detail,6000);return;}
    if(action==='unhide'&&this.physicalStealth.activeSpot){this.handlePhysicalStealth('hide_left22');return;}
    if(action==='hint'||action.startsWith('crew_')||action.startsWith('case_')||action.startsWith('arc_')){
      if(action.startsWith('crew_')){const id=action.split('_').slice(-1)[0] as EpisodeCrewId,point=this.episode.crewPositions[id],p=this.controls.getPlayerPos();
        if(!point||Math.hypot(p.x-point.x,p.z-point.z)>3||this.outdoor.active){this.ui.showToast('Dekati rekan di rooftop sebelum memberikan perintah.',3200);return;}}
      if(action.startsWith('case_')||action.startsWith('arc_')){
        const anchor=episodeMenuAnchor(action)??EPISODE_STATIONS.find(s=>s.action===action)?.id;
        if(anchor){const person=this.episode.crewPositions[anchor as EpisodeCrewId],station=EPISODE_STATIONS.find(s=>s.id===anchor),point=person??station,p=this.controls.getPlayerPos();
          if(!point||getRoomAt(p.x,p.z)!==getRoomAt(point.x,point.z)||Math.hypot(p.x-point.x,p.z-point.z)>(person?3:2.45)){this.ui.showToast('Dekati rekan atau panel yang bersangkutan sebelum memakai pilihan ini.',4000);return;}}
      }
      const before=JSON.stringify(this.episode);
      const effect=episodeAction(this.episode,action);if(action!=='hint'&&!action.startsWith('case_hint_'))this.rememberChange(before,this.episode,effect.message);
      if(effect.ok&&(action==='hint'||action.startsWith('case_hint_'))&&this.replayRun)recordReplayEvent(this.replayRun,'hint');
      const grantKey=effect.rewardKey??(action.startsWith('case_answer_')?'deduction:'+action.split('_')[2]:action.startsWith('arc_choose_')?'arc:'+action.split('_')[2]:/^case_(clinic|studio|pantry)_(restore|seal|recover|erase|share|archive)$/.test(action)?'mystery:'+action.split('_')[1]:'menu:'+action);
      if(effect.rewardRp&&this.slots.claimReward(this.runId,grantKey))this.addEarnings(effect.rewardRp);
      this.state.sanity=Math.min(100,this.state.sanity+(effect.sanity??0));this.state.caffeine=Math.min(100,this.state.caffeine+(effect.caffeine??0));
      if(effect.ok){for(const id of effect.openDoors??[])if(!this.world.getRoomDoorStates?.().find(d=>d.id===id)?.open)this.world.toggleRoomDoor?.(id);
        if(action.startsWith('case_')||action.startsWith('arc_'))this.recordAlbumClue({id:`${this.runId}:${grantKey}`,runId:this.runId,title:action.startsWith('arc_')?'Percakapan Rekan':action.startsWith('case_clinic')?'Berkas Klinik':action.startsWith('case_studio')?'Rekaman Studio':action.startsWith('case_pantry')?'Pesan Pantry':'Papan Deduksi Jam Nol',body:effect.message,room:getRoomAt(this.controls.getPlayerPos().x,this.controls.getPlayerPos().z),timestamp:this.state.timeString});}
      if (effect.ok && (action.startsWith('case_') || action.startsWith('arc_'))) {
        this.ui.showStory(effect.message, action.startsWith('arc_') ? 'Percakapan rekan' : 'Berkas penyelidikan',
          albumClueId(this.runId, `${this.runId}:${grantKey}`));
      } else this.ui.showToast(effect.message, 6500);
      this.syncEpisodeWorld();this.requestCheckpoint();return;
    }
    if(action!=='unhide'&&action!=='decoy')return;
    if(action==='decoy'&&this.episode.hiding)return;
    const effect=episodeAction(this.episode,action);
    if(effect.ok&&action==='decoy'&&this.replayRun)recordReplayEvent(this.replayRun,'noise');
    if(effect.ok&&action==='unhide'){
      this.controls.setFlashlightMode(this.episodeHiddenFlashlight,true);this.syncFlashlightState(this.episodeHiddenFlashlight);
      this.controls.clearInput();this.controls.enabled=this.canEnableControls();
    }
    if(effect.ok&&action==='decoy'){
      const p=this.controls.getPlayerPos(),goal={x:p.x-Math.sin(p.yaw)*5,z:p.z-Math.cos(p.yaw)*5};
      let point={x:p.x,z:p.z};for(let t=.1;t<=1;t+=.1){const next={x:p.x+(goal.x-p.x)*t,z:p.z+(goal.z-p.z)*t};if(!this.navigator.clear(p,next))break;point=next;}
      this.emitEpisodeNoise(point,22);this.spatial.play({type:'knock',position:point,source:'episode-decoy',intensity:.8});
    }
    this.ui.showToast(effect.message,3500);this.requestCheckpoint();
  }
  private handleEpisodeStation(id:string):void {
    if(!this.episode.enabled||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor)return;
    const station=EPISODE_STATIONS.find(s=>s.id===id);if(!station)return;
    const target=this.world.interactables.find(t=>t.id===`episode_${id}`),p=this.controls.getPlayerPos();
    const point=target?.position??station;
    if(Math.hypot(p.x-point.x,p.z-point.z)>2.45||getRoomAt(p.x,p.z)!==getRoomAt(point.x,point.z))return;
    if(this.episode.powered&&!routingPowered(this.routing,'mission')&&routingMissionNeedsPower(station.action)){
      this.ui.showToast('Sirkuit MISI padam. Pilih Jalur Pulang atau Operasi Senyap pada Pengalih Daya di Genset, B2, atau Rooftop. Lift kembali tetap tersedia.',6000);return;
    }
    if(this.episode.report&&!this.episode.choice&&id.startsWith('rescue_')){
      this.updateEpisodeUI(true);this.episodeUI.open(id.slice(7));return;
    }
    if(!this.episode.choice&&!this.episode.requestedRelease&&this.episode.campaignLength===50&&['protect','expose','release'].includes(id)&&this.currentStoryMissions().step===38){
      if(!this.saveRunCheckpoint()||!this.currentCheckpoint||!captureRadio(this.slots.activeId,this.currentCheckpoint))
        this.ui.showToast('Salinan radio belum dapat disimpan pada perangkat ini.',3500);
    }
    if(station.action==='depart'&&this.outdoor.started&&!this.outdoor.finished){this.beginOutdoorChapter();return;}
    const before=JSON.stringify(this.episode);
    const effect=episodeAction(this.episode,station.action,id);this.rememberChange(before,this.episode,effect.message);
    if(effect.ok&&id==='register'&&!JSON.parse(before).register){
      this.opening.routeHelp='none';this.routeHelpOffer.hidden=true;
      if(!this.replayRun){
        showRegisterApparition(this.opening);
        this.episodeHorror.grantCalm('puzzle');
        effect.message+=' Lihat ke kaca di sisi meja. Ada sosok berpakaian putih.';
      }
    }
    if(effect.ok&&station.action==='report'&&!JSON.parse(before).report)effect.message+=' Slip studio personalia terselip di laporan. Dari resepsionis, lewati bilik operator untuk mencari cetakan keempat.';
    if(effect.rewardRp&&this.slots.claimReward(this.runId,effect.rewardKey??`action:${station.action}:${id}`))this.addEarnings(effect.rewardRp);
    this.state.sanity=Math.min(100,this.state.sanity+(effect.sanity??0));this.state.caffeine=Math.min(100,this.state.caffeine+(effect.caffeine??0));
    if(effect.recharge)this.state.cameraBattery=this.hasPerk('perk_kamera_pro')?4:2;
    if(effect.ok&&['rest','recharge'].includes(station.action)&&this.replayRun)recordReplayEvent(this.replayRun,'recovery');
    if(effect.ok&&station.action==='hide'){
      this.episodeHiddenFlashlight=this.state.flashlightMode;this.controls.setFlashlightMode('off',true);this.syncFlashlightState('off');
      this.controls.clearInput();this.controls.enabled=false;this.controls.unlockPointer();
    }
    if(effect.ok){this.recordAlbumClue({id:`${this.runId}:${station.action}:${id}`,runId:this.runId,title:station.label,body:effect.message,room:station.room,timestamp:this.state.timeString});
      for(const id of effect.openDoors??[]){if(!this.world.getRoomDoorStates?.().find(d=>d.id===id)?.open)this.world.toggleRoomDoor?.(id);}
      if(effect.puzzleSolved)this.episodeHorror.grantCalm('puzzle');
      if(effect.signal){for(let n=0;n<effect.signal.pulses;n++)this.sessionClock.setTimeout(()=>this.spatial.play({type:'knock',position:{x:54.9,y:1.6,z:-9.85},intensity:.55,source:'antenna-scan'}),n*250);}
      if(station.action.startsWith('evidence_')||station.action.startsWith('approach_'))this.episodeHorror.grantCalm('puzzle');
    }
    this.syncEpisodeWorld();this.audio.play(effect.ok?'success':'fail');
    if (effect.ok && !['hide','unhide','rest','recharge','decoy','to_complex','to_roof','to_basement'].includes(station.action)) {
      this.ui.showStory(effect.message, station.label, albumClueId(this.runId, `${this.runId}:${station.action}:${id}`));
    } else this.ui.showToast(effect.message, 6000);
    const cases=this.episode.casework;
    const context=id==='mystery_clinic_pair'&&cases.clinic.matched?'clinic':id==='mystery_studio_console'?'studio':id==='mystery_pantry_lamp'&&cases.pantry.trace?'pantry':'';
    if(effect.ok&&context){this.updateEpisodeUI(true);this.episodeUI.open(context);}
    if(effect.travel){
      this.episodeHorror.grantCalm('lift');
      this.isTransitioningFloor=true;this.controls.clearInput();this.controls.enabled=false;
      this.ui.showToast(effect.travel==='basement'?'LIFT SERVIS → BASEMENT B2':effect.travel==='roof'?'LIFT SERVIS → ROOFTOP':'LIFT SERVIS → KOMPLEKS KANTOR',1800);
      this.sessionClock.setTimeout(()=>{
        const pose=EPISODE_TRAVEL[effect.travel!],room=getRoomAt(pose.x,pose.z);let arrival:{x:number;z:number}|undefined;
        for(let r=0;r<=2&&!arrival;r+=.25)for(let n=0;n<16;n++){const point={x:pose.x+Math.cos(n*Math.PI/8)*r,z:pose.z+Math.sin(n*Math.PI/8)*r};
          if(getRoomAt(point.x,point.z)===room&&this.navigator.free(point.x,point.z,.4)){arrival=point;break;}}
        this.episode.hiding=null;
        if(arrival)this.controls.resetPose(new THREE.Vector3(arrival.x,1.65,arrival.z),pose.yaw);
        else this.ui.showToast('Area keluar lift sedang terhalang. Tunggu lalu tekan panel lagi.',3500);
        this.state.playerPos=this.controls.getPlayerPos();
        this.isTransitioningFloor=false;this.controls.enabled=this.canEnableControls();this.episodeRouteKey='';this.requestCheckpoint();
      },700);
    }
    this.ui.updateHUD(this.state,this.config);this.syncCameraModeReady();this.requestCheckpoint();
    if(effect.ok&&this.replayBoundaryReached()){this.finishReplay();return;}
    if(effect.ok&&station.action==='case_board'){this.updateEpisodeUI(true);this.episodeUI.open();}
    if(effect.finished){if(this.episode.depth?.legacy)this.beginFinale(episodeEpilogue(this.episode));else this.beginOutdoorChapter();}
  }
  private beginOutdoorChapter():void {
    this.outdoor.active=true;this.outdoor.started=true;this.episode.hiding=null;this.world.setOutdoorState?.(this.outdoor);
    this.episodeHorror.grantCalm('lift');this.controls.clearInput();
    this.controls.resetPose(new THREE.Vector3(OUTDOOR_ENTRY.x,1.65,OUTDOOR_ENTRY.z),OUTDOOR_ENTRY.yaw);
    this.state.playerPos=this.controls.getPlayerPos();this.ui.showToast('Lift evakuasi turun ke gang servis. Gerbang utama terkunci. Bawa surat jalan menuju halte terakhir.',6000);
    this.episodeRouteKey='';this.requestCheckpoint();
  }
  private handleOutdoorAction(id:OutdoorAction):void {
    if(!this.outdoor.active||this.state.phase!=='playing'||this.isTransitioningFloor||this.uiOverlayOpen)return;
    const station=OUTDOOR_STATIONS.find(s=>s.id===id)!,p=this.controls.getPlayerPos();
    if(Math.hypot(p.x-station.x,p.z-station.z)>2.3)return;
    const before=JSON.stringify(this.outdoor);
    const effect=outdoorAction(this.outdoor,id);this.rememberChange(before,this.outdoor,effect.message);this.ui.showToast(effect.message,5000);
    if(effect.ok&&id==='rest'&&this.replayRun)recordReplayEvent(this.replayRun,'recovery');
    if(effect.ok&&this.replayBoundaryReached()){this.finishReplay();return;}
    if(effect.reward&&this.slots.claimReward(this.runId,`outdoor:${id}`))this.addEarnings(effect.reward);
    if(effect.recover){this.state.caffeine=Math.min(100,this.state.caffeine+20);this.state.sanity=Math.min(100,this.state.sanity+10);this.state.cameraBattery=this.hasPerk('perk_kamera_pro')?4:2;}
    if(id==='gate'&&effect.ok){const door=this.world.getRoomDoorStates?.().find(d=>d.id==='stop_gate');if(!door?.open)this.world.toggleRoomDoor?.('stop_gate');}
    if(effect.travel){this.outdoor.active=false;this.controls.resetPose(new THREE.Vector3(43,1.65,-11.7),-Math.PI/2);this.ui.showToast('Panel evakuasi helipad membawamu kembali ke gang servis.',3500);}
    this.world.setOutdoorState?.(this.outdoor);this.ui.updateHUD(this.state,this.config);this.requestCheckpoint();
    if(effect.finish)this.beginFinale(episodeEpilogue(this.episode)+' Surat jalan membawa kalian melewati halte Jam Nol menuju pagi.');
  }
  private handleOutdoorCaught():void {
    if(!this.outdoor.active)return;const penalty=DIFFICULTIES[this.episode.difficulty].penalty;if(penalty&&this.replayRun)recordReplayEvent(this.replayRun,'caught');
    if(penalty){this.state.sanity=Math.max(1,this.state.sanity-penalty);this.controls.resetPose(new THREE.Vector3(42,1.65,43),-Math.PI/2);}
    this.ui.showDanger(penalty?'Penunggu mengembalikanmu ke pos. Surat dan baterai tetap dibawa. Saat merah, diamkan langkah dan padamkan senter.':'Penunggu menunjukkan sergapannya. Mode Jelajah menjaga kewarasanmu.',5000);this.requestCheckpoint();
  }
  private handleEpisodeCrewSafe(id:EpisodeCrewId):void {
    if(!this.episode.enabled||this.episode.crew[id]!=='following')return;
    this.episode.crew[id]='safe';if(this.slots.claimReward(this.runId,`crew-safe:${id}`))this.addEarnings(5000);this.ui.showToast(`${id==='mira'?'Mira':id==='anton'?'Anton':'Tia'} sudah mencapai helipad.`,3000);this.requestCheckpoint();
  }
  private handleEpisodeCaught(kind:string):void {
    if(!this.episode.enabled||!this.episode.register||this.episode.hiding||this.isTransitioningFloor||this.episode.elapsed-this.episodeCaughtAt<15)return;
    this.episodeCaughtAt=this.episode.elapsed;this.episodeHorror.grantCalm('caught');
    const penalty=DIFFICULTIES[this.episode.difficulty].penalty;
    if(!penalty)return;
    if(this.replayRun)recordReplayEvent(this.replayRun,'caught');
    this.episode.caught++;this.state.sanity=Math.max(0,this.state.sanity-penalty);this.penaltiesInRun++;
    this.audio.play('jumpscare');
    this.horrorFearPulse=this.reducedEffects?0:1;
    const ghostName=kind==='satpam'?'Satpam':kind==='pocong'?'Pocong':'Kuntilanak';
    this.ui.triggerGhostAmbushFlash(ghostName, this.reducedEffects);
    if(this.state.sanity<=0){
      this.triggerGameOver(`${ghostName} menangkapmu saat kewarasan habis di shift malam.`);
      return;
    }
    const anchors=[{x:3.3,z:15.4},{x:-3.3,z:10.9},{x:-1.8,z:-7.5}];
    const safe=anchors.find(p=>this.navigator.free(p.x,p.z,.38));
    if(safe)this.controls.resetPose(new THREE.Vector3(safe.x,1.65,safe.z),Math.PI);
    this.state.playerPos=this.controls.getPlayerPos();
    this.ui.showDanger(`${ghostName} menyergap! −${penalty} kewarasan (sisa ${Math.round(this.state.sanity)}%).`,4200);
    this.requestCheckpoint();
  }
  private buildJourneyJournal(): HTMLDetailsElement | undefined {
    if (IS_DEMO || this.replayRun || !(this.episode.enabled || this.bus || this.terminal || this.baggage || this.hotel)) return;
    const area = this.hotel?.active ? 'hotel' : this.baggage?.active ? 'baggage' : this.terminal?.active ? 'terminal' : this.bus?.active ? 'bus' : 'office';
    const cases = casebookEntries({episode:{...this.episode,enabled:true},telephone:this.telephone,letter:this.letter,printworks:this.printworks,aula:this.aula}, true);
    const selected = cases.find(entry => entry.id === this.journey.trackedCase);
    const canTrack = this.state.phase === 'playing';
    const mission = area === 'hotel' ? hotelObjective(this.hotel!).detail
      : area === 'baggage' ? baggageObjective(this.baggage!).detail
      : area === 'terminal' ? terminalObjective(this.terminal!).detail
      : area === 'bus' ? busObjective(this.bus!).detail
      : selected && canTrack ? selected.next : this.currentStoryMissions().detail;
    const ride = this.terminal?.finished && this.state.phase === 'playing'
      ? area === 'terminal' ? {label:text('Naik antar-jemput ke kantor','Take the shuttle to the office'), go:() => this.visitOffice()}
        : area === 'office' ? {label:text('Kembali ke peron','Return to the platform'), go:() => { this.resumeSession(); void this.travelOnward('platform'); }} : undefined
      : undefined;
    return journeyJournal({area, officeDone:this.journey.officeCleared, busDone:!!this.bus?.finished, terminalDone:!!this.terminal?.finished,
      baggageDone:!!this.baggage?.finished, hotel:this.hotel, cases, mission, ride, tracked:this.journey.trackedCase, canTrack,
      markOffice:id => {this.resumeSession();this.markCaseDestination(id);},
      followStory:() => {this.resumeSession();this.journey.trackedCase=null;this.roomsUI.restoreDestination(null);this.updateEpisodeUI(true);this.requestCheckpoint();},
      markHotel:focus => {this.resumeSession();this.handleHotelAction({kind:'focus',focus});},
    });
  }

  private visitOffice(): void {
    if (!this.terminal?.active || !this.terminal.finished || !this.saveRunCheckpoint()) return;
    this.resumeSession();
    this.terminal.active = false;
    this.terminalUI?.reset();
    document.body.classList.remove('is-bus22','is-terminal23');
    if (!this.config.episodeMode) this.episode.campaignLength = 50;
    this.config.episodeMode = true;
    this.episode.enabled = true;
    this.outdoor.active = false;
    this.state.floor = this.state.team.floor;
    this.state.timeString = this.journey.officeCleared ? '06:00' : '00:00';
    this.controls.clearInput();
    this.controls.setWorldData(this.world.colliders,this.world.interactables,this.world.roomBounds);
    this.controls.resetPose(this.world.spawnPoint,this.world.spawnRotationY);
    this.state.playerPos = this.controls.getPlayerPos();
    localFloorMap.update('office',this.state.playerPos);
    this.syncEpisodeWorld();
    this.ui.showHUD(this.state,this.config);
    this.controls.enabled = this.canEnableControls();
    this.updateEpisodeUI(true);
    this.requestCheckpoint();
  }

  private markCaseDestination(id:string):void {
    const entry=casebookEntries({episode:this.episode,telephone:this.telephone,letter:this.letter,printworks:this.printworks,aula:this.aula},true).find(value=>value.id===id);
    if(!entry||!this.episode.enabled)return;
    const player=this.controls.getPlayerPos();
    this.roomsUI.restoreDestination(entry.destination);this.updateEpisodeUI(true);
    this.roomsUI.update(getRoomAt(player.x,player.z),this.world.getRoomDoorStates?.()??[],player,true,this.power);
    this.roomsUI.showClueDestination(entry.destination,entry.next);
    this.journey.trackedCase=id;this.updateEpisodeUI(true);this.requestCheckpoint();
  }
  private openMissionAction():void {
    if(this.state.phase!=='playing')return;
    this.journey.trackedCase=null;
    this.roomsUI.restoreDestination(null);
    this.requestCheckpoint();
    const progress=this.currentStoryMissions(),{station,deduction}=missionAction(progress),p=this.controls.getPlayerPos();
    this.updateEpisodeUI(true);
    if(deduction){this.episodeUI.open(deduction);return;}
    if(!station)return;
    this.roomsUI.restoreDestination(null);
    this.roomsUI.update(getRoomAt(p.x,p.z),this.world.getRoomDoorStates?.()??[],p,true,this.power);
    this.roomsUI.showMissionTarget({...station,stationId:progress.stationId!,detail:progress.detail});
    this.requestCheckpoint();
  }
  private currentStoryMissions() {
    const lobbyHint = this.state.phase === 'finale' ? this.finale.objective() : '';
    const mission = storyMissions(this.episode, this.outdoor, this.journey.officeCleared ? 'victory' : this.state.phase, lobbyHint, this.state.phase === 'finale' && this.finale.ready());
    if (this.journey.officeCleared && this.state.phase === 'playing') {
      return {...mission,title:'Kantor setelah fajar',detail:'Buka Jeda → Perjalanan saya untuk memilih kasus gedung atau kembali ke peron.'};
    }
    return mission;
  }

  private updateEpisodeUI(live:boolean):void {
    document.body.classList.toggle('is-printworks23',this.episode.enabled&&this.state.phase==='playing'&&inPrintworks(this.controls.getPlayerPos()));
    if(this.hotel?.active||this.baggage?.active||this.bus?.active||this.terminal?.active){this.doorGuide.update(false,null);this.roomsUI.setEpisodeContext(null);this.episodeUI.update(this.episode,false,'');this.roomsUI.setObjective(null);this.roomsUI.update('office',[],this.controls.getPlayerPos(),false);return;}
    if(!this.episode.enabled){this.doorGuide.update(false,null);this.roomsUI.setEpisodeContext(null);this.episodeUI.update(this.episode,false,'');this.roomsUI.setObjective(null);return;}
    this.episodeUI.setCases(casebookEntries({episode:this.episode,telephone:this.telephone,letter:this.letter,printworks:this.printworks,aula:this.aula}));
    const p=this.controls.getPlayerPos();
    const doors=this.world.getRoomDoorStates?.()??[];
    const mission=this.currentStoryMissions();
    const indoorObjective=!this.outdoor.active && mission.stationId ? {stationId:mission.stationId,detail:mission.detail} : undefined;
    const routeOptions={vaultUnlocked:this.state.investigation.vaultUnlocked,missionPower:!this.episode.powered||routingPowered(this.routing,'mission'),outdoorReady:this.episode.finished,outdoorGate:this.outdoor.gate,blockedDoors:{...(!this.printworks.shortcut?{dark_service23:'Buka kait dari dalam kamar gelap percetakan.'}:{}),...(!this.printworks.shortcut&&!this.aula.shortcut?{service_loading23:'Buka kait kamar gelap atau pintu bongkar aula dari dalam.'}:{}),...(!this.aula.shortcut?{aula_exit25:'Buka kait dari belakang panggung aula.'}:{})}};
    this.roomsUI.setEpisodeContext(this.episode,routeOptions);
    const destination=this.roomsUI.getDestination();
    const room=getRoomAt(p.x,p.z),s=this.episode;
    const uniform=inUniformWing(room)&&s.uniformStep<UNIFORM_STEPS
      ?{...uniformObjective(s.uniformStep,s.seed),caseName:UNIFORM_TITLE,shortName:'Depo',completed:s.uniformStep,total:UNIFORM_STEPS}:null;
    const cinema=inCinema(room)&&!s.cinema.ending
      ?{...cinemaObjective(s.cinema,s.seed,room),caseName:CINEMA_TITLE,shortName:'Bioskop',completed:cinemaDone(s.cinema),total:CINEMA_TOTAL}:uniform;
    const trainingNearby=room==='office'&&s.training.step<2&&Math.hypot(p.x-trainingSites.invite.x,p.z-trainingSites.invite.z)<4;
    const exhibitNearby=room==='atrium'&&s.exhibit.step===0&&Math.hypot(p.x-exhibitSpots.tiny.x,p.z-exhibitSpots.tiny.z)<4;
    const daycareNearby=room==='canteen'&&s.daycare.step===0&&Math.hypot(p.x-daySites.bell.x,p.z-daySites.bell.z)<4;
    const rallyNearby=room==='parking'&&s.rally.step<=1&&Math.hypot(p.x-rallySites.window.x,p.z-rallySites.window.z)<5;
    const flatsNearby=room==='canteen'&&Math.hypot(p.x-flatsSites.entry.x,p.z-flatsSites.entry.z)<3.1;
    const planetNearby=room==='creative'&&Math.hypot(p.x-planetSites.entry.x,p.z-planetSites.entry.z)<3.2;
    const batikNearby=room==='hrd'&&Math.hypot(p.x-batikSites.frame.x,p.z-batikSites.frame.z)<2.9;
    const auctionNearby=room==='loading'&&Math.hypot(p.x-auctionSites.lid.x,p.z-auctionSites.lid.z)<3;
    const kiteNearby=room==='guard_post'&&Math.hypot(p.x-kiteSites.spool.x,p.z-kiteSites.spool.z)<3;
    const fairNearby=room==='parking'&&Math.hypot(p.x-fairSites.tracks.x,p.z-fairSites.tracks.z)<3;
    const iceNearby=room==='loading'&&Math.hypot(p.x-iceSites.entry.x,p.z-iceSites.entry.z)<3;
    const libraryNearby=room==='clinic'&&Math.hypot(p.x-librarySites.entry.x,p.z-librarySites.entry.z)<2.3;
    const potteryNearby=room==='pantry'&&Math.hypot(p.x-potterySites.entry.x,p.z-potterySites.entry.z)<2.3;
    const signNearby=room==='storage'&&Math.hypot(p.x-signSites.entry.x,p.z-signSites.entry.z)<2.3;
    const local=(inPottery(room)||potteryNearby)?{...potteryObjective(s.pottery,room),caseName:potteryLine('title'),shortName:potteryLine('short'),completed:s.pottery.step,total:12}:(inSign(room)||signNearby)?{...signObjective(s.sign,room),caseName:signLine('title'),shortName:signLine('short'),completed:s.sign.step,total:12}:(inLibrary(room)||libraryNearby)?{...libraryObjective(s.library,room),caseName:libraryLine('title'),shortName:libraryLine('short'),completed:s.library.step,total:12}:(inIce(room)||iceNearby)?{...iceObjective(s.ice,room),caseName:iceLine('title'),shortName:iceLine('short'),completed:s.ice.step,total:12}:(inFair(room)||fairNearby&&s.fair.step<12)?{...fairObjective(s.fair,room),caseName:fairLine('title'),shortName:fairLine('short'),completed:s.fair.step,total:12}:(inKite(room)||kiteNearby&&s.kite.step<12)?{...kiteObjective(s.kite,room),caseName:kiteLine('title'),shortName:kiteLine('short'),completed:s.kite.step,total:12}:(inAuction(room)||auctionNearby&&s.auction.step<12)?{...auctionObjective(s.auction,room),caseName:auctionLine('title'),shortName:auctionLine('short'),completed:s.auction.step,total:12}:(inBatik(room)||batikNearby&&s.batik.step<12)?{...batikObjective(s.batik,room),caseName:batikLine('title'),shortName:batikLine('short'),completed:s.batik.step,total:12}:(inPlanet(room)||planetNearby&&s.planet.step<12)?{...planetObjective(s.planet,room),caseName:planetLine('title'),shortName:planetLine('short'),completed:s.planet.step,total:12}:(inFlats(room)||flatsNearby)&&s.flats.step<12?{...flatsObjective(s.flats,room),caseName:flatsLine('title'),shortName:flatsLine('short'),completed:s.flats.step,total:12}:(inRally(room)||rallyNearby)&&s.rally.step<12?{...rallyObjective(s.rally,room),caseName:rallyLine('title'),shortName:rallyLine('short'),completed:s.rally.step,total:12}:(inDaycare(room)||daycareNearby)&&s.daycare.step<12?{...dayObjective(s.daycare),caseName:dayLine('title'),shortName:dayLine('short'),completed:s.daycare.step,total:12}:(inExhibit(room)||exhibitNearby)&&s.exhibit.step<12
      ?{...exhibitObjective(s.exhibit,this.exhibitWorld?.hasCover()??false),caseName:exhibitLine('title'),shortName:exhibitLine('short'),completed:s.exhibit.step,total:12}:(inTraining(room)||trainingNearby)&&s.training.step<10
      ?{...trainingObjective(s.training),caseName:trainingLine('title'),shortName:trainingLine('short'),completed:s.training.step,total:10}:inGarden(room)&&!s.garden.ending
      ?{...gardenObjective(s.garden,s.seed,room),caseName:GARDEN_TITLE,shortName:'Kebun',completed:gardenDone(s.garden),total:GARDEN_TOTAL}:cinema;
    const trackedKey=this.journey.trackedCase && sideChapters.find(key => this.journey.trackedCase!.replace(/\d+$/,'') === key);
    const tracked=trackedKey ? SIDE_CHAPTERS[trackedKey] : null;
    const entry=tracked?.entrance;
    const personal=tracked && entry && !tracked.contains(room) && local?.caseName!==tracked.title
      ? routeTo(s,p,doors,{...entry,stationId:'entrance_'+trackedKey,label:tracked.title,detail:tracked.launch},routeOptions)
      : !tracked && destination&&destination!==local?.room?episodeDestinationWaypoint(s,p,doors,destination,routeOptions):null;
    const side=personal?null:local;
    if (this.journey.officeCleared && !personal && !side && !destination && !this.outdoor.active && !inAula25(p)) {
      this.roomsUI.setObjective(null);
      this.doorGuide.update(false,null);
      this.episodeUI.update(this.episode,live && this.state.phase==='playing',mission.detail,mission);
      return;
    }
    const waypoint=personal?.waypoint??(side?routeTo(this.episode,p,doors,side,routeOptions).waypoint:this.outdoor.active?outdoorObjective(this.outdoor):inAula25(p)?aulaWaypoint(this.aula):episodeWaypoint(this.episode,p,doors,routeOptions,indoorObjective));
    const hideWaypoints=!!this.replayRun&&replayRules(this.replayRun.config).hideWaypoints;
    this.roomsUI.setObjective(hideWaypoints?null:waypoint);
    const tutorial=this.opening.routeHelp==='tracking'&&!this.episode.register&&!local&&!destination;
    const book=EPISODE_STATIONS.find(s=>s.id==='register')!;
    const guideTarget=tutorial?{...book,stationId:'register',detail:'Ikuti plang resepsionis lalu baca buku absen di atas meja.'}:personal?.locked?episodeWaypoint(this.episode,p,doors,routeOptions,indoorObjective):waypoint;
    const guideWaypoint=episodeDoorGuideWaypoint(this.episode,p,doors,guideTarget,routeOptions);
    if(personal?.locked){guideWaypoint.label='Prasyarat · '+guideWaypoint.label;guideWaypoint.detail=personal.reason+' '+guideWaypoint.detail;}
    this.doorGuide.update(live&&this.state.phase==='playing'&&!hideWaypoints&&!this.physicalStealth.activeSpot,guideWaypoint,doors,tutorial);
    const key=[waypoint.stationId,waypoint.x.toFixed(1),waypoint.z.toFixed(1)].join('|');
    if(live&&(key!==this.episodeRouteKey||this.episode.elapsed-this.episodeRouteAt>1.2)){
      this.episodeRouteKey=key;this.episodeRouteAt=this.episode.elapsed;this.episodeRoute=this.navigator.path(p,waypoint);
    }
    const next=this.episodeRoute.find(n=>Math.hypot(n.x-p.x,n.z-p.z)>1)??waypoint;
    const dx=next.x-p.x,dz=next.z-p.z,ahead=-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz,right=Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz;
    const arrow=Math.abs(ahead)>=Math.abs(right)?ahead>=0?'↑ Maju':'↓ Putar balik':right>=0?'→ Ke kanan':'← Ke kiri';
    const distance=this.episodeRoute.length>1?this.episodeRoute.reduce((n,point,i,all)=>n+(i?Math.hypot(point.x-all[i-1].x,point.z-all[i-1].z):Math.hypot(point.x-p.x,point.z-p.z)),0):Math.hypot(waypoint.x-p.x,waypoint.z-p.z);
    this.episodeUI.update(this.episode,live&&this.state.phase==='playing'&&!this.physicalStealth.activeSpot,hideWaypoints?'Tujuan tersedia di Tas. Tantangan ini memakai penanda arah yang dipadamkan.':`${arrow} · ${Math.round(distance)} m · ${waypoint.label}. ${waypoint.detail}`,mission,side??undefined);
  }

  private handleToggleRoomDoor(id: RoomDoorId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    if(id==='studioStore74'){this.ui.showToast(exhibitLine('h3'),4200);return;}
    if((id==='office_garden71'||id==='operator_studio68'||id==='west_wardrobe69'||id==='atrium_cinema70'||id==='cinema_parking70')&&!episodeDoorAccess(this.episode,id)){this.ui.showToast(episodeDoorReason(this.episode,id),4000);return;}
    const here=this.controls.getPlayerPos(),door=ROOM_DOORS.find(d=>d.id===id);
    if(this.episode.enabled&&!this.episode.register&&this.opening.routeHelp==='none'&&id!=='atrium_reception'&&id!=='atrium_cinema70'&&
      getRoomAt(here.x,here.z)==='atrium'&&door&&(door.from==='atrium'||door.to==='atrium')){
      this.opening.wrongDoors++;
      if(this.opening.wrongDoors>=2)this.opening.routeHelp='offered';
      this.requestCheckpoint();
    }
    if(id==='aula_exit25'&&!this.aula.shortcut){this.ui.showToast('Buka kait dari belakang panggung aula.',4000);return;}
    if((id==='dark_service23'&&!this.printworks.shortcut)||(id==='service_loading23'&&!this.printworks.shortcut&&!this.aula.shortcut)){this.ui.showToast('Kait dibuka dari dalam kamar gelap percetakan.',4000);return;}
    if(this.physicalWorld.getWedgeDoor()===id&&this.world.getRoomDoorStates?.().find(d=>d.id===id)?.open){this.ui.showToast('Ganjal menahan pintu. Cabut ganjal bertanda sebelum menutup pintu.',3500);return;}
    if(this.episode.enabled&&!episodeDoorAccess(this.episode,id)){this.ui.showToast(episodeDoorReason(this.episode,id),4500);return;}
    if(this.episode.enabled&&((id==='basement_archive'&&this.episode.valveTurns<3)||(id==='roof_gate'&&(!this.episode.antenna||!this.episode.choice)))){
      this.ui.showToast(id==='basement_archive'?'Tekanan B2 masih tinggi. Putar katup di ruang kontrol tiga kali.':'Gerbang helipad menunggu antena stabil dan keputusan radio.',3500);return;
    }
    if(id==='stop_gate'&&!this.outdoor.gate){this.ui.showToast('Surat jalan dan baterai diperlukan pada panel gerbang.',3000);return;}
    this.syncRoutineContext();
    const definition=ROOM_DOORS.find(door=>door.id===id),status=this.world.getRoomDoorStates?.().find(door=>door.id===id);
    if(this.episode.enabled&&definition&&status?.open&&Object.values(this.episode.crewPositions).some(person=>{
      const dx=person.x-definition.position.x,dz=person.z-definition.position.z;
      return Math.abs(definition.axis==='x'?dx:dz)<.8&&Math.abs(definition.axis==='x'?dz:dx)<definition.width/2+.4;
    })){this.ui.showToast('Rekan sedang melewati pintu. Tunggu sampai ambangnya kosong sebelum menutup.',3000);return;}
    if(definition&&status?.open&&(this.world.getCrewRoutines?.()||[]).some(person=>{
      const dx=person.x-definition.position.x,dz=person.z-definition.position.z;
      return Math.abs(definition.axis==='x'?dx:dz)<.65&&Math.abs(definition.axis==='x'?dz:dx)<definition.width/2+.3;
    })){this.ui.showToast('Rekan sedang melewati ambang pintu. Tunggu sampai jalurnya kosong sebelum menutup.',2800);return;}
    if(this.world.getCrewDoorHolds?.().some(hold=>hold.doorId===id)) {
      this.ui.showToast('Pak Bayu menjaga pintu terbuka untuk jalur evakuasi. Ia melepasnya saat pengejaran atau setelah beberapa saat.',3000);return;
    }
    const before=JSON.stringify(this.world.getRoomDoorStates?.()??[]);
    const result = this.world.toggleRoomDoor?.(id);
    if(result==='opening'||result==='closing')this.rememberChange(before,this.world.getRoomDoorStates?.()??[],`${definition?.name??'Pintu'} ${result==='opening'?'dibuka':'ditutup'}.`);
    if (result === 'blocked') {
      this.ui.showToast('🚪 Mundur sedikit dari ambang pintu sebelum menutupnya.', 2400);
    } else if (result === 'opening' || result === 'closing') {
      this.audio.play('door_slide');
      this.audio.playDoorAccent(
        ['hrd', 'director', 'meeting', 'mushola', 'clinic', 'studio'].includes(id) ? 'wood' : 'metal',
        result === 'opening'
      );
      registerNightwatchNoise(this.nightwatch, this.controls.getPlayerPos(), 8);
      this.emitEpisodeNoise(this.controls.getPlayerPos(),12);
    }
    this.ui.setInteractPrompt(this.controls.getActiveInteractable());
  }

  private loadCaseArchive(): CaseFileId[] {
    try {
      const raw = gameStorage.getItem(STORAGE_KEY_CASE_ARCHIVE);
      return raw ? normalizeCaseArchive(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  }

  private saveCaseArchive(): void {
    try {
      gameStorage.setItem(STORAGE_KEY_CASE_ARCHIVE,
        JSON.stringify(normalizeCaseArchive(this.state.investigation.collected)));
    } catch { /* discoveries remain available during this shift */ }
  }

  private syncInvestigationState(): void {
    this.world.setInvestigationState?.(this.state.investigation);
    this.investigationUI?.update(this.state.investigation,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor, getCrisisSupport(this.state.team));
  }

  private handleReadCaseFile(id: CaseFileId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    if (id === 'master_tape' && !this.state.investigation.vaultUnlocked) {
      this.ui.showToast('🔒 Rekaman induk tersimpan di ruang terkunci. Temukan tiga petunjuk dan buka panel akses di Sayap Arsip.', 3800);
      return;
    }
    const discovered = collectCaseFile(this.state.investigation, id);
    if (discovered) {
      this.saveCaseArchive();
      if (this.state.investigation.completed) this.unlockAchievement('arsip_jam_nol');
    }
    this.syncInvestigationState();
    this.audio.play(id === 'master_tape' ? 'weird_hum' : 'click');
    this.investigationUI.openFile(id, this.state.investigation, id === 'master_tape');
  }

  private handleOpenCaseVault(): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    this.audio.play('click');
    this.investigationUI.openVault(this.state.investigation);
  }

  private handleCaseVaultCode(code: string): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    const result = submitVaultCode(this.state.investigation, code);
    if (result === 'opened' || result === 'already_open') {
      this.syncInvestigationState();
      this.audio.play('door_slide');
      this.ui.showToast('🗄️ Akses Jam Nol terbuka. Masuk ke ruang rahasia dan periksa rekaman induk.', 4000);
    } else {
      this.audio.play('fail');
    }
    this.investigationUI.showVaultResult(result);
  }

  private handleCaseDecision(decision: 'expose' | 'protect'): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    if (!chooseCaseDecision(this.state.investigation, decision)) return;
    this.syncInvestigationState();
    this.audio.play('success');
    this.ui.showToast(decision === 'protect'
      ? '🤝 Pilihan dicatat: Lindungi Tim. Bantu Sari, Raka & Pak Bayu dalam shift ini, lalu capai lobi untuk ending Pulang Bersama.'
      : '📂 Pilihan dicatat: Serahkan ke Audit. Selesaikan shift untuk membuka ending Whistleblower melalui bukti Jam Nol.', 5600);
  }

  private syncCrewState(): void {
    this.world.setCrewState?.(this.state.team);
    this.crewUI?.update(this.state.team,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor);
  }

  private syncCrisisState(): void {
    this.world.setCrisisState?.(this.state.crisis);
    this.crisisUI?.update(this.state.crisis, this.state.team, this.profile.walletRp,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor,
      this.state.floor === this.getStartFloorForMode(this.state.gameMode));
  }

  private applyCrisisEffect(effect: CrisisEffect): void {
    if (effect.bonusRp > 0) this.addEarnings(effect.bonusRp);
    if (effect.costRp > 0) {
      this.profile.walletRp = Math.max(0, this.profile.walletRp - effect.costRp);
      this.state.overtimeBonusRp = Math.max(0, this.state.overtimeBonusRp - effect.costRp);
      this.savePlayerProfile();
      this.syncProfileToState();
    }
    const sanityDelta = effect.sanityDelta < 0 ? -this.scaleSanityPenalty(-effect.sanityDelta) : effect.sanityDelta;
    this.state.sanity = THREE.MathUtils.clamp(this.state.sanity + sanityDelta, 0, 100);
    this.state.caffeine = THREE.MathUtils.clamp(this.state.caffeine + effect.caffeineDelta,
      this.hasPerk('perk_tumbler') ? 30 : 0, 100);
    this.state.team.morale = THREE.MathUtils.clamp(this.state.team.morale + effect.moraleDelta, 0, 100);
    this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);
    if (this.state.crisis.resolvedCount >= 3) this.unlockAchievement('crisis_manager');
    this.syncCrewState();
    this.syncCrisisState();
    this.audio.play(effect.outcome === 'timeout' || effect.outcome === 'abandoned' ? 'fail' : 'success');
    this.ui.showToast(effect.message, 4800);
    this.ui.updateHUD(this.state, this.config);
    if (this.state.sanity <= 0) this.triggerGameOver('Kewarasan habis saat menangani krisis operasional shift malam.');
  }

  private handleStartCrisisPractice(id: CrisisId): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor
      || this.state.floor !== this.getStartFloorForMode(this.state.gameMode)) return;
    if (!startCrisisPractice(this.state.crisis, id, this.state.challengeSeed)) return;
    this.syncCrisisState();
    this.crisisUI.openBriefing(this.state.crisis, this.state.team, this.profile.walletRp);
  }

  private handleCrisisResponse(response: CrisisResponse): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    const run = this.state.crisis.active;
    if (!run) return;
    const effect = chooseCrisisResponse(this.state.crisis, response, {
      walletRp: this.profile.walletRp,
      unlockedSupport: getCrisisSupport(this.state.team),
    });
    if (effect) {
      this.applyCrisisEffect(effect);
    } else if (response === 'manual' && this.state.crisis.active?.stage === 'fieldwork') {
      this.syncCrisisState();
      const station = CRISIS_STATIONS[CRISIS_DEFINITIONS[run.id].stations[run.stationIndex]];
      this.ui.showToast(`📍 ${run.practice ? 'SIMULASI' : 'KRISIS'}: datangi ${station.label}. ${station.area} Timer berhenti saat membaca dialog.`, 4800);
    } else {
      this.ui.showToast('Respons belum tersedia. Bantuan rekan perlu dibuka lewat misi tim; vendor membutuhkan Rp20.000.', 3400);
    }
  }

  private handleCrisisStation(id: CrisisStationId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    const run = this.state.crisis.active;
    if (!run) {
      this.ui.showToast(`📟 ${CRISIS_STATIONS[id].label}: belum ada krisis aktif. Simulasi bisa dimulai lewat OPERASIONAL di lantai awal.`, 3600);
      return;
    }
    if (run.stage === 'briefing') {
      this.crisisUI.openBriefing(this.state.crisis, this.state.team, this.profile.walletRp);
      return;
    }
    const target = CRISIS_DEFINITIONS[run.id].stations[run.stationIndex];
    if (target !== id) {
      this.ui.showToast(`📍 Tangani ${CRISIS_STATIONS[target].label} terlebih dahulu. ${CRISIS_STATIONS[target].area}`, 3400);
      return;
    }
    this.audio.play('keyboard');
    this.crisisUI.openStation(run, id);
  }

  private handleCompleteCrisisStation(id: CrisisStationId): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    const run = this.state.crisis.active;
    const index = run?.stationIndex;
    const effect = completeCrisisStation(this.state.crisis, id);
    if (effect) {
      this.applyCrisisEffect(effect);
    } else if (run && run.stationIndex !== index) {
      this.syncCrisisState();
      const station = CRISIS_STATIONS[CRISIS_DEFINITIONS[run.id].stations[run.stationIndex]];
      this.audio.play('success');
      this.ui.showToast(`✅ Titik pertama beres. Lanjutkan ke ${station.label}. ${station.area}`, 4200);
    }
  }

  private isNearPowerPanel(id: PowerSectorId): boolean {
    const sector = POWER_SECTORS.find((entry) => entry.id === id);
    const target = this.world.interactables.find((entry) => entry.id === `power_panel_${id}`);
    if (!sector || !target) return false;
    const player = this.controls.getPlayerPos();
    return getRoomAt(player.x, player.z) === sector.room
      && Math.hypot(player.x - target.position.x, player.z - target.position.z) <= target.radius + .15;
  }

  private handleOpenPowerPanel(id: PowerSectorId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor || this.nightwatch.hiddenAt
      || !this.isNearPowerPanel(id)) return;
    if (!openPowerPuzzle(this.power, id)) {
      this.ui.showToast(this.power.restored.includes(id)
        ? '⚡ Panel ini sudah pulih. Lanjutkan evakuasi dan lapor ke interkom.'
        : this.power.armed ? 'Panel masih mendapat listrik. Pemadaman dimulai setelah masa persiapan.'
        : 'Panel listrik siaga. Pilih “Evakuasi saat blackout” di interkom dekat lift untuk memulai tantangan.', 3200);
      return;
    }
    this.securityUI.close();
    this.powerUI.open(id, this.power);
  }

  private handlePowerOpenChange(open: boolean): void {
    if (!open) closePowerPuzzle(this.power);
    this.controls.clearInput();
    this.controls.enabled = !open && !this.sessionPaused && !this.uiOverlayOpen && !document.hidden
      && this.state.phase === 'playing' && !this.isTransitioningFloor && !this.nightwatch.hiddenAt && !this.securityUI.isOpen();
    if (open) {
      this.controls.unlockPointer();
      this.ui.setInteractPrompt(null);
      this.audio.play('locker_open');
    } else if (this.controls.enabled) this.controls.requestPointerLock();
  }

  private canUsePowerPanel(): boolean {
    const puzzle = this.power.activePuzzle;
    return this.powerUI.isOpen() && this.state.phase === 'playing' && !this.isTransitioningFloor
      && !this.nightwatch.hiddenAt && Boolean(puzzle && this.isNearPowerPanel(puzzle.sectorId));
  }

  private handlePowerReplay(): void {
    if (!this.canUsePowerPanel() || !replayPowerPuzzle(this.power)) return;
    this.audio.play('radio_switch');
    this.powerUI.update(this.power);
  }

  private handlePowerInput(button: number): void {
    if (!this.canUsePowerPanel()) return;
    const previousProgress = this.power.activePuzzle?.progress;
    const effect = inputPowerPuzzle(this.power, button);
    if (effect) this.applyPowerEffect(effect);
    else if (this.power.activePuzzle?.progress !== previousProgress) this.audio.play('click');
    this.powerUI.update(this.power);
  }

  private handleClaimPower(): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor
      || !this.isNearNightwatchIntercom()) return;
    const effect = claimPowerReward(this.power, this.nightwatch);
    if (!effect) return;
    this.nightwatchUI.close();
    this.applyPowerEffect(effect);
  }

  private applyPowerEffect(effect: PowerEffect): void {
    if (effect.noise) registerNightwatchNoise(this.nightwatch, effect.noise.position, effect.noise.strength);
    if (effect.type === 'trip') {
      this.audio.play('power_outage');
      this.audio.setAmbientTension(true);
    } else if (effect.type === 'mistake') this.audio.play('fail');
    else if (effect.type === 'repair') {
      this.powerUI.close();
      this.audio.play('success');
      if (finishNightwatchIfSafe(this.nightwatch, !isPowerChallengeUnresolved(this.power))) {
        effect.message += ' Ketiga rekan sudah aman. Kembali ke interkom untuk melapor.';
      }
      if (!isPowerChallengeUnresolved(this.power)) this.audio.setAmbientTension(Boolean(this.state.activeAnomaly));
    } else if (effect.type === 'reward') {
      this.addEarnings(effect.bonusRp);
      this.unlockAchievement('penjaga_arus');
      this.audio.play('success');
    }
    this.ui.showToast(effect.message, effect.type === 'trip' ? 5200 : 3500);
    this.syncNightwatchUI();
  }

  private isNearSecurityConsole(): boolean {
    const player = this.controls.getPlayerPos();
    return Math.hypot(player.x - SECURITY_CONSOLE.position.x,
      player.z - SECURITY_CONSOLE.position.z) <= SECURITY_CONSOLE.radius + .3;
  }

  private handleOpenSecurityConsole(): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor || this.nightwatch.hiddenAt
      || !this.isNearSecurityConsole()) return;
    if(this.episode.enabled){this.ui.showToast('CCTV Kompleks Jam Nol berada di Pos Satpam. Nyalakan sirkuit CCTV lewat Pengalih Daya Genset.',5000);return;}
    this.powerUI.close();
    this.securityUI.open(this.security, this.nightwatch, this.power);
  }

  private isNearRouting(id:string):boolean {
    const station=id==='console'?ROUTING_CONSOLE:ROUTING_PANELS.find(p=>p.id===id);if(!station)return false;
    const p=this.controls.getPlayerPos();return getRoomAt(p.x,p.z)===getRoomAt(station.x,station.z)&&Math.hypot(p.x-station.x,p.z-station.z)<=2.25;
  }
  private handleOpenRouting(id:string):void {
    if(!this.episode.enabled||!this.episode.powered||this.state.phase!=='playing'||this.sessionPaused||this.uiOverlayOpen||this.isTransitioningFloor||this.episode.hiding||!this.isNearRouting(id))return;
    this.routingPanelId=id;this.routingUI.open(id==='console'?'console':'panel',this.routing);
  }
  private handleRoutingOpenChange(open:boolean):void {
    this.controls.clearInput();this.controls.enabled=!open&&this.canEnableControls();
    if(open){this.controls.unlockPointer();this.ui.setInteractPrompt(null);}else if(this.controls.enabled)this.controls.requestPointerLock();
  }
  private canUseRouting(mode:'panel'|'console'):boolean {
    return this.routingUI.isOpen()&&this.episode.enabled&&this.episode.powered&&this.state.phase==='playing'&&!this.sessionPaused&&!this.uiOverlayOpen&&!this.isTransitioningFloor&&this.isNearRouting(this.routingPanelId)&&(mode==='console'?this.routingPanelId==='console':this.routingPanelId!=='console');
  }
  private handleRoutingPreset(preset:RoutingPreset):void {
    if(!this.canUseRouting('panel')||!selectRoutingPreset(this.routing,preset))return;
    this.emitEpisodeNoise(this.controls.getPlayerPos(),7);this.ui.showToast(ROUTING_PRESETS[preset].description,4500);this.syncEpisodeWorld();this.requestCheckpoint();
  }
  private handleRoutingBroadcast():void {
    if(!this.canUseRouting('console'))return;const point=routingBroadcast(this.routing);if(!point)return;
    this.emitEpisodeNoise(point,30);this.spatial.play({type:'knock',position:point,source:'episode-speaker',intensity:1});
    this.ui.showToast('Speaker area berbunyi. Penunggu yang mendengar akan memeriksa sumbernya; tubuhmu tetap di Pos Satpam.',4500);this.requestCheckpoint();
  }

  private handleSecurityOpenChange(open: boolean): void {
    this.controls.clearInput();
    this.controls.enabled = !open && !this.sessionPaused && !this.uiOverlayOpen && !document.hidden
      && this.state.phase === 'playing' && !this.isTransitioningFloor && !this.nightwatch.hiddenAt && !this.powerUI.isOpen();
    if (open) {
      this.controls.unlockPointer();
      this.ui.setInteractPrompt(null);
      this.audio.play('radio_switch');
    } else if (this.controls.enabled) this.controls.requestPointerLock();
  }

  private canUseSecurityConsole(): boolean {
    return this.securityUI.isOpen() && this.state.phase === 'playing'
      && !this.isTransitioningFloor && !this.nightwatch.hiddenAt && this.isNearSecurityConsole();
  }

  private handleSecurityCamera(id: SecurityCameraId): void {
    if (!this.canUseSecurityConsole() || !selectSecurityCamera(this.security, id)) return;
    this.audio.play('ui_click');
    this.securityUI.update(this.security, this.nightwatch, this.power);
  }

  private handleSecurityBroadcast(): void {
    if (!this.canUseSecurityConsole() || !isSecurityCameraPowered(this.power, this.security.cameraId)) return;
    const effect = broadcastSecurity(this.security, this.nightwatch);
    if (!effect) return;
    registerNightwatchNoise(this.nightwatch, effect.position, effect.strength);
    this.securityWorld.signalBroadcast(effect.cameraId);
    this.audio.play('radio_switch');
    this.ui.showToast(effect.message, 4200);
    this.securityUI.update(this.security, this.nightwatch, this.power);
  }

  private handleSecurityOrder(id: NightwatchCrewId, order: 'hold' | 'resume'): void {
    if (!this.canUseSecurityConsole() || !orderNightwatchCrew(this.nightwatch, id, order)) return;
    this.audio.play('wa_notif');
    this.securityUI.update(this.security, this.nightwatch, this.power);
    this.syncNightwatchUI();
  }

  private isNearNightwatchIntercom(): boolean {
    const player = this.controls.getPlayerPos();
    return Math.hypot(player.x - NIGHTWATCH_INTERCOM.position.x,
      player.z - NIGHTWATCH_INTERCOM.position.z) <= NIGHTWATCH_INTERCOM.radius + .3;
  }

  private handleNightwatchAction(action: NightwatchAction): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor || this.nightwatch.hiddenAt) return;
    if (action.kind === 'intercom') {
      if (this.isNearNightwatchIntercom()) this.nightwatchUI.openBriefing(this.nightwatch, this.power);
      return;
    }
    if (action.kind === 'crew') {
      const member = getNightwatchCrew(this.nightwatch).find((person) => person.id === action.id);
      if (!member) return;
      if (recruitNightwatchCrew(this.nightwatch, member.id)) {
        this.audio.play('wa_notif');
        this.ui.showToast(`📻 ${member.name} menuju titik kumpul di kantor utama. Buka pintu sepanjang jalurnya; rekan akan menunggu jika pintu tertutup.`, 4700);
      } else {
        const stage = this.nightwatch.crew[member.id];
        this.ui.showToast(stage === 'safe' ? `✅ ${member.name} sudah aman di titik kumpul.`
          : stage === 'evacuating' ? `🚶 ${member.name} sedang menuju titik kumpul. Periksa pintu jika ia menunggu.`
          : stage === 'holding' ? `📻 ${member.name} menunggu aba-aba radio. Gunakan Pos Kendali Keamanan dekat Pak Bayu untuk melanjutkan perjalanan.`
          : `${member.name}: “${member.intro}” Datangi interkom dekat Pak Bayu untuk memulai evakuasi.`, 4700);
      }
    } else if (action.kind === 'hide' && action.id
      && setNightwatchHiding(this.nightwatch, action.id)) {
      this.nightwatchFlashlight = this.state.flashlightMode;
      this.controls.setFlashlightMode('off', true);
      this.controls.clearInput();
      this.controls.enabled = false;
      this.controls.unlockPointer();
      this.audio.play('locker_open');
      this.ui.setInteractPrompt(null);
    }
    this.syncNightwatchUI();
  }

  private handleStartNightwatch(blackout = false): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor
      || !this.isNearNightwatchIntercom() || this.nightwatch.status !== 'idle') return;
    if (blackout && !startPowerChallenge(this.power, this.nightwatch)) return;
    if (!startNightwatch(this.nightwatch)) return;
    this.nightwatchUI.close();
    this.audio.play('radio_switch');
    const grace = this.nightwatch.variant?.graceSec ?? 8;
    const locations = getNightwatchCrew(this.nightwatch).map((member) =>
      `${member.name} di ${ROOM_DEFINITIONS.find((room) => room.id === member.room)?.name ?? member.room}`).join(', ');
    this.ui.showToast(blackout
      ? `⚡ Blackout dalam 8 detik; pengawas aktif dalam ${grace} detik. Pulihkan panel Server, HRD, Ruang Istirahat, dan Gudang ATK; antar tiga rekan ke kantor utama. Denah [M] menandai panel; posisi rekan ada di menu Evakuasi.`
      : `📻 Pengawas aktif dalam ${grace} detik. ${locations}. Buka jalur mereka ke kantor utama.`, 6500);
    this.syncNightwatchUI();
  }

  private handleClaimNightwatch(): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor
      || !this.isNearNightwatchIntercom()) return;
    const effect = claimNightwatchReward(this.nightwatch);
    if (!effect) return;
    this.nightwatchUI.close();
    this.applyNightwatchEffect(effect);
  }

  private leaveNightwatchHiding(restoreControls = true): void {
    if (!this.nightwatch.hiddenAt && this.nightwatchFlashlight === null) return;
    setNightwatchHiding(this.nightwatch, null);
    if (this.nightwatchFlashlight !== null) {
      this.controls.setFlashlightMode(this.nightwatchFlashlight, true);
      this.nightwatchFlashlight = null;
    }
    this.controls.clearInput();
    if (restoreControls) {
      this.controls.enabled = this.canEnableControls('playing');
      if (this.controls.enabled) this.controls.requestPointerLock();
    }
    this.syncNightwatchUI();
  }

  private applyNightwatchEffect(effect: NightwatchEffect): void {
    if (effect.type === 'caught') {
      this.securityUI.close();
      this.powerUI.close();
    }
    if (effect.bonusRp > 0) this.addEarnings(effect.bonusRp);
    const sanityDelta = effect.sanityDelta < 0 ? -this.scaleSanityPenalty(-effect.sanityDelta) : effect.sanityDelta;
    this.state.sanity = THREE.MathUtils.clamp(this.state.sanity + sanityDelta, 0, 100);
    this.state.caffeine = THREE.MathUtils.clamp(this.state.caffeine + effect.caffeineDelta,
      this.hasPerk('perk_tumbler') ? 30 : 0, 100);
    this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);
    if (effect.type === 'reward') this.unlockAchievement('penjaga_shift');
    this.audio.play(effect.type === 'caught' ? 'weird_hum' : 'success');
    this.ui.showToast(effect.message, 4800);
    this.ui.updateHUD(this.state, this.config);
    this.syncNightwatchUI();
    if (this.state.sanity <= 0) this.triggerGameOver('Kewarasan habis saat menghindari Pengawas Jam Nol dalam operasi evakuasi.');
  }

  private syncNightwatchUI(): void {
    this.nightwatchUI?.update(this.nightwatch,
      (this.state.phase === 'playing' || this.state.phase === 'conversation') && !this.isTransitioningFloor, this.power);
  }

  private updateNightwatch(dt: number, elapsed: number): void {
    const previousMode = this.nightwatch.threat.mode;
    const player = this.controls.getPlayerPos();
    const perception = this.nightwatchWorld.samplePerception(player, this.nightwatch);
    const effect = tickNightwatch(this.nightwatch, dt, {
      player, ...perception, moving: this.controls.isMoving(), sprinting: this.controls.isSprinting(),
    });
    if (effect) this.applyNightwatchEffect(effect);
    if (this.state.phase !== 'playing') return;
    const darkRooms: RoomId[] = [];
    if (this.power.armed && this.power.tripped) {
      if (!this.power.restored.includes('server')) darkRooms.push('server', 'archive', 'vault', 'genset', 'east_hall', 'link');
      if (!this.power.restored.includes('north')) darkRooms.push('hrd', 'director', 'creative', 'meeting', 'north_hall');
      if (!this.power.restored.includes('services')) darkRooms.push('pantry', 'lounge');
      if (!this.power.restored.includes('west')) darkRooms.push('nw_link', 'west_hall', 'mushola', 'clinic', 'studio', 'storage');
    }
    const result = this.nightwatchWorld.update(dt, elapsed, this.nightwatch, { darkRooms, blackout: this.blackoutActiveRemaining > 0 });
    for (const cue of result.sounds) this.spatial.play(cue);
    for (const reaction of result.reactions) {
      const player = this.controls.getPlayerPos();
      if (Math.hypot(player.x - reaction.position.x, player.z - reaction.position.z) < 8
        && !document.querySelector('.lt-toast-banner.is-visible')) this.ui.showToast(reaction.text, 2600);
    }
    for (const id of result.arrived) {
      if (!markNightwatchSafe(this.nightwatch, id, !isPowerChallengeUnresolved(this.power))) continue;
      const name = NIGHTWATCH_CREW.find((person) => person.id === id)!.name;
      this.audio.play('wa_notif');
      this.ui.showToast(this.nightwatch.status === 'ready'
        ? '🤝 Semua rekan tiba di titik kumpul. Pengawas mundur. Lapor ke interkom kantor utama untuk menerima insentif evakuasi.'
        : `✅ ${name} sudah tiba dengan selamat di kantor utama.`, 4400);
    }
    if (!this.nightwatch.hiddenAt && this.nightwatchFlashlight !== null) this.leaveNightwatchHiding();
    if (previousMode !== 'chase' && this.nightwatch.threat.mode === 'chase') {
      this.audio.play('boss_alarm');
      this.ui.showDanger('👁 Pengawas melihatmu! Putus pandangannya dengan dinding atau pintu, lalu bersembunyi di titik bertanda.', 3600);
    }
    if (this.nightwatch.threat.mode === 'chase') {
      this.nightwatchAudioSec += dt;
      if (this.nightwatchAudioSec > 1.4) {
        this.nightwatchAudioSec = 0;
        if (this.state.sanity >= 35 && this.state.activeAnomaly?.category !== 'horror') this.audio.play('heartbeat');
      }
    } else this.nightwatchAudioSec = 0;
  }

  private handleCrewModalChange(open: boolean): void {
    if (open) {
      this.securityUI?.close();
      this.powerUI?.close();
    }
    if (open && this.state.phase === 'playing' && !this.isTransitioningFloor) {
      this.state.phase = 'conversation';
      this.controls.clearInput();
      this.controls.enabled = false;
      this.controls.unlockPointer();
      this.ui.setInteractPrompt(null);
    } else if (!open && this.state.phase === 'conversation') {
      this.state.phase = 'playing';
      this.controls.enabled = this.canEnableControls();
      if (this.controls.enabled) this.controls.requestPointerLock();
    }
  }

  private isNearRoomActivity(id: RoomActivityId): boolean {
    const activity = ROOM_ACTIVITIES.find((entry) => entry.id === id);
    const target = this.world.interactables.find((entry) => entry.id === `inspect_room_${id}`);
    if (!activity || !target) return false;
    const player = this.controls.getPlayerPos();
    return getRoomAt(player.x, player.z) === activity.room
      && Math.hypot(player.x - target.position.x, player.z - target.position.z) <= target.radius + .15;
  }

  private handleOpenRoomActivity(id: RoomActivityId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor || this.nightwatch.hiddenAt
      || !this.isNearRoomActivity(id)) return;
    this.roomActivitiesUI.open(id, this.roomActivities);
    if (this.roomActivitiesUI.isOpen()) { this.activeRoomActivity = id; this.audio.play('click'); }
  }

  private handleRoomActivitySubmit(id: RoomActivityId, answer: RoomActivityAnswer): void {
    if (this.state.phase !== 'conversation' || this.isTransitioningFloor || this.activeRoomActivity !== id
      || !this.roomActivitiesUI.isOpen() || !this.isNearRoomActivity(id)) return;
    const result = submitRoomActivity(this.roomActivities, id, answer);
    if (result.effect) {
      recordStoryActivity(this.story, id, this.roomActivities.records[String(this.state.floor)]?.completed[id]?.choiceId);
      this.addEarnings(result.effect.rewardRp);
      this.state.sanity = Math.min(100, this.state.sanity + result.effect.sanityDelta);
      this.state.caffeine = Math.min(100, this.state.caffeine + result.effect.caffeineDelta);
      this.audio.play('success');
      this.ui.updateHUD(this.state, this.config);
    } else if (!result.ok && !result.completed) this.audio.play('fail');
    this.roomActivitiesUI.showResult(result);
  }

  private storyContext(): StoryContext {
    return { helpedCrewIds: CREW_MEMBERS.filter(member => this.state.team.completedKeys.some(key => key.endsWith(`:${member.id}`))).map(member => member.id),
      rescuedCrewIds: ['mira', 'anton', 'tia'].filter(id => this.nightwatch.rescuedKeys.some(key => key.endsWith(`:${id}`))),
      sanity: this.state.sanity, caffeine: this.state.caffeine, threatActive: this.nightwatch.threat.mode === 'chase', caseDecision: this.state.investigation.decision };
  }
  private syncRoutineContext(): void {
    this.world.setCrewRoutineContext?.({floor:this.state.floor,seed:this.state.challengeSeed,
      paused:this.sessionPaused||this.uiOverlayOpen||this.state.phase!=='playing'||this.isTransitioningFloor||Boolean(document.querySelector('[role="dialog"],#lt-settings-modal,.lt-laptop-overlay,.lt-boss-overlay')),
      threatActive:this.nightwatch.threat.mode==='chase',player:this.controls.getPlayerPos(),
      helpRequested:this.nightwatch.status==='active',doors:this.world.getRoomDoorStates?.()||[]});
  }
  private applyComfort(settings: ComfortSettings): void {
    this.ui.setReadingMode(settings.readingMode);
    this.controls.setComfortSettings(settings); this.audio.setVolumes(settings.volumes);
    this.adaptive.setBatterySaver(settings.batterySaver);
    this.hotelWorld?.setBatterySaver(settings.batterySaver);
    this.world.setReducedEffects?.(settings.reducedEffects);
    this.reducedEffects = settings.reducedEffects;
    if(this.reducedEffects){this.elevatorShakeRemaining=0;this.camera.rotation.z=0;}
    this.syncVisualMood(this.simulationElapsed);
  }
  private handleFieldPuzzleAction(action: FieldActionId): void {
    if(this.state.phase!=='playing'||this.isTransitioningFloor||this.nightwatch.hiddenAt)return;
    const station=FIELD_STATIONS.find(s=>s.action===action),player=this.controls.getPlayerPos();
    if(!station||getRoomAt(player.x,player.z)!==station.room||Math.hypot(player.x-station.position.x,player.z-station.position.z)>station.radius+.15)return;
    const effect=interactFieldPuzzle(this.fieldPuzzles,action);if(!effect)return;
    if(effect.rewardRp)this.addEarnings(effect.rewardRp);
    this.state.sanity=Math.min(100,this.state.sanity+effect.sanityDelta);
    this.state.caffeine=Math.min(100,this.state.caffeine+effect.caffeineDelta);
    this.audio.play(effect.kind==='mistake'?'fail':effect.kind==='completed'?'success':'click');
    this.ui.showToast(effect.message,4200);this.fieldWorld.update(0,this.simulationElapsed,this.fieldPuzzles);
    if(effect.kind==='hint')this.fieldUI.open(effect.puzzleId,this.fieldPuzzles);
    this.syncJournal();this.ui.updateHUD(this.state,this.config);
  }
  private isNearStoryCrew(id: CrewId): boolean {
    const member = CREW_MEMBERS.find(person => person.id === id), player = this.controls.getPlayerPos();
    const position=this.world.getCrewPosition?.(id)||member?.position;
    return Boolean(position&&getRoomAt(player.x,player.z)===getRoomAt(position.x,position.z)&&Math.hypot(player.x-position.x,player.z-position.z)<=2.5);
  }
  private applyStoryEffect(effect: StoryEffect | null): void {
    if (!effect) return;
    this.state.sanity = Math.min(100, this.state.sanity + effect.sanityDelta);
    this.state.caffeine = Math.min(100, this.state.caffeine + effect.caffeineDelta);
    this.state.speedBuffRemainingSec = Math.max(this.state.speedBuffRemainingSec, effect.speedBuffSec);
    this.audio.play('success'); this.ui.updateHUD(this.state, this.config);
    this.storyUI.update(this.story, this.storyContext()); this.syncJournal();
  }
  private handleStoryChoice(id: CrewId, choice: StoryChoiceId): void {
    if (this.activeStoryCrew !== id || !this.storyUI.isOpen() || this.state.phase !== 'conversation' || !this.isNearStoryCrew(id)) return;
    this.applyStoryEffect(chooseStoryOption(this.story, id, choice, this.storyContext()));
  }
  private handleStoryAssist(id: CrewId): void {
    if (this.activeStoryCrew !== id || !this.storyUI.isOpen() || this.state.phase !== 'conversation' || !this.isNearStoryCrew(id)) return;
    this.applyStoryEffect(useStoryAssist(this.story, id, this.storyContext()));
  }
  private handleStoryCrewTask(id: CrewId): void {
    if (!['playing','conversation'].includes(this.state.phase) || this.isTransitioningFloor || !this.isNearStoryCrew(id)) return;
    this.storyUI.close(); this.crewUI.openDialogue(id, this.state.team);
  }
  private syncJournal(): void {
    const crewLocations=Object.fromEntries((this.world.getCrewRoutines?.()||[]).map(person=>[person.id,`${ROOM_DEFINITIONS.find(r=>r.id===getRoomAt(person.x,person.z))?.name||'Kantor'} · ${person.label}`]));
    this.journalUI.update(createJournalSnapshot({ game: this.state, activities: this.roomActivities, nightwatch: this.nightwatch,
      power: this.power, story: getStorySummary(this.story, this.storyContext()), fieldPuzzles:getFieldPuzzlesSummary(this.fieldPuzzles), crewLocations }),
      !this.sessionPaused && !this.isTransitioningFloor && ['playing','conversation'].includes(this.state.phase));
  }
  private handleOpenJournal(): void {
    if(this.terminal?.active&&this.state.phase==='playing'){this.terminalUI.openNotes();return;}
    if(this.bus?.active&&this.state.phase==='playing'){this.busUI.openNotes();return;}
    if(this.episode.enabled&&this.state.phase==='playing'){this.openAlbum();return;}
    if (this.sessionPaused || this.uiOverlayOpen || this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    this.syncJournal(); this.journalUI.open();
  }
  private handleJournalNavigate(target: 'team'|'operations'|'case'|'evacuation'|'map'): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    // A journal closes synchronously; destination visibility must not wait for the next frame.
    if (target === 'team') this.syncCrewState();
    else if (target === 'operations') this.syncCrisisState();
    else if (target === 'case') this.syncInvestigationState();
    else if (target === 'evacuation') this.syncNightwatchUI();
    else this.roomsUI.update(this.world.getCurrentRoom?.() || 'office', this.world.getRoomDoorStates?.() || [], this.controls.getPlayerPos(), true, this.power);
    const ids = { team: 'lt-crew-toggle', operations: 'lt-crisis-toggle', case: 'lt-investigation-toggle', evacuation: 'lt-nightwatch-toggle', map: 'lt-room-map-toggle' };
    document.getElementById(ids[target])?.click();
  }
  private showStoryEpilogue(victory = true): void {
    if(this.episode.enabled)return;
    const anchor = document.querySelector('.lt-end-ending-card'); if (!anchor) return;
    const epilogue = getStoryEpilogue(this.story, this.storyContext()), section = document.createElement('section');
    if (!victory) {
      const summary = getStorySummary(this.story, this.storyContext()), context = this.storyContext();
      epilogue.title = 'Serah Terima yang Tertinggal';
      epilogue.paragraphs = ['Kamu belum berhasil keluar dari gedung. Akhir shift ini tetap menyimpan jejak orang dan bukti yang sempat kamu bantu.',
        `${summary.clues.filter(clue => clue.collected).length}/4 catatan divisi ditemukan. ${summary.people.filter(person => person.choiceLabel).map(person => `${person.name}: ${person.choiceLabel}`).join(' · ') || 'Belum ada keputusan cerita yang ditandatangani.'}`,
        context.rescuedCrewIds.length ? `Rekan yang telah mencapai titik aman: ${context.rescuedCrewIds.map(id => ({mira:'Mira',anton:'Anton',tia:'Tia'})[id as 'mira']).join(', ')}.` : 'Belum ada rekan evakuasi yang mencapai titik aman.'];
    }
    section.id = 'lt-story-epilogue'; section.style.cssText = 'padding:20px;margin:16px 0;border:1px solid #71826a;border-radius:8px;background:#16251f;color:#cad9ba';
    const heading = document.createElement('h2'); heading.textContent = epilogue.title; section.appendChild(heading);
    for (const text of epilogue.paragraphs) { const paragraph = document.createElement('p'); paragraph.textContent = text; paragraph.style.lineHeight = '1.8'; section.appendChild(paragraph); }
    for(const puzzle of getFieldPuzzlesSummary(this.fieldPuzzles).filter(item=>item.completed&&item.outcome)) {
      const paragraph=document.createElement('p');paragraph.textContent=`${puzzle.title}: ${puzzle.outcome}`;section.appendChild(paragraph);
    }
    anchor.after(section);
  }

  private handleTalkCoworker(id: CrewId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    if (!this.isNearStoryCrew(id)) return;
    this.audio.play('click');
    this.storyUI.openConversation(id, this.story, this.storyContext());
    if (this.storyUI.isOpen()) this.activeStoryCrew = id;
  }

  private handleAcceptTeamRequest(id: CrewId): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    if (!acceptTeamRequest(this.state.team, id)) return;
    const member = CREW_MEMBERS.find((person) => person.id === id)!;
    this.audio.play('wa_notif');
    this.syncCrewState();
    this.ui.showToast(`🤝 ${member.name}: ${member.objective} Bantuan ini opsional; revisi laptop tetap wajib.`, 4800);
  }

  private handleTeamStation(id: TeamStationId): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    const activeCrisis = this.state.crisis.active;
    if (id === 'power' && activeCrisis?.stage === 'fieldwork'
      && CRISIS_DEFINITIONS[activeCrisis.id].stations[activeCrisis.stationIndex] === 'breaker') {
      this.handleCrisisStation('breaker');
      return;
    }
    const member = CREW_MEMBERS.find((person) => person.stationId === id)!;
    const stage = this.state.team.requests[member.id];
    if (stage !== 'active') {
      this.ui.showToast(stage === 'ready'
        ? `✅ ${TEAM_STATIONS[id].title} selesai. Kembali ke ${member.name} untuk menyerahkan bantuan.`
        : stage === 'completed'
        ? `🤝 Bantuan untuk ${member.name} di lantai ini sudah beres. Terima kasih!`
        : `💬 ${TEAM_STATIONS[id].title}: sapa ${member.name} terlebih dahulu untuk menerima permintaannya.`, 3200);
      return;
    }
    this.audio.play('click');
    this.crewUI.openStation(id, this.state.team);
  }

  private handleCompleteTeamStation(id: TeamStationId): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    const personId = completeTeamStation(this.state.team, id);
    if (!personId) return;
    const member = CREW_MEMBERS.find((person) => person.id === personId)!;
    this.audio.play(id === 'printer' ? 'printer_jam' : id === 'coffee' ? 'coffee_slurp' : 'success');
    this.syncCrewState();
    this.ui.showToast(`✅ ${member.requestTitle} siap! ${member.readyText}`, 4200);
  }

  private handleClaimTeamReward(id: CrewId): void {
    if (!['playing', 'conversation'].includes(this.state.phase) || this.isTransitioningFloor) return;
    const reward = claimTeamReward(this.state.team, id);
    if (!reward) return;
    const member = CREW_MEMBERS.find((person) => person.id === id)!;
    this.state.sanity = Math.min(100, this.state.sanity + reward.sanityReward);
    this.addEarnings(reward.rewardRp);
    this.audio.play('success');
    if (this.state.team.completedCount >= 6) this.unlockAchievement('teman_seperjuangan');
    this.syncCrewState();
    this.ui.updateHUD(this.state, this.config);
    const saving = Math.round((1 - getTeamCaffeineMultiplier(this.state.team)) * 100);
    this.ui.showToast(`🤝 ${member.name} terbantu! +Rp ${reward.rewardRp.toLocaleString('id-ID')} · +${reward.sanityReward}% Kewarasan · Solidaritas ${this.state.team.morale}% (kafein ${saving}% lebih hemat).`, 4600);
  }

  /** Office Radio FM switcher. */
  private handleSwitchRadio(): { index: number; name: string } {
    const next = this.audio.cycleRadioStation();
    this.state.radioStationIndex = next.index;
    this.state.radioStationName = next.name;
    this.config.radioStation = next.index;
    this.world.updateRadioDisplay?.(next.index, next.name);

    const stationInfo = RADIO_STATIONS[next.index];
    if (this.state.phase === 'playing') {
      this.ui.showToast(`📻 Radio Kantor: ${stationInfo?.name || next.name}`, 2400);
      this.ui.updateHUD(this.state, this.config);
    }
    return next;
  }

  /**
   * v3.0: Mas Dika (Senior IT Support) NPC Interaction
   */
  private handleTalkColleague(): void {
    if (this.state.phase !== 'playing') return;
    this.audio.play('click');

    if (!this.masDikaTalkFloors.has(this.state.floor)) {
      this.masDikaTalkFloors.add(this.state.floor);
      if (this.masDikaTalkFloors.size >= 3) {
        this.unlockAchievement('sobat_mas_dika');
      }
    }

    const activeId = this.state.activeAnomaly?.id || '';
    if (
      activeId === 'mas_dika_kepala_berputar_coding' ||
      activeId === 'mas_dika_hilang_tinggal_baju'
    ) {
      this.audio.play('weird_hum');
      this.ui.showToast(
        '💀 Mas Dika (Senior IT): "01001011 01000001 01000010 01010101 01010010... JANGAN LIHAT KEPALAKU, LANGSUNG KE PINTU DARURAT!!"',
        4200
      );
      return;
    }

    let gorenganMsg = '';
    if (!this.state.npcTalkedOnFloor) {
      this.state.npcTalkedOnFloor = true;
      this.state.sanity = Math.min(100, this.state.sanity + 8);
      this.state.caffeine = Math.min(100, this.state.caffeine + 6);
      gorenganMsg = ' (Mas Dika mentraktir Bakwan Hangat: +8% Kewarasan, +6% Kafein!)';
    }

    // Mas Dika gives a seeded atmospheric rumor & wing hint (82% reliable gut feeling)
    const talkSeed = this.floorSeed() ^ 0x51a7;
    const accurate = (talkSeed % 100) < 82;
    const sensesAnomaly = accurate ? this.state.hasAnomaly : !this.state.hasAnomaly;
    const wingLabels = {
      north: 'sayap utara & pantry',
      east: 'sayap timur, arsip & ruang genset',
      west: 'sayap barat (mushola, klinik, studio & gudang ATK)',
      office: 'area kubikel utama & meja HRD',
    } as const;
    const wingLabel = wingLabels[this.uvCluePlan?.wing ?? 'office'];

    const eerieVariants = [
      `💻 Mas Dika (Senior IT): "Bro ${this.config.playerName}, log CCTV lantai ${this.state.floor} barusan spike di dekat ${wingLabel}... Cek teliti pake Senter UV [U] & Kamera HP!"`,
      `💻 Mas Dika (Senior IT): "Bulu kudukku berdiri nih bro... Kayaknya lantai ${this.state.floor} HAWANYA MISTIS sekitar ${wingLabel}. Cek tiap sudut pake kamera HP sebelum masuk Lift!"`,
    ];
    const calmVariants = [
      `💻 Mas Dika (Senior IT): "Santai bro ${this.config.playerName}, sejauh pantauanku di server, lantai ${this.state.floor} lumayan KONDUSIF. Tetap cek sudut ${wingLabel} sebelum turun!"`,
      `💻 Mas Dika (Senior IT): "Ping monitor lantai ${this.state.floor} stabil sih bro, AC aja yang kelewatan dingin. Beresin revisi laptop dulu sebelum masuk Lift!"`,
    ];
    const variantIdx = (talkSeed >>> 8) & 1;
    const rumor = sensesAnomaly ? eerieVariants[variantIdx] : calmVariants[variantIdx];

    this.ui.showToast(`${rumor}${gorenganMsg}`, 4600);
    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * v5.0: Mengelus Mpus Oren Penunggu Pantry (+8% Kewarasan + cat_meow)
   */
  private handlePetOfficeCat(): void {
    if (this.state.phase !== 'playing') return;

    const activeId = this.state.activeAnomaly?.id || '';
    if (activeId === 'mpus_oren_berubah_macan_raksasa') {
      this.audio.play('weird_hum');
      this.ui.showToast(
        '🙀 MPUS OREN BERUBAH JADI MACAN RAKSASA! Jangan coba-coba elus, langsung lari ke Pintu Darurat HRD!',
        4200
      );
      return;
    }
    if (activeId === 'mpus_oren_melayang_ngomel') {
      this.audio.play('cat_meow');
      this.ui.showToast(
        '😾 Mpus Oren Melayang: "MEONG!! MANA JATAH WHISKAS LEMBUR SAYA?!" — Ini anomali, lapor ke Pintu Darurat!',
        4200
      );
      return;
    }

    this.audio.play('cat_meow');
    navigator.vibrate?.([15, 25, 15]);

    if (!this.state.hasMpusPettedOnFloor) {
      this.state.hasMpusPettedOnFloor = true;
      this.state.sanity = Math.min(100, this.state.sanity + 8);
      this.ui.showToast(
        '🐈 "Meooow~ Purrr..." Mengelus Mpus Oren (Staff Keamanan Pantry) menenangkan batin! Kewarasan +8%!',
        3800
      );
    } else {
      this.ui.showToast(
        '🐈 Mpus Oren mendengkur manis di atas kardus Indomie... (Sudah dielus di lantai ini)',
        2600
      );
    }
    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * v3.0: Meeting Room Whiteboard Inspection
   */
  private handleInspectWhiteboard(): void {
    if (this.state.phase !== 'playing') return;
    this.audio.play('click');
    const notes = [
      `📋 Papan Tulis Meeting: "TARGET OKR Q4 ${this.config.companyName}: 1) Lembur Ikhlas, 2) No Healing-Healing Club, 3) Tumbal Server Lantai 13."`,
      '📋 Papan Tulis Meeting: "Jadwal Piket Ruqyah Ruang Server: Senin–Minggu jam 02:00 WIB. Bawa garam dapur sendiri."',
      '📋 Papan Tulis Meeting: "Catatan Revisi: Tolong logo dibuat lebih besar tapi tetap minimalis dan estetik. — ' +
        this.config.bossName +
        '"',
    ];
    const pick = notes[this.state.floor % notes.length];
    this.ui.showToast(pick, 4000);
  }

  /** Optional physical patrol of the south complex, saved with the current floor. */
  private handleCampusAction(id: CampusStationId | 'directory'): void {
    if(this.episode.enabled&&(id==='reception'||id==='canteen')){this.handleEpisodeStation(id==='reception'?'register':'rest');return;}
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    if (id === 'directory') {
      const remaining = CAMPUS_STATIONS.filter(s => !this.campusPatrol.includes(s.id)).map(s => s.name).join(' → ');
      this.ui.showToast(remaining ? `Ronda kompleks ${this.campusPatrol.length}/4: ${remaining}. Semua titik diperiksa → Rp 20.000 dan +8% kewarasan. Kembali ke kantor lewat atrium atau resepsionis–genset.` : 'Ronda kompleks selesai. Bonus sudah dicatat. Lift dan pintu darurat tetap berada di kantor utama.', 6500);
      return;
    }
    const station = CAMPUS_STATIONS.find(s => s.id === id);
    const player = this.controls.getPlayerPos();
    if (!station || getRoomAt(player.x, player.z) !== station.room || Math.hypot(player.x-station.x,player.z-station.z)>2.8) return;
    const result = inspectCampusStation(this.campusPatrol,id);
    this.campusPatrol = result.completed;
    this.world.setCampusPatrol?.(this.campusPatrol);
    if (!result.fresh) { this.ui.showToast(`${station.name}: sudah diperiksa di lantai ini (${this.campusPatrol.length}/4).`,2600); return; }
    this.state.caffeine = Math.min(100,this.state.caffeine+result.caffeine);
    this.state.sanity = Math.min(100,this.state.sanity+result.sanity);
    if(result.rewardRp)this.addEarnings(result.rewardRp);
    this.audio.play(id === 'canteen' ? 'coffee_slurp' : 'success');
    this.ui.showToast(`${station.note} [Ronda ${this.campusPatrol.length}/4]${result.caffeine?' +15% Kafein.':''}${result.rewardRp?' Ronda selesai: +Rp 20.000 dan +8% Kewarasan.':''}`,6000);
    this.ui.updateHUD(this.state,this.config);
    this.requestCheckpoint();
  }

  private handleWestRoomAction(actionId: string): void {
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) return;

    if (actionId === 'genset_console') {
      this.audio.play('click');
      if (this.power.armed && this.power.tripped) {
        const trippedSectors = POWER_SECTORS.filter((sector) => !this.power.restored.includes(sector.id));
        if (trippedSectors.length > 0) {
          const detail = trippedSectors
            .map((sector) => `${sector.id} (${sector.name} — ${sector.location})`)
            .join('; ');
          this.ui.showToast(
            `⚡ Diagnostik Genset: ${trippedSectors.length} sektor masih TRIP → ${detail}.`,
            5400
          );
          return;
        }
      }
      if (this.blackoutActiveRemaining > 0) {
        this.ui.showToast(
          `⚡ Diagnostik Genset: Surge PLN sesaat terdeteksi (${Math.ceil(this.blackoutActiveRemaining)} detik lagi stabil). Breaker 4 sektor [west, server, north, services] siap.`,
          4400
        );
        return;
      }
      this.ui.showToast(
        `⚡ Diagnostik Genset Lantai ${this.state.floor}: Semua 4 sektor [west, server, north, services] ONLINE • Solar cadangan 84% • Beban Sayap Barat normal.`,
        4200
      );
      return;
    }

    const alreadyUsedMessages: Record<string, string> = {
      mushola_wudhu: '🕌 Keran Wudhu Mushola sudah kamu gunakan di lantai ini (maks 1x/lantai).',
      clinic_p3k: '🩹 Kotak P3K Klinik sudah terpakai di lantai ini (maks 1x/lantai).',
      studio_mixer: '🎙️ Mixer Studio Podcast sudah kamu cek di lantai ini (maks 1x/lantai).',
      storage_copier: '🖨️ Reimbursement Mesin Fotokopi Gudang ATK sudah diklaim di lantai ini (maks 1x/lantai).',
    };
    const alreadyUsedMsg = alreadyUsedMessages[actionId];
    if (!alreadyUsedMsg) return;
    if (this.westActionsUsedOnFloor.includes(actionId)) {
      this.audio.play('click');
      this.ui.showToast(alreadyUsedMsg, 2600);
      return;
    }

    const seed = this.floorSeed() >>> 0;
    if (actionId === 'mushola_wudhu') {
      this.westActionsUsedOnFloor.push(actionId);
      this.state.sanity = Math.min(100, this.state.sanity + 12);
      this.state.caffeine = Math.min(100, this.state.caffeine + 8);
      this.audio.play('success');
      this.ui.showToast(
        '🕌 Membasuh muka dengan air wudhu di Mushola Sayap Barat... pikiran lebih tenang (+12% Kewarasan, +8% Kafein).',
        4200
      );
    } else if (actionId === 'clinic_p3k') {
      this.westActionsUsedOnFloor.push(actionId);
      const alreadySteady = this.state.sanity >= 65;
      const sanityGain = alreadySteady ? 14 : 18;
      const caffeineGain = alreadySteady ? 10 : 0;
      this.state.sanity = Math.min(100, this.state.sanity + sanityGain);
      if (caffeineGain > 0) this.state.caffeine = Math.min(100, this.state.caffeine + caffeineGain);
      this.audio.play('success');
      const k3Logs = [
        'Log K3 #104: "Parasetamol habis sejak Q2; karyawan diarahkan memakai koyo cabe dan surat pernyataan ikhlas lembur."',
        'Log K3 #209: "Keluhan masuk angin shift malam: resep resmi Klinik = teh manis hangat + hindari kontak mata dengan HRD."',
        'Log K3 #317: "Memo K3 internal: kaget suara fotokopi tidak masuk klaim kecelakaan kerja selama belum absen pulang."',
      ];
      const deltaLabel = caffeineGain > 0 ? '+14% Kewarasan, +10% Kafein' : '+18% Kewarasan';
      this.ui.showToast(`🩹 Kotak P3K Klinik (${deltaLabel}) — ${k3Logs[seed % k3Logs.length]}`, 5000);
    } else if (actionId === 'studio_mixer') {
      this.westActionsUsedOnFloor.push(actionId);
      this.state.sanity = Math.min(100, this.state.sanity + 6);
      this.audio.play('radio_switch');
      const transcripts = [
        'Transkrip Live Marketing #01: "Jangan lupa checkout sebelum jam 02:00 WIB ya kak—tunggu, barusan siapa yang matiin lampu Sayap Barat?"',
        'Transkrip Live Marketing #02: "Host udah izin ke Mushola, tapi di rekaman mixer barusan ada suara orang ngetik KPI dari kursi studio kosong..."',
        'Transkrip Live Marketing #03: "Spoiler campaign lembur: kalau audio feed Studio menggema dua kali, cek lorong depan Klinik sebelum balik ke meja!"',
        'Transkrip Live Marketing #04: "Komentar netizen nanya kenapa di belakang green screen ada bayangan bawa map arsip, padahal ruangan dikunci."',
      ];
      this.ui.showToast(
        `🎙️ Mixer Studio (+6% Kewarasan) — ${transcripts[(seed >>> 3) % transcripts.length]}`,
        5200
      );
    } else if (actionId === 'storage_copier') {
      this.westActionsUsedOnFloor.push(actionId);
      this.addEarnings(8000);
      this.audio.play('printer_jam');
      const paperJamClues = [
        'Paper Jam Clue: "Terselip nota beli HVS A4 & catatan teknisi: breaker Sayap Barat ada di dinding timur Gudang ATK ini."',
        'Paper Jam Clue: "Di balik roller macet ada memo HRD: jangan tertipu suara ketukan dari arah Studio Podcast tengah malam."',
        'Paper Jam Clue: "Kertas nyangkut berisi audit lembur: selisih anggaran kopi paling sering lari lewat lorong Sayap Barat."',
        'Paper Jam Clue: "Struk reimbursement tersangkut bareng skema listrik: kabel Genset berbagi jalur sektor dengan Ruang Server."',
      ];
      this.ui.showToast(
        `🖨️ Fotokopi Gudang ATK (+Rp 8.000 klaim darurat) — ${paperJamClues[(seed >>> 5) % paperJamClues.length]}`,
        5200
      );
    }

    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * v6.0: Telepon Meja Kantor Berdering (Satpam Pak Slamet / Pinjol Nyasar / GoFood Nyasar)
   */
  private handleAnswerPhone(): void {
    if (this.state.phase !== 'playing') return;

    const activeId = this.state.activeAnomaly?.id || '';
    if (activeId === 'telepon_meja_berdarah_dan_berbisik' && !this.state.phoneAnsweredOnFloor) {
      this.state.phoneAnsweredOnFloor = true;
      this.state.phoneRinging = false;
      this.world.setPhoneRinging?.(false);
      this.audio.play('weird_hum');
      this.ui.showToast(
        '☎️💀 GAGANG TELEPON BERLENDIR! Bisikan serak berbunyi: "JANGAN NAIK LIFT... LANTAI INI SUDAH DIKUTUK!" → Lari ke Pintu Darurat HRD!',
        4600
      );
      this.ui.updateHUD(this.state, this.config);
      return;
    }

    if (this.state.phoneAnsweredOnFloor) {
      this.audio.play('click');
      this.ui.showToast(
        '☎️ Telepon meja kantor sudah kamu angkat di lantai ini (hanya terdengar nada sibuk).',
        2400
      );
      return;
    }

    if (!this.state.phoneRinging) {
      this.audio.play('click');
      this.ui.showToast('☎️ Telepon meja kantor diam membisu (tidak ada panggilan masuk).', 2100);
      return;
    }

    this.state.phoneRinging = false;
    this.state.phoneAnsweredOnFloor = true;
    this.world.setPhoneRinging?.(false);
    this.audio.play('click');

    const callerRoll = this.floorSeedNonce % 3;
    if (callerRoll === 0) {
      const accurate = ((this.floorSeedNonce >> 3) % 100) < 85;
      const seesAnomaly = accurate ? this.state.hasAnomaly : !this.state.hasAnomaly;
      this.audio.play('wa_notif');
      const hintMsg = seesAnomaly
        ? `☎️ Satpam Lobi Pak Slamet: "Halo ${this.config.playerName}! Di monitor pos satpam, Lantai ${this.state.floor} gambarnya BERGETAR MISTIS... Coba cek pake Senter UV [U] & EMF Detector!"`
        : `☎️ Satpam Lobi Pak Slamet: "Halo ${this.config.playerName}, pantauan CCTV Lobi aman tentram di Lantai ${this.state.floor}. Tetap selesaikan revisi laptop dulu sebelum turun ya!"`;
      this.ui.showToast(hintMsg, 4800);
    } else if (callerRoll === 1) {
      const pinjolPenalty = this.scaleSanityPenalty(5);
      this.state.sanity = Math.max(1, this.state.sanity - pinjolPenalty);
      this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);
      this.audio.play('fail');
      this.ui.showToast(
        `☎️😱 DEBT COLLECTOR PINJOL NYASAR: "WOI BAYAR PAYLATER KAMU!" — Eh maaf salah sambung nomor PT... (Kewarasan -${pinjolPenalty}% gara-gara kaget!)`,
        4600
      );
    } else {
      this.state.caffeine = Math.min(100, this.state.caffeine + 10);
      this.audio.play('success');
      this.ui.showToast(
        '☎️🛵 KIRIMAN GOFOOD NYASAR: "Mas/Mba, ada titipan Es Kopi Susu salah alamat di pos satpam, katanya buat pejuang lembur!" (Kafein +10%!)',
        4500
      );
    }

    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * v6.0: Loker Karyawan (1x per lantai: Permen Kopiko / Amplop Panitia / Minyak Kayu Putih / Memo Rahasia)
   */
  private handleOpenLocker(): void {
    if (this.state.phase !== 'playing') return;

    const activeId = this.state.activeAnomaly?.id || '';
    if (activeId === 'loker_karyawan_berisi_tangan_mengetuk') {
      this.audio.play('weird_hum');
      this.ui.showToast(
        '🗄️🖐️ BRAK!! ADA TANGAN PUCAT MENGGEDOR DARI DALAM LOKER! Ini jelas anomali — langsung ke Pintu Darurat HRD!',
        4400
      );
      return;
    }

    if (this.state.lockerLootedOnFloor) {
      this.audio.play('click');
      this.ui.showToast('🗄️ Loker karyawan di lantai ini sudah kamu periksa (kosong).', 2300);
      return;
    }

    this.state.lockerLootedOnFloor = true;
    this.audio.play('locker_open');

    const lootRoll = (this.floorSeedNonce >> 5) % 4;
    if (lootRoll === 0) {
      this.state.caffeine = Math.min(100, this.state.caffeine + 12);
      this.ui.showToast(
        '🗄️🍬 Loker #07: Menemukan Permen Kopiko Sisa Rapat! Kafein +12%!',
        3800
      );
    } else if (lootRoll === 1) {
      this.addEarnings(15000);
      this.audio.play('success');
      this.ui.showToast(
        '🗄️✉️ Loker #13: Menemukan Uang Kaget Amplop Sisa Panitia! Bonus +Rp 15.000!',
        3800
      );
    } else if (lootRoll === 2) {
      this.state.sanity = Math.min(100, this.state.sanity + 10);
      this.ui.showToast(
        '🗄️🌿 Loker #04: Menemukan Minyak Kayu Putih Cap Lang! Dihirup hangat... Kewarasan +10%!',
        3800
      );
    } else {
      const memos = [
        '🗄️📝 Memo Rahasia Karyawan (2019): "Tekan [U] untuk Senter UV Ungu — jejak & tulisan tersembunyi hanya muncul di cahaya UV!"',
        '🗄️📝 Memo Rahasia Karyawan: "Pantau meteran EMF di HUD! Bila EMF naik ke 3–5 bar + bunyi bip, anomali sangat dekat!"',
        '🗄️📝 Memo Rahasia Karyawan: "Jika lampu CCTV plafon berkedip merah (Sidak Pak Bos), BERHENTI SPRINT selama 7 detik biar gajimu aman!"',
      ];
      this.ui.showToast(memos[this.state.floor % memos.length], 4600);
    }

    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * Feature #1: Kamera HP Bukti HRD (Anomaly Photo Scanner)
   */
  private handleTakePhoto(): void {
    if (this.sessionPaused || this.uiOverlayOpen || this.state.phase !== 'playing' || this.securityUI.isOpen() || this.powerUI.isOpen()) return;
    if (this.state.cameraBattery <= 0) {
      const message = this.hotel?.active && this.hotel.print.briefed
        ? '📵 Jatah foto bab percetakan sudah habis. Memilih Lanjutkan tidak mengisi ulang jatah foto.'
        : '📵 Tidak ada jatah foto yang tersisa.';
      this.audio.play('fail');
      this.ui.showToast(message, 2600);
      return;
    }

    const separateChapter = !!(this.hotel?.active || this.baggage?.active || this.terminal?.active || this.bus?.active);
    const hotelPhotoSubject = this.hotel?.active ? this.hotelWorld?.getPhotoSubject() : null;
    const hotelGhostFramed = !!hotelPhotoSubject;
    const sidePhoto=separateChapter||!this.episode.enabled?null:this.chapterApparition();
    const photoRoom = this.hotel?.active ? 'Penginapan Transit · ' + this.hotelWorld?.getCurrentLocation()
      : this.baggage?.active ? 'Penitipan Bagasi · ' + this.baggageWorld?.getCurrentLocation()
      : this.terminal?.active ? 'Terminal Sebelum Subuh'
      : this.bus?.active ? 'Bus Terakhir'
      : ROOM_DEFINITIONS.find(room => room.id === getRoomAt(this.camera.position.x, this.camera.position.z))?.name ?? 'Kompleks';
    const photoFloor = this.hotel?.active ? this.hotelWorld.getCurrentFloor()
      : separateChapter ? 0 : this.state.floor;
    const apparitions=separateChapter?[]:this.outdoor.active?[this.world.props.outdoor_guardian].filter((c):c is THREE.Object3D=>!!c):[...this.world.props.anomalyContainer.children.filter(child=>child.userData.isGhostEncounter),...(this.episode.enabled?[this.mimicWorld.props.mimic_companion22]:[])];
    const framedGhost=apparitions.filter(child=>child.visible&&child.userData.photoVisible).map(child=>({child,
      check:checkAnomalyPhotoFraming({camera:this.camera,target:child.position.clone().setY(1.5),colliders:this.world.colliders,hasAnomaly:true,maxDistance:18,ndcMargin:.68})
    })).find(item=>item.check.reason==='captured')?.child;
    if(!sidePhoto&&apparitions.length&&!framedGhost&&apparitions.every(child=>!child.userData.photoVisible)){
      this.ui.showToast('Penampakan sedang menghilang. Tunggu wujudnya kembali sebelum memotret.',2600);return;
    }
    const photographedAnomaly=sidePhoto??(hotelGhostFramed?{id:hotelPhotoSubject!,title:ghostPage(hotelPhotoSubject!)?.name??'Tamu Kamar 307',description:'Sosok tamu di penginapan transit.',category:'horror' as const,apply:()=>{}}:framedGhost?.userData.isMimic?{id:'mimic_companion22',title:'Penunggu Peniru Rekan',description:'Kartu 03-T dan dua ketukan pada panggilan palsu B2.',category:'horror' as const,apply:()=>{}}:framedGhost?.name==='penunggu_halte'?{id:'penunggu_halte',title:'Petugas Halte Jam Nol',description:'Penjaga yang mencari langkah dan cahaya saat lampu merah.',category:'horror' as const,apply:()=>{}}:framedGhost?GHOST_ANOMALIES.find(a=>a.id===framedGhost.name):this.state.activeAnomaly);
    this.state.cameraBattery -= 1;
    this.state.photosTaken += 1;
    this.audio.play('camera_shutter');
    navigator.vibrate?.([25, 40, 25]);

    let focusPoint: THREE.Vector3 | null = null;
    if (this.state.hasAnomaly) {
      const worldDynamic = this.world.getAnomalyFocusPoint?.();
      if (worldDynamic) {
        this.anomalyFocusPoint = worldDynamic.clone();
      } else {
        const container = this.world.props['anomalyContainer'];
        if (container && container.children.length > 0) {
          const box = new THREE.Box3().setFromObject(container);
          if (!box.isEmpty()) {
            const size = box.getSize(new THREE.Vector3());
            if (size.x < 12 && size.z < 12) {
              this.anomalyFocusPoint = box.getCenter(new THREE.Vector3());
            } else if (!this.anomalyFocusPoint) {
              const wp = new THREE.Vector3();
              container.children[0].getWorldPosition(wp);
              if (wp.lengthSq() > 0.01) this.anomalyFocusPoint = wp;
            }
          }
        }
      }
      focusPoint = this.anomalyFocusPoint ? this.anomalyFocusPoint.clone() : null;
    }

    if(framedGhost)focusPoint=framedGhost.position.clone().setY(1.5);
    const photoCheck = checkAnomalyPhotoFraming({
      camera: this.camera,
      target: focusPoint,
      colliders: this.world.colliders,
      hasAnomaly: this.state.hasAnomaly,
      maxDistance: 18,
      ndcMargin: 0.68,
    });
    const isCaptured =
      !!sidePhoto || hotelGhostFramed || !separateChapter && photoCheck.reason === 'captured' && (!apparitions.length||!!framedGhost) &&
      this.state.hasAnomaly &&
      Boolean(photographedAnomaly);

    // Real WebGL 3D screenshot capture (rendered right before flash overlay)
    let imageDataUrl = '';
    try {
      this.renderScene(this.simulationElapsed, true);
      imageDataUrl = this.canvas.toDataURL('image/jpeg', 0.65);
    } catch {
      imageDataUrl = '';
    } finally {
      this.powerWorld.restoreLighting();
    }
    const photoRunId = this.runId;
    let photoSave: Promise<AlbumWriteResult> | undefined;
    if (isPhotoImageDataUrl(imageDataUrl)) {
      const captured: CapturedPhoto = {
        floor: photoFloor,
        imageDataUrl,
        hasAnomaly: isCaptured,
        anomalyTitle:
          isCaptured && photographedAnomaly
            ? photographedAnomaly.title
            : undefined,
        timestamp: this.state.timeString,
      };
      photoSave = this.album.savePhoto(captured, { runId: photoRunId, room: photoRoom, anomalyId: isCaptured ? photographedAnomaly?.id : undefined });
      this.state.capturedPhotos.push(captured);
      if (this.state.capturedPhotos.length > 24) {
        this.state.capturedPhotos.shift();
      }
    }

    // Trigger camera shutter flash overlay
    const flashEl = document.getElementById('camera-flash-overlay');
    if (flashEl) {
      flashEl.style.transition = 'none';
      flashEl.style.opacity = '0.88';
      requestAnimationFrame(() => {
        flashEl.style.transition = 'opacity 0.42s ease-out';
        flashEl.style.opacity = '0';
      });
    }

    const showPhotoFeedback = (message: string, duration: number, bonusText = '') => {
      const detail = `(Sisa jepret: ${this.state.cameraBattery})${isCaptured ? ' Penampakan terdeteksi.' : ''}${bonusText}`;
      if (!photoSave) {
        this.ui.triggerCameraFlashOverlay(isCaptured, 'failed', `📷 Gambar foto tidak tersimpan. ${detail}`, duration);
        return;
      }
      const failed = `📷 Gambar foto tidak tersimpan di album. ${detail}`;
      const update = this.ui.triggerCameraFlashOverlay(isCaptured, 'pending', `📷 Menyimpan foto ke album… ${detail}`, duration);
      const isCurrentRun = () => this.runId === photoRunId && this.state.phase === 'playing';
      void photoSave.then(result => {
        if (!isCurrentRun()) return;
        if (result.imageStored) update('saved', message, result.warning);
        else update('failed', failed, result.ok ? undefined : result.warning);
      }, () => {
        if (isCurrentRun()) update('failed', failed);
      });
    };

    if(sidePhoto){
      const message='Foto '+sidePhoto.title+' tersimpan di Album · '+photoRoom+'.';
      showPhotoFeedback(message, 3500);this.audio.play('success');this.syncCameraModeReady();
      this.ui.updateHUD(this.state,this.config);this.requestCheckpoint();return;
    }
    if (this.hotel?.active) {
      const message = isCaptured
        ? '📸 Foto ' + photographedAnomaly!.title + ' tersimpan di album. Lokasi: ' + this.hotelWorld?.getCurrentLocation() + '.'
        : '📸 Foto lingkungan penginapan tersimpan. Sisa jepret: ' + this.state.cameraBattery + '.';
      this.audio.play(isCaptured ? 'success' : 'camera_shutter');
      showPhotoFeedback(message, 3500);
      this.requestCheckpoint();
      return;
    }

    if(isCaptured&&photographedAnomaly)this.ghostNotebook.see(photographedAnomaly.id,photoRoom);
    if (isCaptured && photographedAnomaly) {
      const anomaly = photographedAnomaly;
      if(anomaly.id==='penunggu_halte'){this.outdoor.photo=true;this.requestCheckpoint();}
      if(this.episode.enabled&&GHOST_ANOMALIES.some(a=>a.id===anomaly.id)&&!this.episode.photos.includes(anomaly.id)){
        this.episode.photos.push(anomaly.id);if(this.slots.claimReward(this.runId,`photo:${anomaly.id}`))this.addEarnings(5000);
        this.state.anomalyPhotosCaptured++;if(this.state.anomalyPhotosCaptured>=3)this.unlockAchievement('paparazzi_hrd');this.requestCheckpoint();
      }
      if(ANOMALIES.some(a=>a.id===anomaly.id))this.saveDiscoveredAnomaly(anomaly.id);

      if (!this.photoBonusClaimedOnFloor) {
        this.photoBonusClaimedOnFloor = true;
        if(!this.episode.enabled)this.state.anomalyPhotosCaptured += 1;
        if (this.state.anomalyPhotosCaptured >= 3) {
          this.unlockAchievement('paparazzi_hrd');
        }
        const photoReward = this.hasPerk('perk_kamera_pro') ? 75000 : 50000;
        let bonusText = ' — Bonus bukti ini sudah dibayar.';
        if (this.slots.claimReward(this.runId, `photo-bonus:${this.state.totalFloorsVisited}`)) {
          const before = this.state.overtimeBonusRp;
          this.addEarnings(photoReward);
          this.state.sanity = Math.min(100, this.state.sanity + 6);
          const awarded = this.state.overtimeBonusRp - before;
          bonusText = awarded > 0 ? ` — Bonus Lembur +Rp ${awarded.toLocaleString('id-ID')}!` : '';
        }
        this.audio.play('success');
        const msg = `📸 BUKTI ANOMALI TERTANGKAP! [${anomaly.category.toUpperCase()}: "${anomaly.title}"]${bonusText} ${this.episode.enabled?'Bukti tersimpan di tas. Ikuti tujuan Penunggu Jam Nol.':'Segera keluar lewat Pintu Darurat HRD!'}`;
        showPhotoFeedback(msg, 4500, bonusText);
      } else {
        this.audio.play('success');
        const msg = `📸 Foto Bukti "${anomaly.title}" sudah tersimpan di lantai ini! ${this.episode.enabled?'Bukti tersimpan. Kamera bisa diisi ulang di kantin.':'Langsung lari ke Pintu Darurat HRD!'}`;
        showPhotoFeedback(msg, 3200);
      }
    } else {
      this.audio.play('camera_fail');
      const msg = `📸 Bidikan tersimpan — belum ada kejanggalan di frame ini. Arahkan tepat & lebih dekat ke objek mencurigakan bila ada! (Sisa jepret: ${this.state.cameraBattery})`;
      showPhotoFeedback(msg, 3800);
    }

    this.syncCameraModeReady();
    this.ui.updateHUD(this.state, this.config);
  }

  /**
   * Feature #2A: Warung Lembur / Vending Machine "Kantin Kejujuran 24 Jam"
   */
  private handleUseVendingMachine(): void {
    if (this.sessionPaused || this.uiOverlayOpen || this.state.phase !== 'playing' || this.isTransitioningFloor) return;
    this.audio.play('click');

    this.shiftShopUI.open({
      floor: this.state.floor,
      cashRp: this.state.overtimeBonusRp,
      usedOnFloor: this.state.vendingUsedOnFloor,
      freeWaterUsedOnFloor: this.freeWaterUsedOnFloor,
      caffeine: this.state.caffeine,
      sanity: this.state.sanity,
      photoQuotaLeft: this.state.cameraBattery,
      stressShieldActive: this.state.stressShieldActive,
      hasAnomaly: this.state.hasAnomaly,
      onOverlayToggle: (open) => {
        this.handleOverlayToggle(open);
        this.syncCameraModeReady();
      },
      onRewardedSupply: monetization.canShowRewardedAds()
        ? async () => {
            const wasMuted = this.config.audioMuted ?? false;
            const rewarded = await monetization.requestRewardedAd('warung_lembur_supply', {
              onMuteAudio: () => this.audio.setMuted(true),
              onUnmuteAudio: () => this.audio.setMuted(wasMuted),
            });
            if (!rewarded) {
              return {
                ok: false,
                message: '📺 Iklan belum tersedia saat ini. Ambil Air Galon Kantor (Rp 0) atau coba lagi nanti.',
              };
            }
            this.state.cameraBattery += 2;
            this.state.caffeine = Math.min(100, this.state.caffeine + 35);
            this.state.sanity = Math.min(100, this.state.sanity + 15);
            this.audio.play('vending_buy');
            this.syncCameraModeReady();
            this.ui.updateHUD(this.state, this.config);
            return {
              ok: true,
              message: '📺 Paket Darurat diterima! +2 Baterai Kamera, +35% Kafein, +15% Kewarasan.',
              photoBonus: 2,
              caffeineBonus: 35,
              sanityBonus: 15,
            };
          }
        : undefined,
      onBuy: (item) => {
        if (item.id === 'air_galon') {
          if (this.freeWaterUsedOnFloor) {
            return {
              ok: false,
              message: '💧 Air Galon Kantor di lantai ini sudah kamu ambil! (Maks 1x per lantai)',
            };
          }
          this.freeWaterUsedOnFloor = true;
          this.state.dispenserUsedOnFloor = true;
          this.state.caffeine = Math.min(100, this.state.caffeine + 18);
          this.state.sanity = Math.min(100, this.state.sanity + 10);
          this.audio.play('vending_buy');
          navigator.vibrate?.(25);
          const msg = '💧 Air Galon Kantor gratis diminum! (+18% Kafein, +10% Kewarasan)';
          this.ui.showToast(msg, 3400);
          this.ui.updateHUD(this.state, this.config);
          this.requestCheckpoint();
          return { ok: true, message: msg };
        }

        if (this.state.vendingUsedOnFloor) {
          return {
            ok: false,
            message: '🏪 Jatah belanja Warung Lembur berbayar di lantai ini sudah dipakai (maks 1 item/lantai)!',
          };
        }
        if (this.state.overtimeBonusRp < item.priceRp) {
          return {
            ok: false,
            message: `💸 Bonus lembur belum cukup! Butuh Rp ${item.priceRp.toLocaleString('id-ID')} (Saldo lembur: Rp ${this.state.overtimeBonusRp.toLocaleString('id-ID')}).`,
          };
        }

        this.state.overtimeBonusRp = Math.max(0, this.state.overtimeBonusRp - item.priceRp);
        this.profile.walletRp = Math.max(0, this.profile.walletRp - item.priceRp);
        this.savePlayerProfile();
        this.syncProfileToState();
        this.state.vendingUsedOnFloor = true;
        this.audio.play('vending_buy');
        navigator.vibrate?.(30);

        let msg = '';
        switch (item.id) {
          case 'kopi_aren':
            this.state.caffeine = Math.min(100, this.state.caffeine + 40);
            this.state.sanity = Math.min(100, this.state.sanity + 15);
            this.state.speedBuffRemainingSec = Math.max(this.state.speedBuffRemainingSec, 40);
            msg = '☕ Kopi Susu Gula Aren Extra Shot! Kafein +40%, Kewarasan +15%, Speed Boost 40 detik!';
            break;
          case 'tolak_angin':
            this.state.sanity = Math.min(100, this.state.sanity + 22);
            this.state.caffeine = Math.min(100, this.state.caffeine + 20);
            this.state.stressShieldActive = true;
            msg = '🌿 Tolak Angin Sachet! Kewarasan +22%, Kafein +20%, Stress Shield AKTIF (-50% penalti berikutnya)!';
            break;
          case 'baterai_kamera':
            this.state.cameraBattery += 2;
            this.state.sanity = Math.min(100, this.state.sanity + 10);
            this.syncCameraModeReady();
            msg = `🔋 Baterai Kamera Cadangan terpasang! +2 jepret di lantai ini (Sisa: ${this.state.cameraBattery}), Kewarasan +10%!`;
            break;
          case 'gorengan_dika': {
            this.state.caffeine = Math.min(100, this.state.caffeine + 15);
            const wingHint = this.uvCluePlan?.wing ?? 'office';
            msg = buildMasDikaRumor({
              floor: this.state.floor,
              seed: this.floorSeed(),
              hasAnomaly: this.state.hasAnomaly,
              wingHint,
            });
            break;
          }
        }

        this.ui.showToast(msg, item.id === 'gorengan_dika' ? 5600 : 3800);
        this.ui.updateHUD(this.state, this.config);
        this.requestCheckpoint();
        return { ok: true, message: msg };
      },
    });
  }

  /**
   * Feature #2B: Mesin Absen Fingerprint LED
   */
  private handleScanFingerprint(): void {
    if (this.state.phase !== 'playing') return;
    if (this.state.fingerprintScannedOnFloor) {
      this.ui.showToast(
        '🟢 Sidik jari kamu sudah tercatat di mesin absen lantai ini!',
        2200
      );
      return;
    }

    this.state.fingerprintScannedOnFloor = true;
    this.addEarnings(25000);
    this.audio.play('success');
    navigator.vibrate?.(20);
    this.ui.showToast(
      '👆 "TERIMA KASIH!" — Absen Lembur Berhasil! Uang Makan & Lembur +Rp 25.000 masuk ke Rekening & Slip Gaji!',
      3400
    );
    this.ui.updateHUD(this.state, this.config);
  }

  private maybeTriggerFloorWhatsApp(): void {
    const messages = [
      {
        sender: this.config.bossName,
        text: `${this.config.playerName}, font di slide 14 kurang "pop" nih. Tolong ganti sebelum subuh ya, jangan lupa senyum 😊`,
      },
      {
        sender: 'Siska (HRD People & Culture)',
        text: 'Info HRD: Uang absen & foto bukti anomali langsung cair ke Dompet Koperasi Karyawan untuk beli Upgrade Perk!',
      },
      {
        sender: 'Mas Dika (Senior IT)',
        text: 'Bro, kalau kesepian nyalain Radio FM kantor pencet [R] aja, atau mampir ke mejaku di pojok buat bagi bakwan!',
      },
      {
        sender: 'Pak Satpam Lobi',
        text: `Mas/Mba ${this.config.playerName} masih di Lantai ${this.state.floor}? Hati-hati kalau jendela kaca SCBD atau lukisan Pak Direktur bertingkah aneh...`,
      },
      {
        sender: this.config.bossName,
        text: 'Tolong cek ruangan baik-baik ya. Kalau aman baru turun pakai Lift. Kalau ada yang aneh, balik lewat Pintu Darurat!',
      },
    ];

    if (Math.random() < 0.42) {
      const pick = messages[Math.floor(Math.random() * messages.length)];
      this.audio.play('wa_notif');
      this.ui.showWhatsApp(pick.sender, pick.text);
    }
  }

  private handleOpenLaptop(): void {
    if (this.state.phase !== 'playing') return;
    if (this.state.taskCompleted) {
      this.ui.showToast(
        '✅ Revisi lantai ini sudah beres! Sekarang periksa ruangan: masuk Lift Turun (jika Aman) atau Pintu Darurat (jika Ada Anomali).',
        3200
      );
      return;
    }

    this.audio.play('keyboard');
    this.state.phase = 'minigame';
    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.syncCameraModeReady();
    this.ui.openLaptopMinigame(this.config, this.state.floor, this.floorSeed() ^ (this.state.floor * 131));
  }

  private handleCompleteMinigame(success: boolean): void {
    this.ui.closeLaptopMinigame();
    this.state.phase = 'playing';
    this.controls.enabled = this.canEnableControls();
    if (this.controls.enabled) this.controls.requestPointerLock();

    if (success) {
      this.audio.play('success');
      this.state.taskCompleted = true;
      this.world.setPlayerLaptopDone?.(true);
      this.state.revisionsCompleted += 1;
      this.addEarnings(15000);
      this.state.caffeine = Math.min(100, this.state.caffeine + 4);
      if (this.state.gameMode !== 'endless' && this.state.floor === 2) {
        this.ui.showToast(
          '📝 Berkas Lantai 2 ditandatangani (+Rp 15.000)! Pastikan ruangan bersih sebelum turun ke Lobi Lantai 1!',
          4000
        );
      } else {
        this.ui.showToast(
          '💻 Revisi Terkirim (+Rp 15.000)! Sekarang amati ruangan: Ambil Lift Turun (Aman) atau Pintu Darurat HRD (Ada Anomali)!',
          3600
        );
      }
    } else {
      this.audio.play('fail');
      this.penaltiesInRun += 1;
      const penalty = this.scaleSanityPenalty(this.state.stressShieldActive ? 6 : 12);
      this.state.sanity = Math.max(0, this.state.sanity - penalty);
      this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);
      if (this.penaltiesInRun >= 3) {
        this.unlockAchievement('korban_lembur');
      }
      this.ui.showToast(
        `⚠️ Salah klik di laptop! Dimarahin ${this.config.bossName}, Kewarasan -${penalty}%!`,
        3200
      );
      if (this.state.sanity <= 0) {
        this.triggerGameOver('Kewarasan habis akibat kebanyakan revisi jam 2 pagi!');
        return;
      }
    }

    this.ui.updateHUD(this.state, this.config);
  }

  private handleDrinkCoffee(): void {
    if (this.state.phase !== 'playing') return;
    if (this.state.coffeeDrunkOnFloor) {
      this.ui.showToast(
        '☕ Gelas Es Kopi Susu Gula Aren di lantai ini sudah habis kamu sedot!',
        2500
      );
      return;
    }

    this.state.coffeeDrunkOnFloor = true;
    this.state.coffeesConsumed += 1;
    const hasTumbler = this.hasPerk('perk_tumbler');
    const caffeineGain = hasTumbler ? 45 : 35;
    this.state.caffeine = Math.min(100, this.state.caffeine + caffeineGain);
    this.state.sanity = Math.min(100, this.state.sanity + (hasTumbler ? 20 : 15));
    this.audio.play('coffee_slurp');
    this.ui.showToast(
      hasTumbler
        ? `🧋 Tumbler SCBD Beraksi! Es Kopi Susu Gula Aren (+${caffeineGain}% Kafein, +20% Kewarasan)`
        : `🧋 Segar! Es Kopi Susu Gula Aren (+${caffeineGain}% Kafein, +15% Kewarasan Mental)`,
      3000
    );
    this.ui.updateHUD(this.state, this.config);
  }

  private handleFloorDecision(choice: 'lift_safe' | 'emergency_anomaly'): void {
    if(this.episode.enabled){const m=this.currentStoryMissions();this.ui.showToast(`Misi ${m.step}/${m.total} · ${m.title}. ${m.detail}`,4500);return;}
    if (
      this.state.phase !== 'playing' ||
      this.isTransitioningFloor ||
      this.state.isTransitioning
    ) {
      return;
    }

    if (choice === 'lift_safe' && !this.state.taskCompleted) {
      this.audio.play('fail');
      this.ui.showToast(
        `🔒 Kerjakan dulu "Revisi Terakhir" di Laptop Meja Kerja sebelum naik Lift Turun! (Kecuali kalau ada Anomali, langsung lari ke Pintu Darurat HRD!)`,
        3800
      );
      return;
    }

    const abandonedCrisis = endCrisisFloor(this.state.crisis);
    if (abandonedCrisis) {
      this.applyCrisisEffect(abandonedCrisis);
      if (this.state.phase !== 'playing') return;
    }

    this.clearBlackout(false);
    this.sidakDelayTimer = -1;
    if (this.state.sidakActive) {
      this.state.sidakActive = false;
      this.state.sidakWarningSec = 0;
      this.updateSidakVisuals(false);
    }
    if (this.state.phoneRinging) {
      this.state.phoneRinging = false;
      this.world.setPhoneRinging?.(false);
    }
    this.isTransitioningFloor = true;
    this.state.isTransitioning = true;
    this.controls.enabled = false;
    this.shakeBasePos.copy(this.camera.position);
    this.elevatorShakeRemaining = 1.1;

    // 3D Elevator Door Close + Rumble Sequence (1.1s)
    this.clearFloorTransitionTimeouts();
    this.syncSessionClocksPaused();
    this.world.animateElevatorDoors?.(false);
    this.audio.play('door_slide');
    this.elevatorRumbleTimeout = this.sessionClock.setTimeout(() => {
      this.elevatorRumbleTimeout = null;
      if (this.state.phase === 'playing') {
        this.audio.play('elevator_rumble');
      }
    }, 120);

    const uiTransition = this.ui as unknown as {
      showFloorTransition?: (
        fromFloor: number,
        toFloor: number,
        penaltyReason?: string
      ) => void;
    };

    const fromFloor = this.state.floor;
    const hadAnomaly = this.state.hasAnomaly;
    const activeAnomaly = this.state.activeAnomaly;
    const isCorrect =
      (choice === 'lift_safe' && !hadAnomaly) ||
      (choice === 'emergency_anomaly' && hadAnomaly);

    this.state.history.push({
      floor: fromFloor,
      hadAnomaly,
      anomalyId: activeAnomaly?.id,
      anomalyTitle: activeAnomaly?.title,
      playerChoice: choice,
      correct: isCorrect,
      photoTaken: this.photoBonusClaimedOnFloor,
    });

    if (isCorrect) {
      this.state.lastPenaltyReason = undefined;
      this.state.correctDecisions += 1;
      this.state.correctStreak += 1;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.correctStreak);
      this.profile.totalFloorsCleared += 1;
      this.savePlayerProfile();
      this.syncProfileToState();

      const hitComboMilestone =
        this.state.correctStreak > 0 && this.state.correctStreak % 3 === 0;
      if (hitComboMilestone) {
        this.addEarnings(25000);
        this.audio.play('combo_up');
      }

      if (hadAnomaly && activeAnomaly) {
        this.saveDiscoveredAnomaly(activeAnomaly.id);
        this.audio.play('success');
        this.ui.showToast(
          hitComboMilestone
            ? `🔥 COMBO x${this.state.correctStreak} (+Rp 25.000)! Anomali "${activeAnomaly.title}" dilaporkan ke HRD!`
            : `✅ LAPORAN VALID! Anomali "${activeAnomaly.title}" berhasil dilaporkan ke HRD!`,
          3600
        );
      } else {
        this.audio.play('elevator_ding');
        const baseMsg =
          this.state.gameMode === 'endless'
            ? `🛗 Lantai ${fromFloor} Aman! Lanjut Lembur Abadi ke Lantai ${fromFloor + 1}...`
            : `🛗 Lantai ${fromFloor} Aman! Turun menuju Lantai ${fromFloor - 1}...`;
        this.ui.showToast(
          hitComboMilestone
            ? `🔥 COMBO x${this.state.correctStreak} (+Rp 25.000)! ${baseMsg}`
            : baseMsg,
          3000
        );
      }

      const nextFloor =
        this.state.gameMode === 'endless' ? fromFloor + 1 : fromFloor - 1;

      uiTransition.showFloorTransition?.(fromFloor, Math.max(1, nextFloor));
      this.ui.updateHUD(this.state, this.config);

      const isHeadingToLobbyBoss =
        this.state.gameMode !== 'endless' && nextFloor <= 1;

      this.floorTransitionTimeout = this.sessionClock.setTimeout(() => {
        this.floorTransitionTimeout = null;
        this.elevatorShakeRemaining = 0;
        this.isTransitioningFloor = false;
        this.state.isTransitioning = false;
        this.syncSessionClocksPaused();
        if (isHeadingToLobbyBoss) {
          if (IS_DEMO) this.triggerVictory('Demo selesai.', true);
          else this.triggerFinalBossAudit();
        } else {
          this.setupFloor(nextFloor, false);
          this.world.animateElevatorDoors?.(true);
          this.audio.play('door_slide');
          this.audio.play('elevator_ding');
          this.controls.enabled = this.canEnableControls();
        }
        if (this.pendingPauseReason && !this.isTransitioningFloor) {
          this.pauseSession(this.pendingPauseReason);
        }
      }, isHeadingToLobbyBoss ? 1480 : 1100);
    } else {
      // Wrong choice resets Combo Streak
      this.state.correctStreak = 0;

      // Wrong choice! Check Perk #3: Kalung Lanyard Keramat Orang Dalam (1x Auto-Revive!)
      if (this.state.jimatReviveAvailable) {
        this.state.jimatReviveAvailable = false;
        this.state.lastPenaltyReason = undefined;
        this.state.wrongDecisions += 1;
        if (hadAnomaly && activeAnomaly) {
          this.saveDiscoveredAnomaly(activeAnomaly.id);
          this.state.missedAnomalies.push(activeAnomaly);
        } else {
          this.state.falseAlarms += 1;
        }
        this.audio.play('success');
        const reasonDetail =
          hadAnomaly && activeAnomaly
            ? `Kamu melewatkan anomali "${activeAnomaly.title}", tapi`
            : 'Ruangan tadi sebenarnya normal, namun';
        this.ui.showWhatsApp(
          'Siska (HRD — Jalur Orang Dalam)',
          `🧿 LANYARD KERAMAT AKTIF! ${reasonDetail} karena kamu pakai Kalung Orang Dalam, kesalahan ini DIMAAFKAN tanpa reset ke Lantai atas!`
        );
        this.ui.showToast(
          `🧿 Lanyard Keramat Orang Dalam melindungimu! Tetap bertahan di Lantai ${fromFloor}!`,
          4200
        );

        uiTransition.showFloorTransition?.(fromFloor, fromFloor);
        this.ui.updateHUD(this.state, this.config);

        this.floorTransitionTimeout = this.sessionClock.setTimeout(() => {
          this.floorTransitionTimeout = null;
          this.elevatorShakeRemaining = 0;
          this.isTransitioningFloor = false;
          this.state.isTransitioning = false;
          this.syncSessionClocksPaused();
          this.setupFloor(fromFloor, false);
          this.world.animateElevatorDoors?.(true);
          this.audio.play('door_slide');
          this.controls.enabled = this.canEnableControls();
          if (this.pendingPauseReason && !this.isTransitioningFloor) {
            this.pauseSession(this.pendingPauseReason);
          }
        }, 1100);
        return;
      }

      // Penalty -> Reset back to top floor (or lose sanity)
      this.state.wrongDecisions += 1;
      this.penaltiesInRun += 1;
      const basePenalty = 28;
      const actualPenalty = this.scaleSanityPenalty(
        this.state.stressShieldActive ? Math.round(basePenalty * 0.5) : basePenalty
      );
      const shieldUsed = this.state.stressShieldActive;
      this.state.stressShieldActive = false;
      this.state.sanity = Math.max(0, this.state.sanity - actualPenalty);
      this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);

      if (this.penaltiesInRun >= 3 || this.state.wrongDecisions >= 3) {
        this.unlockAchievement('korban_lembur');
      }

      const resetFloor =
        this.state.gameMode === 'endless'
          ? Math.max(1, fromFloor - 1)
          : this.getStartFloorForMode(this.state.gameMode);

      let penaltyReason = '';
      if (hadAnomaly && activeAnomaly) {
        this.saveDiscoveredAnomaly(activeAnomaly.id);
        this.state.missedAnomalies.push(activeAnomaly);
        this.audio.play('jumpscare');
        penaltyReason = `Anomali terlewat: "${activeAnomaly.title}" (${activeAnomaly.description})`;
      } else {
        this.state.falseAlarms += 1;
        this.audio.play('fail');
        penaltyReason =
          'Ruangan tadi padahal 100% AMAN! Kamu kebanyakan minum es kopi susu!';
      }

      this.state.lastPenaltyReason = penaltyReason;
      this.ui.showToast(
        `⚠️ ${penaltyReason}${
          shieldUsed ? ' (🛡️ Tolak Angin menahan 50% stres!)' : ''
        } → Kembali ke Lantai ${resetFloor}!`,
        4800
      );

      if (typeof uiTransition.showFloorTransition === 'function') {
        uiTransition.showFloorTransition(fromFloor, resetFloor, penaltyReason);
      } else {
        this.ui.triggerJumpscareOverlay(
          `${penaltyReason}\nKembali ke Lantai ${resetFloor}!`
        );
      }
      this.ui.updateHUD(this.state, this.config);

      this.floorTransitionTimeout = this.sessionClock.setTimeout(() => {
        this.floorTransitionTimeout = null;
        this.elevatorShakeRemaining = 0;
        this.isTransitioningFloor = false;
        this.state.isTransitioning = false;
        this.syncSessionClocksPaused();
        if (this.state.sanity <= 0) {
          this.triggerGameOver(
            'Kewarasan Mental 0%! Kamu tumbang dan diangkat jadi karyawan gaib tetap di gedung ini.'
          );
        } else {
          this.setupFloor(resetFloor, false);
          this.world.animateElevatorDoors?.(true);
          this.audio.play('door_slide');
          this.controls.enabled = this.canEnableControls();
        }
        if (this.pendingPauseReason && !this.isTransitioningFloor) {
          this.pauseSession(this.pendingPauseReason);
        }
      }, 1100);
    }
  }

  /**
   * v5.0: Klimaks Interaktif Lantai 1 — Sidang Exit Interview Mendadak Pak Bos!
   */
  private triggerFinalBossAudit(): void {
    this.fieldUI.close();this.fieldWorld.setActive(false);
    this.storyUI?.close();
    this.journalUI?.close();
    this.horrorWorld?.reset();
    this.roomActivitiesUI?.close();
    this.spatial?.stopAll();
    this.powerUI.close();
    this.powerWorld.reset();
    this.securityUI.close();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI.close();
    abandonNightwatch(this.nightwatch);
    this.nightwatchWorld.reset();
    this.nightwatchWorld.update(0, this.simulationElapsed, this.nightwatch);
    document.getElementById('lt-floor-transition')?.remove();
    this.shiftShopUI?.close();
    this.cleanupCurrentAnomaly();
    this.resetUvForensicsWorld(true);
    this.world.resetOfficeWorld();
    this.state.floor = 1;
    this.state.timeString = '05:55';
    this.world.updateFloorDisplay(1, '05:55');
    this.world.animateElevatorDoors?.(true);
    this.controls.resetPose(this.world.spawnPoint, this.world.spawnRotationY);
    this.state.playerPos = this.controls.getPlayerPos();

    this.isFinalBossActive = true;
    this.world.setFinalBossMode?.(true);
    this.world.setEmergencyGlow?.(true);
    this.audio.setAmbientTension(true);
    this.audio.play('boss_alarm');

    this.state.phase = 'minigame';
    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.requestCheckpoint();
    if (this.pendingPauseReason) this.pauseSession(this.pendingPauseReason);
    this.updateSanityVignette();
    this.ui.updateHUD(this.state, this.config);

    const uiBoss = this.ui as unknown as {
      openFinalBossModal?: (
        config: CustomConfig,
        onComplete: (passedCount: number, totalQuestions: number) => void,
        options?: {
          seed?: number | string;
          onStageProgress?: (passedCount: number, roundIndex: number, totalRounds: number) => void;
        }
      ) => void;
    };

    if (typeof uiBoss.openFinalBossModal === 'function') {
      uiBoss.openFinalBossModal(
        this.config,
        (passedCount, totalQuestions) => {
          if (!this.isFinalBossActive) return;
          this.isFinalBossActive = false;
          this.bossPassedCount = passedCount;
          this.world.setFinalBossMode?.(false);
          this.world.setEmergencyGlow?.(false);
          this.state.finalBossCompleted = true;

          const winThreshold = totalQuestions >= 4 ? 3 : 2;
          if (passedCount >= winThreshold) {
            this.addEarnings(100000);
            this.unlockAchievement('boss_slayer');
            this.audio.play('success');
            this.ui.showToast(
              `👔 LOLOS SIDANG EXIT INTERVIEW (${passedCount}/${totalQuestions})! Bonus Pesangon +Rp 100.000 cair — LULUS KE LOBI MERDEKA!`,
              4600
            );
            this.triggerVictory(
              `LULUS KE LOBI MERDEKA! Kamu lolos Sidang Exit Interview ${this.config.bossName} (${passedCount}/${totalQuestions}) dan membawa pulang Bonus Pesangon +Rp 100.000!`
            );
          } else {
            const salaryCut = Math.min(this.state.overtimeBonusRp, 50000);
            this.state.overtimeBonusRp = Math.max(0, this.state.overtimeBonusRp - salaryCut);
            this.profile.walletRp = Math.max(0, this.profile.walletRp - salaryCut);
            this.savePlayerProfile();
            this.syncProfileToState();
            this.audio.play('fail');
            this.ui.showToast(
              `😵 Kena jebakan lembur di Sidang Exit Interview (${passedCount}/${totalQuestions})! Potongan gaji Rp ${salaryCut.toLocaleString('id-ID')}.`,
              4600
            );
            this.triggerVictory(
              `Pulang Membawa Trauma HRD — Terjebak di Sidang Exit Interview ${this.config.bossName} (${passedCount}/${totalQuestions}), kena potongan gaji akhir Rp ${salaryCut.toLocaleString('id-ID')}, tapi tetap selamat keluar dari kantor!`
            );
          }
        },
        {
          seed: this.floorSeed() ^ 0xbeef,
          onStageProgress: (passedCount, roundIndex) => {
            (
              this.world as unknown as {
                setBossConfrontationStage?: (
                  passedRounds: number,
                  roundIndex: number,
                  glitchPulse?: number
                ) => void;
              }
            ).setBossConfrontationStage?.(passedCount, roundIndex, 1);
            this.audio.play('boss_glitch');
          },
        }
      );
    } else {
      // Defensive fallback if UI modal is unavailable
      this.isFinalBossActive = false;
      this.bossPassedCount = 3;
      this.world.setFinalBossMode?.(false);
      this.world.setEmergencyGlow?.(false);
      this.state.finalBossCompleted = true;
      this.triggerVictory();
    }
  }

  private recordDailyScoreIfNeeded(won: boolean): void {
    if (this.state.gameMode !== 'daily' || this.state.challengeSeed !== getDailyChallengeSeed()) return;
    const today = getTodayWibDateStr();
    const timeSec = Math.max(1, Math.round(this.runElapsedSec));
    const bonusRp = this.state.overtimeBonusRp;
    const prev = this.profile.dailyBestScore;

    let shouldReplace = false;
    if (!prev || prev.date !== today) {
      shouldReplace = true;
    } else if (won && !prev.won) {
      shouldReplace = true;
    } else if (won && prev.won) {
      if (timeSec < prev.timeSec || (timeSec === prev.timeSec && bonusRp > prev.bonusRp)) {
        shouldReplace = true;
      }
    } else if (!won && !prev.won && bonusRp > prev.bonusRp) {
      shouldReplace = true;
    }

    if (shouldReplace) {
      this.profile.dailyBestScore = {
        date: today,
        won,
        timeSec,
        bonusRp,
      };
      this.savePlayerProfile();
      this.syncProfileToState();
    }
    const streakRes = recordDailyStreakParticipation();
    if (streakRes.increased && streakRes.streakBonusRp > 0) {
      this.profile.walletRp += streakRes.streakBonusRp;
      this.savePlayerProfile();
      this.ui.showToast(`🔥 Streak Shift Harian ${streakRes.meta.dailyStreak} hari! Bonus +Rp ${streakRes.streakBonusRp.toLocaleString('id-ID')}.`, 4200);
    }
    void submitDailyLeaderboard({
      name: this.config.playerName || 'Karyawan',
      company: this.config.companyName || '',
      timeSec,
      bonusRp,
      won,
    });
  }

  private computeSlipTotalPayRp(victory: boolean): number {
    const basePay = victory ? 450000 : 125000;
    const revBonus = this.state.revisionsCompleted * 35000;
    const anomalyBonus = this.state.correctDecisions * 50000;
    const extraOvertimeBonus = this.state.overtimeBonusRp || 0;
    const coffeeAllowance = this.state.coffeesConsumed * 22000;
    const wrongPenalty = this.state.wrongDecisions * 95000;
    const adminDeduction = 13000;
    return Math.max(
      -250000,
      basePay +
        revBonus +
        anomalyBonus +
        extraOvertimeBonus +
        coffeeAllowance -
        wrongPenalty -
        adminDeduction
    );
  }

  private resolveEndingType(victory: boolean): EndingType {
    if (!victory) return 'tumbal_proyek';
    if(this.episode.enabled&&this.episode.finished)return episodeEnding(this.episode);
    const epilogue = getStoryEpilogue(this.story, this.storyContext());
    if (epilogue.id === 'team') return 'pulang_bersama';
    if (epilogue.id === 'testimony') return 'whistleblower';
    if (hasTeamEnding(this.state.investigation, getCrisisSupport(this.state.team))) return 'pulang_bersama';
    if (this.state.investigation.completed && this.state.investigation.decision === 'expose') return 'whistleblower';
    if (this.state.anomalyPhotosCaptured >= 4) return 'whistleblower';
    if (this.state.sanity >= 75 && this.bossPassedCount >= 2) return 'resign_elegan';
    return 'budak_abadi';
  }

  private recordRunAndEnding(victory: boolean, ending: EndingType, recordScore = true): void {
    if (!this.profile.unlockedEndings.includes(ending)) {
      this.profile.unlockedEndings.push(ending);
    }
    if (!recordScore) { this.savePlayerProfile(); this.syncProfileToState(); return; }
    const record: RunRecord = {
      date: getTodayWibDateStr(),
      companyName: this.config.companyName,
      mode: this.state.gameMode,
      durationSec: Math.max(1, Math.round(this.runElapsedSec)),
      totalPayRp: this.computeSlipTotalPayRp(victory),
      ending,
      floorsCleared: this.state.correctDecisions,
    };

    const combined = [...this.profile.topRuns, record];
    combined.sort((a, b) => {
      const aWon = a.ending !== 'tumbal_proyek' ? 1 : 0;
      const bWon = b.ending !== 'tumbal_proyek' ? 1 : 0;
      if (aWon !== bWon) return bWon - aWon;
      if (a.totalPayRp !== b.totalPayRp) return b.totalPayRp - a.totalPayRp;
      if (a.floorsCleared !== b.floorsCleared) return b.floorsCleared - a.floorsCleared;
      return a.durationSec - b.durationSec;
    });
    this.profile.topRuns = combined.slice(0, 5);
    this.savePlayerProfile();
    this.syncProfileToState();
  }

  private updateSanityVignette(): void {
    const container = document.getElementById('game-container');
    if (!container) return;
    const isPlaying = this.state.phase === 'playing';
    container.classList.toggle('is-low-sanity', isPlaying && this.state.sanity < 35);
    container.classList.toggle('is-critical-sanity', isPlaying && this.state.sanity < 18);
  }

  private beginFinale(reason = '', saved?: unknown): void {
    if (this.journey.officeCleared && !saved) { void this.travelOnward(this.terminal?.finished ? 'platform' : 'bus'); return; }
    this.finale ??= buildFinale(this.camera, id => this.handleFinaleAction(id));
    this.routingUI.close();
    this.episodeUI.close();
    this.fieldUI.close();this.fieldWorld.setActive(false);
    this.shiftShopUI?.close();
    this.storyUI.close(); this.journalUI.close(); this.crewUI.close(); this.crisisUI.close();
    this.investigationUI.close(); this.roomsUI.close(); this.roomActivitiesUI.close();
    this.nightwatchUI.close(); this.securityUI.close(); this.powerUI.close();
    this.spatial.stopAll(); this.audio.stopRadio(); this.horrorWorld.reset();
    this.horrorFearPulse = 0;
    this.cleanupCurrentAnomaly();this.state.activeAnomaly=null;this.state.hasAnomaly=false; this.clearBlackout(false);
    this.resetUvForensicsWorld(true);
    this.state.phase = 'finale'; this.state.floor = 1; this.state.timeString = '06:00';
    this.state.phoneRinging = false; this.state.sidakActive = false;
    this.world.setPhoneRinging?.(false); this.updateSidakVisuals(false);
    const context = this.storyContext();
    this.finale.begin({ rescuedIds: this.episode.enabled ? (['mira','anton','tia'] as const).filter(id=>this.episode.crew[id]==='safe') : context.rescuedCrewIds, evidence: this.resolveEndingType(true) === 'whistleblower', reason }, saved);
    if (!saved) this.audio.play('dawn_chime');
    this.controls.clearInput();
    this.controls.setWorldData(this.finale.colliders, this.finale.interactables, this.finale.bounds);
    if (!saved) this.controls.resetPose(new THREE.Vector3(0,1.65,6.6),0);
    this.controls.enabled = this.canEnableControls();
    this.syncCameraModeReady();
    this.syncVisualMood(this.simulationElapsed);
    this.ui.showHUD(this.state, this.config); document.body.classList.add('is-finale');
    this.syncFinaleObjective(); this.updateSanityVignette(); this.requestCheckpoint();
  }
  private syncFinaleObjective(): void {
    let element = document.getElementById('lt-finale-objective');
    if (!element) { element = document.createElement('aside'); element.id='lt-finale-objective'; element.setAttribute('role','status'); (document.getElementById('ui-root')||document.body).appendChild(element); }
    const mission = this.episode.enabled ? this.currentStoryMissions() : undefined;
    const text = mission ? `Misi ${mission.step}/${mission.total} · ${mission.detail}` : this.finale.objective();
    if (element.textContent !== text) element.textContent = text;
  }
  private closeFinale(): void {
    this.finale?.close(); document.body.classList.remove('is-finale'); document.getElementById('lt-finale-objective')?.remove();
    if(this.world) this.controls.setWorldData(this.world.colliders,this.world.interactables,this.world.roomBounds);
  }
  private handleFinaleAction(id:'greet'|'handover'|'exit'): void {
    if(this.state.phase!=='finale')return;
    const result=this.finale.action(id);
    if(result.message)this.ui.showToast(result.message,3200);
    if(result.ok)this.audio.play('success');
    if(result.finished){const reason=this.finale.capture()?.reason;this.closeFinale();this.triggerVictory(reason,true);}
    else this.syncFinaleObjective();
  }
  private triggerVictory(customReason?: string, finaleCompleted = false): void {
    if(this.replayRun&&finaleCompleted){this.finishReplay();return;}
    if (!finaleCompleted) { this.beginFinale(customReason); return; }
    this.clearFloorTransitionTimeouts();
    this.isTransitioningFloor = false;
    this.state.isTransitioning = false;
    this.elevatorShakeRemaining = 0;
    this.sessionPaused = false;
    this.uiOverlayOpen = false;
    this.pendingPauseReason = null;
    this.syncSessionClocksPaused();
    this.fieldUI.close();this.fieldWorld.setActive(false);
    this.storyUI?.close();
    this.journalUI?.close();
    this.horrorWorld?.reset();
    this.roomActivitiesUI?.close();
    this.spatial?.stopAll();
    const carryJourney = this.episode.enabled && !IS_DEMO;
    if (!carryJourney) this.clearRunCheckpoint();
    this.powerUI.close();
    this.powerWorld.reset();
    this.securityUI.close();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI.close();
    abandonNightwatch(this.nightwatch);
    this.crewUI.close();
    this.shiftShopUI?.close();
    this.crisisUI.close();
    this.investigationUI.close();
    this.roomsUI.close();
    clearCrisis(this.state.crisis);
    this.world.setCrisisState?.(this.state.crisis);
    this.isFinalBossActive = false;
    this.sidakDelayTimer = -1;
    this.state.sidakActive = false;
    this.state.sidakWarningSec = 0;
    this.state.phoneRinging = false;
    this.updateSidakVisuals(false);
    this.world.setPhoneRinging?.(false);
    this.world.setUvMode?.(false);
    document.getElementById('game-container')?.classList.remove('is-uv-mode', 'is-sidak-alert');

    this.cleanupCurrentAnomaly();
    this.resetUvForensicsWorld(true);
    this.horrorFearPulse = 0;
    this.world.setFinalBossMode?.(false);
    this.world.setEmergencyGlow?.(false);
    this.state.floor = 1;
    this.state.timeString = '06:00';
    this.state.phase = 'victory';
    this.syncCameraModeReady();
    this.syncVisualMood(this.simulationElapsed);
    this.state.runDurationSec = Math.round(this.runElapsedSec);
    if (customReason) {
      this.state.gameOverReason = customReason;
    }
    this.updateSanityVignette();

    if (IS_DEMO) { this.finishDemo('completed'); return; }

    const winBonus =
      this.state.gameMode === 'sprint'
        ? 35000
        : this.state.gameMode === 'daily'
        ? 50000
        : 60000;
    const firstCompletion = this.slots.claimReward(this.runId,'completion');
    if(firstCompletion){this.profile.totalWins+=1;this.addEarnings(winBonus);}
    this.recordDailyScoreIfNeeded(true);
    monetization.gameplayStop();
    monetization.happytime();
    this.evaluateBadges(true);

    const ending = this.resolveEndingType(true);
    if(this.episode.enabled)this.replayStore.recordEnding(ending);
    this.state.endingType = ending;
    this.recordRunAndEnding(true, ending, firstCompletion);

    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.audio.stopRadio();
    this.audio.play('elevator_ding');
    this.audio.play('success');
    const onward = this.terminal?.finished ? 'platform' : this.bus?.finished ? 'terminal' : 'bus';
    if (carryJourney) {
      this.journey.officeCleared = true;
      this.journey.pending = onward;
      this.saveRunCheckpoint();
    }
    this.ui.showEndScreen(true, this.state, this.config, ANOMALIES, this.episode.enabled ? this.currentStoryMissions() : undefined,
      carryJourney ? {label: onward === 'bus' ? 'Naik Bus Terakhir' : 'Kembali ke peron', go: () => void this.travelOnward(onward)} : undefined);
    this.showStoryEpilogue();
    if(this.episode.enabled&&this.episode.choice&&recordRadioEnding(this.slots.activeId,this.runId,this.episode.choice,episodeEpilogue(this.episode)))
      this.mountRadioArchive(document.querySelector('.lt-end-reason')?.parentElement??null);
  }

  private finishDemo(outcome: DemoOutcome): void {
    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.audio.stopRadio();
    this.audio.setAmbientTension(false);
    if (outcome === 'completed') this.audio.play('elevator_ding');
    this.ui.showDemoEndScreen(this.state, outcome);
  }

  private triggerGameOver(reason: string, demoOutcome: DemoOutcome = 'failed'): void {
    this.clearFloorTransitionTimeouts();
    this.isTransitioningFloor = false;
    this.state.isTransitioning = false;
    this.elevatorShakeRemaining = 0;
    this.sessionPaused = false;
    this.uiOverlayOpen = false;
    this.pendingPauseReason = null;
    this.syncSessionClocksPaused();
    this.closeFinale();
    this.fieldUI.close();this.fieldWorld.setActive(false);
    this.storyUI?.close();
    this.journalUI?.close();
    this.horrorWorld?.reset();
    this.roomActivitiesUI?.close();
    this.spatial?.stopAll();
    this.clearRunCheckpoint();
    this.powerUI.close();
    this.powerWorld.reset();
    this.securityUI.close();
    this.securityWorld.reset();
    this.leaveNightwatchHiding(false);
    this.nightwatchUI.close();
    abandonNightwatch(this.nightwatch);
    this.crewUI.close();
    this.shiftShopUI?.close();
    this.crisisUI.close();
    this.investigationUI.close();
    this.roomsUI.close();
    clearCrisis(this.state.crisis);
    this.world.setCrisisState?.(this.state.crisis);
    this.isFinalBossActive = false;
    this.sidakDelayTimer = -1;
    this.state.sidakActive = false;
    this.state.sidakWarningSec = 0;
    this.state.phoneRinging = false;
    this.updateSidakVisuals(false);
    this.world.setPhoneRinging?.(false);
    this.world.setUvMode?.(false);
    document.getElementById('game-container')?.classList.remove('is-uv-mode', 'is-sidak-alert');

    this.cleanupCurrentAnomaly();
    this.resetUvForensicsWorld(true);
    this.horrorFearPulse = 0;
    this.world.setFinalBossMode?.(false);
    this.world.setEmergencyGlow?.(false);
    this.state.phase = 'gameover';
    this.syncCameraModeReady();
    this.syncVisualMood(this.simulationElapsed);
    this.state.gameOverReason = reason;
    this.state.runDurationSec = Math.round(this.runElapsedSec);
    this.updateSanityVignette();

    if (IS_DEMO) { this.finishDemo(demoOutcome); return; }

    this.recordDailyScoreIfNeeded(false);
    monetization.gameplayStop();
    const wasMuted = this.config.audioMuted ?? false;
    void monetization.requestCommercialBreak('shift_gameover', {
      onMuteAudio: () => this.audio.setMuted(true),
      onUnmuteAudio: () => this.audio.setMuted(wasMuted),
    });
    this.evaluateBadges(false);

    const ending = this.resolveEndingType(false);
    this.state.endingType = ending;
    this.recordRunAndEnding(false, ending);

    this.controls.enabled = false;
    this.controls.unlockPointer();
    this.audio.stopRadio();
    this.audio.play('jumpscare');
    this.ui.showEndScreen(false, this.state, this.config, ANOMALIES);
    this.showStoryEpilogue(false);
  }

  private onWindowResize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeAdaptiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.adaptive.setDevicePixelRatio(window.devicePixelRatio || 1));
    this.visuals.resize();
  }

  private updateEmfDetector(dt: number, elapsed: number): void {
    let target = this.anomalyFocusPoint;
    if (this.state.hasAnomaly) {
      const worldDynamic = this.world.getAnomalyFocusPoint?.();
      if (worldDynamic) {
        target = worldDynamic;
      } else {
        const container = this.world.props['anomalyContainer'];
        if (
          container &&
          container.children.length > 0 &&
          Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)
        ) {
          const box = new THREE.Box3().setFromObject(container);
          if (!box.isEmpty()) {
            const size = box.getSize(new THREE.Vector3());
            if (size.x < 12 && size.z < 12) {
              this.anomalyFocusPoint = box.getCenter(new THREE.Vector3());
              target = this.anomalyFocusPoint;
            }
          }
        }
      }
    }

    if(this.outdoor.active)target=this.world.props.outdoor_guardian?.position.clone().setY(1.4)??target;
    else {const spirit=this.world.props.anomalyContainer.children.filter(c=>c.userData.isGhostEncounter&&c.userData.photoVisible).sort((a,b)=>a.position.distanceToSquared(this.camera.position)-b.position.distanceToSquared(this.camera.position))[0];if(spirit)target=spirit.position.clone().setY(1.4);}
    const level = computeOccludedEmfLevel({
      camera: this.camera,
      target: this.state.hasAnomaly ? target : null,
      hasAnomaly: this.state.hasAnomaly,
      elapsed,
      colliders: this.world.colliders,
      boostRange: this.hasPerk('perk_powerbank_emf'),
    });

    this.state.emfLevel = level;

    if (this.state.hasAnomaly && level >= 3) {
      const interval = level === 5 ? 0.45 : level === 4 ? 0.78 : 1.35;
      this.emfBeepTimer += dt;
      if (this.emfBeepTimer >= interval) {
        this.emfBeepTimer = 0;
        this.audio.playEmfBeep(level);
      }
    } else {
      this.emfBeepTimer = 0;
    }
  }

  private updateSidakCctv(dt: number): void {
    if (this.sidakDelayTimer > 0) {
      this.sidakDelayTimer -= dt;
      if (this.sidakDelayTimer <= 0) {
        this.sidakDelayTimer = -1;
        this.state.sidakActive = true;
        this.state.sidakWarningSec = 7.0;
        this.sidakGraceSec = 0.85;
        this.sidakPenaltyAppliedOnFloor = false;
        this.updateSidakVisuals(true);
        this.audio.play('cctv_alert');
        this.ui.showToast(
          '🚨 SIDAK CCTV PAK BOS (7 Detik)! Jangan lari/Sprint — jalan pelan atau berhenti sebentar!',
          4200
        );
      }
    }

    if (this.state.sidakActive) {
      this.state.sidakWarningSec = Math.max(0, this.state.sidakWarningSec - dt);
      if (this.sidakGraceSec > 0) {
        this.sidakGraceSec = Math.max(0, this.sidakGraceSec - dt);
      } else if (
        !this.sidakPenaltyAppliedOnFloor &&
        this.controls.isSprinting() &&
        this.controls.isMoving()
      ) {
        this.sidakPenaltyAppliedOnFloor = true;
        const fine = 15000;
        this.state.overtimeBonusRp = Math.max(0, this.state.overtimeBonusRp - fine);
        this.profile.walletRp = Math.max(0, this.profile.walletRp - fine);
        this.savePlayerProfile();
        this.syncProfileToState();
        this.audio.play('wa_notif');
        this.audio.play('fail');
        this.ui.showWhatsApp(
          this.config.bossName,
          'Ketahuan lari-lari saat jam lembur! Potong Rp 15.000'
        );
        this.ui.showToast(
          '🚨 Ketahuan Sprint saat Sidak CCTV Pak Bos! Potong Rp 15.000!',
          3800
        );
      }

      if (this.state.sidakWarningSec <= 0) {
        this.state.sidakActive = false;
        this.state.sidakWarningSec = 0;
        this.updateSidakVisuals(false);
        if (!this.sidakPenaltyAppliedOnFloor) {
          this.ui.showToast(
            '✅ Sidak CCTV Pak Bos selesai! Kamu lolos pantauan kamera.',
            2400
          );
        }
      }
    }
  }

  private chapterApparition(){
    return this.potteryWorld?.photoSubject(this.camera,this.world.colliders)??this.signWorld?.photoSubject(this.camera,this.world.colliders)??this.libraryWorld?.photoSubject(this.camera,this.world.colliders)??this.iceWorld?.photoSubject(this.camera,this.world.colliders)??this.fairWorld?.photoSubject(this.camera,this.world.colliders)??this.kiteWorld?.photoSubject(this.camera,this.world.colliders)??this.auctionWorld?.photoSubject(this.camera,this.world.colliders)??this.batikWorld?.photoSubject(this.camera,this.world.colliders)??this.planetWorld?.photoSubject(this.camera,this.world.colliders)??this.flatsWorld?.photoSubject(this.camera,this.world.colliders)??this.rallyWorld?.photoSubject(this.camera,this.world.colliders)??this.daycareWorld?.photoSubject(this.camera,this.world.colliders)??this.exhibitWorld?.photoSubject(this.camera,this.world.colliders)??this.trainingWorld?.photoSubject(this.camera,this.world.colliders)??this.gardenWorld.photoSubject(this.camera,this.world.colliders)??this.cinemaWorld.photoSubject(this.camera,this.world.colliders)??this.uniformWorld.photoSubject(this.camera,this.world.colliders);
  }
  private scanNotebook(dt:number,room:RoomId){
    this.sightScan-=dt;if(this.sightScan>0)return;this.sightScan=.38;
    if(this.hotel?.active){
      const id=this.hotelWorld?.getPhotoSubject();if(id)this.ghostNotebook.see(id,this.hotelWorld?.getCurrentLocation()??'Penginapan Transit');
      return;
    }
    if(this.bus?.active||this.baggage?.active){
      const world=this.bus?.active?this.busWorld:this.baggageWorld;
      const id=this.bus?.active?'bus_kondektur':'baggage_penunggu26';
      const actor=world?.props[id];
      if(actor?.visible&&world&&checkAnomalyPhotoFraming({camera:this.camera,target:actor.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1.55,0)),colliders:world.colliders,hasAnomaly:true,maxDistance:10,ndcMargin:.54}).captured){
        this.ghostNotebook.see(id,this.bus?.active?'Bus Terakhir':this.baggageWorld?.getCurrentLocation()??'Penitipan Bagasi');
      }
      return;
    }
    if(this.terminal?.active)return;
    const location=ROOM_DEFINITIONS.find(r=>r.id===room)?.name??room;
    const subject=this.episode.enabled?this.chapterApparition():null;
    if(subject)this.ghostNotebook.see(subject.id,location);
    const actorIds=['mimic_companion22','outdoor_guardian','penunggu_jejak_basah23','penunggu_saluran_nol24','aula_pemain_pengganti25'];
    const sources=[...this.world.props.anomalyContainer.children.filter(child=>child.userData.isGhostEncounter),...actorIds.map(id=>this.world.props[id])];
    for(const actor of sources){
      if(!actor?.visible||actor.userData.photoVisible===false||actor.userData.guideHidden)continue;
      const point=actor.getWorldPosition(new THREE.Vector3());point.y=1.58;
      if(checkAnomalyPhotoFraming({camera:this.camera,target:point,colliders:this.world.colliders,hasAnomaly:true,maxDistance:11,ndcMargin:.56}).captured){
        const seenRoom=ROOM_DEFINITIONS.find(r=>r.id===getRoomAt(point.x,point.z))?.name??location;
        this.ghostNotebook.see(actor.name,seenRoom);
      }
    }
  }

  private animate(): void {
    requestAnimationFrame(() => this.animate());

    this.frameDelta = this.clock.getDelta();
    if(this.graphicsRecovery?.isLost())return;
    const dt = Math.min(this.frameDelta, 0.1);
    const live = !this.loadingChapter && !this.sessionPaused && !this.uiOverlayOpen && !document.hidden && ['playing','finale'].includes(this.state.phase) && !this.isTransitioningFloor;
    this.updateDread(dt, live);
    this.updateTitleCard(live);
    this.hudCalm.update(dt, { live: live && this.state.phase === 'playing', moving: this.controls.isMoving(), dread: this.dread, reduced: this.reducedEffects });
    if (this.playtest) {
      const p = this.controls.getPlayerPos();
      this.playtest.update(dt, { live: live && this.state.phase === 'playing' && this.episode.enabled && !this.bus?.active && !this.terminal?.active && !this.hotel?.active && !this.baggage?.active,
        room: getRoomAt(p.x, p.z), moving: this.controls.isMoving(), registerRead: this.episode.register, paused: this.sessionPaused,
        hudCalm: document.body.classList.contains('lt-hud-calm'), dread: this.dread });
    }
    this.soundscape.update(dt, { active: (live || this.state.phase === 'start' || this.state.phase === 'conversation') && !this.sessionPaused && !document.hidden && !this.loadingChapter,
      chapter: this.soundscapeChapter(live), tension: this.dread, camera: this.camera,
      scene: this.hotel?.active ? this.hotelWorld?.scene : this.baggage?.active ? this.baggageWorld?.scene : this.terminal?.active ? this.terminalWorld?.scene
        : this.bus?.active ? this.busWorld?.scene : this.state.phase === 'finale' ? this.finale.scene : this.scene });
    const ghost=live && this.state.phase==='playing'
      ? this.world.props.anomalyContainer.children.filter(child=>child.userData.isGhostEncounter).sort((a,b)=>a.position.distanceToSquared(this.camera.position)-b.position.distanceToSquared(this.camera.position)).find(child=>!this.episode.enabled||(!this.episode.photos.includes(child.name)&&child.position.distanceTo(this.camera.position)<12)) : undefined;
    if(ghost){
      const player=this.controls.getPlayerPos(),dx=ghost.position.x-player.x,dz=ghost.position.z-player.z;
      const ahead=-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz;
      const right=Math.cos(player.yaw)*dx-Math.sin(player.yaw)*dz;
      const direction=Math.abs(ahead)>=Math.abs(right)?ahead>=0?'di depanmu':'di belakangmu':right>=0?'di kananmu':'di kirimu';
      this.ghostGuide.update({key:`${this.runId}:${this.state.floor}:${ghost.name}`,
        episode:this.episode.enabled,title:ghost.userData.title||this.state.activeAnomaly?.title||'Penunggu',
        room:ROOM_DEFINITIONS.find(room=>room.id===getRoomAt(ghost.position.x,ghost.position.z))?.name||'Kompleks',
        distance:Math.hypot(dx,dz),direction,visible:ghost.userData.photoVisible!==false});
    }else this.ghostGuide.update(null);
    this.episodeHorror.tick(live?dt:0,{episode:this.episode,active:live&&this.state.phase==='playing',transitioning:this.isTransitioningFloor,hidden:!!this.episode.hiding,outdoorThreat:this.outdoor.active||this.aulaWorld.isThreatActive()||this.telephoneWorld.isThreatActive()||this.mimicWorld.isThreatActive()||episodeBranchDanger(this.episode)});
    this.stealthUI.update(this.controls.getStealthState(),live&&(this.episode.enabled||!!this.hotel?.active&&((this.controls.getPlayerPos().x>=48&&this.controls.getPlayerPos().x<=67)||this.controls.isCrouching())),this.hotel?.active?'Celah rendah · merunduk':this.outdoor.active?'Halte: perhatikan lampu':this.episodeHorror.getSummary().label);
    this.operatorWorld.setEnabled(this.episode.enabled&&live);
    this.aulaLayout.setEnabled(this.episode.enabled&&live);
    const caseActive=this.episode.enabled&&this.state.phase==='playing'&&!this.hotel?.active&&!this.bus?.active&&!this.terminal?.active&&!this.baggage?.active;
    const exhibitLive=live&&this.canEnableControls('playing'),exhibitPos=this.controls.getPlayerPos(),exhibitRoom=getRoomAt(exhibitPos.x,exhibitPos.z);
    if(caseActive&&exhibitLive){
      for(const key of sideChapterNear(exhibitRoom,exhibitPos)){
        if(!this.sideChunks.has(key)&&performance.now()>(this.sideRetry.get(key)??0)){
          void this.prepareSide(key).catch(()=>{this.sideRetry.set(key,performance.now()+12000);});
        }
      }
    }
    if(live&&this.state.phase==='playing')this.scanNotebook(dt,exhibitRoom);
    const pottery=this.episode.pottery,potteryDesk=this.potteryUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const potteryLive=caseActive&&exhibitLive,potteryDt=(potteryLive||potteryDesk)&&!document.hidden?dt:0;
    const potteryExplore=this.episode.difficulty==='explore';
    if(potteryDt&&inPottery(exhibitRoom)){
      const step=pottery.step,event=tickPottery(pottery,this.potteryMotion,exhibitRoom,exhibitPos,potteryDt,potteryExplore,potteryDesk,this.controls.isSprinting(),this.potteryUI.holding);
      if(event)this.potteryResult(step,event);
    }
    this.potteryWorld?.update(caseActive||potteryDesk,pottery,exhibitRoom,potteryDt,this.reducedEffects,exhibitPos);
    this.potteryUI.update(potteryLive,potteryDesk,exhibitRoom,exhibitPos,potteryDt);
    const sign=this.episode.sign,signDesk=this.signUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const signLive=caseActive&&exhibitLive,signDt=(signLive||signDesk)&&!document.hidden?dt:0;
    const signExplore=this.episode.difficulty==='explore';
    if(signDt&&inSign(exhibitRoom)){
      const step=sign.step,event=tickSign(sign,exhibitRoom,exhibitPos,signDt,signExplore,signDesk);
      if(event)this.signResult(step,event);
    }
    this.signWorld?.update(caseActive||signDesk,sign,exhibitRoom,signDt,this.reducedEffects,signExplore);
    this.signUI.update(signLive,signDesk,exhibitRoom,exhibitPos,signDt);
    const library=this.episode.library,libraryDesk=this.libraryUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const libraryLive=caseActive&&exhibitLive,libraryDt=(libraryLive||libraryDesk)&&!document.hidden?dt:0;
    const libraryExplore=this.episode.difficulty==='explore';
    if(this.libraryVoice&&(!(libraryDesk||libraryLive&&inLibrary(exhibitRoom))||document.hidden||this.audio.getMuted()||!this.audio.getVolumes().effects)){
      window.speechSynthesis.cancel();this.libraryVoice=null;
    }
    if(libraryDt&&inLibrary(exhibitRoom)){
      if(this.libraryMotion.room!==exhibitRoom)for(const nav of Object.values(this.libraryPaths)){nav.wait=0;nav.points=[];}
      const step=library.step,event=tickLibrary(library,this.libraryMotion,exhibitRoom,exhibitPos,libraryDt,libraryExplore,libraryDesk,
        (actor,to,speed)=>this.moveLibraryActor(actor,to,speed,libraryDt));
      if(event)this.libraryResult(step,event);
    }
    this.libraryWorld?.update(caseActive||libraryDesk,library,this.libraryMotion,exhibitRoom,exhibitPos,libraryDt,this.reducedEffects,libraryExplore);
    this.libraryUI.update(libraryLive,libraryDesk,exhibitRoom,exhibitPos,libraryDt);
    const ice=this.episode.ice,iceDesk=this.iceUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const iceLive=caseActive&&exhibitLive,iceDt=(iceLive||iceDesk)&&!document.hidden?dt:0;
    if(inIce(exhibitRoom)&&iceDt){
      const step=ice.step,event=tickIce(ice,exhibitRoom,exhibitPos,iceDt,this.episode.difficulty==='explore',iceDesk);
      if(event)this.iceResult(step,event);
    }
    const iceWarning=iceDt&&iceHook(ice,exhibitRoom)?.warning?exhibitRoom:'';
    if(iceWarning&&this.iceWarningRoom!==iceWarning)this.audio.playIceHook();
    this.iceWarningRoom=iceWarning;
    this.iceWorld?.update(caseActive||iceDesk,ice,exhibitRoom,iceDt,this.reducedEffects,this.episode.difficulty==='explore');
    this.iceUI.update(iceLive,iceDesk,exhibitRoom,exhibitPos,iceDt);
    const fair=this.episode.fair,fairDesk=this.fairUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const fairLive=caseActive&&exhibitLive;
    if(fairLive&&exhibitRoom==='organ82'&&fair.step===6&&fair.route==='organ'&&fair.adjust<2){
      const board=Math.floor((exhibitPos.x+8)/1.42);
      if(this.fairFloorboard!==board){this.fairFloorboard=board;this.audio.playFairOrgan();}
    }else this.fairFloorboard=Infinity;
    this.fairWorld?.update(caseActive||fairDesk,fair,exhibitRoom,fairLive||fairDesk?dt:0,this.reducedEffects);
    if(inFair(exhibitRoom)&&(fairLive||fairDesk&&this.fairUI.atMural&&!fair.arrived&&!document.hidden)){const before=fair.step,event=tickFair(fair,exhibitPos,dt,(to,seconds)=>this.moveFour(to,seconds));if(event)this.fairResult(before,event);}
    this.fairUI.update((caseActive||fairDesk)&&!this.sessionPaused,fairLive,exhibitRoom,(fairLive||fairDesk)&&!document.hidden?dt:0,this.reducedEffects);
    const bird=this.episode.kite,birdDesk=this.kiteUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    const birdLive=caseActive&&exhibitLive,birdUiLive=birdDesk&&!document.hidden;
    const birdDt=(birdLive||birdUiLive&&this.kiteUI.filmSite)?dt:0;
    this.kiteWorld?.update(caseActive||birdDesk,bird,exhibitRoom,exhibitPos,birdDt,this.reducedEffects);
    if(inKite(exhibitRoom)&&birdDt){const before=bird.step,event=tickKite(bird,exhibitRoom,birdDt,this.kiteUI.filmSite,exhibitPos);if(event)this.kiteResult(before,event);}
    this.kiteUI.update((caseActive||birdDesk)&&!this.sessionPaused,birdLive,exhibitRoom,birdDt,this.reducedEffects);
    const market=this.episode.auction,marketRoom=inAuction(exhibitRoom)||exhibitRoom==='loading';
    const auctionDesk=this.auctionUI.isOpen&&this.state.phase==='conversation'&&!this.sessionPaused;
    this.auctionWorld?.update(caseActive||auctionDesk,market,exhibitRoom,caseActive&&exhibitLive?dt:0,this.reducedEffects);
    this.auctionUI.update((caseActive||auctionDesk)&&!this.sessionPaused,exhibitRoom);
    if(caseActive&&exhibitLive&&marketRoom&&!this.auctionUI.isOpen){
      const before=market.step,event=tickAuction(market,exhibitPos,exhibitRoom,dt);if(event)this.auctionResult(before,event);
    }
    const bs=this.episode.batik,batikDesk=this.batikUI.isOpen&&!this.sessionPaused,batikHere=inBatik(exhibitRoom)||exhibitRoom==='hrd'&&Math.hypot(exhibitPos.x-15,exhibitPos.z+17.65)<2.9;
    const batikLive=batikHere&&(batikDesk||caseActive&&exhibitLive),bdt=batikLive?dt:0;
    this.batikWorld?.update(caseActive||batikDesk,bs,exhibitRoom,bdt,this.reducedEffects,this.config.graphicsQuality==='low');
    this.batikUI.update(batikLive,exhibitRoom,bdt);
    if(bdt){const before=bs.step,r=tickBatik(bs,exhibitPos,exhibitRoom,bdt);if(r)this.batikResult(before,r);}
    const ps=this.episode.planet,planetLive=caseActive&&exhibitLive&&inPlanet(exhibitRoom),pdt=planetLive?dt:0;
    this.planetWorld?.update(caseActive,ps,exhibitRoom,pdt,this.reducedEffects,this.config.graphicsQuality==='low');
    this.planetUI.update(planetLive,exhibitRoom,exhibitPos,pdt);
    if(pdt){const before=ps.step,r=tickPlanet(ps,exhibitPos,exhibitRoom,pdt,this.planetUI.driving);if(r)this.planetResult(before,r);}
    const flatDesk=this.flatsUI.isOpen&&!this.sessionPaused,flatLive=caseActive&&exhibitLive&&inFlats(exhibitRoom);
    if(this.flatsVoice&&(!(flatDesk||flatLive)||document.hidden||this.audio.getMuted()||!this.audio.getVolumes().effects)){window.speechSynthesis.cancel();this.flatsVoice=null;}
    const fdt=flatDesk||flatLive?dt:0;
    this.flatsWorld?.update(caseActive||flatDesk,this.episode.flats,exhibitRoom,fdt,this.reducedEffects);
    this.flatsUI.update(flatLive||flatDesk,exhibitRoom,fdt);
    if(fdt){const before=this.episode.flats.step,event=tickFlats(this.episode.flats,exhibitPos,exhibitRoom,fdt);if(event)this.flatsResult(before,event);}
    const rs=this.episode.rally,rallyActive=caseActive&&exhibitLive&&inRally(exhibitRoom),atRallyDesk=this.rallyUI.isOpen&&!this.sessionPaused;
    const rdt=rallyActive||atRallyDesk?dt:0;
    this.rallyWorld?.update(caseActive||atRallyDesk,rs,exhibitRoom,exhibitPos,rdt,this.reducedEffects);
    this.rallyUI.update(rallyActive,exhibitRoom,rs,exhibitPos,rdt);
    if(rdt){const before=rs.step,event=tickRally(rs,exhibitPos,exhibitRoom,rdt);if(event)this.rallyResult(before,event);}
    if(caseActive&&exhibitLive&&exhibitRoom==='parking'&&rs.step===0&&Math.hypot(exhibitPos.x+.8,exhibitPos.z-44.95)<13){
      this.rallySoundAt-=dt;if(this.rallySoundAt<=0){this.rallySoundAt=3.8;this.audio.racketTap(-.8);this.audio.racketTap(.8,.42);this.ui.showToast(rallyLine('sound'),2500);}
    }
    const day=this.episode.daycare,dayActive=caseActive&&exhibitLive&&inDaycare(exhibitRoom);
    this.daycareWorld?.update(caseActive||this.daycareUI.isOpen,day,exhibitRoom,dayActive?dt:0,this.reducedEffects);
    const nearBell=caseActive&&exhibitLive&&exhibitRoom==='canteen'&&!day.bell&&Math.hypot(exhibitPos.x-daySites.bell.x,exhibitPos.z-daySites.bell.z)<6;
    if(nearBell&&!this.daycareBellNearby){this.audio.play('elevator_ding');this.ui.showToast(dayLine('ding'),4000);}
    this.daycareBellNearby=nearBell;
    const seesChild=dayActive&&!!this.daycareWorld&&(day.step===3||day.step===5||day.step===8)&&this.daycareWorld?.seesChild(this.camera,this.world.colliders);
    this.daycareUI.update(seesChild,day);
    if(dayActive){const before=day.step,event=tickDay(day,exhibitPos,exhibitRoom,dt,seesChild);if(event)this.daycareResult(before,event);}
    const previousTapeCue=this.exhibitWorld?.cue();
    const exhibitEvent=this.exhibitWorld?.update(caseActive||this.exhibitUI.isOpen,exhibitLive?dt:0,this.episode.exhibit,exhibitPos,this.sessionPaused?0:dt);
    if(this.exhibitWorld)this.exhibitUI.updateHud(caseActive&&exhibitLive&&inExhibit(exhibitRoom)&&this.episode.exhibit.step<12,this.episode.exhibit,this.exhibitWorld.cue());
    if(exhibitLive&&previousTapeCue==='extended'&&this.exhibitWorld?.cue()==='retract')this.audio.play('locker_open');
    if(exhibitEvent==='caught'){this.moveCasePlayer(9.32,-38.5,-Math.PI/2);this.ui.showDanger(exhibitLine('caught'),5400);}
    if(exhibitEvent==='pass')this.applyExhibit('clear','pass');
    const trainingEvent=this.trainingWorld?.update(caseActive,live&&this.canEnableControls()?dt:0,this.episode.training,this.controls.getPlayerPos(),this.controls.isCrouching());
    if(trainingEvent==='caught'||trainingEvent==='slip'){
      if(trainingEvent==='caught')this.moveCasePlayer(41.5,-31,-Math.PI/2);
      else this.moveCasePlayer(57.25,-39,-Math.PI/2);
      this.ui.showDanger(trainingLine(trainingEvent),5600);
    }else if(trainingEvent==='knock')this.audio.play('footstep');
    const gardenEvent=this.gardenWorld.update(caseActive,live&&this.canEnableControls()?dt:0,this.episode.garden,this.episode.seed,this.episode.elapsed,this.controls.getPlayerPos(),this.controls.isSprinting(),this.state.flashlightMode==='uv',this.reducedEffects);
    if(gardenEvent?.kind==='stone')this.useGardenStation(gardenEvent.id,true);
    if(gardenEvent?.kind==='follow'){
      const g=this.episode.garden;
      g.lead++;g.escorted=g.lead===3;
      this.gardenFeedback(gardenEvent.id,'arbor71',g.escorted?'Anak Pot menyentuhkan daunnya ke segel. Pintu Herbarium Ningsih kini terbuka.':'Anak Pot tiba di batu '+g.lead+'. Antar ke batu '+(g.lead+1)+'.',g.escorted,true);
    }
    if(this.cinemaWorld.update(caseActive,live?dt:0,this.episode.cinema,this.episode.seed,this.episode.elapsed,this.camera,this.reducedEffects)){
      this.episode.cinema.framed=true;
      this.recordCinema('mark','gallery70','Tiga tanda menyala. Pemeran Mundur terdiam, dan bayangan Wening mengendap di bak negatif.');
    }
    this.uniformWorld.update(caseActive,this.episode.uniformStep,this.episode.elapsed,this.controls.getPlayerPos(),this.controls.isCrouching(),this.state.flashlightMode!=='off');
    this.aulaWorld.update(live?dt:0,this.aulaSenses(live));
    this.controls.setGroundHeight(this.hotel?.active ? this.hotelWorld?.groundHeightAt(this.controls.getPlayerPos()) : this.episode.enabled && !this.bus?.active && !this.terminal?.active ? (inKite(exhibitRoom)?kiteHeight(exhibitRoom,exhibitPos):inAuction(exhibitRoom)?(this.episode.auction.stairs?auctionHeight(exhibitRoom,exhibitPos):0):inBatik(exhibitRoom)?batikHeight(exhibitRoom,exhibitPos):inPlanet(exhibitRoom)?planetHeight(exhibitRoom,exhibitPos,this.episode.planet.trial,this.episode.planet.bridge):inFlats(exhibitRoom)?flatsHeight(exhibitPos.x)-(exhibitRoom==='flat77'&&this.episode.flats.tea>=2&&this.episode.flats.step<=11&&!this.episode.flats.ending&&Math.hypot(exhibitPos.x-8,exhibitPos.z+60.9)<1.65?.40:0):exhibitRoom==='stands76'?standHeight(exhibitPos.x,exhibitPos.z):this.aulaLayout.groundHeightAt(exhibitPos)) : 0);
    if(!live)this.telephoneWorld.update(0,this.telephoneSenses(false));
    this.chalkWorld.update(this.episode.enabled&&['playing','conversation'].includes(this.state.phase));
    this.updateEpisodeUI(live);
    if(this.terminal)this.terminalUI?.update(this.terminal,live&&!!this.terminal.active&&!this.baggage?.active&&!this.hotel?.active,this.controls.getPlayerPos());
    if(this.bus)this.busUI?.update(this.bus,live&&!!this.bus.active,this.controls.getPlayerPos());
    if(live&&this.episode.enabled&&!this.replayRun&&!this.pendingReplay)this.replayStore.observeEpisode(this.episode,this.outdoor);
    if(!live){this.updateOpening(0,false);this.physicalWorld.update(0);this.mimicWorld.update(0);this.printWorld.update(0,{active:false,enabled:this.episode.enabled&&this.state.phase==='playing',player:this.controls.getPlayerPos(),difficulty:this.episode.difficulty,reduced:this.reducedEffects});}
    this.hideUI.update(this.physicalStealth,live&&this.episode.enabled);
    this.routingUI.update(this.routing,this.routingUI.isOpen()&&this.world.props.anomalyContainer.children.some(c=>c.userData.isGhostEncounter&&c.position.distanceTo(this.camera.position)<7)?'Langkah penunggu dekat tubuhmu. Keluar dari panel bila perlu.':'');
    const pixelRatio = this.adaptive.sample(this.frameDelta, live);
    if (pixelRatio !== null) { this.renderer.setPixelRatio(pixelRatio); this.visuals.resize(); }
    this.performanceSettings.update(this.adaptive.getDiagnostics());
    this.installUI.update();
    this.comfortUI.update({visible:live,paused:this.sessionPaused||this.uiOverlayOpen,muted:this.audio.getMuted()});
    const surface=this.hotel?.active?'tile':this.baggage?.active?'loading':this.state.phase==='finale'?'tile':this.world.getCurrentRoom?.()||'office';
    this.controls.setSurface(surface);this.audio.setSurface(surface);
    this.spatial.setPaused(!live);
    this.spatial.setMuted(this.audio.getMuted());
    this.spatial.updateListener(this.camera);
    this.baggageSpatial?.setPaused(this.sessionPaused||this.uiOverlayOpen||document.hidden||this.isTransitioningFloor);
    this.hotelSpatial?.setPaused(this.sessionPaused || this.uiOverlayOpen || document.hidden || this.isTransitioningFloor || !this.hotel?.active);
    this.hotelSpatial?.setMuted(this.audio.getMuted()); this.hotelSpatial?.updateListener(this.camera);
    this.baggageSpatial?.setMuted(this.audio.getMuted());this.baggageSpatial?.updateListener(this.camera);
    if (this.hotel?.active && !live) this.hotelWorld?.update(0, this.simulationElapsed, { active: false, player: this.controls.getPlayerPos(), flashlight: this.state.flashlightMode !== 'off', crouching: this.controls.isCrouching(), reduced: this.reducedEffects, manualLook: this.controls.getLookRevision() });
    if(this.baggage?.active&&!live)this.baggageWorld?.update(0,this.simulationElapsed,{active:false,player:this.controls.getPlayerPos(),flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects});
    if (this.pendingPauseReason && !this.isTransitioningFloor) this.pauseSession(this.pendingPauseReason);
    this.sessionUI?.update(['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase));
    this.saveFeedback.update(this.isActiveGameplayPhase());
    if (this.loadingChapter || this.sessionPaused || (this.uiOverlayOpen && ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase))) {
      this.tutorial.update({ visible: false, floor: this.state.floor, taskCompleted: this.state.taskCompleted, paused: true });
      this.renderScene(this.simulationElapsed);
      return;
    }
    this.simulationElapsed += dt;
    const elapsed = this.simulationElapsed;
    if (this.hotel?.active) {
      this.controls.setGroundHeight(this.hotelWorld?.groundHeightAt(this.controls.getPlayerPos()));
      this.controls.setMovementLocked(this.hotelWorld?.isClimbing()??false);
      this.controls.update(dt, 1, false);
      this.controls.setGroundHeight(this.hotelWorld?.groundHeightAt(this.controls.getPlayerPos()));
      this.state.playerPos = this.controls.getPlayerPos();
      if(this.hotel.transit.reported)this.state.timeString='14:00';
      else if(this.hotel.transit.reference||this.hotel.bottle.reported)this.state.timeString='13:45';
      else if(this.hotel.bottle.reference||this.hotel.pias.reported)this.state.timeString='13:30';
      else if(this.hotel.pias.reference||this.hotel.dock.reported)this.state.timeString='13:15';
      else if(this.hotel.dock.reference||this.hotel.screen.reported)this.state.timeString='13:00';
      else if(this.hotel.screen.reference||this.hotel.gauge.reported)this.state.timeString='12:45';
      else if(this.hotel.gauge.reference||this.hotel.patrol.reported)this.state.timeString='12:30';
      else if(this.hotel.patrol.reference||this.hotel.keyroom.reported)this.state.timeString='12:15';
      else if(this.hotel.keyroom.reference||this.hotel.workshop.reported)this.state.timeString='12:00';
      else if(this.hotel.workshop.reference||this.hotel.queue.reported)this.state.timeString='11:45';
      else if(this.hotel.queue.reference||this.hotel.complaint.reported)this.state.timeString='11:30';
      else if(this.hotel.complaint.reference||this.hotel.payroll.reported)this.state.timeString='11:15';
      else if(this.hotel.payroll.reference||this.hotel.payroll.attendance)this.state.timeString='11:00';
      else if(this.hotel.payroll.warehouse)this.state.timeString='10:45';
      else if(this.hotel.recording.reported)this.state.timeString='10:45';
      else if(this.hotel.recording.started)this.state.timeString='10:30';
      else if(this.hotel.renovation.reported)this.state.timeString='10:30';
      else if(this.hotel.renovation.started)this.state.timeString='10:15';
      else if(this.hotel.film.reported)this.state.timeString='10:15';
      else if(this.hotel.film.started)this.state.timeString='10:00';
      else if(this.hotel.bureau.reported)this.state.timeString='10:00';
      else if(this.hotel.bureau.started)this.state.timeString='09:45';
      else if(this.hotel.print.reportRead)this.state.timeString='09:45';
      else if(this.hotel.print.started)this.state.timeString='09:30';
      else if(this.hotel.shred.reportRead)this.state.timeString='09:30';
      else if(this.hotel.shred.started)this.state.timeString='09:15';
      else if (this.hotel.loft.reportRead) this.state.timeString = '09:15';
      else if (this.hotel.loft.started) this.state.timeString = '09:00';
      else if (this.hotel.collar.reportRead) this.state.timeString = '09:00';
      else if (this.hotel.collar.started) this.state.timeString = '08:45';
      else if (this.hotel.meal.reportRead) this.state.timeString = '08:45';
      else if (this.hotel.meal.started) this.state.timeString = '08:30';
      else if (this.hotel.witness.reportRead) this.state.timeString = '08:30';
      else if (this.hotel.witness.started) this.state.timeString = '08:15';
      else if (this.hotel.trail.reportRead) this.state.timeString = '08:15';
      else if (this.hotel.trail.started) this.state.timeString = '08:00';
      else if (this.hotel.magnet.reportRead) this.state.timeString = '08:00';
      else if (this.hotel.magnet.started) this.state.timeString = '07:45';
      else if (this.hotel.clock.reportRead) this.state.timeString = '07:45';
      else if (this.hotel.clock.started) this.state.timeString = '07:30';
      else if (this.hotel.turn.reportRead) this.state.timeString = '07:30';
      else if (this.hotel.turn.started) this.state.timeString = '07:15';
      else if (this.hotel.shade.reportRead) this.state.timeString = '07:15';
      else if (this.hotel.shade.started) this.state.timeString = '07:00';
      else if (this.hotel.brake.reportRead) this.state.timeString = '07:00';
      else if (this.hotel.brake.started) this.state.timeString = '06:45';
      else if (this.hotel.rope.reportRead) this.state.timeString = '06:45';
      else if (this.hotel.rope.started) this.state.timeString = '06:30';
      else if (this.hotel.mail.reportRead) this.state.timeString = '06:30';
      else if (this.hotel.mail.started) this.state.timeString = '06:15';
      else if (this.hotel.water.reportRead) this.state.timeString = '06:15';
      else if (this.hotel.water.started || this.hotel.shutter.dawn) this.state.timeString = '06:00';
      this.hotelWorld?.update(dt, elapsed, { active: live, player: this.state.playerPos, flashlight: this.state.flashlightMode !== 'off', crouching: this.controls.isCrouching(), reduced: this.reducedEffects, manualLook: this.controls.getLookRevision() });
      if (live) { this.runElapsedSec += dt; this.state.runDurationSec = Math.round(this.runElapsedSec); this.checkpointElapsed += dt; }
      this.autosaveCheckpoint();
      this.ui.updateHUD(this.state, this.config);
      const badge = document.getElementById('lt-hud-mode-badge');
      if (badge) badge.textContent = hotelCaseTitle(this.hotel).toUpperCase();
      this.renderScene(elapsed);
      return;
    }
    if(this.baggage?.active){
      this.controls.update(dt,1,false);this.state.playerPos=this.controls.getPlayerPos();
      this.baggageWorld?.update(dt,elapsed,{active:live,player:this.state.playerPos,flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects,hidden:!!this.episode.hiding});
      if(live){this.runElapsedSec+=dt;this.state.runDurationSec=Math.round(this.runElapsedSec);this.checkpointElapsed+=dt;}
      this.autosaveCheckpoint();
      this.ui.updateHUD(this.state,this.config);const badge=document.getElementById('lt-hud-mode-badge');if(badge)badge.textContent='BAGASI TANPA PEMILIK';
      this.renderScene(elapsed);return;
    }
    if(this.terminal?.active){
      this.controls.update(dt,1,false);
      this.state.playerPos=this.controls.getPlayerPos();
      this.terminalWorld?.update(dt,elapsed,{active:live,player:this.state.playerPos,flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects});
      if(live){this.runElapsedSec+=dt;this.state.runDurationSec=Math.round(this.runElapsedSec);this.checkpointElapsed+=dt;this.autosaveCheckpoint();}
      this.ui.updateHUD(this.state,this.config);
      const badge=document.getElementById('lt-hud-mode-badge');if(badge)badge.textContent='TERMINAL SEBELUM SUBUH';
      this.renderScene(elapsed);return;
    }
    if(this.bus?.active){
      this.controls.update(dt,1,false);this.state.playerPos=this.controls.getPlayerPos();
      const event=this.busWorld?.update(dt,elapsed,{active:live,player:this.state.playerPos,moving:this.controls.isMoving(),flashlight:this.state.flashlightMode!=='off',reduced:this.reducedEffects});
      if(event.cue){this.audio.play(event.cue==='bell'?'phone_ring':event.cue==='warning'?'whisper_stinger':'radio_switch');this.ui.showDanger(event.cue==='bell'?'Kondektur mengangkat perforator. Tunjukkan karcis [T] sebelum pemeriksaan berakhir.':event.cue==='warning'?'Pemeriksaan berubah menjadi pengejaran. Karcis tetap dapat diperlihatkan.':'Kondektur kembali ke bus.',5000);}
      if(event.caught){this.state.sanity=Math.max(1,this.state.sanity-(event.sanityPenalty??0));if(event.recovery)this.controls.resetPose(new THREE.Vector3(event.recovery.x,1.65,event.recovery.z),event.recovery.yaw);this.ui.showToast('Kamu kembali ke bangku warung. Karcis dan penyelidikan tetap dibawa; tunjukkan karcis saat pemeriksaan berikutnya.',5000);this.requestCheckpoint();}
      if(live){this.runElapsedSec+=dt;this.state.runDurationSec=Math.round(this.runElapsedSec);this.checkpointElapsed+=dt;this.autosaveCheckpoint();}
      this.ui.updateHUD(this.state,this.config);const badge=document.getElementById('lt-hud-mode-badge');if(badge)badge.textContent='BUS TERAKHIR';this.renderScene(elapsed);return;
    }
    this.syncRoutineContext();
    this.ui.setCrewPositions(Object.fromEntries(CREW_MEMBERS.map(person=>[person.id,this.world.getCrewPosition?.(person.id)||person.position])));

    if(this.state.phase==='finale') {
      this.controls.update(dt,1,false);this.state.playerPos=this.controls.getPlayerPos();
      this.finale.update(dt,elapsed);this.syncFinaleObjective();this.runElapsedSec+=dt;
      this.checkpointElapsed+=dt;this.autosaveCheckpoint();
      this.renderScene(elapsed);return;
    }

    if (this.state.phase === 'playing') {
      if (!this.isTransitioningFloor) {
        tickSecurity(this.security, dt);
        const powerEffect = tickPower(this.power, dt);
        if (powerEffect) this.applyPowerEffect(powerEffect);
        const previousCrisis = this.state.crisis.active?.key;
        const crisisEffect = tickCrisis(this.state.crisis, dt);
        if (crisisEffect) {
          this.applyCrisisEffect(crisisEffect);
          if (this.state.phase !== 'playing') {
            this.renderScene(elapsed);
            return;
          }
        }
        if (this.state.crisis.active?.key !== previousCrisis) {
          this.syncCrisisState();
          if (this.state.crisis.active) {
            const crisis = CRISIS_DEFINITIONS[this.state.crisis.active.id];
            this.audio.play('boss_alarm');
            this.ui.showToast(`📟 KRISIS OPERASIONAL: ${crisis.title}! Buka OPERASIONAL untuk memilih respons. Kejadian ini terpisah dari pemeriksaan anomali.`, 5200);
          }
        }
        if(this.episode.enabled){this.episode.elapsed+=dt;this.routing.cooldown=Math.max(0,this.routing.cooldown-dt);
          if(this.replayRun){tickReplayRun(this.replayRun,dt,true);if(this.controls.isMoving()&&this.controls.isSprinting()&&this.replayRun.elapsed-this.replayNoiseAt>.75){recordReplayEvent(this.replayRun,'noise');this.replayNoiseAt=this.replayRun.elapsed;}}
          if(this.controls.isMoving()&&(!this.episodeNoise||this.episode.elapsed-this.episodeNoise.at>.7))this.emitEpisodeNoise(this.controls.getPlayerPos(),this.controls.getStealthState().noise*16);}
        this.runElapsedSec += dt;
        this.state.runDurationSec = Math.round(this.runElapsedSec);

        // Tick down speed buff timer
        if (this.state.speedBuffRemainingSec > 0) {
          this.state.speedBuffRemainingSec = Math.max(
            0,
            this.state.speedBuffRemainingSec - dt
          );
        }

        // Gradual caffeine & sanity drain while working late
        const minCaffeine = this.hasPerk('perk_tumbler') ? 30 : 0;
        this.state.caffeine = Math.max(minCaffeine,
          this.state.caffeine - dt * getCaffeineDrainRate({ mode: this.state.gameMode, floor: this.state.floor,
            operationActive: this.nightwatch.status === 'active' || Boolean(this.state.crisis.active),
            moving: this.controls.isMoving(), sprinting: this.controls.isSprinting() }) * getTeamCaffeineMultiplier(this.state.team) * (this.episode.enabled?DIFFICULTIES[this.episode.difficulty].drain:1));
        if (this.state.caffeine <= 0) {
          const sanityDrainMult = this.hasPerk('perk_kacamata_anti_radiasi') ? 0.75 : 1;
          this.state.sanity = Math.max(0, this.state.sanity - dt * EXHAUSTION_SANITY_PER_SEC * sanityDrainMult * (this.episode.enabled?DIFFICULTIES[this.episode.difficulty].drain:1));
          if (this.state.sanity <= 0) {
            this.triggerGameOver(
              'Kewarasan & Kafein Habis Total! Kamu ketiduran di meja kantor sampai kontrak diperpanjang 100 tahun.'
            );
            this.renderScene(elapsed);
            return;
          }
        }
        this.minSanityInRun = Math.min(this.minSanityInRun, this.state.sanity);

        // Heartbeat tension when sanity < 35 or on a horror anomaly floor
        const isHorrorFloor =
          this.state.hasAnomaly && this.state.activeAnomaly?.category === 'horror';
        if (this.state.sanity < 35 || isHorrorFloor) {
          const interval = this.state.sanity < 20 ? 1.15 : 1.85;
          this.heartbeatTimer += dt;
          if (this.heartbeatTimer >= interval) {
            this.heartbeatTimer = 0;
            this.audio.play('heartbeat');
          }
        } else {
          this.heartbeatTimer = 0;
        }

        // Rare 5-second Blackout Event countdown
        if (this.blackoutDelayTimer > 0) {
          this.blackoutDelayTimer -= dt;
          if (this.blackoutDelayTimer <= 0) {
            this.blackoutDelayTimer = -1;
            this.triggerBlackout();
          }
        }
        if (this.blackoutActiveRemaining > 0) {
          this.blackoutActiveRemaining -= dt;
          if (this.blackoutActiveRemaining <= 0) {
            this.clearBlackout(true);
          }
        }

        // v6.0 Ringing office desk phone reminder
        if (this.state.phoneRinging && !this.state.phoneAnsweredOnFloor) {
          this.phoneRingTimer -= dt;
          if (this.phoneRingTimer <= 0) {
            this.phoneRingTimer = 8.5;
            this.audio.play('phone_ring');
          }
        }

        // v6.0 Sidak CCTV Pak Bos & EMF Detector
        this.updateSidakCctv(dt);
        this.controls.setAutoSprintSuppressed?.(this.state.sidakActive);
        this.updateEmfDetector(dt, elapsed);
        this.syncCameraModeReady();
      }

      this.horrorFearPulse = Math.max(0, this.horrorFearPulse - dt * 0.9);

      this.updateSanityVignette();

      const perkSpeedMultiplier = this.hasPerk('perk_sepatu_lari') ? 1.2 : 1.0;
      this.controls.update(
        dt,
        this.state.caffeine / 100,
        this.state.speedBuffRemainingSec > 0,
        perkSpeedMultiplier
      );

      // Subtle elevator camera shake during 1.1s door/elevator transition
      if (this.elevatorShakeRemaining > 0 && !this.reducedEffects) {
        this.elevatorShakeRemaining = Math.max(0, this.elevatorShakeRemaining - dt);
        const intensity = 0.018 * (this.elevatorShakeRemaining / 1.1);
        this.camera.position.x =
          this.shakeBasePos.x + (Math.random() - 0.5) * intensity * 2;
        this.camera.position.y =
          this.shakeBasePos.y + (Math.random() - 0.5) * intensity * 2;
        this.camera.rotation.z = (Math.random() - 0.5) * intensity * 1.4;
      }

      this.state.playerPos = this.controls.getPlayerPos();
      this.world.updateWorld(dt, elapsed);
      this.fieldWorld.update(dt,elapsed,this.fieldPuzzles);
      if (!this.isTransitioningFloor) {
        if(!this.episode.enabled)this.updateNightwatch(dt, elapsed);
        const event = this.horror.update(dt, { player: this.state.playerPos, room: this.world.getCurrentRoom?.() || 'office',
          playing: this.state.phase === 'playing', normalFloor: !this.state.hasAnomaly,
          threatActive: this.nightwatch.threat.mode === 'chase'||(this.episode.enabled&&this.episodeHorror.getSummary().suppressAmbience)||this.outdoor.active, bossActive: this.isFinalBossActive, blackout: this.blackoutActiveRemaining > 0 });
        if (event && (event.kind === 'flicker' || event.kind === 'silhouette' || event.kind === 'whisper')) {
          this.horrorFearPulse = Math.max(this.horrorFearPulse, event.kind === 'silhouette' ? 0.9 : 0.65);
        }
        const ambience = this.horrorWorld.update(dt, elapsed, event);
        for (const cue of ambience.sounds) this.spatial.play(cue);
        if (ambience.phoneRing) this.audio.play('phone_ring');
        if (ambience.whisperStinger) {
          this.horrorFearPulse = Math.max(this.horrorFearPulse, 0.85);
          if (!this.reducedEffects && !this.audio.getMuted()) {
            this.audio.play('whisper_stinger');
          }
        }
        const uvIntensity = this.state.isUvLightOn ? 1 : 0;
        if (this.uvForensicsWorld && !this.uvWorldDisposed) {
          this.uvForensicsWorld.update(uvIntensity, elapsed);
          if (uvIntensity > 0.5 && this.uvCluePlan && !this.uvPlaqueDingedOnFloor) {
            const plaque = this.uvCluePlan.plaque;
            const dist = Math.hypot(
              this.camera.position.x - plaque.x,
              this.camera.position.y - plaque.y,
              this.camera.position.z - plaque.z
            );
            if (dist < 3.5) {
              this.uvPlaqueDingedOnFloor = true;
              this.audio.play('uv_clue');
            }
          }
        }
      }
      if (this.state.phase !== 'playing') {
        this.renderScene(elapsed);
        return;
      }

      this.updateOpening(live?dt:0,live);
      for (const hook of this.anomalyUpdateHooks) {
        try {
          hook(dt, elapsed);
        } catch {
          // ignore per-frame anomaly hook errors
        }
      }
      this.telephoneWorld.update(dt,this.telephoneSenses(live));
      this.printWorld.update(dt,{active:live&&!this.telephoneWorld.isThreatActive(),enabled:this.episode.enabled,player:this.state.playerPos,difficulty:this.episode.difficulty,reduced:this.reducedEffects});
      this.physicalWorld.update(dt,elapsed);
      this.mimicWorld.update(dt,elapsed);
      if(this.episode.enabled&&!this.isTransitioningFloor)tickEpisodeSocial(this.episode,dt,{player:this.state.playerPos,danger:this.episodeDanger()});

      this.ui.updateHUD(this.state, this.config);
    } else if (this.state.phase === 'conversation') {
      this.runElapsedSec += dt;
      this.state.runDurationSec = Math.round(this.runElapsedSec);
      this.world.updateWorld(dt, elapsed);
      for (const hook of this.anomalyUpdateHooks) {
        try { hook(dt, elapsed); } catch { /* keep atmospheric animation resilient */ }
      }
    } else if (this.state.phase === 'minigame') {
      if (!this.isFinalBossActive) {
        this.runElapsedSec += dt;
        this.state.runDurationSec = Math.round(this.runElapsedSec);
      }
      this.world.updateWorld(dt, elapsed);
    } else if (this.state.phase === 'start') {
      this.updateHomeCamera(dt);
      this.world.updateWorld(dt, elapsed);
    }

    this.crewUI?.update(this.state.team,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor);
    this.crisisUI?.update(this.state.crisis, this.state.team, this.profile.walletRp,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor,
      this.state.floor === this.getStartFloorForMode(this.state.gameMode));
    this.investigationUI?.update(this.state.investigation,
      (this.state.phase === 'playing' || this.state.phase === 'conversation')
      && !this.isTransitioningFloor, getCrisisSupport(this.state.team));
    this.roomsUI?.update(this.world.getCurrentRoom?.() || 'office',
      this.world.getRoomDoorStates?.() || [], this.controls.getPlayerPos(),
      (this.state.phase === 'playing' || (this.state.phase === 'conversation' && this.roomsUI.isOpen()))
      && !this.isTransitioningFloor, this.power);
    this.syncNightwatchUI();
    if (this.state.phase !== 'playing' || this.isTransitioningFloor) {
      this.nightwatchWorld.update(0, elapsed, this.nightwatch);
    }
    if (this.securityUI.isOpen()) {
      if (this.state.phase !== 'playing' || this.isTransitioningFloor) this.securityUI.close();
      else this.securityUI.update(this.security, this.nightwatch, this.power);
    }
    if (this.powerUI.isOpen()) {
      if (!this.canUsePowerPanel()) this.powerUI.close();
      else this.powerUI.update(this.power);
    }
    this.journalUpdateSec -= dt;
    if (this.journalUpdateSec <= 0) { this.syncJournal(); this.storyUI.update(this.story, this.storyContext()); this.journalUpdateSec = .25; }
    document.getElementById('lt-nightwatch-toggle')?.classList.toggle('is-operation-active', this.nightwatch.status === 'active' || this.nightwatch.status === 'ready');
    this.tutorial.update({ visible: !this.episode.enabled && !HAUNTED_OPENING && this.state.phase === 'playing' && !this.isTransitioningFloor,
      floor: this.state.floor, taskCompleted: this.state.taskCompleted, nearIntercom: this.isNearNightwatchIntercom(), paused: this.sessionPaused });
    this.securityWorld.update(this.state.phase === 'playing' && !this.isTransitioningFloor ? dt : 0, elapsed);
    this.powerWorld.update(this.state.phase === 'playing' && !this.isTransitioningFloor ? dt : 0, elapsed, this.power);
    if (['playing', 'conversation', 'minigame'].includes(this.state.phase) && !this.isTransitioningFloor) {
      this.checkpointElapsed += dt;
      this.autosaveCheckpoint();
    }
    this.renderScene(elapsed);
  }

  /** Slow, hand-held drift through the dark office behind the home menu (static with reduced effects). */
  private updateHomeCamera(dt: number): void {
    this.homeCameraTime += this.reducedEffects ? 0 : dt;
    const t = this.homeCameraTime;
    const angle = 0.55 + Math.sin(t * 0.045) * 0.75;
    const radius = 4.1 + Math.sin(t * 0.031) * 0.45;
    const handX = Math.sin(t * 0.9) * 0.012 + Math.sin(t * 2.3) * 0.004;
    const handY = Math.sin(t * 1.3) * 0.01 + Math.sin(t * 0.37) * 0.02;
    this.camera.position.set(Math.sin(angle) * radius + handX, 1.72 + handY, Math.cos(angle) * radius);
    this.camera.lookAt(Math.sin(t * 0.06) * 1.4, 1.32 + Math.sin(t * 0.11) * 0.08, -1.2);
    this.controls?.syncFlashlightToCamera();
  }

  private currentGrade(): ChapterGrade {
    if (this.hotel?.active) return 'hotel';
    if (this.baggage?.active) return 'baggage';
    if (this.terminal?.active) return 'terminal';
    if (this.bus?.active) return 'bus';
    if (this.state.phase === 'finale') return 'finale';
    if (this.state.phase === 'start') return 'home';
    return 'office';
  }

  /** Nearest threat distance across the office ghosts and the travelling chapters' wardens. */
  private nearestThreatDistance(): number {
    const eye = this.camera.position;
    let best = Infinity;
    const consider = (object: THREE.Object3D | undefined) => {
      if (!object?.visible || object.userData.photoVisible === false || object.userData.guideHidden) return;
      object.getWorldPosition(this.tmpThreat);
      best = Math.min(best, Math.hypot(this.tmpThreat.x - eye.x, this.tmpThreat.z - eye.z));
    };
    if (this.bus?.active) consider(this.busWorld?.props['bus_kondektur']);
    else if (this.baggage?.active) consider(this.baggageWorld?.props['baggage_penunggu26']);
    else if (!this.hotel?.active && !this.terminal?.active) {
      for (const child of this.world.props.anomalyContainer.children) if (child.userData.isGhostEncounter) consider(child);
    }
    return best;
  }
  private tmpThreat = new THREE.Vector3();

  private updateDread(dt: number, live: boolean): void {
    let target = 0;
    if (live && ['playing', 'finale'].includes(this.state.phase)) {
      const d = this.nearestThreatDistance();
      const proximity = Number.isFinite(d) ? Math.pow(THREE.MathUtils.clamp((13 - d) / 10.5, 0, 1), 1.25) : 0;
      const horror = this.episode.enabled ? this.episodeHorror.getSummary() : null;
      target = Math.max(
        proximity,
        this.nightwatch.threat.mode === 'chase' ? 0.85 : 0,
        this.state.sidakActive ? 0.6 : 0,
        this.horrorFearPulse * 0.8,
        horror && (horror.phase === 'warning' || horror.phase === 'hunt') ? horror.strength * 0.75 : 0,
        this.episode.enabled && this.episodeDanger() ? 0.7 : 0,
        THREE.MathUtils.clamp((55 - this.state.sanity) / 55, 0, 1) * 0.45,
      );
    }
    this.dread += (target - this.dread) * (1 - Math.exp(-dt * (target > this.dread ? 3 : 1.2)));
    flashlightRig.setInstability(this.reducedEffects ? 0 : Math.max(0, (this.dread - 0.35) / 0.65));
  }

  private soundscapeChapter(live: boolean): SoundscapeChapter {
    if (this.state.phase === 'start') return 'home';
    if (!live && this.state.phase !== 'conversation') return 'silent';
    return this.currentGrade() as SoundscapeChapter;
  }

  private updateTitleCard(live: boolean): void {
    if (this.state.phase === 'start') { this.titleCard.reset(); return; }
    // Pausing or opening a menu ends the card at once so it never sits over a dialog.
    if (!live || this.state.phase !== 'playing') { this.titleCard.hide(); return; }
    const chapter = this.currentGrade() as TitleCardChapter;
    const key = chapter + ':' + this.runId;
    if (this.titleCard.show(titleCardContent(chapter, { episode: this.episode.enabled, time: this.state.timeString || '23:00' }),
      { reduced: this.reducedEffects, key })) this.soundscape.duck(3.2);
  }

  private renderScene(elapsed: number, force = false): void {
    if(this.graphicsRecovery?.isLost())return;
    const grade = this.currentGrade();
    this.visuals.setGrade(grade);
    const flashlightVisible = grade === 'home' || ['playing', 'conversation', 'minigame', 'finale'].includes(this.state.phase);
    this.visuals.setFlashlight({ mode: flashlightVisible ? (grade === 'home' ? 'normal' : this.state.flashlightMode) : 'off' });
    this.graphicsRecovery?.attachSettings();
    if (['playing', 'conversation', 'minigame'].includes(this.state.phase)) {
      if (this.hotel?.active) {
        localFloorMap.update('hotel', this.controls.getPlayerPos(), this.hotelWorld?.getCurrentFloor(),this.hotel?.loft);
      } else if (this.baggage?.active) {
        localFloorMap.update('baggage', this.controls.getPlayerPos());
      } else if (this.terminal?.active) {
        localFloorMap.update('terminal', this.controls.getPlayerPos());
      } else if (this.bus?.active) {
        localFloorMap.update('bus', this.controls.getPlayerPos());
      } else {
        localFloorMap.update('office', this.controls.getPlayerPos());
      }
    }
    const panelObjective = this.hotel?.active ? hotelObjective(this.hotel).title
      : this.baggage?.active ? baggageObjective(this.baggage).title
      : this.terminal?.active ? terminalObjective(this.terminal).title
      : this.bus?.active ? busObjective(this.bus).title
      : this.episode.enabled ? this.episodeUI.missionLabel : 'Selesaikan revisi dan periksa ruangan';
    this.focusUI.updateObjective(panelObjective);
    // Every chapter, including its early-return frame paths, shares panel visibility.
    this.focusUI.update({
      sanity: this.state.sanity,
      caffeine: this.state.caffeine,
      visible: !this.sessionPaused && !this.uiOverlayOpen && this.state.phase === 'playing'
        && !this.isTransitioningFloor && !this.securityUI.isOpen() && !this.powerUI.isOpen(),
      danger: this.nightwatch.threat.mode === 'chase' || this.state.sidakActive,
    });
    this.hudLayout.update(!this.sessionPaused&&!this.uiOverlayOpen&&this.state.phase==='playing'&&!this.isTransitioningFloor,this.episode.enabled&&!this.bus?.active&&!this.terminal?.active&&!this.baggage?.active&&!this.hotel?.active);
    if (!this.adaptive.shouldRenderFrame(performance.now(), force)) return;
    this.syncVisualMood(elapsed);
    if (this.hotel?.active) { this.hotelWorld.prepareRender(this.controls.getPlayerPos());this.visuals.render(this.hotelWorld?.scene, this.hotelWorld.getRenderCamera(), elapsed); return; }
    if(this.baggage?.active){this.visuals.render(this.baggageWorld?.scene,this.camera,elapsed);return;}
    if(this.terminal?.active){this.visuals.render(this.terminalWorld?.scene,this.camera,elapsed);return;}
    if(this.bus?.active){this.visuals.render(this.busWorld?.scene,this.camera,elapsed);return;}
    if(this.state.phase==='finale'){this.visuals.render(this.finale.scene,this.camera,elapsed);return;}
    // Apply sector power only for drawing. Anomaly and reset code always sees
    // the unmodified scene, so repeated frames never compound the dimming.
    const active = ['playing', 'conversation', 'minigame'].includes(this.state.phase) && !this.isFinalBossActive;
    if (active) this.powerWorld.applyLighting(this.power);
    if(active&&this.episode.enabled&&!this.episode.powered)for(const [key,light] of Object.entries(this.world.lights)){
      if(key.startsWith('campus_')){this.episodeLightSaved.set(light,light.intensity);light.intensity*=.3;}
    }
    if(active&&this.episode.enabled&&this.episode.powered&&!routingPowered(this.routing,'route'))for(const [key,light] of Object.entries(this.world.lights)){
      if(!key.toLowerCase().includes('emergency')&&!key.startsWith('outdoor')){this.episodeLightSaved.set(light,light.intensity);light.intensity*=.35;}
    }
    try {
      this.renderCurrentView(elapsed);
    } finally {
      this.episodeLightSaved.forEach((value,light)=>light.intensity=value);this.episodeLightSaved.clear();
      this.powerWorld.restoreLighting();
    }
  }

  private renderCurrentView(elapsed: number): void {
    const tactical=this.routingUI.isOpen()?this.routingUI.getViewRect():null;
    const monitor = tactical??(this.securityUI.isOpen() ? this.securityUI.getViewRect() : null);
    if (!monitor) {
      this.visuals.render(this.scene, this.camera, elapsed);
      return;
    }
    // Render the selected real camera into the monitor's aspect ratio. The
    // original player camera and pose stay untouched, including on portrait HP.
    const canvas = this.canvas.getBoundingClientRect();
    const x = monitor.x - canvas.left;
    const y = canvas.bottom - monitor.y - monitor.height;
    this.renderer.setRenderTarget(null);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, canvas.width, canvas.height);
    this.renderer.clear();
    // Offline cameras have no live render underneath the loss-of-signal screen.
    if(tactical?!routingPowered(this.routing,'watch'):!isSecurityCameraPowered(this.power, this.security.cameraId)) return;
    this.renderer.setViewport(x, y, monitor.width, monitor.height);
    this.renderer.setScissor(x, y, monitor.width, monitor.height);
    this.renderer.setScissorTest(true);
    try {
      this.visuals.render(this.scene,
        tactical?this.routingWorld.getCamera(this.routing.camera,monitor.width/monitor.height):this.securityWorld.getCamera(this.security.cameraId, monitor.width / monitor.height), elapsed);
    } finally {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, canvas.width, canvas.height);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => startLocalizedGame(() => {
  new LemburTerakhirGame();
}));
