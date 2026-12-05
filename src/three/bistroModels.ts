import * as THREE from 'three';
import { PERSONALITIES } from '../data/gameCatalog';
import {
  CookStage,
  DishId,
  DrinkId,
  PersonalityType,
  ToppingId,
} from '../types/game';
import {
  createBrushedSteelTexture,
  createRadialShadowTexture,
  createTileFloorTexture,
  createWoodGrainTexture,
} from './proceduralTextures';

export interface BistroSceneHandles {
  root: THREE.Group;
  burnerGlowMeshes: THREE.Mesh[];
  burnerHitboxes: THREE.Mesh[];
  burnerAnchors: THREE.Vector3[];
  seatPositions: THREE.Vector3[];
  trayAnchor: THREE.Vector3;
  drinkAnchor: THREE.Vector3;
  dispenserHitbox: THREE.Mesh;
  stoolGroups: THREE.Group[];
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Builds the 3D Bistro room: floor, back wall, hanging pendant lamps,
 * wooden service counter + stools, stainless-steel grill island, and prep board.
 */
export function buildBistroRoom(
  maxAnisotropy: number,
  seatCount: number,
  grillSlotCount: number
): BistroSceneHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural Textures & Materials
  const floorTex = track(createTileFloorTexture(maxAnisotropy));
  const oakTex = track(
    createWoodGrainTexture('#C68B59', 'rgba(110, 62, 24, 0.28)', maxAnisotropy)
  );
  const darkWoodTex = track(
    createWoodGrainTexture('#6D4325', 'rgba(35, 18, 6, 0.35)', maxAnisotropy)
  );
  const steelTex = track(createBrushedSteelTexture(maxAnisotropy));
  const shadowTex = track(createRadialShadowTexture());

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4eadb,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const oakMat = track(
    new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.55,
      metalness: 0.05,
    })
  );
  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.6,
      metalness: 0.06,
    })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      map: steelTex,
      color: 0xd8dfe6,
      roughness: 0.28,
      metalness: 0.84,
    })
  );
  const darkSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a3139,
      roughness: 0.45,
      metalness: 0.72,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a34a,
      roughness: 0.25,
      metalness: 0.88,
    })
  );
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );

  // 1. Floor (grounded at y = 0)
  const floorGeo = track(new THREE.PlaneGeometry(24, 18));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 2. Back Dining Wall & Wainscoting (z = -3.8)
  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(20, 6.2, 0.3)),
    wallMat
  );
  backWall.position.set(0, 3.1, -3.9);
  backWall.receiveShadow = true;
  root.add(backWall);

  const wainscot = new THREE.Mesh(
    track(new THREE.BoxGeometry(20, 1.35, 0.34)),
    darkWoodMat
  );
  wainscot.position.set(0, 0.675, -3.88);
  wainscot.receiveShadow = true;
  root.add(wainscot);

  // Wall Menu Chalkboard & Framed Pictures (composite 3-part details)
  const boardFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.1, 1.5, 0.1)),
    darkWoodMat
  );
  boardFrame.position.set(0, 3.3, -3.72);
  root.add(boardFrame);

  const boardSlate = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.85, 1.25, 0.12)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x1f2826,
        roughness: 0.88,
        metalness: 0.02,
      })
    )
  );
  boardSlate.position.set(0, 3.3, -3.7);
  root.add(boardSlate);

  // Decorative wall shelves with spice jars
  [-4.2, 4.2].forEach((wx) => {
    const shelf = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.2, 0.1, 0.4)),
      oakMat
    );
    shelf.position.set(wx, 2.75, -3.55);
    shelf.castShadow = true;
    root.add(shelf);

    [0xc2410c, 0x15803d, 0xd97706].forEach((jarColor, idx) => {
      const jar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 14)),
        track(
          new THREE.MeshStandardMaterial({
            color: jarColor,
            roughness: 0.35,
            metalness: 0.1,
          })
        )
      );
      jar.position.set(wx - 0.65 + idx * 0.65, 2.96, -3.55);
      jar.castShadow = true;
      root.add(jar);
    });
  });

  // 3. Front Service Counter (between Customers at z = -1.4 and Kitchen at z = +1.3)
  const counterGroup = new THREE.Group();
  const counterWidth = 8.4;
  const counterBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(counterWidth, 0.96, 0.95)),
    darkWoodMat
  );
  counterBase.position.set(0, 0.48, -0.55);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  counterGroup.add(counterBase);

  const counterTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(counterWidth + 0.25, 0.1, 1.18)),
    oakMat
  );
  counterTop.position.set(0, 1.01, -0.55);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  counterGroup.add(counterTop);

  // Brass footrail along customer side
  const footrail = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.03, counterWidth - 0.4, 12)),
    brassMat
  );
  footrail.rotation.z = Math.PI / 2;
  footrail.position.set(0, 0.2, -1.12);
  counterGroup.add(footrail);

  root.add(counterGroup);

  // 4. Customer Stools & Seat Coordinates (aligned along z = -1.55)
  const maxSeats = 4;
  const seatPositions: THREE.Vector3[] = [];
  const stoolGroups: THREE.Group[] = [];
  const seatSpacing = seatCount >= 4 ? 2.0 : 2.5;
  const startX = -((seatCount - 1) * seatSpacing) / 2;

  for (let i = 0; i < maxSeats; i++) {
    const sx = startX + i * seatSpacing;
    const sz = -1.72;
    seatPositions.push(new THREE.Vector3(sx, 0, sz));

    const stool = new THREE.Group();
    stool.position.set(sx, 0, sz);

    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.075, 0.62, 12)),
      darkSteelMat
    );
    pole.position.y = 0.31;
    pole.castShadow = true;
    stool.add(pole);

    const baseDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 18)),
      darkSteelMat
    );
    baseDisc.position.y = 0.025;
    baseDisc.receiveShadow = true;
    stool.add(baseDisc);

    const cushion = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.27, 0.26, 0.1, 20)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x9a3412,
          roughness: 0.7,
          metalness: 0.05,
        })
      )
    );
    cushion.position.y = 0.66;
    cushion.castShadow = true;
    stool.add(cushion);

    const contactShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.95, 0.95)),
      shadowMat
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    stool.add(contactShadow);

    stool.visible = i < seatCount;
    stoolGroups.push(stool);
    root.add(stool);
  }

  // Hanging Pendant Lamps over counter
  [-2.4, 0, 2.4].forEach((lx) => {
    const cord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 8)),
      darkSteelMat
    );
    cord.position.set(lx, 4.4, -0.55);
    root.add(cord);

    const shade = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.32, 0.28, 20, 1, true)),
      brassMat
    );
    shade.position.set(lx, 3.38, -0.55);
    shade.castShadow = true;
    root.add(shade);

    const bulb = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.09, 12, 12)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xfff3c4,
          emissive: 0xffb74d,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        })
      )
    );
    bulb.position.set(lx, 3.25, -0.55);
    root.add(bulb);
  });

  // 5. Kitchen Work Island (z = +1.55)
  const kitchenIsland = new THREE.Group();
  const islandY = 0.92;
  const islandBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.6, islandY, 1.85)),
    steelMat
  );
  islandBase.position.set(0, islandY / 2, 1.55);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  kitchenIsland.add(islandBase);

  const islandTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.8, 0.08, 1.98)),
    steelMat
  );
  islandTop.position.set(0, islandY + 0.04, 1.55);
  islandTop.receiveShadow = true;
  kitchenIsland.add(islandTop);

  // 5A. Grill Unit on Right-Center of Kitchen Island (x: -2.9 to -0.1)
  const grillHousing = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 0.16, 1.25)),
    darkSteelMat
  );
  grillHousing.position.set(-1.7, islandY + 0.16, 1.48);
  grillHousing.castShadow = true;
  grillHousing.receiveShadow = true;
  kitchenIsland.add(grillHousing);

  // Grill grates bars
  for (let b = 0; b < 14; b++) {
    const bar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.014, 0.014, 1.06, 8)),
      steelMat
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(-3.1 + b * 0.215, islandY + 0.25, 1.48);
    kitchenIsland.add(bar);
  }

  // Grill Knobs
  for (let k = 0; k < 4; k++) {
    const knob = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12)),
      brassMat
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(-2.75 + k * 0.7, islandY + 0.15, 2.13);
    kitchenIsland.add(knob);
  }

  // Burner Glow Meshes & Clickable Hitboxes (supports up to 4 burners)
  const burnerGlowMeshes: THREE.Mesh[] = [];
  const burnerHitboxes: THREE.Mesh[] = [];
  const burnerAnchors: THREE.Vector3[] = [];
  const burnerWidth = 0.66;
  const burnerGap = 0.08;
  const totalBurnerSpan =
    grillSlotCount * burnerWidth + (grillSlotCount - 1) * burnerGap;
  const firstBurnerX = -1.7 - totalBurnerSpan / 2 + burnerWidth / 2;

  for (let i = 0; i < 4; i++) {
    const bx =
      i < grillSlotCount ? firstBurnerX + i * (burnerWidth + burnerGap) : -1.7;
    const bz = 1.48;
    const by = islandY + 0.27;

    burnerAnchors.push(new THREE.Vector3(bx, by, bz));

    const glowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3a241b,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.7,
      })
    );
    const glowPad = new THREE.Mesh(
      track(new THREE.BoxGeometry(burnerWidth - 0.06, 0.03, 0.92)),
      glowMat
    );
    glowPad.position.set(bx, islandY + 0.23, bz);
    glowPad.visible = i < grillSlotCount;
    burnerGlowMeshes.push(glowPad);
    kitchenIsland.add(glowPad);

    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(burnerWidth, 0.45, 1.05)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.set(bx, by + 0.18, bz);
    hitbox.userData = { interactType: 'grill', slotIndex: i };
    hitbox.visible = i < grillSlotCount;
    burnerHitboxes.push(hitbox);
    kitchenIsland.add(hitbox);
  }

  // 5B. Cutting & Assembly Board (x: +0.95)
  const cuttingBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.75, 0.06, 1.15)),
    oakMat
  );
  cuttingBoard.position.set(1.05, islandY + 0.11, 1.48);
  cuttingBoard.castShadow = true;
  cuttingBoard.receiveShadow = true;
  kitchenIsland.add(cuttingBoard);

  const ceramicPlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.42, 0.34, 0.05, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.18,
        metalness: 0.05,
      })
    )
  );
  ceramicPlate.position.set(0.85, islandY + 0.16, 1.5);
  ceramicPlate.castShadow = true;
  ceramicPlate.receiveShadow = true;
  kitchenIsland.add(ceramicPlate);

  // Small Prep Condiment Bowls along back edge of cutting board
  [0xf59e0b, 0x22c55e, 0xef4444, 0xea580c].forEach((c, idx) => {
    const bowl = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.08, 0.09, 14)),
      steelMat
    );
    bowl.position.set(0.45 + idx * 0.28, islandY + 0.18, 1.08);
    kitchenIsland.add(bowl);

    const content = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12)),
      track(
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.5,
        })
      )
    );
    content.position.set(0.45 + idx * 0.28, islandY + 0.22, 1.08);
    kitchenIsland.add(content);
  });

  // 5C. Beverage Dispenser Tower (x: +3.05)
  const dispenserBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 0.12, 0.9)),
    darkSteelMat
  );
  dispenserBase.position.set(3.05, islandY + 0.14, 1.42);
  dispenserBase.castShadow = true;
  kitchenIsland.add(dispenserBase);

  const dispenserBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.1, 0.72, 0.28)),
    steelMat
  );
  dispenserBack.position.set(3.05, islandY + 0.54, 1.12);
  dispenserBack.castShadow = true;
  kitchenIsland.add(dispenserBack);

  [0xf59e0b, 0x10b981, 0xdc2626].forEach((tankColor, idx) => {
    const tank = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.12, 0.44, 16)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: tankColor,
          roughness: 0.15,
          metalness: 0.05,
          clearcoat: 0.8,
        })
      )
    );
    tank.position.set(2.72 + idx * 0.33, islandY + 0.62, 1.32);
    tank.castShadow = true;
    kitchenIsland.add(tank);
  });

  const dispenserHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.2, 0.85, 0.95)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  dispenserHitbox.position.set(3.05, islandY + 0.55, 1.42);
  dispenserHitbox.userData = { interactType: 'dispenser' };
  kitchenIsland.add(dispenserHitbox);

  root.add(kitchenIsland);

  return {
    root,
    burnerGlowMeshes,
    burnerHitboxes,
    burnerAnchors,
    seatPositions,
    trayAnchor: new THREE.Vector3(0.85, islandY + 0.19, 1.5),
    drinkAnchor: new THREE.Vector3(1.55, islandY + 0.14, 1.55),
    dispenserHitbox,
    stoolGroups,
    disposables,
  };
}

/**
 * Builds a composite 7-9 part 3D Customer Character Group grounded at bottom-center (0, 0, 0).
 */
export function buildCustomerGroup(
  personality: PersonalityType,
  seatIndex: number,
  instanceId: string
): { group: THREE.Group; headGroup: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const cfg = PERSONALITIES[personality];
  const outfitColorMap: Record<PersonalityType, number> = {
    impatient: 0x0f766e,
    calm: 0x6b705c,
    meticulous: 0x3b4938,
    angry: 0x9a3412,
    regular: 0x1d4ed8,
  };
  const skinColor = 0xf2c29b;

  const outfitMat = track(
    new THREE.MeshStandardMaterial({
      color: outfitColorMap[personality],
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const darkDetailMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x262626,
      roughness: 0.5,
      metalness: 0.1,
    })
  );

  // Seated on stool (cushion top at y ~ 0.71)
  const seatY = 0.71;

  // 1. Torso
  const torso = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.28, 0.54, 16)),
    outfitMat
  );
  torso.position.y = seatY + 0.27;
  torso.castShadow = true;
  group.add(torso);

  // 2. Shoulders/Collar accent
  const collar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.14, 0.045, 10, 20)),
    track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(cfg.accentHex),
        roughness: 0.7,
      })
    )
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = seatY + 0.54;
  group.add(collar);

  // 3. Left & Right Arms resting forward toward counter
  [-0.27, 0.27].forEach((ax) => {
    const arm = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.065, 0.32, 6, 10)),
      outfitMat
    );
    arm.position.set(ax, seatY + 0.33, 0.14);
    arm.rotation.x = Math.PI / 3;
    arm.castShadow = true;
    group.add(arm);

    const hand = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.065, 12, 12)),
      skinMat
    );
    hand.position.set(ax, seatY + 0.22, 0.32);
    group.add(hand);
  });

  // 4. Head Group (for subtle idle nod/look animations)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, seatY + 0.72, 0.02);

  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.21, 20, 20)),
    skinMat
  );
  head.castShadow = true;
  headGroup.add(head);

  // Eyes (+Z faces counter & camera)
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.026, 10, 10)),
      darkDetailMat
    );
    eye.position.set(ex, 0.03, 0.185);
    headGroup.add(eye);
  });

  // Personality-distinct headwear / accessories
  if (personality === 'impatient') {
    const beanie = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.218, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xea580c,
          roughness: 0.85,
        })
      )
    );
    beanie.position.y = 0.03;
    headGroup.add(beanie);
  } else if (personality === 'meticulous') {
    // Neat glasses frames + hair
    const hair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.216, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      track(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 }))
    );
    hair.position.y = 0.035;
    headGroup.add(hair);

    [-0.075, 0.075].forEach((gx) => {
      const rim = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.042, 0.008, 8, 16)),
        darkDetailMat
      );
      rim.position.set(gx, 0.03, 0.2);
      headGroup.add(rim);
    });
  } else if (personality === 'regular') {
    // Friendly baseball cap
    const capDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.218, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      track(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.75 }))
    );
    capDome.position.y = 0.03;
    headGroup.add(capDome);

    const visor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.18, 0.025, 16, 1, false, -0.9, 1.8)),
      track(new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.75 }))
    );
    visor.position.set(0, 0.055, 0.14);
    headGroup.add(visor);
  } else if (personality === 'angry') {
    const hair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      darkDetailMat
    );
    hair.position.y = 0.03;
    headGroup.add(hair);

    // Furrowed brow bars
    [-0.07, 0.07].forEach((bx, idx) => {
      const brow = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.07, 0.018, 0.02)),
        darkDetailMat
      );
      brow.position.set(bx, 0.08, 0.195);
      brow.rotation.z = idx === 0 ? -0.35 : 0.35;
      headGroup.add(brow);
    });
  } else {
    // Calm curly hair
    const hair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.222, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      track(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 }))
    );
    hair.position.y = 0.025;
    headGroup.add(hair);
  }

  group.add(headGroup);

  // Invisible hit cylinder for clean raycast selection
  const hitMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.38, 0.38, 1.25, 10)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitMesh.position.y = seatY + 0.5;
  hitMesh.userData = { interactType: 'customer', seatIndex, instanceId };
  group.add(hitMesh);

  return { group, headGroup, disposables };
}

/**
 * Builds composite 3D food model (for grill or plated tray with live toppings).
 */
export function buildDishGroup(
  dishId: DishId,
  stage: CookStage,
  toppings: ToppingId[],
  onPlate: boolean
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const meatHex =
    stage === 'raw'
      ? 0xb94a48
      : stage === 'cooking'
      ? 0x8f432c
      : stage === 'perfect'
      ? 0x6b321d
      : 0x1c1917;

  const meatMat = track(
    new THREE.MeshStandardMaterial({
      color: meatHex,
      roughness: stage === 'perfect' ? 0.55 : 0.78,
      metalness: 0.04,
    })
  );
  const bunMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd99b52,
      roughness: 0.68,
      metalness: 0.02,
    })
  );

  if (dishId === 'classic_burger' || dishId === 'double_burger') {
    if (!onPlate) {
      // Raw/sizzling patty(ies) directly on the grill
      const count = dishId === 'double_burger' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const patty = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.19, 0.19, 0.065, 20)),
          meatMat
        );
        patty.position.set(i === 0 ? 0 : 0.05, 0.035 + i * 0.07, 0);
        patty.castShadow = true;
        group.add(patty);
      }
    } else {
      let curY = 0.03;
      const bottomBun = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.22, 0.2, 0.06, 20)),
        bunMat
      );
      bottomBun.position.y = curY;
      bottomBun.castShadow = true;
      group.add(bottomBun);
      curY += 0.055;

      const patties = dishId === 'double_burger' ? 2 : 1;
      for (let i = 0; i < patties; i++) {
        const patty = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 20)),
          meatMat
        );
        patty.position.y = curY;
        patty.castShadow = true;
        group.add(patty);
        curY += 0.05;
      }

      if (toppings.includes('cheese')) {
        const cheese = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.36, 0.018, 0.36)),
          track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 }))
        );
        cheese.position.y = curY;
        cheese.rotation.y = 0.35;
        group.add(cheese);
        curY += 0.022;
      }
      if (toppings.includes('lettuce')) {
        const lettuce = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.23, 0.22, 0.025, 14)),
          track(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 }))
        );
        lettuce.position.y = curY;
        group.add(lettuce);
        curY += 0.026;
      }
      if (toppings.includes('tomato')) {
        const tomato = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.18, 0.18, 0.025, 16)),
          track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }))
        );
        tomato.position.y = curY;
        group.add(tomato);
        curY += 0.026;
      }
      if (toppings.includes('onion')) {
        const onion = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.13, 0.018, 8, 18)),
          track(new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.5 }))
        );
        onion.rotation.x = Math.PI / 2;
        onion.position.y = curY;
        group.add(onion);
        curY += 0.024;
      }
      if (toppings.includes('pickles')) {
        [-0.08, 0.08].forEach((px) => {
          const pickle = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.06, 0.06, 0.016, 12)),
            track(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.4 }))
          );
          pickle.position.set(px, curY, 0.02);
          group.add(pickle);
        });
        curY += 0.02;
      }
      if (toppings.includes('classic_sauce') || toppings.includes('spicy_sauce')) {
        const sauceColor = toppings.includes('spicy_sauce') ? 0xdc2626 : 0xea580c;
        const sauce = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.17, 0.17, 0.014, 16)),
          track(new THREE.MeshStandardMaterial({ color: sauceColor, roughness: 0.25 }))
        );
        sauce.position.y = curY;
        group.add(sauce);
        curY += 0.018;
      }

      // Top Domed Bun + Sesame Seeds
      const topBun = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
        bunMat
      );
      topBun.scale.set(1, 0.65, 1);
      topBun.position.y = curY;
      topBun.castShadow = true;
      group.add(topBun);
    }
  } else if (dishId === 'hotdog') {
    if (onPlate) {
      const bun = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.11, 0.36, 8, 12)),
        bunMat
      );
      bun.rotation.z = Math.PI / 2;
      bun.position.y = 0.08;
      bun.castShadow = true;
      group.add(bun);
    }
    const sausage = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.065, 0.42, 8, 12)),
      track(
        new THREE.MeshStandardMaterial({
          color: stage === 'burnt' ? 0x1c1917 : stage === 'raw' ? 0xd96b52 : 0xb83823,
          roughness: 0.45,
        })
      )
    );
    sausage.rotation.z = Math.PI / 2;
    sausage.position.y = onPlate ? 0.14 : 0.065;
    sausage.castShadow = true;
    group.add(sausage);
  } else if (dishId === 'kofta') {
    [-0.1, 0.1].forEach((kz) => {
      const skewer = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.055, 0.38, 8, 12)),
        meatMat
      );
      skewer.rotation.z = Math.PI / 2;
      skewer.position.set(0, 0.06, kz);
      skewer.castShadow = true;
      group.add(skewer);
    });
  } else if (dishId === 'kebda') {
    for (let k = 0; k < 4; k++) {
      const strip = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.14, 0.04, 0.24)),
        meatMat
      );
      strip.position.set(-0.15 + k * 0.1, 0.05, (k % 2 === 0 ? -1 : 1) * 0.05);
      strip.rotation.y = k * 0.45;
      strip.castShadow = true;
      group.add(strip);
    }
  } else {
    // Steak
    const steakCut = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 16)),
      meatMat
    );
    steakCut.scale.set(1.2, 1, 0.85);
    steakCut.position.y = 0.05;
    steakCut.castShadow = true;
    group.add(steakCut);
  }

  return { group, disposables };
}

export function buildDrinkGroup(
  drinkId: DrinkId
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  if (drinkId === 'none') return { group, disposables };

  const colorMap: Record<Exclude<DrinkId, 'none'>, number> = {
    mango: 0xf59e0b,
    lemon_mint: 0x10b981,
    cola: 0x7f1d1d,
  };

  const cup = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.12, 0.085, 0.32, 16)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: colorMap[drinkId],
        roughness: 0.2,
        clearcoat: 0.8,
      })
    )
  );
  cup.position.y = 0.16;
  cup.castShadow = true;
  group.add(cup);

  const lid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }))
  );
  lid.position.y = 0.33;
  group.add(lid);

  const straw = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }))
  );
  straw.position.set(0.03, 0.4, 0.02);
  straw.rotation.z = -0.25;
  group.add(straw);

  return { group, disposables };
}
