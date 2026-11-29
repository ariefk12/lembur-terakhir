import * as THREE from 'three';

export type PhotoCheckReason =
  | 'captured'
  | 'normal_floor'
  | 'too_far'
  | 'out_of_frame'
  | 'behind_wall';

export interface PhotoCheckInput {
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3 | null;
  colliders: THREE.Box3[];
  hasAnomaly: boolean;
  maxDistance?: number;
  ndcMargin?: number;
}

export interface PhotoCheckResult {
  captured: boolean;
  framed: boolean;
  occluded: boolean;
  distance: number;
  ndcX: number;
  ndcY: number;
  reason: PhotoCheckReason;
}

export interface EmfCheckInput {
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3 | null;
  hasAnomaly: boolean;
  elapsed: number;
  colliders: THREE.Box3[];
  boostRange?: boolean;
}

// Reusable scratch math objects to keep per-frame EMF polling allocation-free.
const _camPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();
const _ray = new THREE.Ray();
const _hitDistances: number[] = [];

function isFiniteVec3(v: THREE.Vector3 | null | undefined): v is THREE.Vector3 {
  return Boolean(v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z));
}

function isStructuralTallCollider(box: THREE.Box3, requireMinHeight: boolean): boolean {
  if (box.isEmpty()) return false;
  if (box.max.y < 1.9) return false;
  if (requireMinHeight && box.max.y - box.min.y < 1.5) return false;
  return true;
}

/**
 * Verifies whether the player's camera genuinely frames the active anomaly
 * within range, reticle tolerance, and unoccluded structural line-of-sight.
 */
export function checkAnomalyPhotoFraming(input: PhotoCheckInput): PhotoCheckResult {
  if (!input.hasAnomaly || !isFiniteVec3(input.target)) {
    return {
      captured: false,
      framed: false,
      occluded: false,
      distance: 0,
      ndcX: 0,
      ndcY: 0,
      reason: 'normal_floor',
    };
  }

  input.camera.updateMatrixWorld(true);
  input.camera.getWorldPosition(_camPos);
  input.camera.getWorldDirection(_camForward);

  _toTarget.copy(input.target).sub(_camPos);
  const distance = _toTarget.length();
  const maxDistance = input.maxDistance ?? 18.0;
  const ndcMargin = input.ndcMargin ?? 0.68;

  if (distance < 0.001) {
    return {
      captured: true,
      framed: true,
      occluded: false,
      distance,
      ndcX: 0,
      ndcY: 0,
      reason: 'captured',
    };
  }

  _rayDir.copy(_toTarget).divideScalar(distance);
  const inFront = _rayDir.dot(_camForward) > 0.1;

  _projVec.copy(input.target).project(input.camera);
  const ndcX = Number.isFinite(_projVec.x) ? _projVec.x : 0;
  const ndcY = Number.isFinite(_projVec.y) ? _projVec.y : 0;
  const inFrame =
    inFront &&
    Number.isFinite(_projVec.z) &&
    _projVec.z >= -1 &&
    _projVec.z <= 1 &&
    Math.abs(ndcX) <= ndcMargin &&
    Math.abs(ndcY) <= ndcMargin;

  if (!inFront) {
    return {
      captured: false,
      framed: false,
      occluded: false,
      distance,
      ndcX,
      ndcY,
      reason: 'out_of_frame',
    };
  }

  if (distance > maxDistance) {
    return {
      captured: false,
      framed: inFrame,
      occluded: false,
      distance,
      ndcX,
      ndcY,
      reason: 'too_far',
    };
  }

  if (!inFrame) {
    return {
      captured: false,
      framed: false,
      occluded: false,
      distance,
      ndcX,
      ndcY,
      reason: 'out_of_frame',
    };
  }

  // Clamp occlusion ray segment to [0.15, max(0.2, distance - 0.55)] so props mounted
  // flush against a wall are never self-occluded by the wall immediately behind them.
  const minHitDist = 0.15;
  const maxHitDist = Math.min(distance - 0.02, Math.max(0.2, distance - 0.55));
  let occluded = false;

  if (maxHitDist > minHitDist) {
    _ray.set(_camPos, _rayDir);
    for (let i = 0; i < input.colliders.length; i++) {
      const box = input.colliders[i];
      if (!isStructuralTallCollider(box, true)) continue;
      if (_ray.intersectBox(box, _hitPoint)) {
        const hitDist = _camPos.distanceTo(_hitPoint);
        if (hitDist > minHitDist && hitDist < maxHitDist) {
          occluded = true;
          break;
        }
      }
    }
  }

  if (occluded) {
    return {
      captured: false,
      framed: true,
      occluded: true,
      distance,
      ndcX,
      ndcY,
      reason: 'behind_wall',
    };
  }

  return {
    captured: true,
    framed: true,
    occluded: false,
    distance,
    ndcX,
    ndcY,
    reason: 'captured',
  };
}

/**
 * Computes a 0..5 EMF meter reading attenuated by structural walls between the
 * camera and the anomaly focus point, with directional sweep weighting.
 */
export function computeOccludedEmfLevel(input: EmfCheckInput): number {
  const { camera, target, hasAnomaly, elapsed, colliders, boostRange } = input;

  if (!hasAnomaly || !isFiniteVec3(target)) {
    return Math.sin(elapsed * 0.85) * Math.cos(elapsed * 0.37) > 0.45 ? 1 : 0;
  }

  camera.updateMatrixWorld(true);
  camera.getWorldPosition(_camPos);
  camera.getWorldDirection(_camForward);

  const dx = target.x - _camPos.x;
  const dz = target.z - _camPos.z;
  const distXZ = Math.hypot(dx, dz);

  _toTarget.copy(target).sub(_camPos);
  const dist3D = _toTarget.length();

  let wallCount = 0;
  const minSegDist = 0.2;
  const maxSegDist = Math.min(dist3D - 0.02, Math.max(0.25, dist3D - 0.55));

  if (dist3D > 0.01 && maxSegDist > minSegDist) {
    _rayDir.copy(_toTarget).divideScalar(dist3D);
    _ray.set(_camPos, _rayDir);
    _hitDistances.length = 0;

    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (!isStructuralTallCollider(box, false)) continue;
      if (_ray.intersectBox(box, _hitPoint)) {
        const hitDist = _camPos.distanceTo(_hitPoint);
        if (hitDist > minSegDist && hitDist < maxSegDist) {
          _hitDistances.push(hitDist);
        }
      }
    }

    if (_hitDistances.length > 0) {
      _hitDistances.sort((a, b) => a - b);
      let lastHit = -Infinity;
      for (let i = 0; i < _hitDistances.length; i++) {
        const d = _hitDistances[i];
        if (d - lastHit >= 0.4) {
          wallCount += 1;
          lastHit = d;
          if (wallCount >= 4) break;
        }
      }
      _hitDistances.length = 0;
    }
  }

  // Directional sweep bonus: facing the target reduces effective distance slightly,
  // while facing away adds a 1.1m penalty so players can sweep rooms to triangulate.
  let directionalDist = distXZ;
  const fwdXZLen = Math.hypot(_camForward.x, _camForward.z);
  if (distXZ > 0.05 && fwdXZLen > 0.01) {
    const dotXZ = (_camForward.x * dx + _camForward.z * dz) / (fwdXZLen * distXZ);
    if (dotXZ >= 0.45) {
      directionalDist = distXZ * 0.92;
    } else if (dotXZ <= -0.35) {
      directionalDist = distXZ + 1.1;
    } else {
      const t = (dotXZ + 0.35) / 0.8;
      const awayDist = distXZ + 1.1;
      const towardDist = distXZ * 0.92;
      directionalDist = awayDist + (towardDist - awayDist) * t;
    }
  }

  const effectiveDistance = directionalDist + wallCount * 2.4;
  const rangeMult = boostRange ? 1.25 : 1.0;

  if (effectiveDistance < 1.8 * rangeMult) return 5;
  if (effectiveDistance < 3.1 * rangeMult) return 4;
  if (effectiveDistance < 4.8 * rangeMult) return 3;
  if (effectiveDistance < 7.8 * rangeMult) return 2;
  if (effectiveDistance < 12.5 * rangeMult) return 1;
  return Math.sin(elapsed * 1.1) > 0.3 ? 1 : 0;
}
