import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useSettings } from '@/context/SettingsContext';

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleDarkLight } = useSettings();
  const isDark = resolvedTheme === 'dark';

  return (
    <IconButton
      label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={toggleDarkLight}
      className={className}
    >
      {isDark ? (
        <Moon className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Sun className="h-5 w-5" aria-hidden="true" />
      )}
    </IconButton>
  );
}
