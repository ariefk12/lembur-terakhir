import * as THREE from 'three';

/**
 * Draw-time instancing for repeated props.
 *
 * Much of the complex is built from one shared unit box scaled into shelves,
 * rails, slats and door leaves. Each of those meshes used to cost its own draw
 * call. For a single draw, this batcher groups visible, opaque meshes that share
 * the same geometry and material, hides the originals, and renders one
 * InstancedMesh per group using the meshes' current world matrices. Afterwards
 * the originals are made visible again and the proxies leave the scene.
 *
 * Nothing about the authored objects changes between frames: identities,
 * parents, transforms, raycasts, anomaly material edits and save data are all
 * untouched. Only what reaches the GPU is merged.
 */
const MIN_GROUP = 4;
const DEFAULT_BEFORE_RENDER = THREE.Object3D.prototype.onBeforeRender;

interface Proxy { mesh: THREE.InstancedMesh; capacity: number; usedAt: number }

export class RenderBatcher {
  private proxies = new Map<number, Proxy>();
  private groups = new Map<number, THREE.Mesh[]>();
  private active: THREE.InstancedMesh[] = [];
  private hidden: THREE.Object3D[] = [];
  private lastBatched = 0;
  private lastDraws = 0;
  private frame = 0;
  private frustum = new THREE.Frustum();
  private projection = new THREE.Matrix4();
  private planes = new Float32Array(24);
  /** Conservative world radius per mesh (bounding sphere incl. its offset, times max scale). */
  private radii = new WeakMap<THREE.Mesh, number>();
  /** Scenes where batching recently merged too few meshes to pay for itself: skip until this frame. */
  private restUntil = new WeakMap<THREE.Scene, number>();
  enabled = true;

  /** Can this mesh be drawn as one instance of a shared proxy? */
  static eligible(object: THREE.Object3D, cameraLayers: THREE.Layers): object is THREE.Mesh {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return false;
    if (Array.isArray(mesh.material) || !mesh.material || mesh.material.transparent || mesh.material.userData?.noBatch) return false;
    if (mesh.renderOrder !== 0 || mesh.frustumCulled === false || mesh.userData.noBatch) return false;
    if (mesh.onBeforeRender !== DEFAULT_BEFORE_RENDER || mesh.morphTargetInfluences) return false;
    if (!mesh.layers.test(cameraLayers)) return false;
    return Boolean(mesh.geometry?.attributes?.position);
  }

  /** Group the visible candidates inside the view frustum and swap them for proxies. */
  apply(scene: THREE.Scene, camera: THREE.Camera, candidates: THREE.Mesh[]): void {
    this.lastBatched = 0; this.lastDraws = 0;
    // Drop proxies (and their references to chapter geometry) that have not drawn for ~10 s.
    if (++this.frame % 600 === 0) for (const [key, entry] of this.proxies) {
      if (this.frame - entry.usedAt > 600) { entry.mesh.dispose(); this.proxies.delete(key); this.groups.delete(key); }
    }
    if (!this.enabled || candidates.length < MIN_GROUP) return;
    if ((this.restUntil.get(scene) ?? 0) > this.frame) return;
    // Cheap frustum test: world origin of the mesh against the six planes, padded by a cached
    // conservative radius (no per-frame bounding-sphere transform).
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projection);
    const p = this.planes;
    this.frustum.planes.forEach((plane, i) => { p[i * 4] = plane.normal.x; p[i * 4 + 1] = plane.normal.y; p[i * 4 + 2] = plane.normal.z; p[i * 4 + 3] = plane.constant; });
    for (const list of this.groups.values()) list.length = 0;
    for (const mesh of candidates) {
      if (!mesh.visible) continue; // culled for distance this frame
      const geometry = mesh.geometry;
      let radius = this.radii.get(mesh);
      if (radius === undefined) {
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const sphere = geometry.boundingSphere!;
        radius = (sphere.radius + sphere.center.length()) * mesh.matrixWorld.getMaxScaleOnAxis() + 0.05;
        this.radii.set(mesh, radius);
      }
      const e = mesh.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
      if (p[0] * x + p[1] * y + p[2] * z + p[3] < -radius || p[4] * x + p[5] * y + p[6] * z + p[7] < -radius
        || p[8] * x + p[9] * y + p[10] * z + p[11] < -radius || p[12] * x + p[13] * y + p[14] * z + p[15] < -radius
        || p[16] * x + p[17] * y + p[18] * z + p[19] < -radius || p[20] * x + p[21] * y + p[22] * z + p[23] < -radius) continue;
      const material = mesh.material as THREE.Material;
      const key = geometry.id * 4194304 + material.id * 4 + (mesh.castShadow ? 2 : 0) + (mesh.receiveShadow ? 1 : 0);
      let list = this.groups.get(key);
      if (!list) { list = []; this.groups.set(key, list); }
      list.push(mesh);
    }
    for (const [key, list] of this.groups) {
      if (list.length < MIN_GROUP) continue;
      const first = list[0];
      const proxy = this.proxy(key, first, list.length);
      const array = proxy.instanceMatrix.array as Float32Array;
      for (let i = 0; i < list.length; i++) {
        const source = list[i].matrixWorld.elements;
        const offset = i * 16;
        for (let j = 0; j < 16; j++) array[offset + j] = source[j];
        list[i].visible = false;
        this.hidden.push(list[i]);
      }
      proxy.count = list.length;
      proxy.instanceMatrix.clearUpdateRanges();
      proxy.instanceMatrix.addUpdateRange(0, list.length * 16);
      proxy.instanceMatrix.needsUpdate = true;
      proxy.castShadow = first.castShadow;
      proxy.receiveShadow = first.receiveShadow;
      scene.add(proxy);
      this.active.push(proxy);
      this.lastBatched += list.length;
      this.lastDraws++;
    }
    // Merging fewer than ~40 meshes saves less than the bookkeeping costs on a slow CPU: rest a while.
    if (this.lastBatched - this.lastDraws < 40) this.restUntil.set(scene, this.frame + 90);
  }

  /** Put every original back exactly as it was and take the proxies out of the scene. */
  restore(scene: THREE.Scene): void {
    for (const mesh of this.hidden) mesh.visible = true;
    this.hidden.length = 0;
    for (const proxy of this.active) scene.remove(proxy);
    this.active.length = 0;
  }

  stats(): { batchedMeshes: number; proxyDraws: number } { return { batchedMeshes: this.lastBatched, proxyDraws: this.lastDraws }; }

  private proxy(key: number, sample: THREE.Mesh, count: number): THREE.InstancedMesh {
    let entry = this.proxies.get(key);
    if (entry && (entry.capacity < count || entry.mesh.geometry !== sample.geometry || entry.mesh.material !== sample.material)) {
      entry.mesh.dispose();
      entry = undefined;
    }
    if (!entry) {
      const capacity = Math.max(16, 1 << Math.ceil(Math.log2(count)));
      const mesh = new THREE.InstancedMesh(sample.geometry, sample.material, capacity);
      mesh.name = 'lemburBatchProxy';
      mesh.frustumCulled = false; // members were frustum-tested individually
      mesh.matrixAutoUpdate = false;
      mesh.userData.noCull = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      entry = { mesh, capacity, usedAt: this.frame };
      this.proxies.set(key, entry);
    }
    entry.usedAt = this.frame;
    return entry.mesh;
  }

  /** Release GPU buffers of proxies whose geometry or material has been disposed by a chapter. */
  clear(): void {
    for (const entry of this.proxies.values()) entry.mesh.dispose();
    this.proxies.clear();
    this.groups.clear();
  }
}
