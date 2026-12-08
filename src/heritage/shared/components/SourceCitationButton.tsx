import { useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Compass, X } from 'lucide-react';
import {
  getMissionCitations,
  getStationCitations,
  resolveMissionGradePolicy,
  resolveStationGradePolicy,
} from '../../curriculum/curriculumRepository';
import {
  GRADE_LABELS,
  type CurriculumGradeLevel,
  type SourceCitationRecord,
} from '../../curriculum/curriculumTypes';
import { useSessionStore } from '../../../stores/sessionStore';

export interface SourceCitationButtonProps {
  stationId: string;
  missionId?: string;
  label?: string;
  compact?: boolean;
  /** Optional explicit override used only inside Teacher/Admin preview screens */
  forceVisibleForRole?: boolean;
}

/**
 * Compact "Nguồn kiến thức" button + modal showing verified GDĐP 6–7–8 source citations.
 * Strictly hidden from Student views (V7.0 Part F) — visible ONLY to TEACHER and SUPER_ADMIN roles.
 */
export function SourceCitationButton({
  stationId,
  missionId,
  label = 'Nguồn kiến thức',
  compact = true,
  forceVisibleForRole = false,
}: SourceCitationButtonProps) {
  const userRole = useSessionStore((s) => s.role);
  const canViewInternalSourceMeta =
    forceVisibleForRole || userRole === 'TEACHER' || userRole === 'SUPER_ADMIN';

  const [open, setOpen] = useState(false);

  if (!canViewInternalSourceMeta) return null;

  const citations: SourceCitationRecord[] = missionId
    ? getMissionCitations(missionId)
    : getStationCitations(stationId);

  return (
    <>
      <button
        type="button"
        data-testid={`source-citation-btn-${missionId ?? stationId}`}
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-[#cfa858] bg-[#fffaf0] font-extrabold text-[#6b4610] shadow-sm transition hover:bg-[#f7ebd1] cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5 text-[#a06712]" aria-hidden="true" />
        <span>{label}</span>
        {citations.length > 0 && (
          <span className="rounded-md bg-[#eedcb3] px-1.5 py-0.2 font-mono text-[10px] text-[#5e3d0b]">
            {citations.length}
          </span>
        )}
      </button>

      {open && (
        <div
          data-testid="source-citation-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Nguồn kiến thức Giáo dục địa phương"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] text-[#17322b] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between gap-2 bg-[#173f33] px-5 py-3.5 text-[#fdf7e8]">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="h-4.5 w-4.5 shrink-0 text-[#f4d482]" />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-black">
                    Nguồn kiến thức chính thức · {missionId ?? stationId}
                  </h3>
                  <p className="truncate text-[11px] text-[#d5e4dc]">
                    Đối chiếu trực tiếp từ Tài liệu Giáo dục địa phương Thừa Thiên Huế (Lớp 6–7–8)
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="source-citation-close-btn"
                onClick={() => setOpen(false)}
                aria-label="Đóng nguồn kiến thức"
                className="rounded-lg bg-white/10 p-1.5 text-[#fdf7e8] hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="overflow-y-auto p-4 sm:p-5 space-y-3">
              {citations.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#cdb891] bg-[#fdfaf2] p-4 text-xs text-[#4b625a]">
                  Chưa có trích dẫn học liệu được gắn cho mục này.
                </p>
              ) : (
                citations.map((c) => (
                  <article
                    key={c.knowledgeId}
                    className="rounded-2xl border border-[#dfd0b1] bg-white p-3.5 shadow-xs space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-[#18594b] px-2 py-0.5 font-mono text-[10px] font-bold text-[#fff8e8]">
                          {GRADE_LABELS[c.gradeLevel]}
                        </span>
                        <span className="rounded-lg bg-[#f4ecd8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#6c4812]">
                          Trang in: {c.printedPage} · PDF: {c.pdfPage}
                        </span>
                        <span className="rounded-lg border border-[#d6cfc0] px-2 py-0.5 font-mono text-[10px] text-[#4b625a]">
                          v{c.version}
                        </span>
                      </div>
                      {c.teacherApproved || c.reviewStatus === 'published' ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          GV đã duyệt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                          <Clock className="h-3 w-3" />
                          Đã đối chiếu PDF · Chờ GV xuất bản
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-[#17322b]">{c.documentTitle}</p>
                      <p className="text-[11px] font-semibold text-[#18594b]">
                        Chủ đề: {c.topic} — {c.lessonTitle}
                      </p>
                    </div>

                    <blockquote className="rounded-xl border-l-3 border-[#d4a446] bg-[#faf6ea] px-3 py-2 text-[11px] leading-relaxed text-[#2c463e]">
                      {c.excerpt}
                    </blockquote>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function GradeLearningBadge({
  stationId,
  missionId,
  studentGrade,
}: {
  stationId: string;
  missionId?: string;
  studentGrade: CurriculumGradeLevel | null;
}) {
  const resolution = missionId
    ? resolveMissionGradePolicy(missionId, studentGrade)
    : resolveStationGradePolicy(stationId, studentGrade);

  const isExtended = resolution.mode === 'EXTENDED_EXPLORATION';

  return (
    <span
      data-testid={`grade-learning-badge-${missionId ?? stationId}`}
      title={resolution.explanation}
      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold ${
        isExtended
          ? 'border-[#8b5cf6]/40 bg-[#f5f3ff] text-[#5b21b6]'
          : 'border-[#18594b]/30 bg-[#edf7f4] text-[#18594b]'
      }`}
    >
      <Compass className="h-3 w-3" aria-hidden="true" />
      <span>{resolution.badgeLabel}</span>
    </span>
  );
}