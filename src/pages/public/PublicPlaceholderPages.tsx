import { useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { ROUTE_REGISTRY, ROUTES } from '../../constants/routes';
import { PagePlaceholder, type RelatedLink } from '../../components/common/PagePlaceholder';

function getRouteMeta(code: string) {
  const found = ROUTE_REGISTRY.find((r) => r.code === code);
  if (!found) {
    throw new Error(`Missing route metadata for code ${code}`);
  }
  return found;
}

const PUBLIC_RELATED: RelatedLink[] = [
  { code: 'P00', label: 'Trang mở đầu', to: ROUTES.HOME },
  { code: 'P01', label: 'Lựa chọn vai trò', to: ROUTES.WELCOME },
  { code: 'P02', label: 'Đăng nhập', to: ROUTES.LOGIN },
  { code: 'P03', label: 'Đăng ký', to: ROUTES.REGISTER },
  { code: 'P04', label: 'Giới thiệu', to: ROUTES.ABOUT },
  { code: 'P05', label: 'Hướng dẫn', to: ROUTES.GUIDE },
];

function PublicRoutePlaceholder({
  code,
  backTo,
  backLabel,
  extra,
}: {
  code: string;
  backTo: string;
  backLabel?: string;
  extra?: React.ReactNode;
}) {
  const meta = getRouteMeta(code);
  return (
    <PagePlaceholder
      moduleCode={meta.code}
      moduleName={meta.name}
      purpose={meta.purpose}
      phaseTarget={meta.phaseTarget}
      sceneId={meta.sceneId}
      backTo={backTo}
      backLabel={backLabel}
      surface="paper"
      assetRequired={meta.assetRequired}
      relatedLinks={PUBLIC_RELATED.filter((l) => l.code !== code)}
      extra={extra}
    />
  );
}

export function HomePlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P00"
      backTo={ROUTES.ABOUT}
      backLabel="Xem giới thiệu (P04)"
    />
  );
}

export function WelcomePlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P01"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}

export function LoginPlaceholderPage() {
  const location = useLocation();
  const state = location.state as { from?: string; reason?: string } | null;

  return (
    <PublicRoutePlaceholder
      code="P02"
      backTo={ROUTES.WELCOME}
      backLabel="Về lựa chọn vai trò (P01)"
      extra={
        state?.reason === 'AUTH_REQUIRED' ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-[#e2cea3] bg-[#fcf6e8] p-4 text-sm text-[#7c5c26]"
          >
            <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Yêu cầu phiên truy cập để mở tuyến được bảo vệ</p>
              <p className="mt-1 text-xs leading-relaxed">
                Bạn vừa truy cập <code className="font-mono font-bold">{state.from}</code> khi chưa
                có phiên đăng nhập. Trong PHASE 01, bạn có thể dùng thanh{' '}
                <strong>DEVELOPMENT MODE</strong> ở đầu trang để kiểm thử StudentLayout, GameLayout
                hoặc TeacherLayout. Hệ thống xác thực thật sẽ triển khai ở PHASE 03 &amp; PHASE 14.
              </p>
            </div>
          </div>
        ) : null
      }
    />
  );
}

export function RegisterPlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P03"
      backTo={ROUTES.LOGIN}
      backLabel="Về đăng nhập (P02)"
    />
  );
}

export function AboutPlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P04"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}

export function GuidePlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P05"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}
