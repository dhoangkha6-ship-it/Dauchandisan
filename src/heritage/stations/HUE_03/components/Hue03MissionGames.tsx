import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Eye,
  HelpCircle,
  Landmark,
  Maximize2,
  Minimize2,
  Music2,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import ngoMonArtwork from '../../../../assets/images/ngo_mon_hue_heritage_backdrop_1796348863283.jpg';
import daiNoiAerialArtwork from '../../../../assets/images/hue03_dai_noi_aerial_v2_1796725438770.jpg';
import {
  getArtifactById,
  type HeritageArtifactSpec,
} from '../../../core/artifacts/artifactCatalog';
import { playHeritageFeedbackTone } from '../../../core/feedback/gameFeedback';
import {
  evaluateOptionById,
  loadOrCreateMissionAttempt,
  resetMissionAttempt,
  saveMissionAttemptSelections,
  shuffleItemsDeterministic,
  shuffleQuestionOptions,
} from '../../../core/quiz/randomizedAnswerEngine';
import {
  HUE03_COMPETENCY_MAPPINGS,
  type Hue03GradeBand,
  type Hue03MissionId,
} from '../station.config';
import {
  H03_M01_BUILDING_FUNCTIONS,
  H03_M01_THREE_RINGS,
  H03_M02_MOTIF_CATEGORIES,
  H03_M02_MOTIF_HOTSPOTS,
  H03_M03_ARTIFACTS,
  H03_M04_COURT_ORGANS,
  H03_M04_TIMELINE_MILESTONES,
  H03_M05_DISTINCTION_QUESTIONS,
  H03_M05_INSTRUMENTS,
  H03_M06_CONSERVATION_SCENARIOS,
  HUE03_DAU_HINTS,
  type MotifCategory,
  type NhaNhacEnsemble,
} from '../station.content';

export interface Hue03MissionResultPayload {
  missionId: Hue03MissionId;
  score: number;
  maxScore: number;
  summary: string;
  attemptId: string;
  optionOrderIds?: Record<string, string[]>;
  pledgeText?: string;
}

interface Hue03MissionModalProps {
  missionId: Hue03MissionId;
  gradeBand: Hue03GradeBand;
  userId: string;
  audioEnabled: boolean;
  onInspectArtifact: (artifact: HeritageArtifactSpec) => void;
  onComplete: (payload: Hue03MissionResultPayload) => void;
  onClose: () => void;
}

const MISSION_TITLES: Record<Hue03MissionId, { title: string; subtitle: string }> = {
  H03_M01: {
    title: 'Kiến trúc sư kinh đô',
    subtitle: 'Xây dựng sơ đồ 3 vòng thành Huế và ghép chức năng công trình chính',
  },
  H03_M02: {
    title: 'Truy tìm hoa văn cung đình',
    subtitle: 'Dùng kính lúp phát hiện hoa văn đặc trưng và phân loại nhóm hình tượng',
  },
  H03_M03: {
    title: 'Giám định hiện vật Cố đô',
    subtitle: 'Quan sát hiện vật bằng chế độ 3D / ảnh phóng to và hoàn thiện phiếu giám định',
  },
  H03_M04: {
    title: 'Sắp xếp bộ máy triều đình',
    subtitle: 'Hoàn thiện sơ đồ tổ chức triều Nguyễn và dòng thời gian 1802–1832',
  },
  H03_M05: {
    title: 'Người nhạc công cung đình',
    subtitle: 'Phân loại dàn Đại nhạc – Tiểu nhạc trên sân khấu Nhã nhạc Huế',
  },
  H03_M06: {
    title: 'Người gìn giữ di sản',
    subtitle: 'Xử lý tình huống tham quan thực tế và ghi lời cam kết bảo vệ Cố đô',
  },
};

/**
 * Shared classroom-legible 65/35 Interactive Activity Host for all 6 HUE-03 missions.
 */
export function Hue03MissionGameModal({
  missionId,
  gradeBand,
  userId,
  audioEnabled,
  onInspectArtifact,
  onComplete,
  onClose,
}: Hue03MissionModalProps) {
  const [expanded, setExpanded] = useState(true);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const meta = MISSION_TITLES[missionId];
  const mapping = HUE03_COMPETENCY_MAPPINGS[missionId];
  const hints = HUE03_DAU_HINTS[missionId];
  const activeHintText =
    hintTier === 1 ? hints.HINT_L1 : hintTier === 2 ? hints.HINT_L2 : hintTier === 3 ? hints.HINT_L3 : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      data-testid={`hue03-mission-modal-${missionId}`}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#182926]/65 ${
        expanded ? 'p-0 sm:p-2' : 'p-2 sm:p-4'
      }`}
    >
      <div
        className={`animate-feedback-pop flex flex-col overflow-hidden border-2 border-[#EBD9B5] bg-[#FFFCF5] shadow-2xl ${
          expanded
            ? 'h-screen w-screen rounded-none sm:h-[calc(100vh-16px)] sm:w-[calc(100vw-16px)] sm:rounded-[22px]'
            : 'max-h-[93vh] w-full max-w-6xl rounded-[28px]'
        }`}
      >
        {/* Top Activity Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBD9B5] bg-[#FFF8E8] px-5 py-4">
          <div className="min-w-0">
            <h2 className="v5-mission-title font-bold text-[#243A36]">{meta.title}</h2>
            <p className="mt-0.5 text-base font-medium text-[#3E5953]">{meta.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setHintTier((t) => (t >= 3 ? 1 : ((t + 1) as 1 | 2 | 3)));
                playHeritageFeedbackTone('HINT', audioEnabled);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EBD9B5] bg-white px-4 py-2 text-base font-bold text-[#28584C] hover:bg-[#E5F3EC] cursor-pointer"
            >
              <HelpCircle className="h-5 w-5" />
              <span>Gợi ý</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Thu gọn cửa sổ' : 'Phóng to trình chiếu'}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
            >
              {expanded ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hoạt động"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Optional Non-Punitive Robot DẤU Hint Ribbon */}
        {activeHintText && (
          <div className="flex items-center justify-between gap-3 border-b border-[#F8CC65] bg-[#FDF1CF] px-5 py-3 text-base font-semibold text-[#243A36]">
            <span>Gợi ý mức {hintTier}/3: {activeHintText}</span>
            <button
              type="button"
              onClick={() => setHintTier(0)}
              className="text-sm font-bold text-[#28584C] underline cursor-pointer"
            >
              Ẩn gợi ý
            </button>
          </div>
        )}

        {/* Active Interactive Mini-Game Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {missionId === 'H03_M01' && (
            <M01CitadelBuilderGame
              userId={userId}
              audioEnabled={audioEnabled}
              onComplete={onComplete}
            />
          )}
          {missionId === 'H03_M02' && (
            <M02MotifMagnifierGame
              userId={userId}
              audioEnabled={audioEnabled}
              onComplete={onComplete}
            />
          )}
          {missionId === 'H03_M03' && (
            <M03ArtifactAppraisalGame
              userId={userId}
              audioEnabled={audioEnabled}
              onInspectArtifact={onInspectArtifact}
              onComplete={onComplete}
            />
          )}
          {missionId === 'H03_M04' && (
            <M04CourtOrgTimelineGame
              userId={userId}
              audioEnabled={audioEnabled}
              onComplete={onComplete}
            />
          )}
          {missionId === 'H03_M05' && (
            <M05CourtMusicStageGame
              userId={userId}
              audioEnabled={audioEnabled}
              onInspectArtifact={onInspectArtifact}
              onComplete={onComplete}
            />
          )}
          {missionId === 'H03_M06' && (
            <M06HeritageGuardianGame
              userId={userId}
              gradeBand={gradeBand}
              audioEnabled={audioEnabled}
              onComplete={onComplete}
            />
          )}
        </div>

        {/* Clean Source Citation Footer */}
        <div className="border-t border-[#EBD9B5] bg-[#FFF8E8] px-5 py-3 text-sm font-medium text-[#58726B]">
          Nguồn đối chiếu: {mapping.sourceBook} · {mapping.sourcePages}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M01 — KIẾN TRÚC SƯ KINH ĐÔ (Interactive 3-Ring Citadel Diagram Builder)
 * ========================================================================== */
function M01CitadelBuilderGame({
  userId,
  audioEnabled,
  onComplete,
}: {
  userId: string;
  audioEnabled: boolean;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt, setAttempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M01'));
  const [phase, setPhase] = useState<'RINGS' | 'FUNCTIONS'>('RINGS');
  const [selectedRingId, setSelectedRingId] = useState<string | null>(null);
  const [ringSlots, setRingSlots] = useState<Record<'OUTER' | 'MIDDLE' | 'INNER', string | null>>({
    OUTER: null,
    MIDDLE: null,
    INNER: null,
  });
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [matchedFuncs, setMatchedFuncs] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const shuffledRings = useMemo(
    () => shuffleItemsDeterministic(H03_M01_THREE_RINGS, `${attempt.attemptId}::rings`),
    [attempt.attemptId],
  );
  const shuffledFuncs = useMemo(
    () => shuffleItemsDeterministic(H03_M01_BUILDING_FUNCTIONS, `${attempt.attemptId}::funcs`),
    [attempt.attemptId],
  );

  const ringsCorrect =
    ringSlots.OUTER === 'RING_KINH_THANH' &&
    ringSlots.MIDDLE === 'RING_HOANG_THANH' &&
    ringSlots.INNER === 'RING_TU_CAM_THANH';

  const handlePlaceRing = (slot: 'OUTER' | 'MIDDLE' | 'INNER') => {
    if (!selectedRingId) {
      setFeedback('Em hãy chọn một mảnh tên vòng thành ở bên phải trước rồi chạm vào vòng sơ đồ nhé!');
      return;
    }
    const piece = H03_M01_THREE_RINGS.find((r) => r.id === selectedRingId);
    if (!piece) return;
    if (piece.ringLevel === slot) {
      setRingSlots((prev) => ({ ...prev, [slot]: piece.id }));
      setSelectedRingId(null);
      setFeedback(`Chính xác! ${piece.label}: ${piece.hint}`);
      playHeritageFeedbackTone('SNAP', audioEnabled);
    } else {
      setFeedback(`Chưa khớp vị trí vòng thành. Gợi ý: ${piece.hint}`);
      playHeritageFeedbackTone('HINT', audioEnabled);
    }
  };

  const handleMatchFunc = (targetBuildingId: string) => {
    if (!selectedBuildingId) return;
    if (selectedBuildingId === targetBuildingId) {
      setMatchedFuncs((prev) => ({ ...prev, [targetBuildingId]: true }));
      setSelectedBuildingId(null);
      setFeedback('Tuyệt vời! Em đã ghép đúng chức năng của công trình.');
      playHeritageFeedbackTone('CORRECT', audioEnabled);
    } else {
      setFeedback('Chưa khớp rồi, em hãy đọc kỹ chức năng của công trình và thử lại nhé!');
      playHeritageFeedbackTone('HINT', audioEnabled);
    }
  };

  const allFuncsDone = H03_M01_BUILDING_FUNCTIONS.every((b) => matchedFuncs[b.id]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
      {/* Left 65%: Interactive Visual Citadel Diagram */}
      <div className="flex flex-col justify-between rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-extrabold text-[#28584C]">
            {phase === 'RINGS'
              ? 'Bước 1/2: Đặt đúng 3 vòng thành Cố đô Huế từ ngoài vào trong'
              : 'Bước 2/2: Ghép công trình với đúng vai trò lịch sử'}
          </span>
          <button
            type="button"
            onClick={() => {
              const fresh = resetMissionAttempt(userId, 'H03_M01');
              setAttempt(fresh);
              setRingSlots({ OUTER: null, MIDDLE: null, INNER: null });
              setMatchedFuncs({});
              setPhase('RINGS');
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-white px-3 py-1.5 text-sm font-bold text-[#3E5953] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Làm lại</span>
          </button>
        </div>

        {phase === 'RINGS' ? (
          <div className="relative mt-4 flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#EBD9B5] bg-white p-5">
            <img
              src={daiNoiAerialArtwork}
              alt="Minh họa cấu trúc 3 vòng thành Cố đô Huế"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            />
            {/* Interactive Concentric 3-Ring Blueprint */}
            <button
              type="button"
              data-testid="m01-slot-OUTER"
              onClick={() => handlePlaceRing('OUTER')}
              className={`relative z-10 flex w-full max-w-[490px] flex-col items-center rounded-[32px] border-4 p-5 transition cursor-pointer ${
                ringSlots.OUTER
                  ? 'border-[#2F7D57] bg-[#E7F6EE]/92'
                  : 'border-dashed border-[#28584C] bg-[#FFF8E8]/90 hover:bg-[#FDF1CF]'
              }`}
            >
              <span className="text-lg font-extrabold text-[#243A36]">
                {ringSlots.OUTER ? '✓ Vòng ngoài cùng: Kinh thành Huế' : '1. Chạm đặt Vòng thành ngoài cùng'}
              </span>

              <div
                role="button"
                tabIndex={0}
                data-testid="m01-slot-MIDDLE"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlaceRing('MIDDLE');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    handlePlaceRing('MIDDLE');
                  }
                }}
                className={`mt-4 flex w-full max-w-[380px] flex-col items-center rounded-[26px] border-4 p-5 transition cursor-pointer ${
                  ringSlots.MIDDLE
                    ? 'border-[#B77014] bg-[#FDF1CF]/95'
                    : 'border-dashed border-[#B77014] bg-white/92 hover:bg-[#FFF8E8]'
                }`}
              >
                <span className="text-lg font-extrabold text-[#243A36]">
                  {ringSlots.MIDDLE ? '✓ Vòng giữa: Hoàng thành Huế' : '2. Chạm đặt Vòng thành ở giữa'}
                </span>

                <div
                  role="button"
                  tabIndex={0}
                  data-testid="m01-slot-INNER"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlaceRing('INNER');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      handlePlaceRing('INNER');
                    }
                  }}
                  className={`mt-4 flex w-full max-w-[260px] flex-col items-center rounded-[20px] border-4 px-4 py-6 transition cursor-pointer ${
                    ringSlots.INNER
                      ? 'border-[#9C2824] bg-[#FDECEC]/95'
                      : 'border-dashed border-[#9C2824] bg-[#FFFCF5]/95 hover:bg-[#FDECEC]'
                  }`}
                >
                  <span className="text-lg font-extrabold text-[#243A36]">
                    {ringSlots.INNER ? '✓ Vòng trong cùng: Tử Cấm Thành' : '3. Chạm đặt Vòng trong cùng'}
                  </span>
                </div>
              </div>
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="text-base font-extrabold text-[#28584C]">Chọn công trình:</p>
              {H03_M01_BUILDING_FUNCTIONS.map((b) => {
                const done = Boolean(matchedFuncs[b.id]);
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={done}
                    onClick={() => setSelectedBuildingId(b.id)}
                    className={`w-full rounded-2xl border-2 px-5 py-4 text-left text-lg font-extrabold transition cursor-pointer ${
                      done
                        ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                        : selectedBuildingId === b.id
                          ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                          : 'border-[#EBD9B5] bg-white text-[#243A36] hover:border-[#F8CC65]'
                    }`}
                  >
                    {done ? '✓ ' : ''}
                    {b.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              <p className="text-base font-extrabold text-[#28584C]">Ghép chức năng tương ứng:</p>
              {shuffledFuncs.map((b) => {
                const done = Boolean(matchedFuncs[b.id]);
                return (
                  <button
                    key={b.correctFunctionId}
                    type="button"
                    disabled={done}
                    onClick={() => handleMatchFunc(b.id)}
                    className={`w-full rounded-2xl border-2 px-4 py-3.5 text-left text-base font-semibold leading-relaxed transition cursor-pointer ${
                      done
                        ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                        : 'border-[#EBD9B5] bg-white text-[#243A36] hover:border-[#28584C] hover:bg-[#FFF8E8]'
                    }`}
                  >
                    {b.functionLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right 35%: Piece Tray & Action Guidance */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#EBD9B5] bg-white p-5">
        <div>
          <h3 className="v5-activity-title font-bold text-[#243A36]">
            {phase === 'RINGS' ? 'Các mảnh vòng thành' : 'Kiểm tra sơ đồ kinh đô'}
          </h3>
          <p className="v5-learning-body mt-2 text-[#3E5953]">
            {phase === 'RINGS'
              ? 'Chọn từng mảnh tên vòng thành bên dưới rồi chạm vào đúng vòng tròn trên sơ đồ.'
              : 'Chọn một công trình ở cột trái rồi chạm vào chức năng phù hợp ở cột phải.'}
          </p>

          {phase === 'RINGS' && (
            <div className="mt-4 space-y-3">
              {shuffledRings.map((ring) => {
                const placed = Object.values(ringSlots).includes(ring.id);
                return (
                  <button
                    key={ring.id}
                    type="button"
                    disabled={placed}
                    data-testid={`m01-piece-${ring.id}`}
                    onClick={() => setSelectedRingId(ring.id)}
                    className={`w-full rounded-2xl border-2 px-5 py-4 text-left text-lg font-extrabold transition cursor-pointer ${
                      placed
                        ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                        : selectedRingId === ring.id
                          ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8] shadow-sm'
                          : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:border-[#F8CC65]'
                    }`}
                  >
                    {placed ? '✓ Đã đặt: ' : ''}
                    {ring.label}
                  </button>
                );
              })}
            </div>
          )}

          {feedback && (
            <div className="animate-feedback-pop mt-4 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4 text-base font-semibold text-[#243A36]">
              {feedback}
            </div>
          )}
        </div>

        <div className="pt-2">
          {phase === 'RINGS' ? (
            <button
              type="button"
              disabled={!ringsCorrect}
              onClick={() => {
                setPhase('FUNCTIONS');
                setFeedback(null);
              }}
              className={`v5-game-btn flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 font-extrabold transition ${
                ringsCorrect
                  ? 'bg-gradient-to-b from-[#F8CC65] to-[#E6A935] text-[#243A36] cursor-pointer hover:brightness-105'
                  : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
              }`}
            >
              <span>Sang bước ghép chức năng</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!allFuncsDone}
              onClick={() => {
                playHeritageFeedbackTone('COMPLETE', audioEnabled);
                onComplete({
                  missionId: 'H03_M01',
                  score: 100,
                  maxScore: 100,
                  attemptId: attempt.attemptId,
                  summary: 'Đã xây dựng hoàn chỉnh sơ đồ 3 vòng thành Kinh thành – Hoàng thành – Tử Cấm Thành và chức năng công trình.',
                });
              }}
              className={`v5-game-btn flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 font-extrabold transition ${
                allFuncsDone
                  ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer hover:bg-[#1E473D]'
                  : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Hoàn thành Kiến trúc sư kinh đô</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M02 — TRUY TÌM HOA VĂN (Interactive Zoom/Pan Magnifier + Honest Scope)
 * ========================================================================== */
function M02MotifMagnifierGame({
  userId,
  audioEnabled,
  onComplete,
}: {
  userId: string;
  audioEnabled: boolean;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M02'));
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeScope, setActiveScope] = useState<'HOANG_THANH_NGO_MON' | 'LANG_TAM_NGUYEN'>(
    'HOANG_THANH_NGO_MON',
  );
  const [classified, setClassified] = useState<Record<string, MotifCategory>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  // Interactive Zoom, Drag-to-Pan & Circular Magnifying Glass Loupe
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [loupeEnabled, setLoupeEnabled] = useState<boolean>(true);
  const [loupePos, setLoupePos] = useState<{ xPct: number; yPct: number; visible: boolean }>({
    xPct: 50,
    yPct: 50,
    visible: false,
  });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const shuffledCategories = useMemo(
    () => shuffleItemsDeterministic(H03_M02_MOTIF_CATEGORIES, `${attempt.attemptId}::cats`),
    [attempt.attemptId],
  );

  const ngoMonHotspots = useMemo(
    () => H03_M02_MOTIF_HOTSPOTS.filter((m) => m.assetGroup === 'HOANG_THANH_NGO_MON'),
    [],
  );
  const langTamHotspots = useMemo(
    () => H03_M02_MOTIF_HOTSPOTS.filter((m) => m.assetGroup === 'LANG_TAM_NGUYEN'),
    [],
  );

  const activeMotif = H03_M02_MOTIF_HOTSPOTS.find((m) => m.id === activeId) ?? null;
  const allSolved = H03_M02_MOTIF_HOTSPOTS.every((m) => classified[m.id] === m.correctCategory);

  const clampPan = (nx: number, ny: number, z: number) => {
    const maxOffset = Math.max(0, (z - 1) * 240);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
    };
  };

  const handleInspectSpot = (id: string) => {
    const spot = H03_M02_MOTIF_HOTSPOTS.find((m) => m.id === id);
    if (!spot) return;

    if (!foundIds.includes(id)) {
      setFoundIds((prev) => [...prev, id]);
      playHeritageFeedbackTone('DISCOVER', audioEnabled);
    }
    setActiveId(id);
    setActiveScope(spot.assetGroup);
    setFeedback(null);

    if (spot.assetGroup === 'HOANG_THANH_NGO_MON') {
      const targetZoom = Math.min(2.4, spot.zoomTarget);
      setZoom(targetZoom);
      // Center zoomed viewport gently toward the clicked normalized hotspot
      const offsetX = (0.5 - spot.normalizedX) * 320 * (targetZoom - 1);
      const offsetY = (0.5 - spot.normalizedY) * 220 * (targetZoom - 1);
      setPan(clampPan(offsetX, offsetY, targetZoom));
    } else {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleClassify = (cat: MotifCategory) => {
    if (!activeMotif) return;
    if (cat === activeMotif.correctCategory) {
      setClassified((prev) => ({ ...prev, [activeMotif.id]: cat }));
      setFeedback(`Chính xác! "${activeMotif.title}" đã được lưu vào bộ sưu tập hoa văn.`);
      playHeritageFeedbackTone('CORRECT', audioEnabled);
    } else {
      setFeedback('Chưa chính xác. Em hãy đọc kỹ mô tả hình tượng rồi chọn lại nhóm nhé!');
      playHeritageFeedbackTone('HINT', audioEnabled);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.75fr_1fr]">
      {/* Left 65%: Interactive Magnifier & Scope-Separated Historical Study Stage */}
      <div className="space-y-3">
        {/* Historical Scope Switcher — Strictly separates Ngọ Môn from Lăng tẩm */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveScope('HOANG_THANH_NGO_MON');
                handleResetView();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition cursor-pointer ${
                activeScope === 'HOANG_THANH_NGO_MON'
                  ? 'bg-[#28584C] text-[#FFF8E8]'
                  : 'bg-white text-[#243A36] border border-[#EBD9B5] hover:bg-[#F5ECD8]'
              }`}
            >
              <Landmark className="h-4 w-4" />
              <span>Kiến trúc Ngọ Môn – Hoàng thành ({ngoMonHotspots.length} điểm)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveScope('LANG_TAM_NGUYEN');
                if (langTamHotspots[0]) handleInspectSpot(langTamHotspots[0].id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition cursor-pointer ${
                activeScope === 'LANG_TAM_NGUYEN'
                  ? 'bg-[#9C2824] text-[#FFF8E8]'
                  : 'bg-white text-[#243A36] border border-[#EBD9B5] hover:bg-[#F5ECD8]'
              }`}
            >
              <Eye className="h-4 w-4" />
              <span>Hồ sơ Lăng tẩm triều Nguyễn ({langTamHotspots.length} điểm)</span>
            </button>
          </div>

          {activeScope === 'HOANG_THANH_NGO_MON' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLoupeEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  loupeEnabled
                    ? 'bg-[#9C2824] text-[#FFF8E8]'
                    : 'border border-[#EBD9B5] bg-white text-[#243A36]'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span>{loupeEnabled ? 'Kính lúp: Bật' : 'Kính lúp: Tắt'}</span>
              </button>
              <button
                type="button"
                aria-label="Phóng to ảnh kiến trúc"
                onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.35).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Thu nhỏ ảnh kiến trúc"
                onClick={() => {
                  const next = Math.max(1, Number((zoom - 0.35).toFixed(2)));
                  setZoom(next);
                  setPan((p) => clampPan(p.x, p.y, next));
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Đặt lại khung nhìn"
                onClick={handleResetView}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Visual Observation Viewport */}
        {activeScope === 'HOANG_THANH_NGO_MON' ? (
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              if (zoom <= 1) return;
              dragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              const rect = stageRef.current?.getBoundingClientRect();
              if (rect) {
                const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setLoupePos({ xPct, yPct, visible: true });
              }
              if (dragRef.current.active) {
                const dx = e.clientX - dragRef.current.startX;
                const dy = e.clientY - dragRef.current.startY;
                setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
              }
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
              setLoupePos((prev) => ({ ...prev, visible: false }));
            }}
            className={`relative h-[380px] w-full overflow-hidden rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] select-none sm:h-[460px] ${
              zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
          >
            <div
              className="relative h-full w-full transition-transform duration-200 ease-out"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '50% 50%',
              }}
            >
              <img
                src={ngoMonArtwork}
                alt="Kiến trúc Ngọ Môn – Lầu Ngũ Phụng Hoàng thành Huế"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                draggable={false}
              />
              {ngoMonHotspots.map((m) => {
                const solved = classified[m.id] === m.correctCategory;
                const found = foundIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`m02-pin-${m.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInspectSpot(m.id);
                    }}
                    style={{
                      left: `${m.normalizedX * 100}%`,
                      top: `${m.normalizedY * 100}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border-2 font-extrabold shadow-lg transition cursor-pointer ${
                      solved
                        ? 'border-white bg-[#2F7D57] text-white'
                        : activeId === m.id
                          ? 'border-white bg-[#9C2824] text-[#FFF8E8] scale-110'
                          : found
                            ? 'border-[#243A36] bg-[#F8CC65] text-[#243A36]'
                            : 'border-[#243A36] bg-[#FFF8E8]/95 text-[#28584C] hover:scale-110'
                    }`}
                    aria-label={`Soi kính lúp: ${m.title}`}
                  >
                    {solved ? <CheckCircle2 className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                  </button>
                );
              })}
            </div>

            {/* Interactive Circular Magnifying Glass Loupe */}
            {loupeEnabled && loupePos.visible && zoom === 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#F8CC65] shadow-2xl ring-2 ring-[#243A36]/60"
                style={{
                  left: `${loupePos.xPct}%`,
                  top: `${loupePos.yPct}%`,
                  backgroundImage: `url(${ngoMonArtwork})`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '260% 260%',
                  backgroundPosition: `${loupePos.xPct}% ${loupePos.yPct}%`,
                }}
              />
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-[#243A36]/85 px-3 py-1.5 text-xs font-bold text-[#FFF8E8]">
              Mức phóng đại: {zoom.toFixed(1)}× {zoom > 1 ? '· Kéo ảnh để di chuyển' : '· Di chuột để soi kính lúp'}
            </div>
          </div>
        ) : (
          /* Dedicated Lăng tẩm Study Plate — Never pins tomb statues onto Ngọ Môn */
          <div className="flex min-h-[380px] flex-col justify-between rounded-3xl border-2 border-[#D9B98A] bg-gradient-to-br from-[#FFF9EE] via-[#FAF1DC] to-[#F3E5C8] p-6 sm:min-h-[460px]">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#9C2824]/30 bg-[#9C2824]/10 px-3 py-1.5 text-xs font-extrabold text-[#9C2824]">
                <Landmark className="h-4 w-4" />
                <span>HỒ SƠ CHUYÊN ĐỀ TÁCH BIỆT · KHU VỰC LĂNG TẨM TRIỀU NGUYỄN</span>
              </div>

              <h4 className="font-serif text-2xl font-bold text-[#243A36]">
                Tượng Quan văn – Quan võ tại Sân Bái Đình
              </h4>

              <p className="text-base leading-relaxed text-[#3E5953]">
                Khác với các hoa văn trang trí kiến trúc trên mái và vòm cổng Ngọ Môn trong Hoàng thành,
                hệ thống <strong>tượng đá Quan văn – Quan võ</strong> được tạc nguyên khối và đặt thành hai hàng
                nghiêm trang dọc sân bái đình tại các khu <strong>lăng tẩm vua Nguyễn</strong> (như lăng Gia Long, Minh Mạng, Tự Đức, Khải Định).
              </p>

              <div className="rounded-2xl border border-dashed border-[#B78B4C] bg-[#FFFCF5] p-4 text-sm text-[#4A3A28]">
                <p className="font-extrabold text-[#7D4F1D]">
                  Minh bạch tư liệu hình ảnh (Chờ bổ sung ảnh chụp thực tế cận cảnh):
                </p>
                <p className="mt-1 leading-relaxed">
                  Hệ thống không gán nhầm tượng quan lăng tẩm lên ảnh Ngọ Môn và không dùng ảnh minh họa sai vị trí.
                  Khi nhà trường tải lên ảnh tư liệu thực tế sân bái đình lăng tẩm, ảnh cận cảnh sẽ hiển thị tại khung hồ sơ này.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5D3B3] pt-4">
              {langTamHotspots.map((m) => {
                const solved = classified[m.id] === m.correctCategory;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleInspectSpot(m.id)}
                    className={`inline-flex items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-sm font-extrabold transition cursor-pointer ${
                      solved
                        ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                        : 'border-[#9C2824] bg-[#9C2824] text-[#FFF8E8] hover:bg-[#7F1D1D]'
                    }`}
                  >
                    {solved ? <CheckCircle2 className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                    <span>{solved ? 'Đã phân loại: ' : 'Mở phiếu quan sát: '}{m.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Discovered Motif Collection Strip (always exposes accessible trigger for all 4 motifs) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {H03_M02_MOTIF_HOTSPOTS.map((m) => {
            const solved = classified[m.id] === m.correctCategory;
            const isSeparateScope = m.assetGroup === 'LANG_TAM_NGUYEN';
            return (
              <button
                key={m.id}
                type="button"
                data-testid={isSeparateScope ? `m02-pin-${m.id}` : `m02-card-${m.id}`}
                onClick={() => handleInspectSpot(m.id)}
                className={`rounded-2xl border-2 p-3 text-left text-sm font-bold transition cursor-pointer ${
                  solved
                    ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                    : activeId === m.id
                      ? 'border-[#28584C] bg-[#FFF8E8] text-[#243A36]'
                      : 'border-[#EBD9B5] bg-white text-[#58726B] hover:border-[#28584C]/50'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span>{solved ? '✓' : '🔍'}</span>
                  <span className="truncate">{m.title}</span>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-[#58726B]">
                  {isSeparateScope ? 'Khu vực Lăng tẩm' : 'Kiến trúc Ngọ Môn'}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right 35%: Active Motif Inspector & Classifier */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#EBD9B5] bg-white p-5">
        <div>
          <p className="text-sm font-extrabold uppercase tracking-wide text-[#28584C]">
            Bộ sưu tập hoa văn ({Object.keys(classified).length}/{H03_M02_MOTIF_HOTSPOTS.length})
          </p>
          {activeMotif ? (
            <div className="mt-3 space-y-3.5">
              <div>
                <h3 className="v5-activity-title font-bold text-[#243A36]">{activeMotif.title}</h3>
                <p className="mt-1 text-xs font-bold text-[#9C2824]">{activeMotif.locationLabel}</p>
              </div>
              <p className="v5-learning-body text-[#3E5953]">{activeMotif.description}</p>
              <div className="rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3.5 py-2.5 text-sm font-semibold text-[#243A36]">
                {activeMotif.observationQuestion}
              </div>
              <p className="text-xs font-medium text-[#58726B]">{activeMotif.sourceNote}</p>

              <div className="space-y-2.5 pt-1">
                <p className="text-base font-extrabold text-[#243A36]">
                  Phân loại nhóm hình tượng:
                </p>
                {shuffledCategories.map((cat) => {
                  const isSolvedHere = classified[activeMotif.id] === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleClassify(cat.id)}
                      className={`v5-answer-option flex min-h-[52px] w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left font-bold transition cursor-pointer ${
                        isSolvedHere
                          ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                          : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:border-[#28584C]'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {isSolvedHere && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl bg-[#FFF8E8] p-5 text-base font-semibold text-[#3E5953]">
              Chạm vào 3 điểm kính lúp trên kiến trúc Ngọ Môn và 1 hồ sơ tách biệt tại khu vực Lăng tẩm để quan sát, phóng to và phân loại nhóm hình tượng!
            </div>
          )}

          {feedback && (
            <div className="animate-feedback-pop mt-4 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4 text-base font-semibold text-[#243A36]">
              {feedback}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!allSolved}
          onClick={() => {
            playHeritageFeedbackTone('COMPLETE', audioEnabled);
            onComplete({
              missionId: 'H03_M02',
              score: 100,
              maxScore: 100,
              attemptId: attempt.attemptId,
              summary: 'Đã phát hiện và phân loại chính xác 4 nhóm hình tượng hoa văn cung đình Huế.',
            });
          }}
          className={`v5-game-btn flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 font-extrabold ${
            allSolved
              ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer hover:bg-[#1E473D]'
              : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Hoàn thành Truy tìm hoa văn</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M03 — GIÁM ĐỊNH HIỆN VẬT (Turn-by-Turn + Lazy 3D Artifact Viewer + Shuffled Options)
 * ========================================================================== */
function M03ArtifactAppraisalGame({
  userId,
  audioEnabled,
  onInspectArtifact,
  onComplete,
}: {
  userId: string;
  audioEnabled: boolean;
  onInspectArtifact: (a: HeritageArtifactSpec) => void;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt, setAttempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M03'));
  const [cardIndex, setCardIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => attempt.selectedByQuestion);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const card = H03_M03_ARTIFACTS[cardIndex];
  const shuffledView = useMemo(
    () => shuffleQuestionOptions(card.id, card.options, attempt.attemptId),
    [card.id, card.options, attempt.attemptId],
  );

  const matching3DArtifact =
    card.id === 'ART_CUU_DINH'
      ? getArtifactById('ART_CUU_DINH')
      : getArtifactById('ART_TUONG_QUAN_PHU_DIEU');

  const allCorrect = H03_M03_ARTIFACTS.every((c) => {
    const picked = answers[c.id];
    return picked ? evaluateOptionById(c.options, picked).isCorrect : false;
  });

  const handleSelectOption = (optionId: string) => {
    const res = evaluateOptionById(card.options, optionId);
    const nextAnswers = { ...answers, [card.id]: optionId };
    setAnswers(nextAnswers);
    const nextAttempt = { ...attempt, selectedByQuestion: nextAnswers };
    setAttempt(nextAttempt);
    saveMissionAttemptSelections(userId, 'H03_M03', nextAttempt);

    if (res.isCorrect) {
      setFeedback({ ok: true, text: 'Chính xác! Em đã gắn nhãn giám định đúng cho hiện vật này.' });
      playHeritageFeedbackTone('CORRECT', audioEnabled);
    } else {
      setFeedback({
        ok: false,
        text: 'Chưa đúng chất liệu hoặc nhóm hình tượng. Em hãy mở trình quan sát hiện vật và chọn lại nhé!',
      });
      playHeritageFeedbackTone('HINT', audioEnabled);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
      {/* Left 62%: Large Visual Specimen Bench + Direct 3D Artifact Viewer Launch */}
      <div className="flex flex-col justify-between rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-base font-extrabold text-[#28584C]">
            Hồ sơ hiện vật {cardIndex + 1}/{H03_M03_ARTIFACTS.length}
          </span>
          <div className="flex gap-1.5">
            {H03_M03_ARTIFACTS.map((c, idx) => {
              const solved = answers[c.id] ? evaluateOptionById(c.options, answers[c.id]).isCorrect : false;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCardIndex(idx);
                    setFeedback(null);
                  }}
                  className={`h-9 w-9 rounded-xl text-sm font-extrabold cursor-pointer ${
                    idx === cardIndex
                      ? 'bg-[#28584C] text-[#FFF8E8]'
                      : solved
                        ? 'bg-[#2F7D57] text-white'
                        : 'border border-[#EBD9B5] bg-white text-[#243A36]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#EBD9B5] bg-white">
          <img
            src={card.referenceImageUrl}
            alt={card.name}
            className="h-[260px] w-full object-cover sm:h-[310px]"
            draggable={false}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFCF5] p-4">
            <div className="min-w-0 flex-1">
              <h3 className="v5-activity-title font-bold text-[#243A36]">{card.name}</h3>
              <p className="mt-1 text-base text-[#3E5953]">{card.provenanceNote}</p>
            </div>
            {matching3DArtifact && (
              <button
                type="button"
                data-testid="m03-open-artifact-viewer"
                onClick={() => onInspectArtifact(matching3DArtifact)}
                className="v5-game-btn inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-b from-[#F8CC65] to-[#E6A935] px-5 py-2.5 font-extrabold text-[#243A36] shadow-sm hover:brightness-105 cursor-pointer"
              >
                <Box className="h-5 w-5" />
                <span>Quan sát 3D hiện vật</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right 38%: Turn-by-Turn Shuffled Appraisal Question */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#EBD9B5] bg-white p-5">
        <div>
          <p className="v5-question-text font-bold text-[#243A36]">{card.questionPrompt}</p>
          <div className="mt-4 space-y-3">
            {shuffledView.options.map((opt) => {
              const selected = answers[card.id] === opt.id;
              const evalRes = selected ? evaluateOptionById(card.options, opt.id) : null;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-option-id={opt.id}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`v5-answer-option flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left font-bold transition cursor-pointer ${
                    selected && evalRes?.isCorrect
                      ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                      : selected && !evalRes?.isCorrect
                        ? 'border-[#C5392F] bg-[#FDECEC] text-[#C5392F]'
                        : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:border-[#28584C]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && evalRes?.isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div
              className={`animate-feedback-pop mt-4 rounded-2xl border p-4 text-base font-semibold ${
                feedback.ok
                  ? 'border-[#79B98A] bg-[#E7F6EE] text-[#1D5B3E]'
                  : 'border-[#F09B78] bg-[#FFF4DC] text-[#7D4B10]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          {cardIndex < H03_M03_ARTIFACTS.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setCardIndex((i) => Math.min(H03_M03_ARTIFACTS.length - 1, i + 1));
                setFeedback(null);
              }}
              className="v5-game-btn flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#28584C] bg-[#FFFCF5] px-5 py-3 font-extrabold text-[#28584C] hover:bg-[#E5F3EC] cursor-pointer"
            >
              <span>Hiện vật tiếp theo</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : null}

          <button
            type="button"
            disabled={!allCorrect}
            onClick={() => {
              playHeritageFeedbackTone('COMPLETE', audioEnabled);
              onComplete({
                missionId: 'H03_M03',
                score: 100,
                maxScore: 100,
                attemptId: attempt.attemptId,
                summary: 'Đã giám định chính xác cả 5 hồ sơ hiện vật Cố đô Huế.',
              });
            }}
            className={`v5-game-btn flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 font-extrabold ${
              allCorrect
                ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer hover:bg-[#1E473D]'
                : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>Hoàn thành giám định</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M04 — SẮP XẾP BỘ MÁY TRIỀU ĐÌNH (Court Chart + Timeline 1802–1832)
 * ========================================================================== */
function M04CourtOrgTimelineGame({
  userId,
  audioEnabled,
  onComplete,
}: {
  userId: string;
  audioEnabled: boolean;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M04'));
  const [step, setStep] = useState<'ORGANS' | 'TIMELINE'>('ORGANS');
  const [pickedOrgan, setPickedOrgan] = useState<string | null>(null);
  const [matchedOrgans, setMatchedOrgans] = useState<Record<string, boolean>>({});
  const [pickedYear, setPickedYear] = useState<string | null>(null);
  const [matchedYears, setMatchedYears] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const shuffledRoles = useMemo(
    () => shuffleItemsDeterministic(H03_M04_COURT_ORGANS, `${attempt.attemptId}::roles`),
    [attempt.attemptId],
  );
  const shuffledEvents = useMemo(
    () => shuffleItemsDeterministic(H03_M04_TIMELINE_MILESTONES, `${attempt.attemptId}::events`),
    [attempt.attemptId],
  );

  const organsDone = H03_M04_COURT_ORGANS.every((o) => matchedOrgans[o.id]);
  const yearsDone = H03_M04_TIMELINE_MILESTONES.every((t) => matchedYears[t.id]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setStep('ORGANS')}
          className={`rounded-2xl px-5 py-2.5 text-base font-extrabold cursor-pointer ${
            step === 'ORGANS' ? 'bg-[#28584C] text-[#FFF8E8]' : 'border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36]'
          }`}
        >
          1. Bàn thư tịch tổ chức triều đình ({Object.keys(matchedOrgans).length}/4)
        </button>
        <button
          type="button"
          onClick={() => setStep('TIMELINE')}
          className={`rounded-2xl px-5 py-2.5 text-base font-extrabold cursor-pointer ${
            step === 'TIMELINE' ? 'bg-[#28584C] text-[#FFF8E8]' : 'border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36]'
          }`}
        >
          2. Dòng thời gian 1802–1832 ({Object.keys(matchedYears).length}/3)
        </button>
      </div>

      {step === 'ORGANS' ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] p-5">
            <p className="text-lg font-extrabold text-[#28584C]">Chọn cơ quan triều Nguyễn:</p>
            {H03_M04_COURT_ORGANS.map((org) => {
              const done = Boolean(matchedOrgans[org.id]);
              return (
                <button
                  key={org.id}
                  type="button"
                  disabled={done}
                  onClick={() => setPickedOrgan(org.id)}
                  className={`w-full rounded-2xl border-2 px-5 py-4 text-left text-lg font-extrabold cursor-pointer ${
                    done
                      ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                      : pickedOrgan === org.id
                        ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                        : 'border-[#EBD9B5] bg-white text-[#243A36]'
                  }`}
                >
                  {done ? '✓ ' : ''}
                  {org.name}
                </button>
              );
            })}
          </div>
          <div className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-white p-5">
            <p className="text-lg font-extrabold text-[#28584C]">Ghép đúng nhiệm vụ:</p>
            {shuffledRoles.map((org) => {
              const done = Boolean(matchedOrgans[org.id]);
              return (
                <button
                  key={org.correctRoleId}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    if (!pickedOrgan) return;
                    if (pickedOrgan === org.id) {
                      setMatchedOrgans((p) => ({ ...p, [org.id]: true }));
                      setPickedOrgan(null);
                      setFeedback(`Chính xác! ${org.name}: ${org.roleLabel}`);
                      playHeritageFeedbackTone('CORRECT', audioEnabled);
                    } else {
                      setFeedback('Chưa đúng chức năng của cơ quan đang chọn, em thử lại nhé!');
                      playHeritageFeedbackTone('HINT', audioEnabled);
                    }
                  }}
                  className={`w-full rounded-2xl border-2 px-4 py-4 text-left text-base font-semibold leading-relaxed cursor-pointer ${
                    done
                      ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                      : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:border-[#28584C]'
                  }`}
                >
                  {org.roleLabel}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] p-5">
            <p className="text-lg font-extrabold text-[#28584C]">Chọn mốc năm:</p>
            {H03_M04_TIMELINE_MILESTONES.map((t) => {
              const done = Boolean(matchedYears[t.id]);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={done}
                  onClick={() => setPickedYear(t.id)}
                  className={`w-full rounded-2xl border-2 px-5 py-4 text-left text-xl font-extrabold cursor-pointer ${
                    done
                      ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                      : pickedYear === t.id
                        ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                        : 'border-[#EBD9B5] bg-white text-[#243A36]'
                  }`}
                >
                  {done ? '✓ ' : 'Năm '}
                  {t.year}
                </button>
              );
            })}
          </div>
          <div className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-white p-5">
            <p className="text-lg font-extrabold text-[#28584C]">Ghép sự kiện tương ứng:</p>
            {shuffledEvents.map((t) => {
              const done = Boolean(matchedYears[t.id]);
              return (
                <button
                  key={t.correctEventId}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    if (!pickedYear) return;
                    if (pickedYear === t.id) {
                      setMatchedYears((p) => ({ ...p, [t.id]: true }));
                      setPickedYear(null);
                      setFeedback(`Chuẩn xác! Mốc năm ${t.year} đã khớp trên dòng thời gian.`);
                      playHeritageFeedbackTone('CORRECT', audioEnabled);
                    } else {
                      setFeedback('Sự kiện này thuộc mốc năm khác, em hãy đối chiếu lại nhé!');
                      playHeritageFeedbackTone('HINT', audioEnabled);
                    }
                  }}
                  className={`w-full rounded-2xl border-2 px-4 py-4 text-left text-base font-semibold leading-relaxed cursor-pointer ${
                    done
                      ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                      : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:border-[#28584C]'
                  }`}
                >
                  {t.eventLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4 text-base font-semibold text-[#243A36]">
          {feedback}
        </div>
      )}

      <div className="flex justify-end gap-3">
        {step === 'ORGANS' && organsDone && (
          <button
            type="button"
            onClick={() => setStep('TIMELINE')}
            className="v5-game-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#F8CC65] px-6 py-3 font-extrabold text-[#243A36] cursor-pointer"
          >
            <span>Tiếp tục Dòng thời gian</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          disabled={!(organsDone && yearsDone)}
          onClick={() => {
            playHeritageFeedbackTone('COMPLETE', audioEnabled);
            onComplete({
              missionId: 'H03_M04',
              score: 100,
              maxScore: 100,
              attemptId: attempt.attemptId,
              summary: 'Đã sắp xếp đúng 4 cơ quan bộ máy triều Nguyễn và 3 mốc lịch sử 1802–1805–1832.',
            });
          }}
          className={`v5-game-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-6 py-3 font-extrabold ${
            organsDone && yearsDone
              ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer'
              : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Hoàn thành Bộ máy triều đình</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M05 — NGƯỜI NHẠC CÔNG CUNG ĐÌNH (2D Stage + 3D Drum Viewer + Shuffled Quiz)
 * ========================================================================== */
function M05CourtMusicStageGame({
  userId,
  audioEnabled,
  onInspectArtifact,
  onComplete,
}: {
  userId: string;
  audioEnabled: boolean;
  onInspectArtifact: (a: HeritageArtifactSpec) => void;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M05'));
  const shuffledInstruments = useMemo(
    () => shuffleItemsDeterministic(H03_M05_INSTRUMENTS, `${attempt.attemptId}::ins`),
    [attempt.attemptId],
  );
  const [placed, setPlaced] = useState<Record<string, NhaNhacEnsemble>>({});
  const [selectedInsId, setSelectedInsId] = useState<string | null>(shuffledInstruments[0]?.id ?? null);
  const [quizAns, setQuizAns] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const drum3D = getArtifactById('ART_TRONG_DAI_NHAC');

  const shuffledQuiz = useMemo(
    () =>
      H03_M05_DISTINCTION_QUESTIONS.map((q) => {
        const opts: readonly { id: string; label: string; isCorrect: boolean }[] = q.options;
        return {
          ...q,
          opts,
          shuffled: shuffleQuestionOptions(q.id, opts, attempt.attemptId),
        };
      }),
    [attempt.attemptId],
  );

  const allInsSorted = H03_M05_INSTRUMENTS.every((ins) => placed[ins.id] === ins.ensemble);
  const allQuizCorrect = H03_M05_DISTINCTION_QUESTIONS.every((q) => {
    const opts: readonly { id: string; label: string; isCorrect: boolean }[] = q.options;
    return quizAns[q.id] ? evaluateOptionById(opts, quizAns[q.id]).isCorrect : false;
  });

  const handleAssignEnsemble = (ens: NhaNhacEnsemble) => {
    if (!selectedInsId) return;
    const ins = H03_M05_INSTRUMENTS.find((i) => i.id === selectedInsId);
    if (!ins) return;
    if (ins.ensemble === ens) {
      const nextPlaced = { ...placed, [ins.id]: ens };
      setPlaced(nextPlaced);
      const nextUnplaced = shuffledInstruments.find((i) => !nextPlaced[i.id]);
      setSelectedInsId(nextUnplaced?.id ?? null);
      setFeedback(`Chính xác! ${ins.name} thuộc dàn ${ens === 'DAI_NHAC' ? 'Đại nhạc' : 'Tiểu nhạc'}.`);
      playHeritageFeedbackTone('SNAP', audioEnabled);
    } else {
      setFeedback(`Gợi ý cho ${ins.name}: ${ins.brief}. Hãy thử xếp lại sang dàn nhạc bên cạnh nhé!`);
      playHeritageFeedbackTone('HINT', audioEnabled);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4">
        <div className="flex items-center gap-3">
          <Music2 className="h-6 w-6 text-[#9C2824]" />
          <p className="text-lg font-bold text-[#243A36]">
            Chọn từng nhạc cụ rồi xếp vào sân khấu Đại nhạc hoặc Tiểu nhạc ({Object.keys(placed).length}/8)
          </p>
        </div>
        {drum3D && (
          <button
            type="button"
            onClick={() => onInspectArtifact(drum3D)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F8CC65] px-4 py-2 text-base font-extrabold text-[#243A36] cursor-pointer"
          >
            <Box className="h-5 w-5" />
            <span>Quan sát Trống Đại 3D</span>
          </button>
        )}
      </div>

      {/* Instrument Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {shuffledInstruments.map((ins) => {
          const done = Boolean(placed[ins.id]);
          return (
            <button
              key={ins.id}
              type="button"
              disabled={done}
              onClick={() => setSelectedInsId(ins.id)}
              className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                done
                  ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                  : selectedInsId === ins.id
                    ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                    : 'border-[#EBD9B5] bg-white text-[#243A36] hover:border-[#F8CC65]'
              }`}
            >
              <p className="text-lg font-extrabold">{done ? '✓ ' : ''}{ins.name}</p>
              <p className={`mt-1 text-sm ${selectedInsId === ins.id ? 'text-[#FFF8E8]/90' : 'text-[#58726B]'}`}>
                {ins.brief}
              </p>
            </button>
          );
        })}
      </div>

      {/* Two Stage Bins */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleAssignEnsemble('DAI_NHAC')}
          className="rounded-3xl border-3 border-dashed border-[#9C2824] bg-[#FDECEC]/65 p-5 text-left hover:bg-[#FDECEC] cursor-pointer"
        >
          <p className="text-xl font-extrabold text-[#9C2824]">Sân khấu ĐẠI NHẠC</p>
          <p className="mt-1 text-base text-[#3E5953]">Âm lượng lớn, hùng tráng, chủ lực bộ gõ & kèn bầu</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {H03_M05_INSTRUMENTS.filter((i) => placed[i.id] === 'DAI_NHAC').map((i) => (
              <span key={i.id} className="rounded-xl bg-[#9C2824] px-3 py-1 text-sm font-bold text-white">
                {i.name}
              </span>
            ))}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleAssignEnsemble('TIEU_NHAC')}
          className="rounded-3xl border-3 border-dashed border-[#28584C] bg-[#E5F3EC]/70 p-5 text-left hover:bg-[#E5F3EC] cursor-pointer"
        >
          <p className="text-xl font-extrabold text-[#28584C]">Sân khấu TIỂU NHẠC</p>
          <p className="mt-1 text-base text-[#3E5953]">Âm lượng thanh nhã, chủ lực đàn dây & sáo trúc</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {H03_M05_INSTRUMENTS.filter((i) => placed[i.id] === 'TIEU_NHAC').map((i) => (
              <span key={i.id} className="rounded-xl bg-[#28584C] px-3 py-1 text-sm font-bold text-white">
                {i.name}
              </span>
            ))}
          </div>
        </button>
      </div>

      {/* Shuffled Quick Check Questions */}
      <div className="grid gap-4 md:grid-cols-2">
        {shuffledQuiz.map((q) => (
          <div key={q.id} className="rounded-2xl border-2 border-[#EBD9B5] bg-white p-4">
            <p className="text-lg font-bold text-[#243A36]">{q.prompt}</p>
            <div className="mt-3 space-y-2">
              {q.shuffled.options.map((opt) => {
                const picked = quizAns[q.id] === opt.id;
                const ok = picked && evaluateOptionById(q.opts, opt.id).isCorrect;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setQuizAns((p) => ({ ...p, [q.id]: opt.id }));
                      playHeritageFeedbackTone(
                        evaluateOptionById(q.opts, opt.id).isCorrect ? 'CORRECT' : 'HINT',
                        audioEnabled,
                      );
                    }}
                    className={`w-full rounded-xl border-2 px-4 py-3 text-left text-base font-semibold cursor-pointer ${
                      ok
                        ? 'border-[#2F7D57] bg-[#E7F6EE] text-[#2F7D57]'
                        : picked
                          ? 'border-[#C5392F] bg-[#FDECEC] text-[#C5392F]'
                          : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <div className="rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4 text-base font-semibold text-[#243A36]">
          {feedback}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!(allInsSorted && allQuizCorrect)}
          onClick={() => {
            playHeritageFeedbackTone('COMPLETE', audioEnabled);
            onComplete({
              missionId: 'H03_M05',
              score: 100,
              maxScore: 100,
              attemptId: attempt.attemptId,
              summary: 'Đã phân loại chính xác 8 nhạc cụ Đại nhạc – Tiểu nhạc và hiểu bối cảnh Nhã nhạc cung đình Huế.',
            });
          }}
          className={`v5-game-btn inline-flex min-h-[54px] items-center gap-2 rounded-2xl px-6 py-3 font-extrabold ${
            allInsSorted && allQuizCorrect
              ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer'
              : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Hoàn thành Người nhạc công cung đình</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * H03_M06 — BẢO VỆ DI SẢN (Turn-by-Turn Story Branching + Shuffled Choices + Pledge)
 * ========================================================================== */
function M06HeritageGuardianGame({
  userId,
  gradeBand,
  audioEnabled,
  onComplete,
}: {
  userId: string;
  gradeBand: Hue03GradeBand;
  audioEnabled: boolean;
  onComplete: (p: Hue03MissionResultPayload) => void;
}) {
  const [attempt] = useState(() => loadOrCreateMissionAttempt(userId, 'H03_M06'));
  const [idx, setIdx] = useState(0);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});
  const [pickedOption, setPickedOption] = useState<{ ok: boolean; consequence: string } | null>(null);
  const [pledge, setPledge] = useState('');

  const scenario = H03_M06_CONSERVATION_SCENARIOS[idx];
  const shuffledOptions = useMemo(
    () =>
      shuffleQuestionOptions(
        scenario.id,
        scenario.options.map((o) => ({
          id: o.id,
          label: o.label,
          isCorrect: o.isGood,
          feedback: o.consequence,
        })),
        attempt.attemptId,
      ),
    [scenario, attempt.attemptId],
  );

  const needsPledge = gradeBand === 'GRADE_7' || gradeBand === 'GRADE_8';
  const allScenariosSolved = H03_M06_CONSERVATION_SCENARIOS.every((s) => solvedMap[s.id]);
  const pledgeValid = !needsPledge || pledge.trim().length >= 12;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-extrabold text-[#28584C]">
          Tình huống ứng xử {idx + 1}/{H03_M06_CONSERVATION_SCENARIOS.length} · {scenario.npcTitle}
        </span>
        <div className="flex gap-1.5">
          {H03_M06_CONSERVATION_SCENARIOS.map((s, sIdx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIdx(sIdx);
                setPickedOption(null);
              }}
              className={`h-9 w-9 rounded-xl text-sm font-extrabold cursor-pointer ${
                sIdx === idx
                  ? 'bg-[#28584C] text-[#FFF8E8]'
                  : solvedMap[s.id]
                    ? 'bg-[#2F7D57] text-white'
                    : 'border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36]'
              }`}
            >
              {sIdx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border-2 border-[#EBD9B5] bg-[#FFF8E8] p-6">
        <p className="v5-question-text font-bold text-[#243A36]">“{scenario.situation}”</p>
        <div className="mt-5 space-y-3">
          {shuffledOptions.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-option-id={opt.id}
              onClick={() => {
                const ok = Boolean(opt.isCorrect);
                setPickedOption({ ok, consequence: opt.feedback ?? '' });
                if (ok) {
                  setSolvedMap((p) => ({ ...p, [scenario.id]: true }));
                  playHeritageFeedbackTone('CORRECT', audioEnabled);
                } else {
                  playHeritageFeedbackTone('HINT', audioEnabled);
                }
              }}
              className="v5-answer-option flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#EBD9B5] bg-white px-5 py-4 text-left font-bold text-[#243A36] hover:border-[#28584C] hover:bg-[#FFFCF5] cursor-pointer"
            >
              <span>{opt.label}</span>
              <Sparkles className="h-5 w-5 shrink-0 text-[#28584C]" />
            </button>
          ))}
        </div>

        {pickedOption && (
          <div
            className={`animate-feedback-pop mt-4 rounded-2xl border-2 p-4 text-lg font-semibold ${
              pickedOption.ok
                ? 'border-[#79B98A] bg-[#E7F6EE] text-[#1D5B3E]'
                : 'border-[#F09B78] bg-[#FFF4DC] text-[#7D4B10]'
            }`}
          >
            {pickedOption.consequence}
          </div>
        )}
      </div>

      {idx < H03_M06_CONSERVATION_SCENARIOS.length - 1 && solvedMap[scenario.id] && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setIdx((i) => i + 1);
              setPickedOption(null);
            }}
            className="v5-game-btn inline-flex min-h-[50px] items-center gap-2 rounded-2xl bg-[#F8CC65] px-6 py-3 font-extrabold text-[#243A36] cursor-pointer"
          >
            <span>Tình huống tiếp theo</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {allScenariosSolved && needsPledge && (
        <div className="rounded-3xl border-2 border-[#79B98A] bg-[#E7F6EE] p-5">
          <label htmlFor="hue03-pledge" className="block text-lg font-extrabold text-[#243A36]">
            Lời cam kết bảo vệ di sản Cố đô Huế của em ({gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}):
          </label>
          <textarea
            id="hue03-pledge"
            rows={2}
            value={pledge}
            onChange={(e) => setPledge(e.target.value)}
            placeholder="Ví dụ: Em cam kết không vẽ bậy lên di tích, giữ gìn vệ sinh và giới thiệu đúng lịch sử Huế..."
            className="mt-3 w-full rounded-2xl border-2 border-[#79B98A] bg-white p-4 text-lg text-[#243A36] focus:border-[#28584C] focus:outline-none"
          />
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!(allScenariosSolved && pledgeValid)}
          onClick={() => {
            playHeritageFeedbackTone('COMPLETE', audioEnabled);
            onComplete({
              missionId: 'H03_M06',
              score: 100,
              maxScore: 100,
              attemptId: attempt.attemptId,
              pledgeText: pledge.trim() || undefined,
              summary: 'Đã xử lý đúng 4 tình huống bảo vệ di sản và thể hiện trách nhiệm giữ gìn Cố đô.',
            });
          }}
          className={`v5-game-btn inline-flex min-h-[54px] items-center gap-2 rounded-2xl px-6 py-3 font-extrabold ${
            allScenariosSolved && pledgeValid
              ? 'bg-[#28584C] text-[#FFF8E8] cursor-pointer'
              : 'bg-[#EDE3CE] text-[#7D7565] cursor-not-allowed'
          }`}
        >
          <ShieldCheck className="h-5 w-5" />
          <span>Hoàn thành Bảo vệ di sản</span>
        </button>
      </div>
    </div>
  );
}
