import * as THREE from 'three';
import { isWalkableFootprint } from './rooms';
import { FlashlightMode, GraphicsQuality, Interactable, SoundType } from './types';
import { getRoomSurface, type ComfortSettings, type FootstepSurface } from './comfort';
import { flashlightRig, getFlashlightCookie } from './flashlight-rig';

export interface ControlsCallbacks {
  onInteract: (target: Interactable) => void;
  onCourtTap?: (side:'left'|'right') => boolean;
  onHoverInteractable: (target: Interactable | null) => void;
  playSound: (type: SoundType) => void;
  playFootstep?: (sprinting: boolean, surface: FootstepSurface) => void;
  onToggleFlashlight?: (isOn: boolean) => void;
  onToggleUvLight?: (isUvOn: boolean, mode: FlashlightMode) => void;
  onFlashlightModeChange?: (mode: FlashlightMode) => void;
  onTakePhoto?: () => void;
  onSprintChange?: (isSprinting: boolean) => void;
  onSwitchRadio?: () => void;
}

export interface StealthState {
  crouching:boolean;peeking:-1|0|1;eyeHeight:number;noise:number;moving:boolean;sprinting:boolean;canStand:boolean;
}
export interface StealthSnapshot {version:1;crouching:boolean}

export class FirstPersonControls {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;
  private callbacks: ControlsCallbacks;

  public enabled = false;
  public isFlashlightOn = true;
  public flashlightMode: FlashlightMode = 'normal';
  private preUvMode: 'off' | 'normal' = 'normal';
  public isMobileSprintActive = false;
  public autoSprintSuppressed = false;
  public lookSensitivity = 1.0;

  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private flashlightColorHex = 0xfff7e6;
  /** Mode intensity before the hand-held flicker multiplier is applied. */
  private flashlightBaseIntensity = 4.2;
  private readonly flashlightAim = new THREE.Vector3();

  // Euler angles (YXZ order for FPS camera)
  private yaw = 0;
  private pitch = 0;
  private lookRevision = 0;

  // Smooth 180-degree Quick-Turn state (v5.0)
  private quickTurnActive = false;
  private quickTurnStartYaw = 0;
  private quickTurnTargetYaw = 0;
  private quickTurnElapsed = 0;
  private readonly quickTurnDuration = 0.22;

  // Movement state
  private keys: Record<string, boolean> = {};
  private gamepadSprintActive = false;
  private prevGamepadButtons: boolean[] = [];
  private mobileMoveVector = new THREE.Vector2(0, 0);
  private velocity = new THREE.Vector3();
  private movingNow = false;
  private crouching = false;
  private peek: -1|0|1 = 0;
  private peekOffset = new THREE.Vector3();
  private currentEyeHeight = 1.65;
  private groundHeight = 0;
  private movementLocked = false;
  private noiseLevel = 0;
  private underCover = false;

  // Head bobbing & footstep timer
  private bobTimer = 0;
  private stepAccumulator = 0;
  private readonly baseEyeHeight = 1.65;
  private reducedEffects = false;
  private surface: FootstepSurface = 'tile';
  // Camera feel (visual only: pitch/yaw/position used by gameplay are untouched).
  private feelTime = 0;
  private bobWeight = 0;
  private strafeRoll = 0;
  private impulse = 0;
  private wasMoving = false;
  private settleTime = 9;
  private settleAmount = 0;
  private turnLean = 0;
  private lastFeelYaw: number | null = null;

  // World collision & interactables
  private roomBounds = {
    minX: -9.2,
    maxX: 9.2,
    minZ: -9.2,
    maxZ: 9.2,
  };
  private colliders: THREE.Box3[] = [];
  private isWalkable = isWalkableFootprint;
  private interactables: Interactable[] = [];
  private targetsById = new Map<string, Interactable>();
  private readonly touchHUD = window.matchMedia('(pointer: coarse)').matches;
  private activeInteractable: Interactable | null = null;
  private activeInteractableText = '';
  private preferredInteractableId:string|null=null;
  private preferredInteractableRemaining=0;
  private targetPicker:HTMLButtonElement|null=null;
  private outlinedTarget: Interactable | null = null;
  private targetPickerKey='';

  // Desktop mouse drag fallback when PointerLock isn't active
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Multi-touch tracking by touch.identifier (so left thumb joystick + right thumb look work simultaneously!)
  private lookTouchId: number | null = null;
  private lookTouchStartX = 0;
  private lookTouchStartY = 0;
  private lookTouchLastX = 0;
  private lookTouchLastY = 0;
  private lookTouchStartTime = 0;
  private lookTouchMovedDistance = 0;

  constructor(
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    domElement: HTMLElement,
    callbacks: ControlsCallbacks
  ) {
    this.camera = camera;
    this.domElement = domElement;
    this.callbacks = callbacks;

    this.camera.rotation.order = 'YXZ';

    // Setup player flashlight (SpotLight attached to camera position/direction)
    this.flashlight = new THREE.SpotLight(0xfff7e6, 4.2, 20, Math.PI / 4.2, 0.5, 1.25);
    this.flashlight.castShadow = false;
    this.flashlight.shadow.mapSize.set(1024, 1024);
    this.flashlight.shadow.camera.near = 0.15;
    this.flashlight.shadow.camera.far = 20;
    this.flashlight.shadow.bias = -0.0003;
    this.flashlight.shadow.normalBias = 0.025;
    this.flashlightTarget = new THREE.Object3D();
    scene.add(this.flashlight);
    scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.bindEvents();
  }

  public setWorldData(
    colliders: THREE.Box3[],
    interactables: Interactable[],
    roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number },
    isWalkable: (x:number,z:number,radius?:number)=>boolean = isWalkableFootprint
  ): void {
    this.colliders = colliders;
    this.interactables = interactables;
    this.targetsById = new Map(interactables.map(item => [item.id, item]));
    this.isWalkable = isWalkable;
    if (roomBounds) {
      this.roomBounds = roomBounds;
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    // A single spotlight shadow in Ultra, instead of multiple six-face point shadows.
    this.flashlight.castShadow = quality === 'high';
    // The LED cookie needs the shadow pass, so it only exists on Ultra.
    this.flashlight.map = quality === 'high' ? getFlashlightCookie() : null;
    this.flashlight.shadow.needsUpdate = true;
  }

  public setComfortSettings(settings: Pick<ComfortSettings, 'reducedEffects'>): void {
    this.reducedEffects = settings.reducedEffects === true;
    flashlightRig.setReducedEffects(this.reducedEffects);
    if (this.reducedEffects) this.camera.position.y = this.groundHeight + (this.crouching ? 1 : this.baseEyeHeight);
  }
  public setMovementLocked(locked:boolean):void {
    this.movementLocked=locked;
    if(locked){this.removePeekOffset();this.peek=0;}
  }
  public setGroundHeight(height:number):void {
    const next=Number.isFinite(height)?height:0;
    this.camera.position.y+=next-this.groundHeight;
    this.groundHeight=next;
    this.updateFlashlightTransform();
  }
  public setSurface(room: string): void { this.surface = getRoomSurface(room); }

  public isCrouching():boolean {return this.crouching;}
  public setCrouching(active:boolean):boolean {
    if(this.movementLocked)return this.crouching;
    const p=this.getPlayerPos();
    if(!active&&this.checkCollision(p.x,p.z,1.83))return false;
    this.crouching=active;
    if(active){this.isMobileSprintActive=false;this.callbacks.onSprintChange?.(false);}
    return this.crouching;
  }
  public toggleCrouch():boolean {return this.setCrouching(!this.crouching);}
  public setPeek(side:-1|0|1):void {this.peek=this.movementLocked?0:side;}
  public getStealthState():StealthState {
    const p=this.getPlayerPos();
    return {crouching:this.crouching,peeking:this.peek,eyeHeight:this.currentEyeHeight,noise:this.noiseLevel,
      moving:this.movingNow,sprinting:this.isSprinting(),canStand:!this.checkCollision(p.x,p.z,1.83)};
  }
  public captureStealth():StealthSnapshot {return {version:1,crouching:this.crouching};}
  public restoreStealth(raw:unknown):boolean {
    if(!raw||typeof raw!=='object'||(raw as StealthSnapshot).version!==1||typeof (raw as StealthSnapshot).crouching!=='boolean')return false;
    this.removePeekOffset();this.peek=0;this.crouching=(raw as StealthSnapshot).crouching;
    this.currentEyeHeight=this.crouching?1:this.baseEyeHeight;this.camera.position.y=this.groundHeight+this.currentEyeHeight;return true;
  }
  private removePeekOffset():void {this.camera.position.sub(this.peekOffset);this.peekOffset.set(0,0,0);}
  private updatePeek():void {
    if(!this.peek)return;
    const offset=new THREE.Vector3(Math.cos(this.yaw)*this.peek*.32,0,-Math.sin(this.yaw)*this.peek*.32);
    let amount=0;
    for(let i=1;i<=8;i++){
      const point=this.camera.position.clone().addScaledVector(offset,i/8);
      if(!this.isWalkable(point.x,point.z,.09)||this.colliders.some(box=>!box.isEmpty()
        &&point.y+.09>box.min.y&&point.y-.09<box.max.y&&point.x+.09>box.min.x&&point.x-.09<box.max.x&&point.z+.09>box.min.z&&point.z-.09<box.max.z))break;
      amount=i/8;
    }
    this.peekOffset.copy(offset).multiplyScalar(amount);this.camera.position.add(this.peekOffset);
  }

  public clearInput(): void {
    this.removePeekOffset();this.peek=0;this.noiseLevel=0;this.camera.rotation.z=0;
    this.keys = {};
    this.velocity.set(0, 0, 0);
    this.mobileMoveVector.set(0, 0);
    this.isMobileSprintActive = false;
    this.movingNow = false;
    this.isDraggingLook = false;
    this.lookTouchId = null;
    this.quickTurnActive = false;
    this.activeInteractable = null;
    this.activeInteractableText = '';
    this.setOutlinedTarget(null);
    if(this.targetPicker)this.targetPicker.hidden=true;
    this.callbacks.onHoverInteractable(null);
    this.callbacks.onSprintChange?.(false);
  }

  /** The moving world validates its complete sweep before applying this displacement. */
  public applyWorldDisplacement(delta: {x:number;z:number}): void {
    if(!Number.isFinite(delta.x)||!Number.isFinite(delta.z))return;
    this.camera.position.x+=delta.x;this.camera.position.z+=delta.z;
    this.updateFlashlightTransform();
  }

  /** A deliberate change in view with no animated turn or movement. */
  public lookTowards(point:{x:number;z:number;y?:number}):void {
    this.yaw=Math.atan2(this.camera.position.x-point.x,this.camera.position.z-point.z);
    this.pitch=point.y===undefined?0:Math.atan2(point.y-this.camera.position.y,Math.hypot(point.x-this.camera.position.x,point.z-this.camera.position.z));
    this.quickTurnActive=false;
    this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
    this.updateFlashlightTransform();
  }

  public resetPose(position: THREE.Vector3, yawRadians: number): void {
    this.clearPreferredInteractable();
    this.removePeekOffset();this.peek=0;this.crouching=false;this.currentEyeHeight=this.baseEyeHeight;this.noiseLevel=0;
    this.camera.position.copy(position);
    this.groundHeight=0;this.movementLocked=false;
    this.camera.position.y = this.baseEyeHeight;
    this.yaw = yawRadians;
    this.pitch = 0;
    this.quickTurnActive = false;
    this.quickTurnElapsed = 0;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.velocity.set(0, 0, 0);
    this.keys = {};
    this.mobileMoveVector.set(0, 0);
    this.lookTouchId = null;
    this.updateFlashlightTransform();
  }

  /**
   * Smoothly rotates camera yaw by 180 degrees (Math.PI) over ~0.22s (anti-motion-sickness).
   */
  public quickTurn180(): void {
    if (!this.enabled || this.quickTurnActive) return;
    this.lookRevision++;
    this.quickTurnActive = true;
    this.quickTurnStartYaw = this.yaw;
    this.quickTurnTargetYaw = this.yaw + Math.PI;
    this.quickTurnElapsed = 0;
    navigator.vibrate?.(14);
    this.callbacks.playSound('quick_turn');
  }

  public setMobileMove(dx: number, dy: number): void {
    this.mobileMoveVector.set(dx, dy);
  }

  public setMobileSprint(active: boolean): void {
    this.isMobileSprintActive = active;
    this.callbacks.onSprintChange?.(this.isSprinting());
  }

  public toggleMobileSprint(): boolean {
    this.isMobileSprintActive = !this.isMobileSprintActive;
    this.callbacks.onSprintChange?.(this.isSprinting());
    return this.isMobileSprintActive;
  }

  public setAutoSprintSuppressed(suppressed: boolean): void {
    const next = Boolean(suppressed);
    if (this.autoSprintSuppressed === next) return;
    this.autoSprintSuppressed = next;
    this.callbacks.onSprintChange?.(this.isSprinting());
  }

  public setLookSensitivity(sens: number): void {
    this.lookSensitivity = Math.max(0.25, Math.min(3.0, sens));
  }

  public isSprinting(): boolean {
    if(this.crouching)return false;
    const sidakContainer =
      typeof document !== 'undefined' ? document.getElementById('game-container') : null;
    const suppressAutoSprint =
      this.autoSprintSuppressed || Boolean(sidakContainer?.classList.contains('is-sidak-alert'));
    const joyMag = this.mobileMoveVector.length();
    return Boolean(
      this.keys['ShiftLeft'] ||
        this.keys['ShiftRight'] ||
        this.isMobileSprintActive ||
        this.gamepadSprintActive ||
        (!suppressAutoSprint && joyMag > 0.88)
    );
  }

  public isMoving(): boolean {
    return this.movingNow;
  }

  public getLookRevision(): number { return this.lookRevision; }

  public addLookDelta(dx: number, dy: number): void {
    if (!this.enabled) return;
    if (Math.abs(dx)+Math.abs(dy)>0) this.lookRevision++;
    const baseSens = 0.0024 * this.lookSensitivity;
    if (!this.quickTurnActive) {
      this.yaw -= dx * baseSens;
    }
    this.pitch -= dy * baseSens;
    const maxPitch = Math.PI / 2 - 0.12;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  public getFlashlightMode(): FlashlightMode {
    return this.flashlightMode;
  }

  public setFlashlightTint(hex: number): void {
    this.flashlightColorHex = hex;
    if (this.flashlightMode === 'normal') {
      this.flashlight.color.setHex(hex);
    }
  }

  public setFlashlightMode(mode: FlashlightMode, silent = false): FlashlightMode {
    const wasUv = this.flashlightMode === 'uv';
    this.flashlightMode = mode;
    this.isFlashlightOn = mode !== 'off';

    if (mode === 'normal') {
      this.flashlight.color.setHex(this.flashlightColorHex);
      this.flashlightBaseIntensity = 4.2;
      this.flashlight.distance = 20;
      this.flashlight.angle = Math.PI / 4.2;
      this.flashlight.penumbra = 0.5;
    } else if (mode === 'uv') {
      this.flashlight.color.setHex(0xa855f7);
      this.flashlightBaseIntensity = 3.6;
      this.flashlight.distance = 20;
      this.flashlight.angle = Math.PI / 5.4;
      this.flashlight.penumbra = 0.35;
    } else {
      this.flashlightBaseIntensity = 0;
    }
    this.flashlight.intensity = this.flashlightBaseIntensity * flashlightRig.intensityScale;

    if (!silent) {
      this.callbacks.playSound(mode === 'uv' || wasUv ? 'uv_click' : 'click');
    }
    this.callbacks.onFlashlightModeChange?.(this.flashlightMode);
    return this.flashlightMode;
  }

  public toggleFlashlight(): boolean {
    const nextMode: FlashlightMode =
      this.flashlightMode === 'normal' ? 'off' : 'normal';
    this.setFlashlightMode(nextMode);
    this.callbacks.onToggleFlashlight?.(this.isFlashlightOn);
    return this.isFlashlightOn;
  }

  public toggleUvLight(): FlashlightMode {
    if (this.flashlightMode === 'uv') {
      this.setFlashlightMode(this.preUvMode);
    } else {
      this.preUvMode = this.flashlightMode === 'off' ? 'off' : 'normal';
      this.setFlashlightMode('uv');
    }
    this.callbacks.onToggleUvLight?.(
      this.flashlightMode === 'uv',
      this.flashlightMode
    );
    return this.flashlightMode;
  }

  public triggerCurrentInteractable(): void {
    if (!this.enabled) return;
    if (this.activeInteractable && this.activeInteractable.enabled !== false && this.hasClearInteractionPath(this.activeInteractable)) {
      navigator.vibrate?.(18);
      this.callbacks.playSound('click');
      this.callbacks.onInteract(this.activeInteractable);
    }
  }

  public getNearbyInteractables():Interactable[] {
    const p=this.getPlayerPos();const choices = this.interactables.filter(item=>item.enabled!==false
      &&Math.hypot(item.position.x-p.x,item.position.z-p.z)<=(item.radius||2.3)+.15&&this.hasClearInteractionPath(item))
      .sort((a,b)=>Math.hypot(a.position.x-p.x,a.position.z-p.z)-Math.hypot(b.position.x-p.x,b.position.z-p.z));
    for (const action of choices.filter(item => item.prioritizeOverSecondary)) {
      const alternateIndex = choices.findIndex(item => item.secondaryTo === action.id);
      const primaryIndex = choices.indexOf(action);
      if (alternateIndex >= 0 && alternateIndex < primaryIndex) {
        choices.splice(primaryIndex, 1);
        choices.splice(alternateIndex, 0, action);
      }
    }
    return choices;
  }
  private defaultAction(target: Interactable, extraReach: number): Interactable {
    if (!target.secondaryTo || target.id === this.preferredInteractableId) return target;
    const primary = this.targetsById.get(target.secondaryTo);
    if (!primary?.prioritizeOverSecondary || primary.enabled === false) return target;
    const { x, z } = this.camera.position;
    return Math.hypot(primary.position.x - x, primary.position.z - z) <= primary.radius + extraReach
      && this.hasClearInteractionPath(primary) ? primary : target;
  }
  public selectInteractable(id:string):boolean {
    const target=this.getNearbyInteractables().find(item=>item.id===id);if(!target)return false;
    this.preferredInteractableId=id;this.preferredInteractableRemaining=9;
    this.activeInteractable=target;this.activeInteractableText=`${target.label}\n${target.hint}`;
    this.callbacks.onHoverInteractable(target);return true;
  }
  public clearPreferredInteractable():void {this.preferredInteractableId=null;this.preferredInteractableRemaining=0;}
  public cycleInteractable(direction=1):boolean {
    if(!this.enabled)return false;
    const choices=this.getNearbyInteractables();
    if(choices.length<2)return false;
    const current=choices.findIndex(item=>item===this.activeInteractable);
    const index=(Math.max(0,current)+direction+choices.length)%choices.length;
    const selected=this.selectInteractable(choices[index].id);
    this.updateTargetPicker();
    return selected;
  }
  private setOutlinedTarget(target: Interactable | null): void {
    if (this.outlinedTarget === target) return;
    this.outlinedTarget?.setTargetOutline?.(false);
    this.outlinedTarget = target;
    target?.setTargetOutline?.(true);
  }

  private updateTargetPicker():void {
    const prompt=document.getElementById('lt-interact-prompt');
    if(!prompt)return;
    if(!this.targetPicker||!this.targetPicker.isConnected){
      this.targetPickerKey='';
      this.targetPicker=document.createElement('button');
      this.targetPicker.id='lt25-target-picker';this.targetPicker.type='button';
      this.targetPicker.className='lt-interact-hint';
      this.targetPicker.style.cssText='background:#304638;color:#e1e6c4;border:1px solid #8a9e7b;font-size:10px;min-height:32px;max-width:100%';
      this.targetPicker.addEventListener('pointerdown',event=>event.stopPropagation());
      this.targetPicker.addEventListener('keydown',event=>{
        if(event.code==='Enter'||event.code==='Space')event.stopPropagation();
      });
      this.targetPicker.addEventListener('click',event=>{event.stopPropagation();this.cycleInteractable();});
      prompt.append(this.targetPicker);
    }
    const choices=this.enabled&&this.activeInteractable?this.getNearbyInteractables():[];
    // Ringkas hides the large prompt. Near a bank of tools, keep the
    // existing target switcher next to the actual touch action instead.
    const nearbyTools = this.touchHUD && choices.length > 1 && choices.some(item => item.setTargetOutline);
    const row = nearbyTools && document.querySelector<HTMLElement>('.lt-mobile-main-row');
    if (row && this.targetPicker.parentElement !== row) {
      row.prepend(this.targetPicker);
      this.targetPicker.style.minHeight = '44px';
    } else if (!row && this.targetPicker.parentElement !== prompt) {
      prompt.append(this.targetPicker);
      this.targetPicker.style.minHeight = '32px';
    }
    this.setOutlinedTarget(this.touchHUD && this.activeInteractable?.setTargetOutline ? this.activeInteractable : null);
    this.targetPicker.hidden=choices.length<2;
    const index=choices.findIndex(item=>item===this.activeInteractable);
    const text=`${nearbyTools?'⇆':'Ganti sasaran'}${this.touchHUD?'':' [ ]'} · ${Math.max(1,index+1)}/${choices.length}`;
    if(text!==this.targetPickerKey){
      this.targetPickerKey=text;this.targetPicker.textContent=text;
      this.targetPicker.setAttribute('aria-label','Pilih sasaran berikutnya. Tekan Interaksi untuk menggunakan sasaran terpilih.');
    }
  }

  public getActiveInteractable(): Interactable | null {
    return this.activeInteractable;
  }

  public getPlayerPos(): { x: number; z: number; yaw: number } {
    return {
      x: this.camera.position.x-this.peekOffset.x,
      z: this.camera.position.z-this.peekOffset.z,
      yaw: this.yaw,
    };
  }

  public unlockPointer(): void {
    if (document.pointerLockElement) {
      try {
        const res = document.exitPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore pointer unlock errors
      }
    }
  }

  public requestPointerLock(): void {
    if (!this.enabled) return;
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) return;
    try {
      const req = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (req && typeof req.catch === 'function') {
        req.catch(() => {});
      }
    } catch {
      // Fallback to drag look on mobile/devices without pointer lock
    }
  }

  /**
   * Direct 3D Tap-to-Interact on Mobile/Touch screens:
   * Projects reachable interactables into Normalized Device Coordinates (NDC)
   * and triggers if the user tapped near an interactable on screen (or if an activeInteractable is already highlighted).
   */
  private handleCanvasTapToInteract(clientX: number, clientY: number): void {
    if (!this.enabled) return;

    const rect = this.domElement.getBoundingClientRect();
    const tapNdcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const tapNdcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    if(this.callbacks.onCourtTap?.(tapNdcX<0?'left':'right'))return;
    const camPos = this.camera.position;
    let tappedTarget: Interactable | null = null;
    let bestScreenDist = 0.38; // NDC radius tolerance (~19% of screen width)

    for (const item of this.interactables) {
      if (item.enabled === false) continue;
      const distXZ = Math.hypot(item.position.x - camPos.x, item.position.z - camPos.z);
      if (distXZ > (item.radius || 2.3) + 1.1) continue;
      if (!this.hasClearInteractionPath(item)) continue;

      const proj = item.position.clone().project(this.camera);
      if (proj.z > 1) continue; // Behind camera

      const screenDist = Math.hypot(proj.x - tapNdcX, proj.y - tapNdcY);
      if (screenDist < bestScreenDist) {
        bestScreenDist = screenDist;
        tappedTarget = item;
      }
    }

    if (tappedTarget) {
      navigator.vibrate?.(20);
      this.callbacks.playSound('click');
      this.callbacks.onInteract(this.defaultAction(tappedTarget, 1.1));
    } else if (this.activeInteractable && Math.hypot(tapNdcX, tapNdcY) < 0.45) {
      // Tapping near center of screen when prompt is active triggers interaction
      this.triggerCurrentInteractable();
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
      if(e.ctrlKey&&!['ControlLeft','ControlRight'].includes(e.code))return;
      if(e.code==='BracketRight'||e.code==='BracketLeft'){
        e.preventDefault();if(!e.repeat)this.cycleInteractable(e.code==='BracketRight'?1:-1);return;
      }
      this.keys[e.code] = true;
      if(['ControlLeft','ControlRight'].includes(e.code)){
        e.preventDefault();if(!e.repeat)this.toggleCrouch();return;
      }
      if(e.code==='KeyZ'||e.code==='KeyV'){e.preventDefault();this.setPeek(e.code==='KeyZ'?-1:1);return;}

      if (e.code === 'KeyE' || e.code === 'Enter') {
        if (e.repeat) return;
        if (this.activeInteractable) {
          e.preventDefault();
          this.triggerCurrentInteractable();
        }
      } else if (e.code === 'KeyF') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleFlashlight();
        }
      } else if (e.code === 'KeyU') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleUvLight();
        }
      } else if (e.code === 'KeyC' || e.code === 'KeyP') {
        e.preventDefault();
        this.callbacks.onTakePhoto?.();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        this.callbacks.onSwitchRadio?.();
      } else if (e.code === 'KeyQ' || e.code === 'KeyX') {
        if (!e.repeat) {
          e.preventDefault();
          this.quickTurn180();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if(e.code==='KeyZ'&&this.peek===-1||e.code==='KeyV'&&this.peek===1)this.peek=0;
    });

    // Mouse look via PointerLock or Drag
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.domElement) {
        this.addLookDelta(e.movementX, e.movementY);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.addLookDelta(dx * 1.3, dy * 1.3);
      }
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (isTouchDevice) return;

      if (document.pointerLockElement !== this.domElement) {
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.requestPointerLock();
      } else if (e.button === 0 && this.activeInteractable) {
        this.triggerCurrentInteractable();
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDraggingLook = false;
    });

    // Multi-touch Look & Tap-to-Interact on Canvas (tracks dedicated touch.identifier)
    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (this.lookTouchId === null) {
            this.lookTouchId = t.identifier;
            this.lookTouchStartX = t.clientX;
            this.lookTouchStartY = t.clientY;
            this.lookTouchLastX = t.clientX;
            this.lookTouchLastY = t.clientY;
            this.lookTouchStartTime = performance.now();
            this.lookTouchMovedDistance = 0;
            break;
          }
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener(
      'touchmove',
      (e) => {
        if (!this.enabled || this.lookTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lookTouchLastX;
            const dy = t.clientY - this.lookTouchLastY;
            this.lookTouchLastX = t.clientX;
            this.lookTouchLastY = t.clientY;
            this.lookTouchMovedDistance += Math.hypot(dx, dy);
            this.addLookDelta(dx * 1.65, dy * 1.65);
            break;
          }
        }
      },
      { passive: true }
    );

    const endLookTouch = (e: TouchEvent) => {
      if (this.lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.lookTouchId) {
          const elapsed = performance.now() - this.lookTouchStartTime;
          if (elapsed < 280 && this.lookTouchMovedDistance < 16) {
            this.handleCanvasTapToInteract(this.lookTouchStartX, this.lookTouchStartY);
          }
          this.lookTouchId = null;
          break;
        }
      }
    };

    this.domElement.addEventListener('touchend', endLookTouch, { passive: true });
    this.domElement.addEventListener('touchcancel', endLookTouch, { passive: true });
  }

  public update(
    dt: number,
    caffeineRatio = 1,
    speedBuffActive = false,
    perkSpeedMultiplier = 1.0
  ): void {
    this.removePeekOffset();
    if (!this.enabled) {
      this.setOutlinedTarget(null);
    if(this.targetPicker)this.targetPicker.hidden=true;
      this.movingNow = false;this.noiseLevel=0;
      if (this.activeInteractable !== null) {
        this.activeInteractable = null;
        this.activeInteractableText = '';
        this.callbacks.onHoverInteractable(null);
      }
      return;
    }

    const clampedDt = Math.min(dt, 0.1);
    this.preferredInteractableRemaining=Math.max(0,this.preferredInteractableRemaining-clampedDt);
    if(this.preferredInteractableRemaining===0)this.preferredInteractableId=null;
    const eyeTarget=this.crouching?1:this.baseEyeHeight;
    this.currentEyeHeight=THREE.MathUtils.lerp(this.currentEyeHeight,eyeTarget,Math.min(1,clampedDt*12));
    if(Math.abs(this.currentEyeHeight-eyeTarget)<1e-4)this.currentEyeHeight=eyeTarget;

    // Calculate input vector (forward/backward, left/right)
    let moveForward = 0;
    let moveRight = 0;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveForward += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveForward -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveRight += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveRight -= 1;

    // Combine with mobile virtual analog joystick
    moveForward += this.mobileMoveVector.y;
    moveRight += this.mobileMoveVector.x;

    // HTML5 Gamepad API support (Steam Deck / Xbox / DualSense controllers)
    this.gamepadSprintActive = false;
    const pads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null;
    const pad = pads ? Array.from(pads).find((p) => p && p.connected) ?? null : null;
    if (pad) {
      const deadzone = 0.16;
      const lx = Math.abs(pad.axes[0] ?? 0) > deadzone ? (pad.axes[0] ?? 0) : 0;
      const ly = Math.abs(pad.axes[1] ?? 0) > deadzone ? (pad.axes[1] ?? 0) : 0;
      const rx = Math.abs(pad.axes[2] ?? 0) > deadzone ? (pad.axes[2] ?? 0) : 0;
      const ry = Math.abs(pad.axes[3] ?? 0) > deadzone ? (pad.axes[3] ?? 0) : 0;
      moveRight += lx;
      moveForward -= ly;
      if (rx !== 0 || ry !== 0) {
        const turnSpeed = 2.35 * this.lookSensitivity * clampedDt;
        this.yaw -= rx * turnSpeed;
        this.pitch = THREE.MathUtils.clamp(this.pitch - ry * turnSpeed * 0.85, -1.35, 1.35);
        this.lookRevision++;
      }
      const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];
      this.gamepadSprintActive = pressed(6) || pressed(10);
      if (justPressed(0) && this.activeInteractable) this.callbacks.onInteract(this.activeInteractable);
      if (justPressed(1)) this.toggleCrouch();
      if (justPressed(2)) this.toggleFlashlight();
      if (justPressed(3)) this.callbacks.onTakePhoto?.();
      if (justPressed(4) && !this.quickTurnActive) {
        this.quickTurnActive = true;
        this.quickTurnStartYaw = this.yaw;
        this.quickTurnTargetYaw = this.yaw + Math.PI;
        this.quickTurnElapsed = 0;
      }
      this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    } else if (this.prevGamepadButtons.length) {
      this.prevGamepadButtons = [];
    }

    if(this.movementLocked){moveForward=0;moveRight=0;}

    // Smooth 0.22s 180-degree Quick-Turn animation (easeInOutCubic, anti-pusing)
    if (this.quickTurnActive) {
      this.quickTurnElapsed += clampedDt;
      const t = Math.min(1, this.quickTurnElapsed / this.quickTurnDuration);
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.yaw = THREE.MathUtils.lerp(
        this.quickTurnStartYaw,
        this.quickTurnTargetYaw,
        eased
      );
      if (t >= 1) {
        this.yaw = this.quickTurnTargetYaw;
        this.quickTurnActive = false;
      }
    }

    const inputLen = Math.hypot(moveForward, moveRight);
    if (inputLen > 1) {
      moveForward /= inputLen;
      moveRight /= inputLen;
    }

    // Speed scales with Sprint, Caffeine, Vending Machine Energy Drink Buff (+35%), and Sepatu Pantofel Perk (+20%)
    const sprinting = this.isSprinting();
    const baseSpeed = this.crouching ? 1.75 : sprinting ? 4.75 : 3.45;
    const caffeineMultiplier = 0.82 + 0.28 * Math.max(0, Math.min(1, caffeineRatio));
    const energyDrinkMultiplier = speedBuffActive ? 1.35 : 1.0;
    const speed = baseSpeed * caffeineMultiplier * energyDrinkMultiplier * perkSpeedMultiplier;

    // Forward & right vectors on XZ plane
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Movement stays exactly as responsive as before (positions, distances and puzzles depend on it).
    // The sense of weight comes from the camera layer below: a settle when stopping and a lean in turns.
    const desired = new THREE.Vector3()
      .addScaledVector(forward, moveForward * speed)
      .addScaledVector(right, moveRight * speed);
    this.velocity.copy(desired);
    const moveDelta = desired.clone().multiplyScalar(clampedDt);

    // Apply movement with slide collision on X and Z axes separately
    if (moveDelta.lengthSq() > 0.000001) {
      this.movingNow = true;
      const nextX = this.camera.position.x + moveDelta.x;
      if (!this.checkCollision(nextX, this.camera.position.z)) {
        this.camera.position.x = nextX;
      }

      const nextZ = this.camera.position.z + moveDelta.z;
      if (!this.checkCollision(this.camera.position.x, nextZ)) {
        this.camera.position.z = nextZ;
      }

      // Head bobbing & footsteps
      const bobFreq = this.crouching ? 5.2 : sprinting ? 11.5 : 8.5;
      this.bobTimer += clampedDt * bobFreq;
      this.stepAccumulator += clampedDt * (this.crouching ? 1.05 : sprinting ? 2.5 : 1.85);
      if (this.stepAccumulator >= 1) {
        this.stepAccumulator = 0;
        if(this.crouching){/* quiet footfalls are represented by the noise meter */}
        else if (this.callbacks.playFootstep) this.callbacks.playFootstep(sprinting, this.surface);
        else this.callbacks.playSound(sprinting ? 'sprint_step' : 'footstep');
      }
      // Gait follows the player's intent (input), so pushing against a wall still reads as walking.
      const stride = Math.min(1, desired.length() / Math.max(0.5, speed));
      this.bobWeight = THREE.MathUtils.lerp(this.bobWeight, stride, 1 - Math.exp(-clampedDt * 14));
      const bobAmp = this.crouching ? .012 : sprinting ? .05 : .045;
      this.camera.position.y = this.groundHeight + this.currentEyeHeight + (this.reducedEffects ? 0 : (Math.sin(this.bobTimer) * bobAmp) * this.bobWeight);
    } else {
      this.movingNow = false;
      this.bobWeight = THREE.MathUtils.lerp(this.bobWeight, 0, 1 - Math.exp(-clampedDt * 8));
      // Ease back to eye height, then land exactly on it (no lingering float drift when still).
      const restY = this.groundHeight + this.currentEyeHeight;
      const easedY = THREE.MathUtils.lerp(this.camera.position.y, restY, clampedDt * 8);
      this.camera.position.y = this.reducedEffects || Math.abs(easedY - restY) < 1e-4 ? restY : easedY;
      this.stepAccumulator = 0.6;
    }

    const targetNoise=this.movingNow?(this.crouching?.12:sprinting?.94:.43)+(this.surface==='metal'?.08:0):this.peek?.035:0;
    this.noiseLevel=THREE.MathUtils.lerp(this.noiseLevel,Math.min(1,targetNoise),Math.min(1,clampedDt*8));
    // Lean moves only the viewpoint; body collision and saved position remain in the aisle.
    this.updatePeek();
    // Apply camera orientation, with visual-only sway layered on top of the true look angles.
    this.feelTime += clampedDt;
    if (this.reducedEffects) {
      this.strafeRoll = 0;
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else {
      const lateral = (this.velocity.x * right.x + this.velocity.z * right.z) / Math.max(1, speed);
      this.strafeRoll = THREE.MathUtils.lerp(this.strafeRoll, -lateral * 0.014, 1 - Math.exp(-clampedDt * 7));
      const gait = this.bobWeight;
      const stepRoll = Math.sin(this.bobTimer * 0.5) * 0.0055 * gait;
      const stepYaw = Math.sin(this.bobTimer * 0.5) * 0.0028 * gait;
      // Slow breathing when standing still; it fades out as the player walks.
      const breathe = Math.sin(this.feelTime * 1.55) * 0.0022 * (1 - gait);
      this.impulse *= Math.exp(-clampedDt * 11);
      const reach = -this.impulse * 0.011;
      // Weight: when the legs stop, the head carries on for a moment and nods back.
      if (this.wasMoving && !this.movingNow) { this.settleTime = 0; this.settleAmount = Math.max(0.35, gait); }
      this.wasMoving = this.movingNow;
      this.settleTime += clampedDt;
      const settle = this.settleTime < 0.8 ? -0.0085 * this.settleAmount * Math.exp(-this.settleTime * 6.5) * Math.sin(this.settleTime * 15) : 0;
      // Lean slightly into fast turns (mouse, stick or quick-turn), like shifting weight.
      if (this.lastFeelYaw === null) this.lastFeelYaw = this.yaw;
      let yawDelta = this.yaw - this.lastFeelYaw; yawDelta = Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta));
      this.lastFeelYaw = this.yaw;
      const yawRate = clampedDt > 0 && Math.abs(yawDelta) < 0.8 ? yawDelta / clampedDt : 0;
      this.turnLean = THREE.MathUtils.lerp(this.turnLean, THREE.MathUtils.clamp(yawRate * 0.0035, -0.012, 0.012), 1 - Math.exp(-clampedDt * 9));
      this.camera.rotation.set(this.pitch + breathe + reach + settle, this.yaw + stepYaw, -this.peek * .035 + this.strafeRoll + stepRoll + this.turnLean + this.impulse * 0.003, 'YXZ');
    }
    flashlightRig.update(clampedDt, this.yaw, this.pitch, this.movingNow, sprinting, this.bobTimer);

    // Update flashlight position & aim
    this.updateFlashlightTransform();

    // Update closest interactable in view
    this.updateInteractableDetection();
    this.updateTargetPicker();
  }

  /** A small physical "reach" when the player operates something (lock, panel, drawer). Visual only. */
  public addImpulse(strength = 1): void {
    if (this.reducedEffects) return;
    this.impulse = Math.min(1.5, this.impulse + Math.max(0, strength));
  }

  /** Keep the light on the camera while it is driven elsewhere (home diorama, cut-ins). */
  public syncFlashlightToCamera(): void { this.updateFlashlightTransform(); }

  private updateFlashlightTransform(): void {
    // Held in the right hand: offset origin, lagging aim and battery flicker (see flashlight-rig).
    flashlightRig.aim(this.camera, this.flashlight.position, this.flashlightAim);
    this.flashlightTarget.position.copy(this.flashlight.position).addScaledVector(this.flashlightAim, 5);
    this.flashlight.intensity = this.flashlightBaseIntensity * flashlightRig.intensityScale;
  }

  private checkCollision(x: number, z: number, height=this.crouching?1.08:1.83): boolean {
    const playerRadius = 0.38;
    if (
      x - playerRadius < this.roomBounds.minX ||
      x + playerRadius > this.roomBounds.maxX ||
      z - playerRadius < this.roomBounds.minZ ||
      z + playerRadius > this.roomBounds.maxZ
    ) {
      return true;
    }

    // Enlarging the world envelope must not make the gaps between wings walkable.
    if (!this.isWalkable(x, z, playerRadius)) return true;
    for (const box of this.colliders) {
      if(box.isEmpty()||box.max.y<=this.groundHeight+.05||box.min.y>=this.groundHeight+height)continue;
      if (
        x + playerRadius > box.min.x &&
        x - playerRadius < box.max.x &&
        z + playerRadius > box.min.z &&
        z - playerRadius < box.max.z
      ) {
        return true;
      }
    }

    return false;
  }

  private hasClearInteractionPath(item: Interactable): boolean {
    const from = this.camera.position;
    const to = item.position;
    // The segment's own footprint: a box outside it cannot block the line (cheap reject before the slab test).
    const minX = Math.min(from.x, to.x) - 0.001, maxX = Math.max(from.x, to.x) + 0.001;
    const minZ = Math.min(from.z, to.z) - 0.001, maxZ = Math.max(from.z, to.z) + 0.001;
    for (const box of this.colliders) {
      if (box.max.x < minX || box.min.x > maxX || box.max.z < minZ || box.min.z > maxZ) continue;
      if (box.isEmpty() || box.max.y < this.groundHeight + 2.6 || box.min.y > this.groundHeight + 2.6) continue;
      // A door handle or console may sit inside its own solid bounds.
      if (to.x >= box.min.x - 0.03 && to.x <= box.max.x + 0.03
        && to.z >= box.min.z - 0.03 && to.z <= box.max.z + 0.03) continue;
      let near = 0;
      let far = 1;
      for (const axis of ['x', 'z'] as const) {
        const delta = to[axis] - from[axis];
        if (Math.abs(delta) < 0.00001) {
          if (from[axis] < box.min[axis] || from[axis] > box.max[axis]) {
            near = 2;
            break;
          }
        } else {
          const a = (box.min[axis] - from[axis]) / delta;
          const b = (box.max[axis] - from[axis]) / delta;
          near = Math.max(near, Math.min(a, b));
          far = Math.min(far, Math.max(a, b));
        }
      }
      if (near <= far && far > 0.01 && near < 0.985) return false;
    }
    return true;
  }

  private updateInteractableDetection(): void {
    const camPos = this.camera.position;
    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);

    let bestCandidate: Interactable | null = null;
    let bestScore = Infinity;
    if(this.preferredInteractableId){
      const preferred=this.getNearbyInteractables().find(item=>item.id===this.preferredInteractableId);
      if(preferred){bestCandidate=preferred;bestScore=-Infinity;}else this.clearPreferredInteractable();
    }

    for (const item of this.interactables) {
      if (item.enabled === false) continue;

      const toItem = new THREE.Vector3().subVectors(item.position, camPos);
      const distXZ = Math.hypot(toItem.x, toItem.z);
      const maxRadius = (item.radius || 2.3) + 0.15;

      if (distXZ <= maxRadius) {
        if (!this.hasClearInteractionPath(item)) continue;
        const dirToItem = toItem.clone().normalize();
        const dot = camForward.dot(dirToItem);
        // Slightly more forgiving cone on mobile/portrait
        if (dot > 0.36 || distXZ < 1.25) {
          // Centered aim wins over a nearby bystander when using wall panels.
          const score = distXZ - dot * 2.4;
          if (score < bestScore) {
            bestScore = score;
            bestCandidate = item;
          }
        }
      }
    }

    if (bestCandidate) bestCandidate = this.defaultAction(bestCandidate, .15);
    const text = bestCandidate ? `${bestCandidate.label}\n${bestCandidate.hint}` : '';
    // Doors and electrical panels change in place while the player is looking
    // at them; their prompt must follow the new state without looking away.
    if (bestCandidate !== this.activeInteractable || text !== this.activeInteractableText) {
      this.activeInteractable = bestCandidate;
      this.activeInteractableText = text;
      this.callbacks.onHoverInteractable(bestCandidate);
    }
  }
}
