import type {
  AssessmentEntity,
  AssignmentEntity,
  CharacterEntity,
  ClassEntity,
  ClassMemberEntity,
  HeritageEntity,
  InventoryItemEntity,
  JournalEntity,
  MissionAttemptEntity,
  MissionEntity,
  ProgressEntity,
  RegionEntity,
  ResourceEntity,
  StampEntity,
  UserEntity,
  UserInventoryEntity,
  UserStampEntity,
} from '../domain/models/databaseEntities';

export interface BaseRepository<TEntity, TId = string> {
  findById(id: TId): Promise<TEntity | null>;
  list(): Promise<TEntity[]>;
  save(entity: TEntity): Promise<TEntity>;
  delete(id: TId): Promise<void>;
}

export interface UserRepository extends BaseRepository<UserEntity> {
  findByEmail(email: string): Promise<UserEntity | null>;
}

export interface CharacterRepository extends BaseRepository<CharacterEntity> {
  findByUserId(userId: string): Promise<CharacterEntity | null>;
}

export interface ClassRepository extends BaseRepository<ClassEntity> {
  findByTeacherId(teacherId: string): Promise<ClassEntity[]>;
  findByJoinCode(joinCode: string): Promise<ClassEntity | null>;
}

export interface ClassMemberRepository extends BaseRepository<ClassMemberEntity> {
  findByClassId(classId: string): Promise<ClassMemberEntity[]>;
  findByStudentId(studentId: string): Promise<ClassMemberEntity[]>;
}

export interface RegionRepository extends BaseRepository<RegionEntity> {
  findByCode(code: string): Promise<RegionEntity | null>;
}

export interface HeritageRepository extends BaseRepository<HeritageEntity> {
  findByRegionId(regionId: string): Promise<HeritageEntity[]>;
}

export interface ResourceRepository extends BaseRepository<ResourceEntity> {
  findByHeritageId(heritageId: string): Promise<ResourceEntity[]>;
}

export interface MissionRepository extends BaseRepository<MissionEntity> {
  findByHeritageId(heritageId: string): Promise<MissionEntity[]>;
}

export interface AssignmentRepository extends BaseRepository<AssignmentEntity> {
  findByClassId(classId: string): Promise<AssignmentEntity[]>;
  findByTeacherId(teacherId: string): Promise<AssignmentEntity[]>;
}

export interface MissionAttemptRepository extends BaseRepository<MissionAttemptEntity> {
  findByUserAndMission(userId: string, missionId: string): Promise<MissionAttemptEntity[]>;
}

export interface ProgressRepository extends BaseRepository<ProgressEntity> {
  findByUserId(userId: string): Promise<ProgressEntity[]>;
}

export interface StampRepository extends BaseRepository<StampEntity> {
  findByHeritageId(heritageId: string): Promise<StampEntity | null>;
}

export interface UserStampRepository extends BaseRepository<UserStampEntity> {
  findByUserId(userId: string): Promise<UserStampEntity[]>;
  hasUserEarnedStamp(userId: string, stampId: string): Promise<boolean>;
}

export interface InventoryItemRepository extends BaseRepository<InventoryItemEntity> {}

export interface UserInventoryRepository extends BaseRepository<UserInventoryEntity> {
  findByUserId(userId: string): Promise<UserInventoryEntity[]>;
}

export interface JournalRepository extends BaseRepository<JournalEntity> {
  findByUserId(userId: string): Promise<JournalEntity[]>;
}

export interface AssessmentRepository extends BaseRepository<AssessmentEntity> {
  findByAttemptId(attemptId: string): Promise<AssessmentEntity[]>;
  findByStudentId(studentId: string): Promise<AssessmentEntity[]>;
}
