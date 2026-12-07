import type { ReactNode } from 'react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export interface MissionPanelProps {
  stageCode?: 'K1' | 'K2' | 'K3' | 'K4' | 'K5';
  title: string;
  statusLabel?: string;
  children?: ReactNode;
}

export function MissionPanel({
  stageCode,
  title,
  statusLabel = 'NOT IMPLEMENTED',
  children,
}: MissionPanelProps) {
  return (
    <Card
      surface="paper"
      padding="md"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {stageCode ? <Badge tone="green">{stageCode}</Badge> : null}
            <h2 className="text-base font-semibold text-[#1f2924]">{title}</h2>
          </div>
          <Badge tone="pending">{statusLabel}</Badge>
        </div>
      }
    >
      {children ?? (
        <p className="text-sm text-[#44524b]">
          CONTENT PENDING — Khung MissionPanel dự phòng cho Mission Engine (PHASE 11).
        </p>
      )}
    </Card>
  );
}
