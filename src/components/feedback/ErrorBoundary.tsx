import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './ErrorState';
import { Button } from '../ui/Button';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Application-level React Error Boundary preventing white-screen crashes on unexpected
 * runtime exceptions and offering safe state recovery.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Uncaught UI runtime error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: null });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8f4ea] p-6">
          <ErrorState
            code="RUNTIME_ERROR"
            title={this.props.fallbackTitle ?? 'Đã xảy ra sự cố hiển thị'}
            description={
              this.state.errorMessage ??
              'Thành phần giao diện gặp lỗi ngoài dự kiến. Bạn có thể thử tải lại khung hiện tại hoặc quay về Trang mở đầu.'
            }
            action={
              <>
                <Button variant="primary" size="md" onClick={this.handleReset}>
                  Thử khôi phục khung hiển thị
                </Button>
                <a
                  href="/"
                  className="inline-flex items-center justify-center rounded-lg border border-[#c2b394] bg-white px-4 py-2 text-sm font-medium text-heritage-green hover:bg-parchment/70 transition-colors"
                >
                  Về Trang mở đầu (P00)
                </a>
              </>
            }
          />
        </div>
      );
    }

    return this.props.children;
  }
}
