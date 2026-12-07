export enum UserRole {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
}

export enum MissionStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  PENDING_REVIEW = 'PENDING_REVIEW',
  NEEDS_REVISION = 'NEEDS_REVISION',
  PASSED = 'PASSED',
  COMPLETED = 'COMPLETED',
}

export enum HeritageStatus {
  LOCKED = 'LOCKED',
  AVAILABLE = 'AVAILABLE',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum JourneyMode {
  FREE_EXPLORATION = 'FREE_EXPLORATION',
  ASSIGNED_JOURNEY = 'ASSIGNED_JOURNEY',
}

export enum LearningStageId {
  K1 = 'K1',
  K2 = 'K2',
  K3 = 'K3',
  K4 = 'K4',
  K5 = 'K5',
}

export enum MissionType {
  HOTSPOT_EXPLORATION = 'HOTSPOT_EXPLORATION',
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  MULTIPLE_SELECT = 'MULTIPLE_SELECT',
  MATCHING = 'MATCHING',
  DRAG_AND_DROP = 'DRAG_AND_DROP',
  TIMELINE_ORDERING = 'TIMELINE_ORDERING',
  IMAGE_ANALYSIS = 'IMAGE_ANALYSIS',
  EVIDENCE_COLLECTION = 'EVIDENCE_COLLECTION',
  AUDIO_RECOGNITION = 'AUDIO_RECOGNITION',
  CRAFT_SIMULATION = 'CRAFT_SIMULATION',
  SHORT_ANSWER = 'SHORT_ANSWER',
  OPEN_ENDED_RESPONSE = 'OPEN_ENDED_RESPONSE',
}

export enum ContentPublishStatus {
  DRAFT = 'draft',
  IN_REVIEW = 'in_review',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum ContentReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  CHANGES_REQUESTED = 'changes_requested',
}

export enum AssetCategory {
  BACKGROUND = 'background',
  MIDGROUND = 'midground',
  FOREGROUND = 'foreground',
  CHARACTER_SPRITE = 'character_sprite',
  CHARACTER_LAYER = 'character_layer',
  MAP_ASSET = 'map_asset',
  INTERACTIVE_OBJECT = 'interactive_object',
  UI_ELEMENT = 'ui_element',
  STAMP_ASSET = 'stamp_asset',
  AUDIO_ASSET = 'audio_asset',
  ANIMATION_ASSET = 'animation_asset',
}

export enum CharacterGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export enum PassportStatus {
  NOT_ISSUED = 'NOT_ISSUED',
  ISSUING = 'ISSUING',
  ISSUED = 'ISSUED',
}

export enum StageProgressStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export interface TimestampedEntity {
  createdAt: string;
  updatedAt: string;
}
