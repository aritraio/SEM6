import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton } from '@/components/ui/IconButton';
import { BrandMark } from './BrandMark';

export interface TopHeaderProps {
  title: string;
  showBrand?: boolean;
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: ReactNode;
  hideOnDesktop?: boolean;
}

export function TopHeader({
  title,
  showBrand = false,
  backTo,
  backLabel = 'Back',
  onBack,
  actions,
  hideOnDesktop = false,
}: TopHeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backTo) {
      navigate(backTo);
      return;
    }
    navigate(-1);
  };

  return (
    <header
      className={`no-print pt-safe sticky top-0 z-20 border-b border-line bg-surface/92 backdrop-blur ${
        hideOnDesktop ? 'md:hidden' : ''
      }`}
    >
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {(backTo || onBack) && (
            <IconButton label={backLabel} onClick={handleBack} className="-ml-1">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          )}
          {showBrand && <BrandMark className="mr-1.5 md:hidden" />}
          <span className="truncate text-base font-bold text-fg">{title}</span>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </header>
  );
}
