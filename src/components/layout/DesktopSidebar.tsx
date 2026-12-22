import { WifiOff } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useOnline } from '@/hooks/useOnline';
import { cn } from '@/lib/cn';
import { APP_NAME, APP_VERSION } from '@/lib/constants';
import { BrandMark } from './BrandMark';
import { NAV_ITEMS } from './navItems';
import { ThemeToggle } from './ThemeToggle';

export function DesktopSidebar() {
  const { pathname } = useLocation();
  const online = useOnline();

  return (
    <aside
      aria-label="Sidebar"
      className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface md:flex"
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-line px-4">
        <BrandMark />
        <span className="truncate text-base font-bold text-fg">{APP_NAME}</span>
      </div>

      <nav aria-label="Primary" className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-[color-mix(in_srgb,var(--hue-indigo)_12%,transparent)] text-accent'
                      : 'text-muted hover:bg-surface-2/70 hover:text-fg',
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-accent"
                    />
                  )}
                  <Icon className="h-5 w-5 shrink-0" aria-hidden={true} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">v{APP_VERSION}</p>
            {!online && (
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-warning">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                Offline
              </p>
            )}
          </div>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
