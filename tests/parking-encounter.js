import { Clock, Vector3 } from 'three';
import { checkpoint, profile } from './checkpoint-fixture';
import { checkpointProfileStamp } from '../src/checkpoint';
import { createEpisode } from '../src/episode';
import { gameStorage, createScopedStorage } from '../src/game-storage';
import { captureGhosts, GHOST_ANOMALIES } from '../src/ghost-world';
import { getRoomAt } from '../src/rooms';
import { SaveSlotStore } from '../src/save-slots';
import { SpatialAudio } from '../src/spatial-audio';

Object.defineProperty(window, 'localStorage', {
  value: createScopedStorage(() => sessionStorage, crypto.randomUUID() + ':'),
});
const player = { ...profile, totalWins: 0, totalFloorsCleared: 0, emergencyLoanClaimed: false };
gameStorage.setItem('lembur_terakhir_player_profile_v3', JSON.stringify(player));
gameStorage.setItem('lembur_terakhir_graphics_quality_v4', 'low');
const slots = new SaveSlotStore(gameStorage);
const initial = checkpoint(100);
initial.profileStamp = checkpointProfileStamp(player);
Object.assign(initial.config, { episodeMode: true, graphicsQuality: 'low', difficulty: 'story' });
initial.game.playerPos = { x: -4, z: 36.2, yaw: -Math.PI / 2 };
initial.game.isAudioMuted = false;
initial.extras.episode = { ...createEpisode('parkir-qa', 'story', true), register: true };
if (!slots.write(initial)) throw Error('Could not seed the Parkir checkpoint');

// Only explicit steps advance the clock. The production game still handles input,
// frame updates, world collisions, rendering, and audio through its usual entry point.
let delta = 0;
let captionNow;
const wallNow = performance.now.bind(performance);
Clock.prototype.getDelta = function () {
  const elapsed = delta;
  delta = 0;
  this.elapsedTime += elapsed;
  return elapsed;
};

const parking = GHOST_ANOMALIES.find(ghost => ghost.id === 'hantu_pocong_parkir');
let office, renderedModel, modelDraws = 0;
const apply = parking.apply;
parking.apply = context => {
  const cleanup = apply(context);
  office = context;
  return cleanup;
};

const audio = [];
const captionCues = [];
let captionWrites = 0;
let activeStarts;
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...args) {
  start.apply(this, args);
  activeStarts?.push(this.buffer?.sampleRate ?? 0);
};
const play = SpatialAudio.prototype.play;
function captionText() {
  const caption = document.getElementById('lt-audio-caption');
  return caption?.checkVisibility() ? caption.textContent : null;
}
SpatialAudio.prototype.play = function (cue) {
  if (cue.source !== 'ghost:land' && cue.source !== 'ghost:cloth') return play.call(this, cue);
  const starts = [];
  activeStarts = starts;
  try {
    const played = play.call(this, cue);
    audio.push({ type: cue.type, source: cue.source, intensity: cue.intensity,
      position: [cue.position.x, cue.position.y, cue.position.z], played, starts });
    if (captionNow !== undefined) {
      captionCues.push({ receiver: this, cue: { ...cue, position: { ...cue.position } },
        at: captionNow, text: captionText(), played, starts: starts.length });
    }
    return played;
  } finally {
    activeStarts = undefined;
  }
};

function sample() {
  const actor = office?.props.anomalyContainer.getObjectByName(parking.id);
  if (!actor) return null;
  const camera = office.camera;
  const model = actor.getObjectByName('Parking shroud');
  if (model && model !== renderedModel) {
    renderedModel = model;
    modelDraws = 0;
    model.traverse(node => {
      if (node.isMesh) node.onAfterRender = () => { modelDraws++; };
    });
  }
  const shroud = model?.getObjectByName('ShroudPose');
  const state = captureGhosts(office.props.anomalyContainer).find(ghost => ghost.id === parking.id).state;
  const gaze = camera.getWorldDirection(new Vector3()).dot(actor.position.clone().setY(1.5).sub(camera.position).normalize());
  return {
    mode: state.brain.mode, hopLeft: state.brain.hopLeft, time: state.brain.age,
    position: [actor.position.x, actor.position.z], player: [camera.position.x, camera.position.z],
    room: getRoomAt(camera.position.x, camera.position.z), gaze,
    visible: actor.visible, model: !!shroud, modelDraws, lift: shroud?.getWorldPosition(new Vector3()).y,
    heightScale: shroud?.scale.y, reduced: office.getEncounterSettings().reducedEffects,
    audio: audio.length, landings: audio.filter(cue => cue.type === 'landing').length,
  };
}

window.fixture = {
  sample,
  audio: () => audio.slice(),
  reseed: (muted = false) => slots.write({ ...initial, game: { ...initial.game, isAudioMuted: muted } }),
  beginCaptionClock: () => {
    captionNow = wallNow();
    performance.now = () => captionNow;
    new MutationObserver(changes => { captionWrites += changes.length; })
      .observe(document.getElementById('lt-audio-caption'), { childList: true });
  },
  advanceCaptionClock: ms => { captionNow += ms; },
  caption: () => ({ text: captionText(), writes: captionWrites }),
  captionCues: () => captionCues.map(({ cue, at, text, played, starts }) => ({ kind: cue.type, at, text, played, starts })),
  repeatCue: kind => {
    const previous = captionCues.findLast(entry => entry.cue.type === kind);
    return play.call(previous.receiver, previous.cue);
  },
  frame: async (elapsed = 0.05) => {
    delta = elapsed;
    if (captionNow !== undefined) captionNow += elapsed * 1000;
    await new Promise(requestAnimationFrame);
    if (delta) throw Error('The production game did not consume the requested frame');
    return sample();
  },
};
