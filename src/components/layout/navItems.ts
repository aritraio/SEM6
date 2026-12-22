import { BookOpen, FolderKanban, Settings, Sparkles } from 'lucide-react';
import type { ComponentType } from 'react';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  match: (pathname: string) => boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/',
    label: 'Subjects',
    icon: BookOpen,
    match: (pathname) =>
      pathname === '/' || pathname.startsWith('/subject/') || pathname.startsWith('/search'),
  },
  {
    to: '/quiz',
    label: 'AI Quiz',
    icon: Sparkles,
    match: (pathname) => pathname === '/quiz' || pathname.startsWith('/quiz/'),
  },
  {
    to: '/project',
    label: 'Project-II',
    icon: FolderKanban,
    match: (pathname) => pathname === '/project' || pathname.startsWith('/project/'),
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    match: (pathname) => pathname === '/settings',
  },
];
