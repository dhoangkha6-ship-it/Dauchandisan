import { useParams } from 'react-router-dom';
import { ROUTE_REGISTRY, ROUTES } from '../../constants/routes';
import { PagePlaceholder, type RelatedLink } from '../../components/common/PagePlaceholder';
import { MissionPanel } from '../../components/game/MissionPanel';
import { DialogueBox } from '../../components/game/DialogueBox';
import { HeritageStationShell } from '../../heritage';

function getRouteMeta(code: string) {
  const found = ROUTE_REGISTRY.find((r) => r.code === code);
  if (!found) {
    throw new Error(`Missing route metadata for code ${code}`);
  }
  return found;
}

const STUDENT_FLOW_LINKS: RelatedLink[] = [
  { code: 'S01', label: 'Tạo nhân vật', to: ROUTES.STUDENT_CHARACTER },
  { code: 'S02', label: 'FPT School Huế', to: ROUTES.STUDENT_SCHOOL },
  { code: 'S03', label: 'Thư viện', to: ROUTES.STUDENT_LIBRARY },
  { code: 'S04', label: 'Bản đồ Việt Nam', to: ROUTES.STUDENT_WORLD_MAP },
  { code: 'S05', label: 'Bản đồ Huế', to: ROUTES.STUDENT_MAP_HUE },
  { code: 'S06', label: 'Không gian di sản (HUE-01)', to: '/student/heritage/HUE-01' },
  { code: 'S07', label: 'Nhiệm vụ', to: '/student/mission/MISSION-DRAFT-01' },
  { code: 'S08', label: 'Kết quả', to: '/student/result/RESULT-DRAFT-01' },
  { code: 'S09', label: 'Túi đồ', to: ROUTES.STUDENT_INVENTORY },
  { code: 'S10', label: 'Hộ chiếu', to: ROUTES.STUDENT_PASSPORT },
  { code: 'S11', label: 'Nhật ký', to: ROUTES.STUDENT_JOURNAL },
  { code: 'S12', label: 'Hành trình được giao', to: ROUTES.STUDENT_ASSIGNMENTS },
  { code: 'S13', label: 'Thành tích', to: ROUTES.STUDENT_ACHIEVEMENTS },
  { code: 'S14', label: 'Cài đặt', to: ROUTES.STUDENT_SETTINGS },
];

function StudentRoutePlaceholder({
  code,
  backTo,
  backLabel,
  paramId,
  extra,
}: {
  code: string;
  backTo: string;
  backLabel: string;
  paramId?: string;
  extra?: React.ReactNode;
}) {
  const meta = getRouteMeta(code);
  const titleWithParam = paramId ? `${meta.name} (${paramId})` : meta.name;

  return (
    <PagePlaceholder
      moduleCode={meta.code}
      moduleName={titleWithParam}
      purpose={meta.purpose}
      phaseTarget={meta.phaseTarget}
      sceneId={meta.sceneId}
      backTo={backTo}
      backLabel={backLabel}
      surface={meta.layout === 'game' ? 'parchment' : 'paper'}
      assetRequired={meta.assetRequired}
      relatedLinks={STUDENT_FLOW_LINKS.filter((l) => l.code !== code).slice(0, 7)}
      extra={extra}
    />
  );
}

export function StudentCharacterPage() {
  return (
    <StudentRoutePlaceholder
      code="S01"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}

export function StudentSchoolPage() {
  return (
    <StudentRoutePlaceholder
      code="S02"
      backTo={ROUTES.STUDENT_CHARACTER}
      backLabel="Về tạo nhân vật (S01)"
      extra={
        <DialogueBox
          speakerName="Khung DialogueBox (Kỹ thuật)"
          speakerRole="PHASE 01 Placeholder"
          text="CONTENT PENDING — Kịch bản nhiệm vụ mở đầu tại FPT School Huế sẽ được tích hợp ở PHASE 05."
        />
      }
    />
  );
}

export function StudentLibraryPage() {
  return (
    <StudentRoutePlaceholder
      code="S03"
      backTo={ROUTES.STUDENT_SCHOOL}
      backLabel="Về FPT School Huế (S02)"
    />
  );
}

export function StudentWorldMapPage() {
  return (
    <StudentRoutePlaceholder
      code="S04"
      backTo={ROUTES.STUDENT_LIBRARY}
      backLabel="Về Thư viện (S03)"
    />
  );
}

export function StudentHueMapPage() {
  return (
    <StudentRoutePlaceholder
      code="S05"
      backTo={ROUTES.STUDENT_WORLD_MAP}
      backLabel="Về Bản đồ Việt Nam (S04)"
    />
  );
}

export function StudentHeritagePage() {
  return <HeritageStationShell />;
}

export function StudentMissionPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <StudentRoutePlaceholder
      code="S07"
      paramId={id}
      backTo="/student/heritage/HUE-01"
      backLabel="Về Không gian di sản (S06)"
      extra={<MissionPanel stageCode="K1" title={`Khung MissionPanel — ${id ?? 'DRAFT'}`} />}
    />
  );
}

export function StudentResultPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <StudentRoutePlaceholder
      code="S08"
      paramId={id}
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

export function StudentInventoryPage() {
  return (
    <StudentRoutePlaceholder
      code="S09"
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

export function StudentPassportPage() {
  return (
    <StudentRoutePlaceholder
      code="S10"
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

export function StudentJournalPage() {
  return (
    <StudentRoutePlaceholder
      code="S11"
      backTo={ROUTES.STUDENT_PASSPORT}
      backLabel="Về Hộ chiếu (S10)"
    />
  );
}

export function StudentAssignmentsPage() {
  return (
    <StudentRoutePlaceholder
      code="S12"
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

export function StudentAchievementsPage() {
  return (
    <StudentRoutePlaceholder
      code="S13"
      backTo={ROUTES.STUDENT_PASSPORT}
      backLabel="Về Hộ chiếu (S10)"
    />
  );
}

export function StudentSettingsPage() {
  return (
    <StudentRoutePlaceholder
      code="S14"
      backTo={ROUTES.STUDENT_PASSPORT}
      backLabel="Về Hộ chiếu (S10)"
    />
  );
}
