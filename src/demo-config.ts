/** A repeatable playtest route. Full-game modes and their saves stay unchanged. */
export const IS_DEMO = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('demo') === '1';
export { version as DEMO_BUILD } from '../package.json';
/** The full game opens with a visible ghost; haunted=0 explicitly selects the safe opening. */
export const HAUNTED_OPENING = !IS_DEMO && typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('haunted') !== '0';
export const DEMO_SEED = 'DEMO-V18-1';
export const DEMO_START_FLOOR = 5;
export const DEMO_DECISIONS = 4;
export const DEMO_STORAGE_PREFIX = 'lt_demo_v1:';
export type DemoOutcome = 'completed' | 'failed' | 'quit';

// Baseline → obvious change → unchanged office → character encounter.
// Keep these stable between testers; do not expose the answers in the player UI.
export function demoAnomalyForFloor(floor: number): string | null {
  if (floor === 4) return 'monitor_merah_revisi_v99';
  if (floor === 2) return 'pocong_lanyard_meeting';
  return null;
}

export function gameRoute(demo: boolean): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (demo) url.searchParams.set('demo', '1');
  return `${url.pathname}${url.search}`;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
export const IS_PORTAL_ARCADE = env.VITE_PORTAL_ARCADE === '1';
export const EPISODE_DEFAULT = !IS_DEMO && !IS_PORTAL_ARCADE && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("classic") !== "1" && new URLSearchParams(window.location.search).get("haunted") !== "0";
