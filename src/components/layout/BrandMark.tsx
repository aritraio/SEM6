import { cn } from '@/lib/cn';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-solid text-accent-on-solid',
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="h-5 w-5" fill="none">
        <path
          d="M12 16.5c0-1.6 1.3-3 3-3h12c2.8 0 5 2.2 5 5v29c-1.4-1.6-3.4-2.5-5.6-2.5H15a3 3 0 0 1-3-3v-25.5Zm40 0c0-1.6-1.3-3-3-3H37c-2.8 0-5 2.2-5 5v29c1.4-1.6 3.4-2.5 5.6-2.5H49a3 3 0 0 0 3-3v-25.5Z"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="24" r="2.2" fill="currentColor" />
        <circle cx="42" cy="24" r="2.2" fill="currentColor" />
        <circle cx="22" cy="31.5" r="2.2" fill="currentColor" />
        <circle cx="42" cy="31.5" r="2.2" fill="currentColor" />
        <circle cx="22" cy="39" r="2.2" fill="currentColor" />
        <circle cx="42" cy="39" r="2.2" fill="currentColor" />
      </svg>
    </span>
  );
}
