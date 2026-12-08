import * as THREE from 'three';
import {
  CHIBI_FACIAL_EXPRESSION_SPECS,
  CHIBI_GLB_EXPORT_BUDGET,
  type ChibiFacialExpressionId,
  type ChibiSecondaryBoneSlot,
} from '../../config/chibiCharacter3dConfig';

export type HumanoidBoneSlot =
  | 'root'
  | 'hips'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'leftUpperArm'
  | 'rightUpperArm'
  | 'leftForearm'
  | 'rightForearm'
  | 'leftHand'
  | 'rightHand'
  | 'leftThigh'
  | 'rightThigh'
  | 'leftShin'
  | 'rightShin'
  | 'leftFoot'
  | 'rightFoot';

export const REQUIRED_HUMANOID_BONE_SLOTS: readonly HumanoidBoneSlot[] = [
  'root',
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'rightShoulder',
  'leftUpperArm',
  'rightUpperArm',
  'leftForearm',
  'rightForearm',
  'leftHand',
  'rightHand',
  'leftThigh',
  'rightThigh',
  'leftShin',
  'rightShin',
  'leftFoot',
  'rightFoot',
] as const;

export interface MorphTargetBinding {
  mesh: THREE.Mesh;
  dictionary: Record<string, number>;
  blinkIndices: number[];
  smileIndices: number[];
}

export interface RigInspectionReport {
  hasSkinnedMesh: boolean;
  totalMeshes: number;
  totalTriangles: number;
  hasUvCoordinates: boolean;
  totalBones: number;
  mappedBones: Partial<Record<HumanoidBoneSlot, string>>;
  missingBones: HumanoidBoneSlot[];
  fingerBoneCount: number;
  toeBoneCount: number;
  humanoidCoveragePercent: number;
  secondaryBones: Partial<Record<ChibiSecondaryBoneSlot, string[]>>;
  morphTargetNames: string[];
  hasBlinkMorphTarget: boolean;
  availableExpressions: ChibiFacialExpressionId[];
  missingExpressions: ChibiFacialExpressionId[];
  withinRecommendedTriBudget: boolean;
  isPrimitiveLowPolyWarning: boolean;
  boundingBoxSize: { x: number; y: number; z: number };
}

export interface CharacterRigBindings {
  bones: Partial<Record<HumanoidBoneSlot, THREE.Bone>>;
  allBones: THREE.Bone[];
  skinnedMeshes: THREE.SkinnedMesh[];
  morphTargets: MorphTargetBinding[];
  report: RigInspectionReport;
}

const BONE_PATTERNS: Record<HumanoidBoneSlot, RegExp[]> = {
  root: [/^root$/i, /^armature$/i, /hips_root/i],
  hips: [/hips/i, /pelvis/i, /^cog$/i, /root_jnt/i],
  spine: [/spine([^0-9]|0?1|$)/i, /waist/i],
  chest: [/chest/i, /spine0?2/i, /upperchest/i, /torso/i],
  neck: [/neck/i],
  head: [/^.*head($|[^a-z])/i],
  leftShoulder: [/(left|l_|_l\.|l\.)(shoulder|clavicle)/i, /clavicle.*l/i],
  rightShoulder: [/(right|r_|_r\.|r\.)(shoulder|clavicle)/i, /clavicle.*r/i],
  leftUpperArm: [/(left|l_|_l\.|l\.)(upper_?arm|arm|humerus)/i, /upper_?arm.*l/i],
  rightUpperArm: [/(right|r_|_r\.|r\.)(upper_?arm|arm|humerus)/i, /upper_?arm.*r/i],
  leftForearm: [/(left|l_|_l\.|l\.)(fore_?arm|lower_?arm|elbow)/i, /fore_?arm.*l/i],
  rightForearm: [/(right|r_|_r\.|r\.)(fore_?arm|lower_?arm|elbow)/i, /fore_?arm.*r/i],
  leftHand: [/(left|l_|_l\.|l\.)(hand|wrist)/i, /hand.*l$/i],
  rightHand: [/(right|r_|_r\.|r\.)(hand|wrist)/i, /hand.*r$/i],
  leftThigh: [/(left|l_|_l\.|l\.)(up_?leg|thigh|upper_?leg)/i, /thigh.*l/i],
  rightThigh: [/(right|r_|_r\.|r\.)(up_?leg|thigh|upper_?leg)/i, /thigh.*r/i],
  leftShin: [/(left|l_|_l\.|l\.)(leg|shin|calf|lower_?leg)/i, /shin.*l/i],
  rightShin: [/(right|r_|_r\.|r\.)(leg|shin|calf|lower_?leg)/i, /shin.*r/i],
  leftFoot: [/(left|l_|_l\.|l\.)(foot|ankle)/i, /foot.*l$/i],
  rightFoot: [/(right|r_|_r\.|r\.)(foot|ankle)/i, /foot.*r$/i],
};

const FINGER_PATTERN = /(thumb|index|middle|ring|pinky|little|finger)/i;
const TOE_PATTERN = /(toe|ball)/i;
const BLINK_MORPH_PATTERN = /(blink|eyelid|eye_?close|eyes_?closed)/i;
const SMILE_MORPH_PATTERN = /(smile|happy|mouthsmile|joy)/i;

const SECONDARY_BONE_PATTERNS: Record<ChibiSecondaryBoneSlot, RegExp[]> = {
  hairBuns: [/bun|pigtail|twintail|ponytail/i],
  hair: [/hair|bang|fringe|strand|ahoge/i],
  tie: [/tie|necktie|ribbon/i],
  backpackStraps: [/strap|sling/i],
  skirt: [/skirt|pleat|dress/i],
  backpack: [/backpack|bag|pack|satchel/i],
};

function normalizeBoneName(name: string): string {
  return name.replace(/^mixamorig[:_]?/i, '').trim();
}

export function matchBoneSlot(boneName: string): HumanoidBoneSlot | null {
  const clean = normalizeBoneName(boneName);
  if (FINGER_PATTERN.test(clean) || TOE_PATTERN.test(clean)) {
    return null;
  }
  for (const slot of REQUIRED_HUMANOID_BONE_SLOTS) {
    const patterns = BONE_PATTERNS[slot];
    if (patterns.some((rx) => rx.test(clean))) {
      return slot;
    }
  }
  return null;
}

/**
 * Inspects a real loaded Three.js Object3D / GLTF scene graph dynamically,
 * discovering actual Skeleton bones, Skinning status, UV channels, triangle counts,
 * and facial Morph Targets without assuming fixed naming conventions.
 */
export function inspectCharacterRig(rootObject: THREE.Object3D): CharacterRigBindings {
  const bones: Partial<Record<HumanoidBoneSlot, THREE.Bone>> = {};
  const mappedBones: Partial<Record<HumanoidBoneSlot, string>> = {};
  const allBonesSet = new Set<THREE.Bone>();
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const morphTargets: MorphTargetBinding[] = [];
  const morphNameSet = new Set<string>();

  let totalMeshes = 0;
  let totalTriangles = 0;
  let hasUvCoordinates = false;
  let fingerBoneCount = 0;
  let toeBoneCount = 0;

  rootObject.updateMatrixWorld(true);

  rootObject.traverse((node) => {
    if ((node as THREE.Bone).isBone) {
      allBonesSet.add(node as THREE.Bone);
    }

    if ((node as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = node as THREE.SkinnedMesh;
      skinnedMeshes.push(sm);
      if (sm.skeleton?.bones) {
        for (const b of sm.skeleton.bones) {
          allBonesSet.add(b);
        }
      }
    }

    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      totalMeshes += 1;
      const geo = mesh.geometry;
      if (geo) {
        if (geo.attributes.uv) {
          hasUvCoordinates = true;
        }
        if (geo.index) {
          totalTriangles += Math.floor(geo.index.count / 3);
        } else if (geo.attributes.position) {
          totalTriangles += Math.floor(geo.attributes.position.count / 3);
        }
      }

      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        const dict = mesh.morphTargetDictionary;
        const blinkIndices: number[] = [];
        const smileIndices: number[] = [];
        for (const [key, idx] of Object.entries(dict)) {
          morphNameSet.add(key);
          if (BLINK_MORPH_PATTERN.test(key)) blinkIndices.push(idx);
          if (SMILE_MORPH_PATTERN.test(key)) smileIndices.push(idx);
        }
        morphTargets.push({ mesh, dictionary: dict, blinkIndices, smileIndices });
      }
    }
  });

  const allBones = Array.from(allBonesSet);
  const secondaryBones: Partial<Record<ChibiSecondaryBoneSlot, string[]>> = {};

  for (const bone of allBones) {
    const clean = normalizeBoneName(bone.name);
    if (FINGER_PATTERN.test(clean)) {
      fingerBoneCount += 1;
      continue;
    }
    if (TOE_PATTERN.test(clean)) {
      toeBoneCount += 1;
      continue;
    }
    for (const [secSlot, patterns] of Object.entries(SECONDARY_BONE_PATTERNS) as Array<
      [ChibiSecondaryBoneSlot, RegExp[]]
    >) {
      if (patterns.some((rx) => rx.test(clean))) {
        secondaryBones[secSlot] = [...(secondaryBones[secSlot] ?? []), bone.name];
        break;
      }
    }
    const slot = matchBoneSlot(bone.name);
    if (slot && !bones[slot]) {
      bones[slot] = bone;
      mappedBones[slot] = bone.name;
    }
  }

  // If root bone wasn't matched by name but hips exists, record parent of hips as root if it's a Bone
  if (!bones.root && bones.hips?.parent && (bones.hips.parent as THREE.Bone).isBone) {
    bones.root = bones.hips.parent as THREE.Bone;
    mappedBones.root = bones.root.name;
  }

  const missingBones = REQUIRED_HUMANOID_BONE_SLOTS.filter((slot) => !bones[slot]);
  const mappedCount = REQUIRED_HUMANOID_BONE_SLOTS.length - missingBones.length;
  const humanoidCoveragePercent = Math.round(
    (mappedCount / REQUIRED_HUMANOID_BONE_SLOTS.length) * 100,
  );

  const box = new THREE.Box3();
  try {
    box.setFromObject(rootObject);
  } catch {
    rootObject.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.geometry?.computeBoundingBox();
        if (mesh.geometry?.boundingBox) {
          box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
        }
      }
    });
  }
  const size = box.isEmpty() ? new THREE.Vector3(0, 0, 0) : box.getSize(new THREE.Vector3());

  const morphTargetNames = Array.from(morphNameSet);
  const hasBlinkMorphTarget = morphTargets.some((m) => m.blinkIndices.length > 0);
  const availableExpressions: ChibiFacialExpressionId[] = [];
  const missingExpressions: ChibiFacialExpressionId[] = [];

  for (const expr of CHIBI_FACIAL_EXPRESSION_SPECS) {
    const matched =
      expr.id === 'neutral'
        ? morphTargetNames.length > 0
        : morphTargetNames.some((mName) => expr.morphPatterns.some((rx) => rx.test(mName)));
    if (matched) availableExpressions.push(expr.id);
    else missingExpressions.push(expr.id);
  }

  const withinRecommendedTriBudget =
    totalTriangles >= CHIBI_GLB_EXPORT_BUDGET.recommendedTrianglesMin &&
    totalTriangles <= CHIBI_GLB_EXPORT_BUDGET.recommendedTrianglesMax;
  const isPrimitiveLowPolyWarning =
    totalTriangles > 0 && totalTriangles < CHIBI_GLB_EXPORT_BUDGET.primitiveWarningThresholdTriangles;

  return {
    bones,
    allBones,
    skinnedMeshes,
    morphTargets,
    report: {
      hasSkinnedMesh: skinnedMeshes.length > 0,
      totalMeshes,
      totalTriangles,
      hasUvCoordinates,
      totalBones: allBones.length,
      mappedBones,
      missingBones,
      fingerBoneCount,
      toeBoneCount,
      humanoidCoveragePercent,
      secondaryBones,
      morphTargetNames,
      hasBlinkMorphTarget,
      availableExpressions,
      missingExpressions,
      withinRecommendedTriBudget,
      isPrimitiveLowPolyWarning,
      boundingBoxSize: {
        x: Number(size.x.toFixed(3)),
        y: Number(size.y.toFixed(3)),
        z: Number(size.z.toFixed(3)),
      },
    },
  };
}
