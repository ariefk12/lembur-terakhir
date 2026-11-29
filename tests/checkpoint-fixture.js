import { checkpointProfileStamp } from '../src/checkpoint';
import { createTeamState } from '../src/crew';
import { createCrisisState } from '../src/crisis';
import { createInvestigationState } from '../src/investigation';
import { createNightwatchState } from '../src/nightwatch';
import { createPowerState } from '../src/power';
import { createSecurityState } from '../src/security';
import { ROOM_DOORS } from '../src/rooms';

export const profile = { walletRp: 50, achievements: [], ownedPerks: [], activePerks: [], unlockedBadges: [], unlockedEndings: [] };
export function checkpoint(savedAt, floor = 1) {
  const pos = { x: 1, z: 5, yaw: 0 };
  return {
    version: 1, runId: 'backup-test', savedAt, profileStamp: checkpointProfileStamp(profile),
    config: { companyName: 'Office', bossName: 'Boss', playerName: 'Tester', gameMode: 'normal', challengeSeed: 'backup' },
    game: {
      phase: 'playing', gameMode: 'normal', challengeSeed: 'backup', floor, playerPos: pos, sanity: 100, caffeine: 100,
      flashlightMode: 'off', hasAnomaly: false, activeAnomalyId: null, missedAnomalyIds: [], discoveredAnomalyIds: [],
      newAchievementIds: [], history: [], activePerks: [], unlockedBadges: [], taskCompleted: false, coffeeDrunkOnFloor: false,
      vendingUsedOnFloor: false, fingerprintScannedOnFloor: false, stressShieldActive: false, phoneRinging: false,
      phoneAnsweredOnFloor: false, lockerLootedOnFloor: false, sidakActive: false, cameraBattery: 2, photosTaken: 0,
      anomalyPhotosCaptured: 0, overtimeBonusRp: 0, speedBuffRemainingSec: 0, falseAlarms: 0, correctDecisions: 0,
      wrongDecisions: 0, revisionsCompleted: 0, coffeesConsumed: 0, totalFloorsVisited: 1, correctStreak: 0, bestStreak: 0,
      sidakWarningSec: 0, team: { ...createTeamState(), floor }, crisis: { ...createCrisisState(), floor },
      investigation: createInvestigationState(),
    },
    nightwatch: { ...createNightwatchState(), floor }, power: { ...createPowerState(), floor },
    security: { ...createSecurityState(), floor }, extras: {},
    actors: { version: 1, variantKey: 'default', enemy: pos, crew: { mira: pos, anton: pos, tia: pos } },
    doors: ROOM_DOORS.map(({id}) => ({ id, open: false, blocked: false, amount: 0 })),
    telemetry: { elapsed: 0, simulationElapsed: 0, penalties: 0, bossPassedCount: 0, heartbeatTimer: 0, nightwatchAudioSec: 0,
      emfBeepTimer: 0, phoneRingTimer: 0, blackoutDelay: 0, blackoutRemaining: 0, sidakDelay: 0, sidakGrace: 0, floorSeedNonce: 0,
      minSanity: 100, runUsedAnomalyIds: [], masDikaTalkFloors: [], photoBonusClaimed: false, sidakPenaltyApplied: false,
      bossRestart: false, hiddenFlashlight: null },
  };
}
