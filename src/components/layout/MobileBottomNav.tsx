import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { NAV_ITEMS } from './navItems';

export function MobileBottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Primary"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/96 backdrop-blur md:hidden"
    >
      <ul className="grid h-16 grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex min-w-0">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors',
                  active ? 'text-accent' : 'text-muted hover:text-fg',
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-accent"
                  />
                )}
                <span
                  className={cn(
                    'flex h-7 w-12 items-center justify-center rounded-full',
                    active && 'bg-[color-mix(in_srgb,var(--hue-indigo)_12%,transparent)]',
                  )}
                >
                  <Icon className="h-[22px] w-[22px]" aria-hidden={true} />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
