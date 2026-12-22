import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { OfflineBanner } from './OfflineBanner';
import { RouteAnnouncer } from './RouteAnnouncer';
import { SkipLink } from './SkipLink';

export interface AppShellProps {
  header?: ReactNode;
  children: ReactNode;
  hideBottomNav?: boolean;
  extraBottomPadding?: boolean;
}

export function AppShell({
  header,
  children,
  hideBottomNav = false,
  extraBottomPadding = false,
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <SkipLink />
      <RouteAnnouncer />
      <DesktopSidebar />
      <div className="flex min-h-dvh flex-col md:pl-60">
        {header}
        <OfflineBanner />
        <main
          id="main"
          tabIndex={-1}
          className={cn(
            'mx-auto w-full max-w-3xl min-w-0 flex-1 px-4 py-4 outline-none sm:px-6 md:py-8',
            hideBottomNav
              ? 'pb-[calc(env(safe-area-inset-bottom)+2rem)]'
              : extraBottomPadding
                ? 'pb-[calc(4rem+env(safe-area-inset-bottom)+5.5rem)] md:pb-24'
                : 'pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)] md:pb-12',
          )}
        >
          {children}
        </main>
      </div>
      {!hideBottomNav && <MobileBottomNav />}
    </div>
  );
}
