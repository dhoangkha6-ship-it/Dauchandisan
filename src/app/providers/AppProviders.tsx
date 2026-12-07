import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from '../../components/feedback/ErrorBoundary';
import { Toast } from '../../components/ui/Toast';
import { SessionProvider } from '../../features/auth';
import { useUIStore } from '../../stores/uiStore';

export interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const notifications = useUIStore((s) => s.notifications);
  const dismissNotification = useUIStore((s) => s.dismissNotification);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <SessionProvider>{children}</SessionProvider>
        {notifications.length > 0 ? (
          <div
            aria-label="Thông báo hệ thống"
            className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2"
          >
            {notifications.map((item) => (
              <Toast key={item.id} item={item} onDismiss={dismissNotification} />
            ))}
          </div>
        ) : null}
      </BrowserRouter>
    </ErrorBoundary>
  );
}
