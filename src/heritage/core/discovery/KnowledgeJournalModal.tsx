import { useState } from 'react';
import { BookOpen, Compass, FileText, Feather, ShieldAlert, X } from 'lucide-react';
import type {
  DiscoveryRecord,
  KnowledgeResourceRecord,
  LearningReflectionRecord,
} from '../../shared/types/heritageGameplay.types';

export interface KnowledgeJournalModalProps {
  stationTitle: string;
  discoveries: readonly DiscoveryRecord[];
  reflections: readonly LearningReflectionRecord[];
  resources: readonly KnowledgeResourceRecord[];
  isSandbox?: boolean;
  onOpenReflection?: () => void;
  onClose: () => void;
}

type JournalTab = 'DISCOVERIES' | 'REFLECTIONS' | 'RESOURCES';

const CATEGORY_LABELS: Record<DiscoveryRecord['category'], string> = {
  VISUAL_OBSERVATION: 'Quan sát trực quan',
  HISTORICAL_EVIDENCE: 'Tư liệu lịch sử',
  ARTIFACT_DISCOVERY: 'Hiện vật khám phá',
  SPATIAL_EXPLORATION: 'Không gian thực địa',
  CULTURAL_ENCOUNTER: 'Gặp gỡ văn hóa',
  HIDDEN_CLUE: 'Manh mối ẩn',
  KNOWLEDGE_COMPARISON: 'Đối chiếu tư liệu',
};

/**
 * Phase 09 §15 & §30: Sổ tay khám phá (Knowledge Journal).
 * Strictly distinct from the Heritage Passport (Hộ chiếu Di sản).
 * Stores student discoveries, reflections, and grounded GDĐP resource references.
 */
export function KnowledgeJournalModal({
  stationTitle,
  discoveries,
  reflections,
  resources,
  isSandbox = false,
  onOpenReflection,
  onClose,
}: KnowledgeJournalModalProps) {
  const [tab, setTab] = useState<JournalTab>('DISCOVERIES');

  return (
    <div
      data-testid="knowledge-journal-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Sổ tay khám phá"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14251f]/80 p-3 sm:p-5"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#faf3e2] text-[#1a332b] shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[#e0d2b4] bg-[#184336] px-5 py-3.5 text-[#fdf7e8]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d4a446]/25 text-[#f4d482]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-black sm:text-lg">Sổ tay khám phá</h2>
                {isSandbox && (
                  <span className="rounded-lg bg-[#8f2521] px-2 py-0.5 text-[10px] font-bold text-[#fff3dd]">
                    SANDBOX · Tạm thời
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[#d6e4dc]">
                Ghi chép học tập tại: {stationTitle} (tách biệt hoàn toàn với Hộ chiếu Di sản)
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="knowledge-journal-close-btn"
            onClick={onClose}
            aria-label="Đóng sổ tay khám phá"
            className="rounded-xl border border-white/20 bg-white/10 p-1.5 text-[#fdf7e8] hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4d8bd] bg-[#f3ead4] px-5 py-2.5">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Mục sổ tay khám phá">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'DISCOVERIES'}
              onClick={() => setTab('DISCOVERIES')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                tab === 'DISCOVERIES'
                  ? 'bg-[#184f40] text-[#fff8e6]'
                  : 'bg-white/80 text-[#28453d] hover:bg-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Khám phá ({discoveries.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'REFLECTIONS'}
              onClick={() => setTab('REFLECTIONS')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                tab === 'REFLECTIONS'
                  ? 'bg-[#184f40] text-[#fff8e6]'
                  : 'bg-white/80 text-[#28453d] hover:bg-white'
              }`}
            >
              <Feather className="h-3.5 w-3.5" />
              <span>Phản tư & Bảo tồn ({reflections.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'RESOURCES'}
              onClick={() => setTab('RESOURCES')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                tab === 'RESOURCES'
                  ? 'bg-[#184f40] text-[#fff8e6]'
                  : 'bg-white/80 text-[#28453d] hover:bg-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Nguồn tư liệu GDĐP ({resources.length})</span>
            </button>
          </div>

          {onOpenReflection && (
            <button
              type="button"
              onClick={onOpenReflection}
              className="rounded-xl border border-[#c89e4c] bg-[#fffaf0] px-3 py-1.5 text-xs font-extrabold text-[#7a4b0b] hover:bg-[#f7e9c7] cursor-pointer"
            >
              + Viết phản tư mới
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'DISCOVERIES' && (
            <>
              {discoveries.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#c8b58a] bg-[#fffdf7] p-6 text-center">
                  <p className="font-display text-sm font-bold text-[#2b4840]">
                    Chưa có ghi nhận khám phá nào tại điểm dừng chân này
                  </p>
                  <p className="mt-1 text-xs text-[#546d65]">
                    Hãy di chuyển trong không gian, quan sát các điểm nổi bật và trò chuyện với nhân vật hướng dẫn để mở khóa ghi chép đầu tiên.
                  </p>
                </div>
              ) : (
                discoveries.map((d) => (
                  <article
                    key={d.discoveryId}
                    data-testid={`journal-discovery-${d.discoveryId}`}
                    className="rounded-2xl border border-[#dfd2b4] bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#e9f2ee] px-2.5 py-0.5 text-[11px] font-extrabold text-[#18594b]">
                        {CATEGORY_LABELS[d.category]}
                      </span>
                      <span className="text-[11px] font-medium text-[#687a73]">
                        Nguồn: {d.sourceReference}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-black text-[#17332b]">
                      {d.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#38524a]">{d.summary}</p>
                  </article>
                ))
              )}
            </>
          )}

          {tab === 'REFLECTIONS' && (
            <>
              {reflections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#c8b58a] bg-[#fffdf7] p-6 text-center">
                  <p className="font-display text-sm font-bold text-[#2b4840]">
                    Chưa có bài phản tư cá nhân
                  </p>
                  <p className="mt-1 text-xs text-[#546d65]">
                    Ghi lại điều em ấn tượng, câu hỏi còn băn khoăn và hành động bảo tồn thiết thực để hoàn thiện chặng Kết nối (K4).
                  </p>
                </div>
              ) : (
                reflections.map((r) => (
                  <article
                    key={r.reflectionId}
                    className="rounded-2xl border border-[#dfd2b4] bg-white p-4 shadow-xs space-y-2 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#18594b]">Điều em ấn tượng nhất:</p>
                      <p className="mt-0.5 text-[#2d453e]">{r.impression}</p>
                    </div>
                    <div>
                      <p className="font-extrabold text-[#7a4d0e]">Điều em còn băn khoăn:</p>
                      <p className="mt-0.5 text-[#2d453e]">{r.questionOrWonder}</p>
                    </div>
                    <div>
                      <p className="font-extrabold text-[#8f2521]">Hành động bảo tồn thiết thực:</p>
                      <p className="mt-0.5 text-[#2d453e]">{r.conservationAction}</p>
                    </div>
                  </article>
                ))
              )}
            </>
          )}

          {tab === 'RESOURCES' && (
            <>
              {resources.length === 0 ? (
                <div className="rounded-2xl border border-[#d4a446] bg-[#fff9ea] p-5 text-xs text-[#4b3818]">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#9c6311]" />
                    <div>
                      <p className="font-extrabold uppercase tracking-wide text-[#8b5508]">
                        CONTENT REQUIRED · Tư liệu GDĐP đang chờ tích hợp
                      </p>
                      <p className="mt-1 leading-relaxed">
                        Hệ thống không tự tạo nội dung lịch sử hoặc trích dẫn khi chưa được cung cấp bộ tài liệu Giáo dục địa phương lớp 6–7–8 chính thức. Ở Phase 10+, nguồn tư liệu đã phê duyệt sẽ tự động hiển thị tại mục này.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                resources.map((res) => (
                  <article
                    key={res.resourceId}
                    className="rounded-2xl border border-[#dfd2b4] bg-white p-4 text-xs shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-[#18594b]">{res.documentTitle}</span>
                      <span className="rounded-lg bg-[#f3ead4] px-2 py-0.5 text-[10px] font-bold text-[#61481c]">
                        {res.verificationStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5c726a]">
                      Tham chiếu: {res.sourceReference}
                      {res.pageReference ? ` · ${res.pageReference}` : ''}
                    </p>
                    <p className="mt-2 leading-relaxed text-[#2c443d]">{res.approvedContent}</p>
                  </article>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
