import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DISHES, DRINKS, PERSONALITIES, TOPPINGS } from '../data/gameCatalog';
import {
  ActiveCustomer,
  AssemblyTray,
  CookStage,
  DrinkId,
  GrillSlot,
  ServeFeedback,
  UpgradesState,
} from '../types/game';
import { getSweetSpotRange } from '../utils/gameLogic';
import {
  BistroSceneHandles,
  buildBistroRoom,
  buildCustomerGroup,
  buildDishGroup,
  buildDrinkGroup,
} from '../three/bistroModels';

export type CameraPreset = 'overview' | 'counter' | 'kitchen';

interface BistroViewport3DProps {
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  cameraLocked: boolean;
  upgrades: UpgradesState;
  customers: ActiveCustomer[];
  selectedCustomerId: string | null;
  grillSlots: GrillSlot[];
  tray: AssemblyTray;
  unlockedDrinks: DrinkId[];
  feedbacks: ServeFeedback[];
  onSelectCustomer: (customerId: string) => void;
  onServeCustomer: (customerId: string) => void;
  onTakeFromGrill: (slotIndex: number) => void;
  onDiscardBurnt: (slotIndex: number) => void;
  onSelectDrink: (drinkId: DrinkId) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  // Elevated slightly and tilted so both customers and kitchen sit cleanly above bottom dock
  overview: { pos: [0.0, 5.15, 6.35], target: [0.0, 0.45, 0.35] },
  counter: { pos: [0.0, 2.75, 2.75], target: [0.0, 1.1, -1.35] },
  kitchen: { pos: [0.15, 3.25, 4.45], target: [0.1, 0.65, 1.55] },
};

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _projVec = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function disposeRecord(disposables: Array<{ dispose: () => void }>) {
  for (let i = 0; i < disposables.length; i++) {
    disposables[i].dispose();
  }
}

export const BistroViewport3D: React.FC<BistroViewport3DProps> = ({
  cameraPreset,
  cameraTrigger,
  cameraLocked,
  upgrades,
  customers,
  selectedCustomerId,
  grillSlots,
  tray,
  unlockedDrinks,
  feedbacks,
  onSelectCustomer,
  onServeCustomer,
  onTakeFromGrill,
  onDiscardBurnt,
  onSelectDrink,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Refs for DOM floating pins updated inside rAF without React re-renders
  const customerPinRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const burnerPinRefs = useRef<Array<HTMLDivElement | null>>([
    null,
    null,
    null,
    null,
  ]);

  // Mutable latest state refs for Three.js tick & click callbacks
  const latestPropsRef = useRef({
    customers,
    selectedCustomerId,
    grillSlots,
    tray,
    unlockedDrinks,
    upgrades,
    cameraLocked,
    onSelectCustomer,
    onServeCustomer,
    onTakeFromGrill,
    onDiscardBurnt,
    onSelectDrink,
  });
  latestPropsRef.current = {
    customers,
    selectedCustomerId,
    grillSlots,
    tray,
    unlockedDrinks,
    upgrades,
    cameraLocked,
    onSelectCustomer,
    onServeCustomer,
    onTakeFromGrill,
    onDiscardBurnt,
    onSelectDrink,
  };

  const presetAnimRef = useRef<{
    active: boolean;
    preset: CameraPreset;
  }>({ active: true, preset: cameraPreset });

  useEffect(() => {
    presetAnimRef.current = { active: true, preset: cameraPreset };
  }, [cameraPreset, cameraTrigger]);

  // Scene dynamic actor registries
  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    handles: BistroSceneHandles;
    customerActors: Map<
      string,
      {
        group: THREE.Group;
        headGroup: THREE.Group;
        seatIndex: number;
        disposables: Array<{ dispose: () => void }>;
      }
    >;
    grillFoodMeshes: Array<{
      dishId: string | null;
      stage: CookStage | null;
      group: THREE.Group | null;
      disposables: Array<{ dispose: () => void }>;
    }>;
    trayDishState: {
      signature: string;
      group: THREE.Group | null;
      disposables: Array<{ dispose: () => void }>;
    };
    trayDrinkState: {
      drinkId: DrinkId;
      group: THREE.Group | null;
      disposables: Array<{ dispose: () => void }>;
    };
    selectionRing: THREE.Mesh;
  } | null>(null);

  // 1. Initialize Three.js WebGL Scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0e6d6);
    scene.fog = new THREE.FogExp2(0xf0e6d6, 0.035);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    const initPreset = CAMERA_PRESETS[cameraPreset];
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.1;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.panSpeed = 0.6;
    controls.screenSpacePanning = false;
    controls.minDistance = 3.0;
    controls.maxDistance = 9.0;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = Math.PI / 2 - 0.16;
    controls.minAzimuthAngle = -Math.PI / 4;
    controls.maxAzimuthAngle = Math.PI / 4;
    controls.update();

    controls.addEventListener('start', () => {
      presetAnimRef.current.active = false;
    });

    // Studio 3-Point Warm/Cool Lighting Rig (<= 2 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0xfff4e6, 0x5c4938, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.65);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbe2ff, 0.45);
    fillLight.position.set(-5.0, 4.0, 2.5);
    scene.add(fillLight);

    const warmCounterLamp = new THREE.PointLight(0xffb86c, 1.8, 9, 1.6);
    warmCounterLamp.position.set(0, 3.0, -0.4);
    scene.add(warmCounterLamp);

    // Build Bistro Room
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const handles = buildBistroRoom(
      maxAniso,
      latestPropsRef.current.upgrades.counterSeats,
      latestPropsRef.current.upgrades.grillSlots
    );
    scene.add(handles.root);

    // Selection highlight ring on counter top
    const ringGeo = new THREE.RingGeometry(0.32, 0.4, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd95d24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.set(0, 1.07, -0.55);
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Smoke puffs pool (for cooking/perfect/burnt grill feedback)
    const smokeGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xe7e5e4,
      transparent: true,
      opacity: 0.42,
      roughness: 1,
      depthWrite: false,
    });
    const smokePuffs: Array<{ mesh: THREE.Mesh; slotIdx: number; phase: number }> = [];
    for (let s = 0; s < 12; s++) {
      const puff = new THREE.Mesh(smokeGeo, smokeMat);
      puff.visible = false;
      scene.add(puff);
      smokePuffs.push({ mesh: puff, slotIdx: s % 4, phase: (s * 0.37) % 1 });
    }

    sceneCtxRef.current = {
      scene,
      handles,
      customerActors: new Map(),
      grillFoodMeshes: Array.from({ length: 4 }, () => ({
        dishId: null,
        stage: null,
        group: null,
        disposables: [],
      })),
      trayDishState: { signature: '', group: null, disposables: [] },
      trayDrinkState: { drinkId: 'none', group: null, disposables: [] },
      selectionRing,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for 3D interactions
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const getInteractableTargets = (): THREE.Object3D[] => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return [];
      const targets: THREE.Object3D[] = [
        ...ctx.handles.burnerHitboxes.filter((h) => h.visible),
        ctx.handles.dispenserHitbox,
      ];
      ctx.customerActors.forEach((actor) => {
        targets.push(actor.group);
      });
      return targets;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(getInteractableTargets(), true);
      if (hits.length === 0) return;

      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData?.interactType) {
        obj = obj.parent;
      }
      if (!obj) return;

      const { interactType, slotIndex, instanceId } = obj.userData;
      const props = latestPropsRef.current;

      if (interactType === 'grill' && typeof slotIndex === 'number') {
        const slot = props.grillSlots[slotIndex];
        if (!slot || !slot.dishId) return;
        if (slot.stage === 'burnt') {
          props.onDiscardBurnt(slotIndex);
        } else {
          props.onTakeFromGrill(slotIndex);
        }
      } else if (interactType === 'customer' && instanceId) {
        if (props.selectedCustomerId === instanceId && props.tray.dishId) {
          props.onServeCustomer(instanceId);
        } else {
          props.onSelectCustomer(instanceId);
        }
      } else if (interactType === 'dispenser') {
        const order: DrinkId[] = ['none', ...props.unlockedDrinks];
        const curIdx = order.indexOf(props.tray.drinkId);
        const nextDrink = order[(curIdx + 1) % order.length];
        props.onSelectDrink(nextDrink);
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(getInteractableTargets(), true);
      renderer.domElement.style.cursor =
        hits.length > 0
          ? 'pointer'
          : latestPropsRef.current.cameraLocked
          ? 'default'
          : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const props = latestPropsRef.current;
      const ctx = sceneCtxRef.current;

      // Smooth Camera Preset Damping
      if (presetAnimRef.current.active) {
        const targetCfg = CAMERA_PRESETS[presetAnimRef.current.preset];
        _targetPos.set(...targetCfg.pos);
        _targetLook.set(...targetCfg.target);

        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _targetPos.x,
          6,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _targetPos.y,
          6,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _targetPos.z,
          6,
          delta
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _targetLook.x,
          6,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _targetLook.y,
          6,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _targetLook.z,
          6,
          delta
        );

        if (
          camera.position.distanceTo(_targetPos) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          presetAnimRef.current.active = false;
        }
      }

      // Sync camera lock & keep pan target bounded inside the bistro
      controls.enableRotate = !props.cameraLocked;
      controls.enablePan = !props.cameraLocked;
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -2.8, 2.8);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 1.8);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -1.6, 2.0);

      controls.update();

      // Update Burner Emissive Glow, Smoke & Customer Idle Sway
      if (ctx) {
        for (let i = 0; i < 4; i++) {
          const slot = props.grillSlots[i];
          const glowMesh = ctx.handles.burnerGlowMeshes[i];
          const mat = glowMesh.material as THREE.MeshStandardMaterial;

          if (slot && slot.dishId) {
            if (slot.stage === 'perfect') {
              mat.emissive.setHex(0x10b981);
              mat.emissiveIntensity = 0.9 + Math.sin(elapsed * 6) * 0.25;
            } else if (slot.stage === 'burnt') {
              mat.emissive.setHex(0x991b1b);
              mat.emissiveIntensity = 1.1;
            } else {
              mat.emissive.setHex(0xea580c);
              mat.emissiveIntensity = 0.65;
            }
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }

        // Update 3D Smoke Puffs over active burners
        for (let s = 0; s < smokePuffs.length; s++) {
          const puffObj = smokePuffs[s];
          const slot = props.grillSlots[puffObj.slotIdx];
          if (!slot || !slot.dishId || puffObj.slotIdx >= props.upgrades.grillSlots) {
            puffObj.mesh.visible = false;
            continue;
          }
          puffObj.mesh.visible = true;
          puffObj.phase = (puffObj.phase + delta * (slot.stage === 'burnt' ? 0.9 : 0.45)) % 1;
          const anchor = ctx.handles.burnerAnchors[puffObj.slotIdx];
          puffObj.mesh.position.set(
            anchor.x + Math.sin(elapsed * 2 + s) * 0.06,
            anchor.y + 0.14 + puffObj.phase * 0.55,
            anchor.z + Math.cos(elapsed * 1.7 + s) * 0.05
          );
          const scale = 0.6 + puffObj.phase * 0.9;
          puffObj.mesh.scale.set(scale, scale, scale);
        }

        // Customer idle animation + urgency fidget
        ctx.customerActors.forEach((actor, id) => {
          const cust = props.customers.find((c) => c.instanceId === id);
          if (!cust) return;
          const urgency = cust.patience / cust.maxPatience < 0.35 ? 5.5 : 2.0;
          actor.headGroup.rotation.y = Math.sin(elapsed * urgency + actor.seatIndex) * 0.12;
          actor.headGroup.position.y =
            1.43 + Math.sin(elapsed * urgency * 1.4 + actor.seatIndex) * 0.015;
        });

        // Project World-to-Screen DOM Pins (zero React re-renders!)
        const canvasW = renderer.domElement.clientWidth;
        const canvasH = renderer.domElement.clientHeight;

        props.customers.forEach((cust) => {
          const el = customerPinRefs.current[cust.instanceId];
          const seatPos = ctx.handles.seatPositions[cust.seatIndex];
          if (!el || !seatPos) return;

          _projVec.set(seatPos.x, 1.98, seatPos.z);
          _projVec.project(camera);

          if (_projVec.z > 1) {
            el.style.opacity = '0';
          } else {
            const x = ((_projVec.x + 1) / 2) * canvasW;
            const y = ((-_projVec.y + 1) / 2) * canvasH;
            el.style.opacity = '1';
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        });

        props.grillSlots.forEach((slot, idx) => {
          const el = burnerPinRefs.current[idx];
          const anchor = ctx.handles.burnerAnchors[idx];
          if (!el || !anchor || !slot.dishId) {
            if (el) el.style.opacity = '0';
            return;
          }
          _projVec.set(anchor.x, anchor.y + 0.36, anchor.z);
          _projVec.project(camera);
          if (_projVec.z > 1) {
            el.style.opacity = '0';
          } else {
            const x = ((_projVec.x + 1) / 2) * canvasW;
            const y = ((-_projVec.y + 1) / 2) * canvasH;
            el.style.opacity = '1';
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );

      if (sceneCtxRef.current) {
        disposeRecord(sceneCtxRef.current.handles.disposables);
        sceneCtxRef.current.customerActors.forEach((a) =>
          disposeRecord(a.disposables)
        );
        sceneCtxRef.current.grillFoodMeshes.forEach((g) =>
          disposeRecord(g.disposables)
        );
        disposeRecord(sceneCtxRef.current.trayDishState.disposables);
        disposeRecord(sceneCtxRef.current.trayDrinkState.disposables);
      }

      ringGeo.dispose();
      ringMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneCtxRef.current = null;
    };
  }, []);

  // 2. Sync Stool & Burner visibility when upgrades change
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    ctx.handles.stoolGroups.forEach((stool, idx) => {
      stool.visible = idx < upgrades.counterSeats;
    });
    ctx.handles.burnerGlowMeshes.forEach((mesh, idx) => {
      mesh.visible = idx < upgrades.grillSlots;
    });
    ctx.handles.burnerHitboxes.forEach((box, idx) => {
      box.visible = idx < upgrades.grillSlots;
    });
  }, [upgrades.counterSeats, upgrades.grillSlots]);

  // 3. Sync 3D Customer Actors & Selection Ring
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const activeIds = new Set(customers.map((c) => c.instanceId));

    // Remove departed customers
    ctx.customerActors.forEach((actor, id) => {
      if (!activeIds.has(id)) {
        ctx.scene.remove(actor.group);
        disposeRecord(actor.disposables);
        ctx.customerActors.delete(id);
      }
    });

    // Add newly arrived customers
    customers.forEach((cust) => {
      if (!ctx.customerActors.has(cust.instanceId)) {
        const built = buildCustomerGroup(
          cust.personality,
          cust.seatIndex,
          cust.instanceId
        );
        const seatPos = ctx.handles.seatPositions[cust.seatIndex];
        if (seatPos) {
          built.group.position.copy(seatPos);
        }
        ctx.scene.add(built.group);
        ctx.customerActors.set(cust.instanceId, {
          group: built.group,
          headGroup: built.headGroup,
          seatIndex: cust.seatIndex,
          disposables: built.disposables,
        });
      }
    });

    // Selection Ring on counter in front of selected customer
    const selected = customers.find((c) => c.instanceId === selectedCustomerId);
    if (selected && ctx.handles.seatPositions[selected.seatIndex]) {
      ctx.selectionRing.visible = true;
      ctx.selectionRing.position.x =
        ctx.handles.seatPositions[selected.seatIndex].x;
    } else {
      ctx.selectionRing.visible = false;
    }
  }, [customers, selectedCustomerId]);

  // 4. Sync 3D Food Meshes on Grill Burners
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    grillSlots.forEach((slot, idx) => {
      const slotReg = ctx.grillFoodMeshes[idx];
      if (!slotReg) return;

      if (slotReg.dishId === slot.dishId && slotReg.stage === slot.stage) {
        return;
      }

      if (slotReg.group) {
        ctx.scene.remove(slotReg.group);
        disposeRecord(slotReg.disposables);
        slotReg.group = null;
        slotReg.disposables = [];
      }

      slotReg.dishId = slot.dishId;
      slotReg.stage = slot.stage;

      if (slot.dishId) {
        const built = buildDishGroup(slot.dishId, slot.stage, [], false);
        built.group.position.copy(ctx.handles.burnerAnchors[idx]);
        ctx.scene.add(built.group);
        slotReg.group = built.group;
        slotReg.disposables = built.disposables;
      }
    });
  }, [grillSlots]);

  // 5. Sync 3D Assembled Dish & Drink on Cutting Board
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const dishSig = tray.dishId
      ? `${tray.dishId}_${tray.cookStage}_${tray.toppings.slice().sort().join(',')}`
      : '';

    if (ctx.trayDishState.signature !== dishSig) {
      if (ctx.trayDishState.group) {
        ctx.scene.remove(ctx.trayDishState.group);
        disposeRecord(ctx.trayDishState.disposables);
        ctx.trayDishState.group = null;
        ctx.trayDishState.disposables = [];
      }
      ctx.trayDishState.signature = dishSig;

      if (tray.dishId) {
        const built = buildDishGroup(
          tray.dishId,
          tray.cookStage || 'perfect',
          tray.toppings,
          true
        );
        built.group.position.copy(ctx.handles.trayAnchor);
        ctx.scene.add(built.group);
        ctx.trayDishState.group = built.group;
        ctx.trayDishState.disposables = built.disposables;
      }
    }

    if (ctx.trayDrinkState.drinkId !== tray.drinkId) {
      if (ctx.trayDrinkState.group) {
        ctx.scene.remove(ctx.trayDrinkState.group);
        disposeRecord(ctx.trayDrinkState.disposables);
        ctx.trayDrinkState.group = null;
        ctx.trayDrinkState.disposables = [];
      }
      ctx.trayDrinkState.drinkId = tray.drinkId;

      if (tray.drinkId !== 'none') {
        const built = buildDrinkGroup(tray.drinkId);
        built.group.position.copy(ctx.handles.drinkAnchor);
        ctx.scene.add(built.group);
        ctx.trayDrinkState.group = built.group;
        ctx.trayDrinkState.disposables = built.disposables;
      }
    }
  }, [tray]);

  const sweetRange = getSweetSpotRange(upgrades.sweetSpotLevel);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F0E6D6]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#FAF6F0] p-6 text-center z-20">
          <div className="max-w-md bg-white border border-stone-200 rounded-2xl p-6 space-y-2">
            <h3 className="font-display font-bold text-lg text-stone-900">
              تعذر تشغيل العرض ثلاثي الأبعاد
            </h3>
            <p className="text-sm text-stone-600">
              تحقق من تفعيل WebGL في المتصفح ثم أعد تحميل الصفحة.
            </p>
          </div>
        </div>
      )}

      {/* World-Projected 3D Customer Head Pins */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {customers.map((cust) => {
          const pCfg = PERSONALITIES[cust.personality];
          const patiencePct = Math.max(
            0,
            Math.min(100, Math.round((cust.patience / cust.maxPatience) * 100))
          );
          const isSelected = selectedCustomerId === cust.instanceId;
          const dish = DISHES[cust.order.dishId];
          const barColor =
            patiencePct > 55
              ? 'bg-emerald-600'
              : patiencePct > 28
              ? 'bg-amber-500'
              : 'bg-red-600';

          return (
            <div
              key={cust.instanceId}
              ref={(el) => {
                customerPinRefs.current[cust.instanceId] = el;
              }}
              style={{ opacity: 0 }}
              onClick={() => {
                if (isSelected && tray.dishId) {
                  onServeCustomer(cust.instanceId);
                } else {
                  onSelectCustomer(cust.instanceId);
                }
              }}
              className={`pointer-events-auto cursor-pointer absolute top-0 left-0 w-44 rounded-xl bg-white/95 border p-2 shadow-sm transition-shadow ${
                isSelected
                  ? 'border-[#D95D24] ring-2 ring-[#D95D24]/30'
                  : 'border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="font-display font-bold text-stone-900 truncate">
                  {cust.name}
                </span>
                <span
                  className="font-semibold shrink-0"
                  style={{ color: pCfg.accentHex }}
                >
                  {pCfg.label}
                </span>
              </div>

              <div className="text-[11px] font-bold text-stone-800 mt-0.5 truncate">
                {dish.name}
                {cust.order.drinkId !== 'none'
                  ? ` + ${DRINKS[cust.order.drinkId].name}`
                  : ''}
              </div>

              <div className="text-[10px] text-stone-600 truncate">
                {cust.order.requiredToppings
                  .map((t) => TOPPINGS[t].name)
                  .join(' · ')}
              </div>

              {cust.order.excludedToppings.length > 0 && (
                <div className="text-[10px] font-bold text-red-700 truncate">
                  بدون {TOPPINGS[cust.order.excludedToppings[0]].name}
                </div>
              )}

              {/* Patience + Mood compact strip */}
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className={`h-full ${barColor}`}
                    style={{ width: `${patiencePct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono tabular-nums text-stone-700 shrink-0">
                  {Math.ceil(cust.patience)}ث · مزاج {Math.round(cust.mood)}%
                </span>
              </div>
            </div>
          );
        })}

        {/* World-Projected 3D Grill Burner Pins */}
        {grillSlots.map((slot, idx) => (
          <div
            key={idx}
            ref={(el) => {
              burnerPinRefs.current[idx] = el;
            }}
            style={{ opacity: 0 }}
            className="absolute top-0 left-0 w-28 rounded-lg bg-[#1E242B]/95 border border-stone-600 px-2 py-1 text-white"
          >
            {slot.dishId && (
              <>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold truncate">
                    {DISHES[slot.dishId].name}
                  </span>
                  <span
                    className={`font-mono tabular-nums font-bold ${
                      slot.stage === 'perfect'
                        ? 'text-emerald-400'
                        : slot.stage === 'burnt'
                        ? 'text-red-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {slot.stage === 'perfect'
                      ? 'مثالي!'
                      : slot.stage === 'burnt'
                      ? 'محترق'
                      : `${Math.round(slot.progress)}%`}
                  </span>
                </div>
                <div className="relative h-1.5 w-full rounded-full bg-stone-800 mt-1 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-500/40"
                    style={{
                      right: `${sweetRange.min}%`,
                      width: `${sweetRange.max - sweetRange.min}%`,
                    }}
                  />
                  <div
                    className={`h-full ${
                      slot.stage === 'perfect'
                        ? 'bg-emerald-400'
                        : slot.stage === 'burnt'
                        ? 'bg-red-500'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, slot.progress)}%` }}
                  />
                </div>
              </>
            )}
          </div>
        ))}

        {/* Transient Serve Feedback Toasts */}
        {feedbacks.length > 0 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
            {feedbacks.map((fb) => (
              <div
                key={fb.id}
                className={`px-4 py-2 rounded-xl border text-xs font-bold shadow-sm ${
                  fb.isPositive
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-red-50 border-red-300 text-red-900'
                }`}
              >
                <span>
                  {fb.customerName}: {fb.verdictLabel} ({fb.earned} ج.م) —{' '}
                  {fb.comment}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
