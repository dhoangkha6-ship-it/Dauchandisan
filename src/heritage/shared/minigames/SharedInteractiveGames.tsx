import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Droplets,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { CurriculumGradeLevel } from '../../curriculum/curriculumTypes';
import {
  loadOrCreateMissionAttempt,
  resetMissionAttempt,
  saveMissionAttemptSelections,
  shuffleItemsDeterministic,
  shuffleQuestionOptions,
} from '../../core/quiz/randomizedAnswerEngine';
import { playHeritageFeedbackTone } from '../../core/feedback/gameFeedback';
import type {
  ChartSeriesSpec,
  MissionCompletionResult,
  SharedMissionSpec,
} from './sharedGameTypes';
import { getItemVisualGlyph } from '../visuals/heritageVisualRegistry';
import {
  HeritageMotifIcon,
  MissionVisualHeaderBanner,
} from '../visuals/HeritageVisualCueCard';

interface SharedGameProps {
  mission: SharedMissionSpec;
  studentGrade: CurriculumGradeLevel;
  onComplete: (result: MissionCompletionResult) => void;
}

/* ============================================================================
 * 1. HOTSPOT EXPLORER + MATCHING GAME (V5.0 Shuffled + Large Classroom Type)
 * ========================================================================== */
export function HotspotMatchingGame({ mission, studentGrade, onComplete }: SharedGameProps) {
  const variantKeys = mission.gradeVariants
    ? (Object.keys(mission.gradeVariants) as CurriculumGradeLevel[])
    : [];
  const defaultVariant =
    variantKeys.includes(studentGrade) ? studentGrade : variantKeys[0] ?? studentGrade;
  const [activeGrade, setActiveGrade] = useState<CurriculumGradeLevel>(defaultVariant);

  const variant = mission.gradeVariants?.[activeGrade];
  const hotspots = variant?.hotspots ?? mission.hotspots ?? [];
  const pairs = variant?.matchPairs ?? mission.matchPairs ?? [];
  const followUps = variant?.followUpQuestions ?? mission.followUpQuestions ?? [];

  const attemptScope = `${mission.missionId}_${activeGrade}`;
  const [attempt, setAttempt] = useState(() => loadOrCreateMissionAttempt('student', attemptScope));
  const [explored, setExplored] = useState<Record<string, boolean>>({});
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, boolean>>({});
  const [followUpAns, setFollowUpAns] = useState<Record<string, string>>(
    () => attempt.selectedByQuestion,
  );
  const [hintText, setHintText] = useState<string | null>(null);
  const [incorrectCount, setIncorrectCount] = useState(0);

  useEffect(() => {
    const loaded = loadOrCreateMissionAttempt('student', attemptScope);
    setAttempt(loaded);
    setFollowUpAns(loaded.selectedByQuestion);
  }, [attemptScope]);

  const shuffledRight = useMemo(
    () => shuffleItemsDeterministic(pairs, `${attempt.attemptId}::${attemptScope}_pairs`),
    [pairs, attempt.attemptId, attemptScope],
  );

  const shuffledFollowUps = useMemo(
    () =>
      followUps.map((q) => ({
        ...q,
        shuffledOptions: shuffleQuestionOptions(q.id, q.options, attempt.attemptId).options,
      })),
    [followUps, attempt.attemptId],
  );

  const allHotspotsExplored = hotspots.every((h) => explored[h.id]);
  const allPairsMatched = pairs.every((p) => matched[p.id]);
  const allFollowUpsCorrect = followUps.every((q) => {
    const picked = followUpAns[q.id];
    return q.options.some((o) => o.id === picked && o.isCorrect);
  });

  const canFinish =
    (hotspots.length === 0 || allHotspotsExplored) &&
    (pairs.length === 0 || allPairsMatched) &&
    (followUps.length === 0 || allFollowUpsCorrect);

  const handleRightClick = (pairId: string) => {
    if (!selectedLeft || matched[pairId]) return;
    if (selectedLeft === pairId) {
      setMatched((prev) => ({ ...prev, [pairId]: true }));
      setSelectedLeft(null);
      setHintText('✓ Ghép chính xác!');
      playHeritageFeedbackTone('CORRECT', false);
    } else {
      const expected = pairs.find((p) => p.id === selectedLeft);
      setIncorrectCount((c) => c + 1);
      setHintText(`Gợi ý: ${expected?.hint ?? 'Hãy đối chiếu lại thông tin vừa khám phá nhé!'}`);
    }
  };

  const handleRetryShuffle = () => {
    const fresh = resetMissionAttempt('student', attemptScope);
    setAttempt(fresh);
    setExplored({});
    setMatched({});
    setSelectedLeft(null);
    setFollowUpAns({});
    setHintText('Đã trộn mới thứ tự đáp án để em luyện tập lại!');
  };

  const totalSteps = hotspots.length + pairs.length + followUps.length;
  const doneSteps =
    Object.values(explored).filter(Boolean).length +
    Object.values(matched).filter(Boolean).length +
    followUps.filter((q) => q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect)).length;

  return (
    <div className="space-y-5 text-base text-[#243A36]">
      <MissionVisualHeaderBanner
        missionId={mission.missionId}
        stationId={mission.stationId}
        progressCurrent={doneSteps}
        progressTotal={totalSteps}
      />

      {variantKeys.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#6E470F]">Tuyến khối lớp:</span>
            {variantKeys.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setActiveGrade(g);
                  setExplored({});
                  setMatched({});
                  setSelectedLeft(null);
                  setHintText(null);
                }}
                className={`rounded-xl px-3.5 py-1.5 text-sm font-extrabold cursor-pointer transition ${
                  activeGrade === g
                    ? 'bg-[#28584C] text-[#FFF8E8] shadow-xs'
                    : 'border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#FFFDF7]'
                }`}
              >
                {mission.gradeVariants?.[g]?.gradeLabel ?? g}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleRetryShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C39A] bg-white px-3 py-1.5 text-sm font-bold text-[#28584C] hover:bg-[#F5EBD6] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Trộn lại</span>
          </button>
        </div>
      )}

      {/* Stage 1: Visual Specimen Hotspots */}
      {hotspots.length > 0 && (
        <div className="space-y-3">
          <p className="v5-activity-title text-[#28584C]">
            Chặng 1: Chạm khám phá hiện vật & tư liệu ({Object.keys(explored).length}/{hotspots.length})
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {hotspots.map((h) => {
              const isOpen = Boolean(explored[h.id]);
              const motif = getItemVisualGlyph(h.label, `${h.tag} ${h.detail}`);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setExplored((p) => ({ ...p, [h.id]: true }))}
                  className={`rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                    isOpen
                      ? 'border-[#559B72] bg-[#EFFAF3] shadow-xs'
                      : 'border-[#EBD9B5] bg-[#FFFCF5] hover:border-[#F5BF53] hover:bg-[#FFF8E8]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-xl border border-[#EBD9B5] bg-white p-1.5">
                      <HeritageMotifIcon motif={motif} className="h-11 w-11" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-base font-extrabold text-[#243A36]">{h.label}</span>
                        {isOpen ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#559B72]" />
                        ) : (
                          <span className="rounded-lg bg-[#FFF2CC] px-2 py-0.5 text-xs font-extrabold text-[#7A5110]">
                            Khám phá
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-bold text-[#A85A18]">{h.tag}</p>
                    </div>
                  </div>
                  {isOpen && (
                    <p className="mt-3 rounded-xl bg-white/90 p-3 text-base leading-relaxed text-[#2F4C44]">
                      {h.detail}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stage 2: Matching (Shuffled Right Column) */}
      {pairs.length > 0 && (
        <div className="space-y-3">
          <p className="v5-activity-title text-[#28584C]">
            Chặng {hotspots.length > 0 ? '2' : '1'}: Ghép cặp kiến thức chính xác (
            {Object.keys(matched).length}/{pairs.length})
          </p>
          <div className="grid gap-3.5 md:grid-cols-2">
            <div className="space-y-2.5">
              {pairs.map((p) => {
                const done = Boolean(matched[p.id]);
                const active = selectedLeft === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={done}
                    onClick={() => setSelectedLeft(p.id)}
                    className={`w-full rounded-2xl border-2 px-4 py-3 text-left text-base font-bold transition cursor-pointer ${
                      done
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                        : active
                          ? 'border-[#9C2824] bg-[#FFF3E8] ring-2 ring-[#F8CC65]'
                          : 'border-[#D6C6A4] bg-white hover:bg-[#FAF5E8]'
                    }`}
                  >
                    {done ? '✓ ' : ''}
                    {p.left}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2.5">
              {shuffledRight.map((p) => {
                const done = Boolean(matched[p.id]);
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={done || !selectedLeft}
                    onClick={() => handleRightClick(p.id)}
                    className={`w-full rounded-2xl border-2 px-4 py-3 text-left text-base transition cursor-pointer ${
                      done
                        ? 'border-emerald-400 bg-emerald-50 font-bold text-emerald-900'
                        : selectedLeft
                          ? 'border-[#28584C]/55 bg-[#F4FBF8] font-semibold hover:bg-[#E5F4EF]'
                          : 'border-[#E2D7BE] bg-[#FAF7F0] text-[#5C6E67]'
                    }`}
                  >
                    {done ? '✓ ' : ''}
                    {p.right}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stage 3: Shuffled Follow-Up Questions (Graded Strictly by optionId) */}
      {shuffledFollowUps.length > 0 && (
        <div className="space-y-3.5 border-t border-[#E7DCC3] pt-4">
          {shuffledFollowUps.map((q) => {
            const picked = followUpAns[q.id];
            const pickedObj = q.options.find((o) => o.id === picked);
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-[#FFFCF5] p-4"
              >
                <p className="v5-question-text text-[#243A36]">{q.prompt}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {q.shuffledOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-option-id={opt.id}
                      onClick={() => {
                        const next = { ...followUpAns, [q.id]: opt.id };
                        setFollowUpAns(next);
                        saveMissionAttemptSelections('student', attemptScope, {
                          ...attempt,
                          selectedByQuestion: next,
                        });
                        if (!opt.isCorrect) setIncorrectCount((c) => c + 1);
                      }}
                      className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                        picked === opt.id
                          ? opt.isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-[#D7C7A5] bg-white hover:border-[#28584C] hover:bg-[#FAF5E8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {pickedObj && (
                  <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                    {pickedObj.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hintText && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF8E6] px-4 py-3 text-base font-bold text-[#6E460D]">
          {hintText}
        </p>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={!canFinish}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() => {
            resetMissionAttempt('student', attemptScope);
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: hotspots.length + pairs.length + followUps.length,
              incorrectActions: incorrectCount,
              reviewStatus: 'AUTO_PASSED',
              summaryText: `Hoàn thành ${mission.title} (${mission.sourceRef}, tr.${mission.printedPage}).`,
              artifactType: mission.missionId === 'H06_M02' ? 'VOCABULARY_NOTE' : undefined,
              artifactPayload:
                mission.missionId === 'H06_M02'
                  ? { pairsCount: pairs.length, dialectPairs: pairs.map((p) => `${p.left} = ${p.right}`) }
                  : undefined,
            });
          }}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] disabled:opacity-45 hover:bg-[#1E473D] cursor-pointer"
        >
          Xác nhận hoàn thành nhiệm vụ
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. CATEGORY SORTING / CLASSIFICATION GAME (V5.0 Shuffled + Large Type)
 * ========================================================================== */
export function CategorySortingGame({ mission, onComplete }: SharedGameProps) {
  const groups = mission.sortGroups ?? [];
  const items = mission.sortItems ?? [];
  const followUps = mission.followUpQuestions ?? [];

  const attemptScope = `${mission.missionId}_sort`;
  const [attempt, setAttempt] = useState(() => loadOrCreateMissionAttempt('student', attemptScope));
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [followUpAns, setFollowUpAns] = useState<Record<string, string>>(
    () => attempt.selectedByQuestion,
  );
  const [hint, setHint] = useState<string | null>(null);
  const [incorrectCount, setIncorrectCount] = useState(0);

  const shuffledItems = useMemo(
    () => shuffleItemsDeterministic(items, `${attempt.attemptId}::${attemptScope}_cards`),
    [items, attempt.attemptId, attemptScope],
  );

  const shuffledFollowUps = useMemo(
    () =>
      followUps.map((q) => ({
        ...q,
        shuffledOptions: shuffleQuestionOptions(q.id, q.options, attempt.attemptId).options,
      })),
    [followUps, attempt.attemptId],
  );

  const realItems = items.filter((i) => i.correctGroupId !== '__DISTRACTOR__');
  const allRealPlaced = realItems.every((i) => placed[i.id] === i.correctGroupId);
  const allFollowUpsOk = followUps.every((q) =>
    q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect),
  );

  const handleAssign = (groupId: string) => {
    if (!selectedItemId) return;
    const card = items.find((i) => i.id === selectedItemId);
    if (!card) return;
    if (card.correctGroupId === groupId) {
      setPlaced((p) => ({ ...p, [card.id]: groupId }));
      setSelectedItemId(null);
      setHint(`✓ Chính xác: "${card.label}" đã được xếp đúng nhóm!`);
    } else {
      setIncorrectCount((c) => c + 1);
      setHint(`Gợi ý: ${card.hint}`);
    }
  };

  const totalSortSteps = realItems.length + followUps.length;
  const doneSortSteps =
    realItems.filter((i) => placed[i.id] === i.correctGroupId).length +
    followUps.filter((q) => q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect)).length;

  return (
    <div className="space-y-5 text-base text-[#243A36]">
      <MissionVisualHeaderBanner
        missionId={mission.missionId}
        stationId={mission.stationId}
        progressCurrent={doneSortSteps}
        progressTotal={totalSortSteps}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-bold text-[#2E4D44]">
          Chạm chọn một thẻ trực quan rồi chạm vào nhóm phân loại tương ứng ({Object.keys(placed).length}/
          {realItems.length} thẻ chính).
        </p>
        <button
          type="button"
          onClick={() => {
            const fresh = resetMissionAttempt('student', attemptScope);
            setAttempt(fresh);
            setPlaced({});
            setFollowUpAns({});
            setSelectedItemId(null);
            setHint(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C39A] bg-white px-3 py-1.5 text-sm font-bold text-[#28584C] hover:bg-[#F5EBD6] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Trộn lại thẻ</span>
        </button>
      </div>

      {/* Unplaced Shuffled Visual Specimen Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shuffledItems
          .filter((i) => !placed[i.id])
          .map((item) => {
            const active = selectedItemId === item.id;
            const motif = getItemVisualGlyph(item.label, item.description);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedItemId(item.id);
                  if (item.correctGroupId === '__DISTRACTOR__') {
                    setHint(`Lưu ý: "${item.label}" — ${item.hint}`);
                  }
                }}
                className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#E98B59] bg-[#FFF4E6] ring-2 ring-[#F8CC65] shadow-sm'
                    : 'border-[#EBD9B5] bg-[#FFFCF5] hover:border-[#559B72] hover:bg-[#FFF8E8]'
                }`}
              >
                <div className="shrink-0 rounded-xl border border-[#EBD9B5] bg-white p-1">
                  <HeritageMotifIcon motif={motif} className="h-10 w-10" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-extrabold text-[#243A36]">{item.label}</p>
                  <p className="text-sm leading-snug text-[#4E6961]">{item.description}</p>
                </div>
              </button>
            );
          })}
      </div>

      {/* Target Bins */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const placedHere = items.filter((i) => placed[i.id] === g.id);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => handleAssign(g.id)}
              className="rounded-2xl border-2 border-dashed border-[#C9B48A] bg-[#FFFCF5] p-4 text-left transition hover:border-[#28584C] hover:bg-[#F2F9F6] cursor-pointer"
            >
              <p className="font-display text-lg font-black" style={{ color: g.accentColor }}>
                {g.title}
              </p>
              {g.subtitle && <p className="mt-0.5 text-sm text-[#5B7169]">{g.subtitle}</p>}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {placedHere.length === 0 ? (
                  <span className="text-sm italic text-[#7A8B85]">Chạm để xếp thẻ vào đây</span>
                ) : (
                  placedHere.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-lg bg-emerald-100 px-2.5 py-1 text-sm font-extrabold text-emerald-900"
                    >
                      ✓ {c.label}
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      {shuffledFollowUps.length > 0 && (
        <div className="space-y-3 border-t border-[#E7DCC3] pt-4">
          {shuffledFollowUps.map((q) => {
            const picked = followUpAns[q.id];
            const pickedObj = q.options.find((o) => o.id === picked);
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-[#FFFCF5] p-4"
              >
                <p className="v5-question-text text-[#243A36]">{q.prompt}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {q.shuffledOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-option-id={opt.id}
                      onClick={() => {
                        const next = { ...followUpAns, [q.id]: opt.id };
                        setFollowUpAns(next);
                        saveMissionAttemptSelections('student', attemptScope, {
                          ...attempt,
                          selectedByQuestion: next,
                        });
                        if (!opt.isCorrect) setIncorrectCount((c) => c + 1);
                      }}
                      className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                        picked === opt.id
                          ? opt.isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-[#D7C7A5] bg-white hover:border-[#28584C] hover:bg-[#FAF5E8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {pickedObj && (
                  <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                    {pickedObj.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hint && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF8E6] px-4 py-3 text-base font-bold text-[#6E460D]">
          {hint}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!allRealPlaced || !allFollowUpsOk}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() => {
            resetMissionAttempt('student', attemptScope);
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: realItems.length + followUps.length,
              incorrectActions: incorrectCount,
              reviewStatus: 'AUTO_PASSED',
              summaryText: `Phân loại hoàn chỉnh ${mission.title} (${mission.sourceRef}, tr.${mission.printedPage}).`,
            });
          }}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] disabled:opacity-45 hover:bg-[#1E473D] cursor-pointer"
        >
          Hoàn thành phân loại
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. SEQUENCE / TERRAIN SLOPE / WATER JOURNEY GAME (V5.0 Shuffled + Large Type)
 * ========================================================================== */
export function SequenceTimelineGame({ mission, onComplete }: SharedGameProps) {
  const steps = mission.sequenceSteps ?? [];
  const followUps = mission.followUpQuestions ?? [];
  const attemptScope = `${mission.missionId}_seq`;
  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', attemptScope));

  const [order, setOrder] = useState(() => {
    const shuffled = shuffleItemsDeterministic(steps, `${attempt.attemptId}::${attemptScope}_steps`);
    const alreadySorted = shuffled.every((item, idx) => item.orderIndex === idx + 1);
    return alreadySorted && shuffled.length > 1 ? [...shuffled].reverse() : shuffled;
  });
  const [checkedOk, setCheckedOk] = useState(false);
  const [followUpAns, setFollowUpAns] = useState<Record<string, string>>(
    () => attempt.selectedByQuestion,
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [incorrectCount, setIncorrectCount] = useState(0);

  const shuffledFollowUps = useMemo(
    () =>
      followUps.map((q) => ({
        ...q,
        shuffledOptions: shuffleQuestionOptions(q.id, q.options, attempt.attemptId).options,
      })),
    [followUps, attempt.attemptId],
  );

  const move = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    const copy = [...order];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    setOrder(copy);
    setCheckedOk(false);
  };

  const verifyOrder = () => {
    const isCorrect = order.every((item, idx) => item.orderIndex === idx + 1);
    if (isCorrect) {
      setCheckedOk(true);
      setFeedback('✓ Tuyệt vời! Thứ tự hoàn toàn chính xác.');
    } else {
      setIncorrectCount((c) => c + 1);
      setFeedback('Chưa đúng thứ tự — em hãy quan sát lại chiều biến đổi hoặc trình tự thời gian nhé!');
    }
  };

  const allFollowUpsOk = followUps.every((q) =>
    q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect),
  );

  const seqTotal = 1 + followUps.length;
  const seqDone =
    (checkedOk ? 1 : 0) +
    followUps.filter((q) => q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect)).length;

  return (
    <div className="space-y-5 text-base text-[#243A36]">
      <MissionVisualHeaderBanner
        missionId={mission.missionId}
        stationId={mission.stationId}
        progressCurrent={seqDone}
        progressTotal={seqTotal}
      />

      {/* Organic 2D Terrain / Water Journey Visual Preview */}
      {(mission.sequenceVisualMode === 'TERRAIN_SLOPE' ||
        mission.sequenceVisualMode === 'WATER_JOURNEY') && (
        <div className="overflow-hidden rounded-2xl border-2 border-[#BFE3F2] bg-gradient-to-b from-[#DFF3FF] to-[#EEF9F1] p-4">
          <svg viewBox="0 0 560 132" className="h-36 w-full">
            <circle cx="510" cy="24" r="14" fill="#F8CC65" />
            <ellipse cx="140" cy="22" rx="28" ry="8" fill="#FFFFFF" opacity="0.9" />
            <ellipse cx="340" cy="26" rx="34" ry="9" fill="#FFFFFF" opacity="0.85" />
            <path
              d="M0,132 L0,30 Q80,14 140,56 Q220,86 310,94 Q420,104 560,106 L560,132 Z"
              fill={checkedOk ? '#79B98A' : '#85B39A'}
            />
            <path
              d="M360,100 Q440,108 560,105 L560,132 L350,132 Z"
              fill={checkedOk ? '#2A9D8F' : '#65B1C7'}
            />
            {checkedOk && (
              <path
                d="M70,38 Q180,78 330,96 T540,108"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="4.5"
                strokeDasharray="8 6"
              />
            )}
            <text x="16" y="18" fontSize="12" fontWeight="bold" fill="#243A36">
              Tây (Dãy Trường Sơn · Bạch Mã)
            </text>
            <text x="395" y="18" fontSize="12" fontWeight="bold" fill="#243A36">
              Đông (Tam Giang · Biển Đông)
            </text>
          </svg>
          {checkedOk && mission.sequenceVisualMode === 'WATER_JOURNEY' && (
            <p className="mt-2 flex items-center gap-2 text-base font-bold text-[#1B6E7D]">
              <Droplets className="h-5 w-5" />
              <span>Giọt nước mô phỏng đã chảy thông suốt từ vùng núi → sông → đồng bằng → đầm phá → biển!</span>
            </p>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        {order.map((step, idx) => (
          <div
            key={step.id}
            className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#D6C6A4] bg-white p-3.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-base font-black text-white"
                style={{ backgroundColor: step.color }}
              >
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold text-[#243A36]">
                  {step.label} <span className="font-semibold text-[#5B7169]">· {step.eraOrZone}</span>
                </p>
                <p className="text-sm leading-relaxed text-[#4C645C]">{step.description}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                aria-label="Di chuyển lên"
                disabled={idx === 0}
                onClick={() => move(idx, -1)}
                className="rounded-xl border border-[#CDB891] bg-[#FAF5E8] p-2 disabled:opacity-35 hover:bg-[#EFE2C5] cursor-pointer"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Di chuyển xuống"
                disabled={idx === order.length - 1}
                onClick={() => move(idx, 1)}
                className="rounded-xl border border-[#CDB891] bg-[#FAF5E8] p-2 disabled:opacity-35 hover:bg-[#EFE2C5] cursor-pointer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={verifyOrder}
          className="v5-game-btn rounded-2xl border-2 border-[#28584C] bg-[#EEF7F4] px-5 py-2.5 text-[#28584C] hover:bg-[#DFF1EB] cursor-pointer"
        >
          Kiểm tra trình tự
        </button>
        {feedback && <span className="text-base font-bold text-[#6E460D]">{feedback}</span>}
      </div>

      {checkedOk && shuffledFollowUps.length > 0 && (
        <div className="space-y-3 border-t border-[#E7DCC3] pt-4">
          {shuffledFollowUps.map((q) => {
            const picked = followUpAns[q.id];
            const pickedObj = q.options.find((o) => o.id === picked);
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-[#FFFCF5] p-4"
              >
                <p className="v5-question-text text-[#243A36]">{q.prompt}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {q.shuffledOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-option-id={opt.id}
                      onClick={() => {
                        const next = { ...followUpAns, [q.id]: opt.id };
                        setFollowUpAns(next);
                        saveMissionAttemptSelections('student', attemptScope, {
                          ...attempt,
                          selectedByQuestion: next,
                        });
                        if (!opt.isCorrect) setIncorrectCount((c) => c + 1);
                      }}
                      className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                        picked === opt.id
                          ? opt.isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-[#D7C7A5] bg-white hover:border-[#28584C] hover:bg-[#FAF5E8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {pickedObj && (
                  <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                    {pickedObj.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!checkedOk || !allFollowUpsOk}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() => {
            resetMissionAttempt('student', attemptScope);
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: steps.length + followUps.length,
              incorrectActions: incorrectCount,
              reviewStatus: 'AUTO_PASSED',
              summaryText: `Hoàn thiện trình tự ${mission.title} (${mission.sourceRef}, tr.${mission.printedPage}).`,
            });
          }}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] disabled:opacity-45 hover:bg-[#1E473D] cursor-pointer"
        >
          Xác nhận hoàn thành
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. SVG CHART & DATA ANALYSIS LABORATORY (H07_M04, H08_M02, H08_M03)
 * ========================================================================== */
function InteractiveSvgChart({ spec }: { spec: ChartSeriesSpec }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxBar = Math.max(...spec.barValues, ...(spec.thirdValues ?? []), 10);
  const maxLine = spec.lineOrSecondValues ? Math.max(...spec.lineOrSecondValues, 35) : 100;
  const w = 560;
  const h = 195;
  const padL = 42;
  const padR = 40;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const stepX = plotW / Math.max(spec.labels.length, 1);

  return (
    <div className="space-y-2 rounded-2xl border-2 border-[#D6C7A7] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-lg font-black text-[#243A36]">{spec.title}</p>
          <p className="text-sm text-[#556D65]">
            {spec.subtitle} · {spec.sourceYearNote}
          </p>
        </div>
        {hoverIdx !== null && (
          <span className="rounded-xl bg-[#28584C] px-3 py-1 font-mono text-sm font-bold text-[#FFF8E8]">
            {spec.labels[hoverIdx]}: {spec.barValues[hoverIdx]} {spec.barUnit}
            {spec.lineOrSecondValues
              ? ` · ${spec.lineOrSecondValues[hoverIdx]} ${spec.lineOrSecondUnit ?? ''}`
              : ''}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#EBE3D1" strokeWidth="1" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="10" fill="#5E736B">
                {Math.round(maxBar * t)}
              </text>
            </g>
          );
        })}

        {spec.barValues.map((val, i) => {
          const barW = Math.max(10, stepX * (spec.kind === 'GROUPED_BAR' ? 0.32 : 0.55));
          const barH = (val / maxBar) * plotH;
          const x = padL + i * stepX + (stepX - barW) / 2 - (spec.kind === 'GROUPED_BAR' ? barW * 0.5 : 0);
          const y = padT + plotH - barH;
          return (
            <g
              key={spec.labels[i]}
              onMouseEnter={() => setHoverIdx(i)}
              onClick={() => setHoverIdx(i)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                fill={hoverIdx === i ? '#28584C' : '#38A3A5'}
              />
              {spec.kind === 'GROUPED_BAR' && spec.lineOrSecondValues && (
                <rect
                  x={x + barW + 3}
                  y={padT + plotH - (spec.lineOrSecondValues[i] / maxBar) * plotH}
                  width={barW}
                  height={(spec.lineOrSecondValues[i] / maxBar) * plotH}
                  rx="4"
                  fill={hoverIdx === i ? '#9C2824' : '#F8CC65'}
                />
              )}
              <text
                x={padL + i * stepX + stepX / 2}
                y={h - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                fill="#243A36"
              >
                {spec.labels[i]}
              </text>
            </g>
          );
        })}

        {spec.kind === 'DUAL_CLIMATE' && spec.lineOrSecondValues && (
          <>
            <polyline
              fill="none"
              stroke="#C2410C"
              strokeWidth="2.8"
              points={spec.lineOrSecondValues
                .map((v, i) => {
                  const x = padL + i * stepX + stepX / 2;
                  const y = padT + plotH - (v / maxLine) * plotH;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {spec.lineOrSecondValues.map((v, i) => {
              const x = padL + i * stepX + stepX / 2;
              const y = padT + plotH - (v / maxLine) * plotH;
              return <circle key={i} cx={x} cy={y} r="4" fill="#C2410C" />;
            })}
          </>
        )}
      </svg>

      <div className="flex flex-wrap gap-4 text-sm font-bold text-[#4A625A]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-[#38A3A5]" />
          {spec.barSeriesLabel} ({spec.barUnit})
        </span>
        {spec.lineOrSecondLabel && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-xs"
              style={{ backgroundColor: spec.kind === 'DUAL_CLIMATE' ? '#C2410C' : '#F8CC65' }}
            />
            {spec.lineOrSecondLabel} ({spec.lineOrSecondUnit})
          </span>
        )}
      </div>
    </div>
  );
}

export function ChartDataLabGame({ mission, onComplete }: SharedGameProps) {
  const followUps = mission.followUpQuestions ?? [];
  const scenarios = mission.scenarios ?? [];
  const attemptScope = `${mission.missionId}_chart`;
  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', attemptScope));
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => attempt.selectedByQuestion,
  );
  const [scenarioAns, setScenarioAns] = useState<Record<string, string>>({});
  const [openText, setOpenText] = useState('');
  const [incorrectCount, setIncorrectCount] = useState(0);

  const shuffledFollowUps = useMemo(
    () =>
      followUps.map((q) => ({
        ...q,
        shuffledOptions: shuffleQuestionOptions(q.id, q.options, attempt.attemptId).options,
      })),
    [followUps, attempt.attemptId],
  );

  const shuffledScenarios = useMemo(
    () =>
      scenarios.map((sc) => ({
        ...sc,
        shuffledOptions: shuffleQuestionOptions(sc.id, sc.options, attempt.attemptId).options,
      })),
    [scenarios, attempt.attemptId],
  );

  const allQuestionsOk = followUps.every((q) =>
    q.options.some((o) => o.id === answers[q.id] && o.isCorrect),
  );
  const allScenariosOk = scenarios.every((s) =>
    s.options.some((o) => o.id === scenarioAns[s.id] && o.isRecommended),
  );
  const openOk = !mission.openPrompt || openText.trim().length >= mission.openPrompt.minChars;

  const chartTotal = followUps.length + scenarios.length + (mission.openPrompt ? 1 : 0);
  const chartDone =
    followUps.filter((q) => q.options.some((o) => o.id === answers[q.id] && o.isCorrect)).length +
    scenarios.filter((s) => s.options.some((o) => o.id === scenarioAns[s.id] && o.isRecommended)).length +
    (mission.openPrompt && openOk ? 1 : 0);

  return (
    <div className="space-y-5 text-base text-[#243A36]">
      <MissionVisualHeaderBanner
        missionId={mission.missionId}
        stationId={mission.stationId}
        progressCurrent={chartDone}
        progressTotal={chartTotal}
      />
      {mission.chartSpec && <InteractiveSvgChart spec={mission.chartSpec} />}

      <div className="space-y-3.5">
        {shuffledFollowUps.map((q) => {
          const picked = answers[q.id];
          const pickedObj = q.options.find((o) => o.id === picked);
          return (
            <div
              key={q.id}
              className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-[#FFFCF5] p-4"
            >
              <p className="v5-question-text text-[#243A36]">{q.prompt}</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {q.shuffledOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-option-id={opt.id}
                    onClick={() => {
                      const next = { ...answers, [q.id]: opt.id };
                      setAnswers(next);
                      saveMissionAttemptSelections('student', attemptScope, {
                        ...attempt,
                        selectedByQuestion: next,
                      });
                      if (!opt.isCorrect) setIncorrectCount((c) => c + 1);
                    }}
                    className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                      picked === opt.id
                        ? opt.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                          : 'border-amber-500 bg-amber-50 text-amber-950'
                        : 'border-[#D7C7A5] bg-white hover:border-[#28584C] hover:bg-[#FAF5E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {pickedObj && (
                <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                  {pickedObj.feedback}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {shuffledScenarios.length > 0 && (
        <div className="space-y-3.5 border-t border-[#E7DCC3] pt-4">
          {shuffledScenarios.map((sc) => {
            const picked = scenarioAns[sc.id];
            const pickedObj = sc.options.find((o) => o.id === picked);
            return (
              <div
                key={sc.id}
                className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-white p-4"
              >
                <p className="v5-question-text text-[#28584C]">{sc.title}</p>
                <p className="v5-learning-body text-[#3C544C]">{sc.situation}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {sc.shuffledOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-option-id={opt.id}
                      onClick={() => {
                        setScenarioAns((p) => ({ ...p, [sc.id]: opt.id }));
                        if (!opt.isRecommended) setIncorrectCount((c) => c + 1);
                      }}
                      className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                        picked === opt.id
                          ? opt.isRecommended
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-[#D7C7A5] bg-[#FDFAF2] hover:border-[#28584C]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {pickedObj && (
                  <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                    {pickedObj.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {mission.openPrompt && (
        <div className="space-y-2.5 rounded-2xl border-2 border-[#F8CC65] bg-[#FFFAF0] p-4">
          <p className="text-lg font-extrabold text-[#6C4812]">{mission.openPrompt.title}</p>
          <textarea
            rows={3}
            value={openText}
            onChange={(e) => setOpenText(e.target.value)}
            placeholder={mission.openPrompt.placeholder}
            className="w-full rounded-xl border border-[#CDB891] bg-white p-3 text-base"
          />
          <p className="text-sm text-[#5E736B]">
            Câu trả lời của em sẽ được gửi đến thầy cô để xem và nhận xét chi tiết.
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!allQuestionsOk || !allScenariosOk || !openOk}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() => {
            resetMissionAttempt('student', attemptScope);
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: followUps.length + scenarios.length,
              incorrectActions: incorrectCount,
              reviewStatus: mission.openPrompt ? 'PENDING_REVIEW' : 'AUTO_PASSED',
              summaryText: `Hoàn thành phân tích số liệu ${mission.title} (${mission.sourceRef}, tr.${mission.printedPage}).`,
              artifactType: mission.stationId === 'HUE-07' ? 'CLIMATE_LAB' : 'POPULATION_LAB',
              artifactPayload: {
                chartTitle: mission.chartSpec?.title,
                answers,
                openResponse: openText.trim() || undefined,
              },
            });
          }}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] disabled:opacity-45 hover:bg-[#1E473D] cursor-pointer"
        >
          Lưu kết quả phân tích
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. SCENARIO DECISION & OPEN REFLECTION GAME (V5.0 Shuffled + Large Type)
 * ========================================================================== */
export function ScenarioDecisionGame({ mission, onComplete }: SharedGameProps) {
  const scenarios = mission.scenarios ?? [];
  const followUps = mission.followUpQuestions ?? [];
  const attemptScope = `${mission.missionId}_scenario`;
  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', attemptScope));
  const [picked, setPicked] = useState<Record<string, string>>(
    () => attempt.selectedByQuestion,
  );
  const [followUpAns, setFollowUpAns] = useState<Record<string, string>>({});
  const [openText, setOpenText] = useState('');
  const [incorrectCount, setIncorrectCount] = useState(0);

  const shuffledScenarios = useMemo(
    () =>
      scenarios.map((sc) => ({
        ...sc,
        shuffledOptions: shuffleQuestionOptions(sc.id, sc.options, attempt.attemptId).options,
      })),
    [scenarios, attempt.attemptId],
  );

  const shuffledFollowUps = useMemo(
    () =>
      followUps.map((q) => ({
        ...q,
        shuffledOptions: shuffleQuestionOptions(q.id, q.options, attempt.attemptId).options,
      })),
    [followUps, attempt.attemptId],
  );

  const allScenariosOk = scenarios.every((s) =>
    s.options.some((o) => o.id === picked[s.id] && o.isRecommended),
  );
  const allFollowUpsOk = followUps.every((q) =>
    q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect),
  );
  const openOk = !mission.openPrompt || openText.trim().length >= mission.openPrompt.minChars;

  const scenTotal = scenarios.length + followUps.length + (mission.openPrompt ? 1 : 0);
  const scenDone =
    scenarios.filter((s) => s.options.some((o) => o.id === picked[s.id] && o.isRecommended)).length +
    followUps.filter((q) => q.options.some((o) => o.id === followUpAns[q.id] && o.isCorrect)).length +
    (mission.openPrompt && openOk ? 1 : 0);

  return (
    <div className="space-y-5 text-base text-[#243A36]">
      <MissionVisualHeaderBanner
        missionId={mission.missionId}
        stationId={mission.stationId}
        progressCurrent={scenDone}
        progressTotal={scenTotal}
      />

      {shuffledScenarios.map((sc, idx) => {
        const sel = picked[sc.id];
        const selObj = sc.options.find((o) => o.id === sel);
        return (
          <div
            key={sc.id}
            className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-white p-4.5"
          >
            <p className="v5-question-text text-[#28584C]">
              Tình huống {idx + 1}: {sc.title}
            </p>
            <p className="v5-learning-body text-[#385249]">{sc.situation}</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {sc.shuffledOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-option-id={opt.id}
                  onClick={() => {
                    const next = { ...picked, [sc.id]: opt.id };
                    setPicked(next);
                    saveMissionAttemptSelections('student', attemptScope, {
                      ...attempt,
                      selectedByQuestion: next,
                    });
                    if (!opt.isRecommended) setIncorrectCount((c) => c + 1);
                  }}
                  className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                    sel === opt.id
                      ? opt.isRecommended
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                        : 'border-amber-500 bg-amber-50 text-amber-950'
                      : 'border-[#D7C7A5] bg-[#FDFAF2] hover:border-[#28584C] hover:bg-[#F6EFE0]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {selObj && (
              <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                {selObj.feedback}
              </p>
            )}
          </div>
        );
      })}

      {shuffledFollowUps.map((q) => {
        const sel = followUpAns[q.id];
        const selObj = q.options.find((o) => o.id === sel);
        return (
          <div
            key={q.id}
            className="space-y-3 rounded-2xl border-2 border-[#DFD0B1] bg-[#FFFCF5] p-4"
          >
            <p className="v5-question-text text-[#243A36]">{q.prompt}</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {q.shuffledOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-option-id={opt.id}
                  onClick={() => {
                    setFollowUpAns((p) => ({ ...p, [q.id]: opt.id }));
                    if (!opt.isCorrect) setIncorrectCount((c) => c + 1);
                  }}
                  className={`v5-answer-option rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer ${
                    sel === opt.id
                      ? opt.isCorrect
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                        : 'border-amber-500 bg-amber-50 text-amber-950'
                      : 'border-[#D7C7A5] bg-white hover:border-[#28584C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {selObj && (
              <p className="rounded-xl bg-[#EDF8F3] px-3.5 py-2.5 text-base font-semibold text-[#1E5346]">
                {selObj.feedback}
              </p>
            )}
          </div>
        );
      })}

      {mission.openPrompt && (
        <div className="space-y-2.5 rounded-2xl border-2 border-[#F8CC65] bg-[#FFFAF0] p-4">
          <p className="text-lg font-extrabold text-[#6C4812]">{mission.openPrompt.title}</p>
          <textarea
            rows={3}
            value={openText}
            onChange={(e) => setOpenText(e.target.value)}
            placeholder={mission.openPrompt.placeholder}
            className="w-full rounded-xl border border-[#CDB891] bg-white p-3 text-base"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#5E736B]">
            <span>
              Độ dài hiện tại: <strong>{openText.trim().length}</strong> ký tự (tối thiểu{' '}
              {mission.openPrompt.minChars})
              {mission.openPrompt.recommendedWordRange
                ? ` · Khuyến nghị ${mission.openPrompt.recommendedWordRange}`
                : ''}
            </span>
            <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-sm font-bold text-amber-900">
              Thầy cô sẽ đọc và nhận xét
            </span>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!allScenariosOk || !allFollowUpsOk || !openOk}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() => {
            resetMissionAttempt('student', attemptScope);
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: scenarios.length + followUps.length,
              incorrectActions: incorrectCount,
              reviewStatus: mission.openPrompt ? 'PENDING_REVIEW' : 'AUTO_PASSED',
              summaryText: openText.trim()
                ? `Đề xuất của em: "${openText.trim()}"`
                : `Hoàn thành xử lí tình huống ${mission.title}.`,
              artifactType: mission.openPrompt ? 'OPEN_REFLECTION' : undefined,
              artifactPayload: mission.openPrompt ? { text: openText.trim() } : undefined,
            });
          }}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] disabled:opacity-45 hover:bg-[#1E473D] cursor-pointer"
        >
          {mission.openPrompt ? 'Gửi bài để thầy cô nhận xét' : 'Hoàn thành nhiệm vụ'}
        </button>
      </div>
    </div>
  );
}

/* Helper Static Hint Strip (Classroom Readable, zero AI API credit cost!) */
export function MissionStaticHintBar({ hints }: { hints: string[] }) {
  const [hintIdx, setHintIdx] = useState(-1);
  if (hints.length === 0) return null;
  return (
    <div className="rounded-2xl border border-[#E3D2A8] bg-[#FFFAF0] px-4 py-3 text-base">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#754B0F]">
          <HelpCircle className="h-5 w-5" />
          <span>Gợi ý theo học liệu (không trừ điểm)</span>
        </span>
        <div className="flex gap-2">
          {hintIdx >= 0 && (
            <button
              type="button"
              onClick={() => setHintIdx(-1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D4C49F] bg-white px-3 py-1.5 text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Ẩn
            </button>
          )}
          <button
            type="button"
            onClick={() => setHintIdx((i) => (i + 1) % hints.length)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#28584C] px-3.5 py-1.5 text-sm font-extrabold text-[#FFF8E8] cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{hintIdx < 0 ? 'Xem gợi ý' : `Gợi ý tiếp (${hintIdx + 1}/${hints.length})`}</span>
          </button>
        </div>
      </div>
      {hintIdx >= 0 && <p className="mt-2 font-semibold leading-relaxed text-[#243A36]">{hints[hintIdx]}</p>}
    </div>
  );
}