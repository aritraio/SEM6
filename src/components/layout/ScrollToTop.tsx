import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname, state } = useLocation();

  useEffect(() => {
    const routeState = state as { headingId?: string } | null;
    if (routeState?.headingId) {
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    const main = document.getElementById('main');
    if (main) {
      main.focus({ preventScroll: true });
    }
  }, [pathname, state]);

  return null;
}
