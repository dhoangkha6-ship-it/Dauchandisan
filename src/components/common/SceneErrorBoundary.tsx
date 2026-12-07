import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

interface SceneErrorBoundaryProps {
  sceneName: string;
  sceneId: string;
  children: ReactNode;
}

interface SceneErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Per-Scene Isolation Error Boundary (§23 — Scene Isolation).
 * Prevents a runtime or asset failure inside one game scene from breaking
 * the Homepage, Role Selection, Authentication, or Super Admin portals.
 */
export class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra sự cố khi hiển thị phân cảnh.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[SceneErrorBoundary:${this.props.sceneId}]`, error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main
        data-testid={`scene-error-${this.props.sceneId}`}
        className="flex min-h-dvh w-full items-center justify-center bg-[#f8f1dd] px-4 py-10 text-[#1f2924]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#d9c79e] bg-[#fffdf8] p-6 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#9c493d]/12 text-[#9c493d]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#714b32] uppercase">
            Cô lập phân cảnh · {this.props.sceneId}
          </p>
          <h1
            className="mt-1.5 text-xl font-bold text-[#284e40]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Không thể tải phân cảnh {this.props.sceneName}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5c594f]">
            {this.state.errorMessage ||
              'Phân cảnh gặp sự cố tạm thời. Dữ liệu tài khoản, nhân vật và hộ chiếu của bạn vẫn được bảo toàn an toàn.'}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#284e40] px-4 py-2.5 text-xs font-bold text-[#f8f1dd] shadow-xs transition hover:bg-[#326150] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thử tải lại phân cảnh</span>
            </button>
            <a
              href={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6c49d] bg-white px-4 py-2.5 text-xs font-bold text-[#4e381e] transition hover:bg-[#f8f1dd]"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Về trang chủ</span>
            </a>
          </div>
        </div>
      </main>
    );
  }
}
