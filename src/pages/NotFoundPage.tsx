import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <AppShell>
      <div className="flex min-h-[60dvh] items-center justify-center py-8">
        <Card className="flex w-full max-w-md flex-col items-center px-6 py-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-accent">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-fg">Page not found</h1>
          <p className="mt-2 text-sm text-muted">
            That link doesn&apos;t match any subject or module.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent-solid px-5 py-2.5 text-base font-semibold text-accent-on-solid hover:bg-[var(--accent-hover)]"
            >
              Go to Subjects
            </Link>
            <Link
              to="/quiz"
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-base font-semibold text-fg hover:bg-surface-2"
            >
              Open AI Quiz
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
