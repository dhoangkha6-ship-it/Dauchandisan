import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { ErrorState } from '../../components/feedback/ErrorState';

export function NotFoundPage() {
  const location = useLocation();
  return (
    <div className="py-12 px-4">
      <ErrorState
        code="404"
        title="Không tìm thấy trang yêu cầu"
        description={`Đường dẫn "${location.pathname}" không tồn tại trong sơ đồ điều hướng chính thức của Dấu Chân Di Sản.`}
        action={
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center justify-center rounded-lg bg-heritage-green px-4 py-2 text-sm font-medium text-parchment-light hover:bg-heritage-green-dark transition-colors"
          >
            Quay về Trang mở đầu (P00)
          </Link>
        }
      />
    </div>
  );
}

export function ForbiddenPage() {
  const location = useLocation();
  const state = location.state as {
    attemptedPath?: string;
    currentRole?: string | null;
    allowedRoles?: string[];
  } | null;

  return (
    <div className="py-12 px-4">
      <ErrorState
        code="403"
        title="Không có quyền truy cập khu vực này"
        description={
          state?.attemptedPath
            ? `Vai trò hiện tại (${state.currentRole ?? 'CHƯA XÁC THỰC'}) không được phép truy cập "${state.attemptedPath}". Yêu cầu vai trò: ${(state.allowedRoles ?? []).join(', ')}.`
            : 'Bạn không có quyền truy cập tài nguyên này theo chính sách phân quyền RBAC của hệ thống.'
        }
        action={
          <>
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center justify-center rounded-lg bg-heritage-green px-4 py-2 text-sm font-medium text-parchment-light hover:bg-heritage-green-dark transition-colors"
            >
              Về Trang mở đầu
            </Link>
            <Link
              to={ROUTES.LOGIN}
              className="inline-flex items-center justify-center rounded-lg border border-[#c2b394] bg-white px-4 py-2 text-sm font-medium text-heritage-green hover:bg-parchment/70 transition-colors"
            >
              Đến trang Đăng nhập
            </Link>
          </>
        }
      />
    </div>
  );
}

export function DataErrorPage() {
  return (
    <div className="py-12 px-4">
      <ErrorState
        code="DATA_ERROR"
        title="Không thể tải dữ liệu học liệu"
        description="Đã xảy ra lỗi khi truy xuất dữ liệu. Vui lòng thử lại hoặc quay về trang trước để tiếp tục hành trình."
        action={
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center justify-center rounded-lg bg-heritage-green px-4 py-2 text-sm font-medium text-parchment-light hover:bg-heritage-green-dark transition-colors"
          >
            Về Trang mở đầu
          </Link>
        }
      />
    </div>
  );
}
