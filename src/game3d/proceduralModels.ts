/**
 * V19.0 Composite Procedural 3D Models (3–12 parts per subject, grounded bottom-center pivots,
 * contact shadow discs, >= 0.25 roughness contrast, zero single-primitive placeholders).
 */
import * as THREE from 'three';
import { createSignPlaqueMesh, type MaterialBank } from './materials';
import type { WorldNpcDef } from './types';

export function createContactShadowDisc(radius: number, opacity = 0.36): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x101815,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  return disc;
}

/**
 * Composite 8-part 3D NPC avatar (grounded at y=0, ~1.65m tall for realistic eye-level scale).
 */
export function createNpcAvatar3D(npc: WorldNpcDef, mats: MaterialBank): THREE.Group {
  const root = new THREE.Group();
  root.position.set(npc.position.x, npc.position.y, npc.position.z);
  root.rotation.y = npc.facingYaw;
  root.userData.npcId = npc.id;
  root.userData.interactableId = npc.interactableId;

  root.add(createContactShadowDisc(0.45, 0.38));

  if (npc.archetype === 'ROBOT_DAU') {
    // Robot DẤU — friendly educational heritage companion (composite 7-part stylized bot)
    const bodyGroup = new THREE.Group();
    bodyGroup.name = 'npcBody';
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.32, metalness: 0.18 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x15352c, roughness: 0.14, metalness: 0.45 });
    const eyeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf5be4f,
      emissive: 0xe6a122,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.46, 16), mats.heritageJadeAccent);
    pedestal.position.y = 0.23;
    bodyGroup.add(pedestal);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.46, 16), chassisMat);
    torso.position.y = 0.68;
    bodyGroup.add(torso);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), mats.fptOrangeAccent);
    badge.position.set(0, 0.72, 0.26);
    bodyGroup.add(badge);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.34), chassisMat);
    head.position.y = 1.1;
    bodyGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.05), visorMat);
    visor.position.set(0, 1.1, 0.16);
    bodyGroup.add(visor);

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeGlowMat);
    leftEye.position.set(-0.08, 1.1, 0.19);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.08;
    bodyGroup.add(leftEye, rightEye);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8), mats.brassMetal);
    antenna.position.y = 1.35;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), mats.fptOrangeAccent);
    tip.position.y = 1.45;
    bodyGroup.add(antenna, tip);

    root.add(bodyGroup);
    return root;
  }

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'npcBody';

  const outfitMat = new THREE.MeshStandardMaterial({ color: npc.outfitColor, roughness: 0.76, metalness: 0.04 });
  const accentMat = new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.45, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1cbb0, roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.74, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.55, metalness: 0.08 });

  // Legs & shoes
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.72, 10), mats.woodDarkLacquer);
  leftLeg.position.set(-0.11, 0.36, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.11;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), shoeMat);
  leftShoe.position.set(-0.11, 0.04, 0.04);
  const rightShoe = leftShoe.clone();
  rightShoe.position.x = 0.11;
  bodyGroup.add(leftLeg, rightLeg, leftShoe, rightShoe);

  // Torso (Ao Dai / School Blazer / Uniform)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 14), outfitMat);
  torso.position.y = 1.02;
  bodyGroup.add(torso);

  // Scarf / sash / collar accent
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.3;
  bodyGroup.add(collar);

  // Arms
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.52, 10), outfitMat);
  leftArm.position.set(-0.24, 1.02, 0);
  leftArm.rotation.z = 0.12;
  const rightArm = leftArm.clone();
  rightArm.position.x = 0.24;
  rightArm.rotation.z = -0.12;
  bodyGroup.add(leftArm, rightArm);

  // Head & Hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  head.position.y = 1.49;
  bodyGroup.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 1.51;
  bodyGroup.add(hairCap);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1512 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
  lEye.position.set(-0.055, 1.5, 0.148);
  const rEye = lEye.clone();
  rEye.position.x = 0.055;
  bodyGroup.add(lEye, rEye);

  // Optional conical hat for heritage vendor / artisan
  if (npc.archetype === 'VENDOR' || npc.archetype === 'ARTISAN') {
    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.17, 20),
      new THREE.MeshStandardMaterial({ color: 0xdfca93, roughness: 0.86 }),
    );
    hat.position.y = 1.69;
    bodyGroup.add(hat);
  }

  // Name badge overhead plaque (subtle diegetic wooden tag)
  const tag = createSignPlaqueMesh(npc.name, npc.roleLabel, 0.92, 0.28, '#1B4B3D', '#FFF9EB', '#E3B448');
  tag.position.set(0, 2.02, 0);
  bodyGroup.add(tag);

  root.add(bodyGroup);
  return root;
}

/**
 * Composite 6-part stylized Hue tree (trunk, roots flare, 3 layered foliage canopies, contact shadow).
 */
export function createHueTree3D(scale = 1.0, foliageHex = 0x3b7644): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadowDisc(1.5 * scale, 0.34));

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, metalness: 0.02 });
  const leafMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.85, metalness: 0.0 });
  const leafLightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(foliageHex).offsetHSL(0.02, 0.04, 0.08),
    roughness: 0.82,
    metalness: 0.0,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, 2.5 * scale, 10), trunkMat);
  trunk.position.y = 1.25 * scale;
  g.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * scale, 1), leafMat);
  c1.position.set(0, 3.05 * scale, 0);
  c1.scale.set(1.15, 0.78, 1.15);
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0 * scale, 1), leafLightMat);
  c2.position.set(0.65 * scale, 3.55 * scale, 0.35 * scale);
  c2.scale.set(1.0, 0.75, 1.0);
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88 * scale, 1), leafMat);
  c3.position.set(-0.62 * scale, 3.4 * scale, -0.35 * scale);
  g.add(c3);

  return g;
}

/**
 * Composite Bookshelf packed with colorful heritage & curriculum books (anchored flush against walls).
 */
export function createBookshelf3D(mats: MaterialBank, width = 2.2): THREE.Group {
  const g = new THREE.Group();
  const depth = 0.42;
  const height = 2.3;
  const sideThick = 0.08;

  // Open-front cabinet frame (side panels + top crown + base plinth + dark lacquer backing)
  const leftSide = new THREE.Mesh(new THREE.BoxGeometry(sideThick, height, depth), mats.woodNaturalOak);
  leftSide.position.set(-width * 0.5 + sideThick * 0.5, height * 0.5, 0);
  const rightSide = leftSide.clone();
  rightSide.position.x = width * 0.5 - sideThick * 0.5;

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.09, depth + 0.04), mats.woodNaturalOak);
  topCap.position.set(0, height - 0.045, 0.01);

  const bottomPlinth = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), mats.woodDarkLacquer);
  bottomPlinth.position.set(0, 0.07, 0);

  const back = new THREE.Mesh(new THREE.BoxGeometry(width - sideThick, height - 0.1, 0.06), mats.woodDarkLacquer);
  back.position.set(0, height * 0.5, -depth * 0.5 + 0.03);

  g.add(leftSide, rightSide, topCap, bottomPlinth, back);

  const bookColors = [0x1d5b49, 0xba4328, 0xd49b2a, 0x325e8c, 0x6f437e, 0xc96426, 0x2c6e60];
  for (let row = 0; row < 4; row++) {
    const shelfY = 0.24 + row * 0.5;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(width - sideThick * 2, 0.05, depth - 0.06), mats.woodNaturalOak);
    shelf.position.set(0, shelfY, 0.01);
    g.add(shelf);

    // Colorful book spines packed cleanly on the open front shelf
    const count = 8;
    const innerW = width - sideThick * 2 - 0.12;
    const slotW = innerW / count;
    for (let b = 0; b < count; b++) {
      const bw = slotW - 0.025;
      const bh = 0.24 + ((row * 3 + b) % 4) * 0.035;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, 0.26),
        new THREE.MeshStandardMaterial({
          color: bookColors[(row * 3 + b) % bookColors.length],
          roughness: 0.68,
          metalness: 0.04,
        }),
      );
      book.position.set(
        -innerW * 0.5 + b * slotW + slotW * 0.5,
        shelfY + 0.025 + bh * 0.5,
        0.04,
      );
      g.add(book);
    }
  }
  return g;
}

/**
 * Composite Mission Pedestal (carved wooden heritage lectern + brass lantern + floating golden crystal).
 */
export function createMissionPedestal3D(
  mats: MaterialBank,
  label: string,
  completed: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadowDisc(0.65, 0.32));

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 8), mats.woodDarkLacquer);
  base.position.y = 0.11;
  g.add(base);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.88, 8), mats.woodCrimsonColumn);
  column.position.y = 0.66;
  g.add(column);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.52), mats.brassMetal);
  capital.position.y = 1.14;
  g.add(capital);

  const orbMat = new THREE.MeshStandardMaterial({
    color: completed ? 0x3cb371 : 0xf4bd42,
    emissive: completed ? 0x1b6b42 : 0xc27b0e,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.35,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);
  orb.position.y = 1.52;
  orb.name = 'floatingBeacon';
  g.add(orb);

  const plaque = createSignPlaqueMesh(
    label,
    completed ? 'ĐÃ HOÀN THÀNH' : '[E] NHẬN NHIỆM VỤ',
    1.05,
    0.34,
    completed ? '#1E5B42' : '#5E241C',
    '#FFF8E7',
    completed ? '#8CE0B0' : '#F4C659',
  );
  plaque.position.set(0, 1.98, 0);
  g.add(plaque);

  return g;
}

/**
 * Composite 9-part FPT School Huế Shuttle Bus parked at the Pickup Point (`fpt_campus`).
 */
export function createFptShuttleBus3D(mats: MaterialBank): THREE.Group {
  const bus = new THREE.Group();
  bus.add(createContactShadowDisc(3.2, 0.38));

  const bodyWhite = new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.35, metalness: 0.12 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222528, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, roughness: 0.3, metalness: 0.7 });

  // Lower skirt (FPT Orange)
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.85, 6.8), mats.fptOrangeAccent);
  lowerBody.position.y = 0.92;
  bus.add(lowerBody);

  // Upper white cabin
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.35, 6.72), bodyWhite);
  upperBody.position.y = 2.02;
  bus.add(upperBody);

  // Roof fairing
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 6.4), bodyWhite);
  roof.position.y = 2.78;
  bus.add(roof);

  // Windshield & Side windows (dark tinted glass)
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x1d3540, roughness: 0.12, metalness: 0.35 });
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.92, 0.08), windowMat);
  windshield.position.set(0, 2.02, 3.36);
  bus.add(windshield);

  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 5.4), windowMat);
  sideWinL.position.set(-1.17, 2.04, 0.05);
  const sideWinR = sideWinL.clone();
  sideWinR.position.x = 1.17;
  bus.add(sideWinL, sideWinR);

  // Wheels (4 composite wheels)
  const wheelOffsets: Array<[number, number]> = [
    [-1.12, 2.05],
    [1.12, 2.05],
    [-1.12, -2.05],
    [1.12, -2.05],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.46, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.46, wz);
    bus.add(tire, rim);
  }

  // Headlights
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d6,
    emissive: 0xffdf88,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const lampL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), lampMat);
  lampL.position.set(-0.78, 0.95, 3.41);
  const lampR = lampL.clone();
  lampR.position.x = 0.78;
  bus.add(lampL, lampR);

  // Side signage plaque
  const sign = createSignPlaqueMesh('XE ĐƯA ĐÓN FPT SCHOOL HUẾ', 'MIỄN PHÍ (0 XU) · AN TOÀN', 2.4, 0.52, '#EF6C21', '#FFFFFF', '#FFF2D6');
  sign.rotation.y = Math.PI / 2;
  sign.position.set(1.19, 1.05, 0);
  bus.add(sign);

  return bus;
}

/**
 * Independent Walk-Up 3D Service Pavilion for HUE-03 Plaza (Hat Shop 03B, Ao Dai 03C, Ticket 03E, Vending 03F).
 */
export function createHue03ServicePavilion3D(
  serviceKind: '03B_HATS' | '03C_AODAI' | '03E_TICKET' | '03F_VENDING',
  mats: MaterialBank,
): THREE.Group {
  const g = new THREE.Group();

  if (serviceKind === '03F_VENDING') {
    // Realistic 7-part Automatic Vending Machine with illuminated glass showcase & drink rows
    g.add(createContactShadowDisc(1.1, 0.36));
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.95), mats.heritageJadeAccent);
    cabinet.position.y = 1.125;
    g.add(cabinet);

    const glassFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.28, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xe6f8fc, emissive: 0x265b63, emissiveIntensity: 0.25, roughness: 0.15 }),
    );
    glassFrame.position.set(-0.1, 1.38, 0.47);
    g.add(glassFrame);

    // Drink rows inside showcase
    const bottleColors = [0x2ea7e0, 0x4ca64c, 0xd88c28];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: bottleColors[r], roughness: 0.28 }),
        );
        b.position.set(-0.34 + c * 0.24, 1.02 + r * 0.36, 0.49);
        g.add(b);
      }
    }

    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.08), mats.woodDarkLacquer);
    keypad.position.set(0.46, 1.32, 0.48);
    g.add(keypad);

    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.12), mats.woodDarkLacquer);
    slot.position.set(-0.08, 0.38, 0.46);
    g.add(slot);

    const sign = createSignPlaqueMesh('MÁY BÁN NƯỚC TỰ ĐỘNG', '[E] MUA & UỐNG NƯỚC', 1.45, 0.38, '#174E42', '#FFF9EB', '#F4C659');
    sign.position.set(0, 2.48, 0.12);
    g.add(sign);
    return g;
  }

  // Timber & terracotta heritage pavilion kiosk (03B Hats, 03C Ao Dai, 03E Ticket Booth)
  g.add(createContactShadowDisc(2.3, 0.32));

  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 2.8), mats.floorStoneCourtyard);
  platform.position.y = 0.09;
  g.add(platform);

  // 4 Crimson Timber Columns
  const colPositions: Array<[number, number]> = [
    [-1.65, -1.15],
    [1.65, -1.15],
    [-1.65, 1.15],
    [1.65, 1.15],
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.75, 12), mats.woodCrimsonColumn);
    col.position.set(cx, 1.55, cz);
    g.add(col);
  }

  // Back wall & service counter
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.6, 0.18), mats.wallHeritageOchre);
  backWall.position.set(0, 1.48, -1.18);
  g.add(backWall);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 0.65), mats.woodDarkLacquer);
  counter.position.set(0, 0.66, 0.72);
  g.add(counter);

  // Curved Terracotta Heritage Roof
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.15, 4), mats.roofTerracottaTile);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.position.y = 3.45;
  g.add(roofLower);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.22), mats.brassMetal);
  ridge.position.y = 4.02;
  g.add(ridge);

  // Service-specific interior props
  if (serviceKind === '03B_HATS') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6d39c, roughness: 0.85 });
    for (let i = -1; i <= 1; i++) {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 18), hatMat);
      hat.position.set(i * 0.85, 1.32, 0.68);
      g.add(hat);
    }
    const sign = createSignPlaqueMesh('CỬA HÀNG NÓN LÁ HUẾ', '[E] THỬ & MUA NÓN LÁ', 2.6, 0.48, '#7A351E', '#FFF8E8', '#F2C15A');
    sign.position.set(0, 2.72, 1.24);
    g.add(sign);
  } else if (serviceKind === '03C_AODAI') {
    const gownColors = [0x6e3a8c, 0xfaf6ee, 0xa82626, 0x1e604f];
    for (let i = 0; i < gownColors.length; i++) {
      const gown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 1.3, 10),
        new THREE.MeshStandardMaterial({ color: gownColors[i], roughness: 0.62 }),
      );
      gown.position.set(-1.05 + i * 0.7, 1.65, -0.78);
      g.add(gown);
    }
    const sign = createSignPlaqueMesh('TIỆM THUÊ ÁO DÀI CỐ ĐÔ', '[E] THỬ GƯƠNG & THUÊ ÁO DÀI', 2.8, 0.48, '#582F78', '#FFF8F0', '#EBBF5E');
    sign.position.set(0, 2.72, 1.24);
    g.add(sign);
  } else if (serviceKind === '03E_TICKET') {
    const sign = createSignPlaqueMesh('QUẦY VÉ THAM QUAN ĐẠI NỘI', '[E] NHẬN VÉ HỌC SINH (0 XU)', 2.8, 0.48, '#1B4F40', '#FFF8E8', '#EBBF5E');
    sign.position.set(0, 2.72, 1.24);
    g.add(sign);
  }

  return g;
}

/**
 * First-Person Camera-Attached Hand Rig (renders student's skin tone + outfit sleeve + held Passport or Water Bottle).
 */
export function createFirstPersonHandRig(skinHex: number, sleeveHex: number): {
  group: THREE.Group;
  passportGroup: THREE.Group;
  bottleGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62, metalness: 0.02 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveHex, roughness: 0.74, metalness: 0.04 });

  // Right forearm + hand
  const arm = new THREE.Group();
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.32, 12), sleeveMat);
  sleeve.rotation.x = Math.PI / 2.6;
  sleeve.position.set(0, -0.08, 0.14);
  arm.add(sleeve);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.16, 12), skinMat);
  wrist.rotation.x = Math.PI / 2.6;
  wrist.position.set(0, -0.02, -0.04);
  arm.add(wrist);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.11), skinMat);
  palm.position.set(0, 0.01, -0.14);
  arm.add(palm);

  arm.position.set(0.32, -0.26, -0.45);
  group.add(arm);

  // Held Heritage Passport (deep emerald booklet with gold crest)
  const passportGroup = new THREE.Group();
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.22, 0.024),
    new THREE.MeshStandardMaterial({ color: 0x174b3d, roughness: 0.48, metalness: 0.12 }),
  );
  const crest = new THREE.Mesh(
    new THREE.CircleGeometry(0.042, 16),
    new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.28, metalness: 0.78 }),
  );
  crest.position.z = 0.014;
  passportGroup.add(cover, crest);
  passportGroup.position.set(0.28, -0.14, -0.58);
  passportGroup.rotation.set(-0.22, -0.35, 0.08);
  passportGroup.visible = false;
  group.add(passportGroup);

  // Held Water Bottle (clear blue bottle with white cap for DRINK_WATER first-person animation!)
  const bottleGroup = new THREE.Group();
  const bottleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.2, 14),
    new THREE.MeshStandardMaterial({ color: 0x5cc4f0, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.85 }),
  );
  const bottleLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.065, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.55 }),
  );
  const bottleNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.036, 0.045, 12),
    new THREE.MeshStandardMaterial({ color: 0x8ad8f7, roughness: 0.2, transparent: true, opacity: 0.8 }),
  );
  bottleNeck.position.y = 0.12;
  const bottleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.024, 12),
    new THREE.MeshStandardMaterial({ color: 0x1b5c49, roughness: 0.4 }),
  );
  bottleCap.position.y = 0.155;
  bottleGroup.add(bottleBody, bottleLabel, bottleNeck, bottleCap);
  bottleGroup.position.set(0.28, -0.15, -0.56);
  bottleGroup.visible = false;
  group.add(bottleGroup);

  group.visible = false;
  return { group, passportGroup, bottleGroup };
}
