import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, FileWarning, Layers } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { AssetPlaceholder } from './AssetPlaceholder';

export interface RelatedLink {
  label: string;
  to: string;
  code: string;
}

export interface PagePlaceholderProps {
  moduleCode: string;
  moduleName: string;
  purpose: string;
  phaseTarget: string;
  sceneId?: string;
  backTo: string;
  backLabel?: string;
  surface?: 'paper' | 'parchment' | 'teacher';
  assetRequired?: {
    slot: string;
    category: string;
    expectedPath: string;
    note?: string;
  };
  contentPendingNote?: string;
  relatedLinks?: RelatedLink[];
  extra?: ReactNode;
}

export function PagePlaceholder({
  moduleCode,
  moduleName,
  purpose,
  phaseTarget,
  sceneId,
  backTo,
  backLabel = 'Quay lại',
  surface = 'paper',
  assetRequired,
  contentPendingNote,
  relatedLinks = [],
  extra,
}: PagePlaceholderProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 rounded-lg border border-[#c2b394] bg-white/85 px-3.5 py-2 text-sm font-medium text-heritage-green hover:bg-parchment/70 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{moduleCode}</Badge>
          {sceneId ? <Badge tone="gold">{sceneId}</Badge> : null}
          <Badge tone="vermilion">NOT IMPLEMENTED</Badge>
        </div>
      </div>

      <Card surface={surface} padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/8 pb-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-heritage-gold-dark">
              {phaseTarget}
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#1f2924]">
              {moduleName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base leading-relaxed text-[#44524b]">
              {purpose}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-[#dcd2bc] bg-parchment-light/55 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-heritage-green">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Trạng thái kiến trúc (PHASE 01)</span>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#65736c]">Mã module:</dt>
                <dd className="font-mono font-semibold text-[#1f2924]">{moduleCode}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#65736c]">Trạng thái:</dt>
                <dd className="font-mono font-semibold text-vermilion">NOT IMPLEMENTED</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#65736c]">Giai đoạn dự kiến:</dt>
                <dd className="font-medium text-[#1f2924]">{phaseTarget}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-[#dcd2bc] bg-white/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c5c26]">
              <FileWarning className="h-4 w-4" aria-hidden="true" />
              <span>Nội dung chuyên môn</span>
            </div>
            <p className="mt-2 font-mono text-xs font-bold text-[#7c5c26]">CONTENT PENDING</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#44524b]">
              {contentPendingNote ??
                'Học liệu, kịch bản tương tác và dữ liệu nghiệp vụ chưa được triển khai trong PHASE 01. Hệ thống không sử dụng nội dung lịch sử hoặc dữ liệu học sinh giả.'}
            </p>
          </div>
        </div>

        {assetRequired ? (
          <div className="mt-6">
            <AssetPlaceholder
              assetSlot={assetRequired.slot}
              category={assetRequired.category}
              expectedPath={assetRequired.expectedPath}
              note={assetRequired.note}
            />
          </div>
        ) : null}

        {extra ? <div className="mt-6">{extra}</div> : null}

        {relatedLinks.length > 0 ? (
          <div className="mt-6 border-t border-black/8 pt-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#44524b]">
              <Compass className="h-4 w-4 text-heritage-green" aria-hidden="true" />
              <span>Kiểm tra điều hướng liên kết</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {relatedLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#dcd2bc] bg-white px-3 py-1.5 text-xs font-medium text-[#1f2924] hover:border-heritage-gold hover:bg-parchment-light transition-colors"
                >
                  <span className="font-mono text-[11px] font-semibold text-heritage-green">
                    {item.code}
                  </span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
