import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useJourneyStore } from '../stores/journeyStore';

/**
 * Synchronizes the student's last visited route into JourneyStore so returning
 * navigation context survives page reloads without coupling pages to router internals.
 */
export function useRouteTracker(): void {
  const location = useLocation();
  const recordVisitedRoute = useJourneyStore((s) => s.recordVisitedRoute);

  useEffect(() => {
    if (location.pathname.startsWith('/student/')) {
      recordVisitedRoute(location.pathname);
    }
  }, [location.pathname, recordVisitedRoute]);
}
