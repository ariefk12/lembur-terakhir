/** Authored points for the continuous Kursi G-13 wing. */
export const AULA_CHAIR = {x:-33,z:37.5};
export const AULA_SPOTS = [{x:-48,z:37},{x:-45,z:37},{x:-42,z:37}] as const;
export const AULA_PEEK = {x:-25.8,y:1.5,z:37.6,radius:1.9};
export const AULA_PANEL = {x:-24.5,y:2.4,z:31.5,radius:1.8};
export const AULA_LEVER = {x:-49,y:1.2,z:40.3,radius:1.8};
export const AULA_SHEET = {x:-46,y:1.2,z:45,radius:1.5};
export const AULA_LATCH = {x:-30,y:1.3,z:46.2,radius:1.4};
export const AULA_SET = {x:-46,z:41.1,radius:2.5};
export const AULA_FLOOR_HEIGHT = .7;
export const AULA_RAMP = {minX:-25.65,maxX:-23.35,minZ:34,maxZ:38.2};

/** Camera height follows the visible ramp. Floors stay outside 2D collision lists. */
export function aulaGroundHeightAt(player:{x:number;z:number}):number {
  if(player.x < -27 || player.x > -21.6) return 0;
  if(player.z >= 29.6 && player.z <= 34) return AULA_FLOOR_HEIGHT;
  if(player.x >= AULA_RAMP.minX && player.x <= AULA_RAMP.maxX && player.z > 34 && player.z < AULA_RAMP.maxZ) {
    return AULA_FLOOR_HEIGHT * (AULA_RAMP.maxZ-player.z)/(AULA_RAMP.maxZ-AULA_RAMP.minZ);
  }
  return 0;
}
