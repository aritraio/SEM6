import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { StorageWarningBanner } from '@/components/pwa/StorageWarningBanner';
import { UpdateToast } from '@/components/pwa/UpdateToast';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProgressProvider } from '@/context/ProgressContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';

const HomePage = lazy(() => import('@/pages/HomePage'));
const SubjectPage = lazy(() => import('@/pages/SubjectPage'));
const ModulePage = lazy(() => import('@/pages/ModulePage'));
const QuizLauncherPage = lazy(() => import('@/pages/QuizLauncherPage'));
const QuizSessionPage = lazy(() => import('@/pages/QuizSessionPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const ProjectHubPage = lazy(() => import('@/pages/ProjectHubPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="min-h-dvh bg-bg p-6 md:pl-64">
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}

function AppRoutes() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Global keyboard shortcuts: Ctrl/Cmd+K -> Search; '/' when not typing in a field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        navigate('/search');
        return;
      }
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable
        ) {
          return;
        }
        event.preventDefault();
        navigate('/search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  return (
    <>
      <ScrollToTop />
      <StorageWarningBanner />
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/subject/:code" element={<SubjectPage />} />
            <Route path="/subject/:code/module/:n" element={<ModulePage />} />
            <Route path="/quiz" element={<QuizLauncherPage />} />
            <Route path="/quiz/:code/:n" element={<QuizSessionPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/project" element={<ProjectHubPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <UpdateToast />
    </>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ProgressProvider>
        <ToastProvider>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
        </ToastProvider>
      </ProgressProvider>
    </SettingsProvider>
  );
}
