import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Automatically synchronizes mobile dashboard data when the app returns to foreground
 * and on a lightweight background interval so web-to-mobile updates appear without manual refresh.
 */
export function useMobileAutoSync(onSync: () => void, intervalMs = 15000) {
  const syncRef = useRef(onSync);
  syncRef.current = onSync;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        syncRef.current();
      }
    });

    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        syncRef.current();
      }
    }, intervalMs);

    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [intervalMs]);
}
