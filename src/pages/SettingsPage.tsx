import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { InstallCard } from '@/components/pwa/InstallCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useProgress } from '@/context/ProgressContext';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { CURATED_MODELS } from '@/data/models';
import { useOnline } from '@/hooks/useOnline';
import { usePageTitle } from '@/hooks/usePageTitle';
import { APP_VERSION } from '@/lib/constants';
import { AI_ERROR_MESSAGES, AiError, testConnection } from '@/services/ai/geminiClient';
import {
  getKeyStorageMode,
  getMaskedHint,
  removeKey,
  saveKey,
  type KeyStorageMode,
} from '@/services/apiKeyStore';
import {
  applyImportBundle,
  clearAllAppData,
  exportDataJson,
  formatBackupFilename,
  parseImportData,
  resetProjectStorage,
  type ImportSummary,
} from '@/services/storageService';
import type { ExportBundle, FontScale, ThemePref } from '@/types';

const THEME_OPTIONS = [
  { value: 'dark' as const, label: 'Dark' },
  { value: 'light' as const, label: 'Light' },
  { value: 'system' as const, label: 'System' },
];

const SCALE_OPTIONS = [
  { value: 100 as const, label: '100%' },
  { value: 110 as const, label: '110%' },
  { value: 125 as const, label: '125%' },
];

type PendingConfirm =
  | 'remove-key'
  | 'reset-progress'
  | 'clear-history'
  | 'clear-project'
  | 'clear-all'
  | null;

export default function SettingsPage() {
  usePageTitle('Settings');
  const { settings, theme, model, fontScale, setTheme, setModel, setFontScale, replaceSettings } =
    useSettings();
  const { progress, resetProgress, clearAttempts, replaceProgress } = useProgress();
  const { showToast } = useToast();
  const online = useOnline();

  // API key state (never prefilled from storage)
  const [keyMode, setKeyMode] = useState<KeyStorageMode>(() => getKeyStorageMode());
  const [keyHint, setKeyHint] = useState<string | null>(() => getMaskedHint());
  const [editingKey, setEditingKey] = useState(() => !getMaskedHint());
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [rememberKey, setRememberKey] = useState(true);
  const [keyError, setKeyError] = useState<string | null>(null);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Model state
  const isCurated = CURATED_MODELS.some((m) => m.id === model);
  const [customModel, setCustomModel] = useState(isCurated ? '' : model);

  // Data state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    bundle: ExportBundle;
    summary: ImportSummary;
    filename: string;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConfirm>(null);
  const [clearAllChecked, setClearAllChecked] = useState(false);

  const refreshKeyStatus = () => {
    const mode = getKeyStorageMode();
    const hint = getMaskedHint();
    setKeyMode(mode);
    setKeyHint(hint);
  };

  const handleSaveKey = () => {
    const clean = keyInput.trim();
    setKeyError(null);
    setTestResult(null);
    if (!clean) {
      setKeyError('Paste your Gemini API key before saving.');
      return;
    }
    if (clean.length < 16) {
      setKeyError('That looks too short for a Gemini API key.');
      return;
    }
    saveKey(clean, rememberKey);
    setKeyInput('');
    setShowKey(false);
    setEditingKey(false);
    refreshKeyStatus();
    showToast({ message: 'API key saved', variant: 'success' });
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const candidate = editingKey && keyInput.trim() ? keyInput.trim() : undefined;
      const res = await testConnection(model, { overrideKey: candidate });
      setTestResult({ ok: true, text: `Connected to ${res.modelId}` });
    } catch (err) {
      const msg =
        err instanceof AiError ? AI_ERROR_MESSAGES[err.code] || err.message : 'Connection failed.';
      setTestResult({ ok: false, text: msg });
    } finally {
      setTesting(false);
    }
  };

  const handleExport = () => {
    const json = exportDataJson({ settings, progress });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = formatBackupFilename();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast({
      message: 'Backup downloaded. Your API key was not included.',
      variant: 'success',
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseImportData(text);
      if (!parsed.ok) {
        setImportError(parsed.error);
        return;
      }
      setPendingImport({
        bundle: parsed.bundle,
        summary: parsed.summary,
        filename: file.name,
      });
    } catch {
      setImportError('Could not read the selected file.');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    applyImportBundle(pendingImport.bundle);
    replaceSettings(pendingImport.bundle.settings);
    replaceProgress(pendingImport.bundle.progress);
    setPendingImport(null);
    showToast({ message: 'Backup restored.', variant: 'success' });
  };

  const handleConfirmAction = () => {
    if (confirmAction === 'remove-key') {
      removeKey();
      setKeyInput('');
      setEditingKey(true);
      setTestResult(null);
      refreshKeyStatus();
      showToast({ message: 'API key removed.', variant: 'info' });
    } else if (confirmAction === 'reset-progress') {
      resetProgress();
      showToast({ message: 'Progress reset.', variant: 'info' });
    } else if (confirmAction === 'clear-history') {
      clearAttempts();
      showToast({ message: 'Quiz history cleared.', variant: 'info' });
    } else if (confirmAction === 'clear-project') {
      resetProjectStorage();
      showToast({ message: 'Project-II data cleared.', variant: 'info' });
    } else if (confirmAction === 'clear-all') {
      clearAllAppData();
      window.location.hash = '#/';
      window.location.reload();
      return;
    }
    setConfirmAction(null);
    setClearAllChecked(false);
  };

  const hasSavedKey = keyMode !== 'none' && keyHint !== null;
  const canTest = (hasSavedKey || keyInput.trim().length > 0) && !testing;

  return (
    <AppShell header={<TopHeader title="Settings" hideOnDesktop />}>
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-tight">
          Settings
        </h1>

        {/* AI Quizzer · API key */}
        <Card className="space-y-4">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-fg">AI Quizzer · Gemini API key</h2>
              <p className="mt-0.5 text-sm text-muted">
                Bring your own key to enable AI quizzes and Project-II viva practice.
              </p>
            </div>
          </div>

          {!editingKey && hasSavedKey ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-fg">
                    Saved key: <code className="font-mono">{keyHint}</code>
                  </p>
                  <p className="text-xs text-muted">
                    {keyMode === 'local' ? 'Remembered on this device' : 'This session only'}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setKeyInput('');
                    setKeyError(null);
                    setEditingKey(true);
                  }}
                >
                  Replace key
                </Button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={testing}
                  disabled={!canTest}
                  onClick={() => {
                    void handleTestConnection();
                  }}
                >
                  {testing ? 'Testing…' : 'Test connection'}
                </Button>
                <Button variant="danger" size="sm" onClick={() => setConfirmAction('remove-key')}>
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="gemini-key-input" className="block text-sm font-semibold text-fg">
                  Gemini API key
                </label>
                <div className="relative flex items-center">
                  <input
                    id="gemini-key-input"
                    type={showKey ? 'text' : 'password'}
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      setKeyError(null);
                    }}
                    autoComplete="off"
                    spellCheck={false}
                    inputMode="text"
                    placeholder={hasSavedKey ? `Key saved (${keyHint}) — enter new key` : 'AIza…'}
                    className="min-h-11 w-full rounded-xl border border-line bg-surface-2 pr-12 pl-3.5 font-mono text-base text-fg placeholder:font-sans placeholder:text-muted/70"
                  />
                  <IconButton
                    label={showKey ? 'Hide API key' : 'Show API key'}
                    aria-pressed={showKey}
                    onClick={() => setShowKey((prev) => !prev)}
                    className="absolute right-0.5"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4 text-muted" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted" aria-hidden="true" />
                    )}
                  </IconButton>
                </div>
                {keyError && (
                  <p role="alert" className="text-xs text-danger">
                    {keyError}
                  </p>
                )}
              </div>

              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-fg">
                <input
                  type="checkbox"
                  checked={rememberKey}
                  onChange={(e) => setRememberKey(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--accent-solid)]"
                />
                <span>
                  <span className="font-semibold">Remember on this device</span>
                  <span className="block text-xs text-muted">
                    Unchecked: kept only until you close this tab (session storage).
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap gap-2.5">
                <Button variant="primary" onClick={handleSaveKey}>
                  Save key
                </Button>
                <Button
                  variant="secondary"
                  loading={testing}
                  disabled={!canTest}
                  onClick={() => {
                    void handleTestConnection();
                  }}
                >
                  {testing ? 'Testing…' : 'Test connection'}
                </Button>
                {hasSavedKey && (
                  <Button variant="ghost" onClick={() => setEditingKey(false)}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          )}

          {testResult && (
            <p
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 text-sm font-medium ${
                testResult.ok ? 'text-success' : 'text-danger'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{testResult.text}</span>
            </p>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 p-3 text-xs leading-relaxed text-muted">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div className="space-y-1">
              <p>
                Stored only in this browser and sent directly to Google&apos;s Gemini API. Browser
                storage is <strong className="text-fg">not encrypted</strong> — anyone with access
                to this device or browser profile can read it. Don&apos;t save keys on shared
                computers.
              </p>
              <p>
                Tip: create a dedicated key restricted to the Generative Language API and your
                site&apos;s HTTP referrer, with budget alerts enabled.{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent underline"
                >
                  Google AI Studio
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </p>
            </div>
          </div>
        </Card>

        {/* Model */}
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-fg">Model</h2>
            <p className="mt-0.5 text-sm text-muted">
              Availability and free-tier quotas depend on your Google account.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="model-select" className="block text-sm font-semibold text-fg">
              Preset model
            </label>
            <select
              id="model-select"
              value={isCurated ? model : '__custom__'}
              onChange={(e) => {
                const val = e.target.value;
                if (val !== '__custom__') {
                  setModel(val);
                  setCustomModel('');
                }
              }}
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-base text-fg"
            >
              {CURATED_MODELS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.id})
                </option>
              ))}
              {!isCurated && <option value="__custom__">Custom: {model}</option>}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-model-input" className="block text-sm font-semibold text-fg">
              Custom model ID <span className="font-normal text-muted">(optional)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="custom-model-input"
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="e.g. gemini-3.8-flash"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 font-mono text-base text-fg placeholder:font-sans placeholder:text-muted/70"
              />
              <Button
                variant="secondary"
                disabled={customModel.trim().length === 0}
                onClick={() => {
                  setModel(customModel.trim());
                  showToast({ message: `Model set to ${customModel.trim()}`, variant: 'info' });
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        </Card>

        {/* Appearance */}
        <Card className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-fg">Appearance</h2>
            <p className="mt-0.5 text-sm text-muted">
              Choose your theme and reading text size. Changes save immediately.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-fg">Theme</span>
            <SegmentedControl<ThemePref>
              ariaLabel="Theme"
              options={THEME_OPTIONS}
              value={theme}
              onChange={setTheme}
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-fg">Text size</span>
            <SegmentedControl<FontScale>
              ariaLabel="Text size"
              options={SCALE_OPTIONS}
              value={fontScale}
              onChange={setFontScale}
            />
          </div>
        </Card>

        {/* Data & backups */}
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-fg">Data &amp; backups</h2>
            <p className="mt-0.5 text-sm text-muted">
              Export or restore your progress, quiz history, and Project-II workspace. Your API key
              is never included in exports.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleExport}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export data
            </Button>
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import data
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import backup JSON file"
              onChange={(e) => {
                void handleImportFile(e);
              }}
            />
          </div>

          {importError && (
            <p role="alert" className="flex items-center gap-2 text-sm text-danger">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{importError}</span>
            </p>
          )}

          <div className="divide-y divide-line border-t border-line pt-1">
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-fg">Reset module progress &amp; quiz history</span>
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('reset-progress')}>
                Reset progress
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-fg">Clear quiz attempt history</span>
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('clear-history')}>
                Clear history
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-fg">Clear Project-II workspace</span>
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('clear-project')}>
                Clear project
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-fg">Remove all local data &amp; API key</span>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setClearAllChecked(false);
                  setConfirmAction('clear-all');
                }}
              >
                Clear all data
              </Button>
            </div>
          </div>
        </Card>

        {/* App & About */}
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-fg">App &amp; install</h2>
          <InstallCard variant="row" />
          <p className="text-sm text-muted">
            Version {APP_VERSION} · Status: {online ? 'Online' : 'Offline — all notes work offline'}
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-bold text-fg">About &amp; disclaimers</h2>
          <p className="text-sm leading-relaxed text-fg">
            Unofficial study aid for BCA Semester VI. Not affiliated with Brainware University.
            Notes and AI quizzes can make mistakes — always verify with the official syllabus, your
            textbooks, and your instructor.
          </p>
          <p className="text-xs leading-relaxed text-muted">
            No accounts, no backend server, no analytics, and no tracking. Data leaves your device
            only when you start an AI quiz or viva request using your own Gemini key.
          </p>
        </Card>
      </div>

      <Dialog
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        title="Restore backup?"
        description={pendingImport ? `File: ${pendingImport.filename}` : undefined}
        initialFocusRef={cancelBtnRef}
      >
        {pendingImport && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-fg">
              This backup has {pendingImport.summary.completedModules} completed modules,{' '}
              {pendingImport.summary.quizAttempts} quiz attempts,{' '}
              {pendingImport.summary.milestones} milestones, {pendingImport.summary.workLogs} work
              logs, and {pendingImport.summary.expenses} expenses. Replace your current data?
            </p>
            <div className="flex justify-end gap-3">
              <Button ref={cancelBtnRef} variant="secondary" onClick={() => setPendingImport(null)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleConfirmImport}>
                Replace data
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={confirmAction !== null}
        onClose={() => {
          setConfirmAction(null);
          setClearAllChecked(false);
        }}
        title={
          confirmAction === 'remove-key'
            ? 'Remove API key?'
            : confirmAction === 'reset-progress'
              ? 'Reset progress?'
              : confirmAction === 'clear-history'
                ? 'Clear quiz history?'
                : confirmAction === 'clear-project'
                  ? 'Clear Project-II data?'
                  : 'Clear all app data?'
        }
        description={
          confirmAction === 'remove-key'
            ? "AI quizzes won't work until you add a key again."
            : confirmAction === 'reset-progress'
              ? 'This clears completed modules and quiz history. Project-II data stays.'
              : confirmAction === 'clear-history'
                ? 'This removes your saved quiz attempts. Completed modules stay.'
                : confirmAction === 'clear-project'
                  ? 'This resets your Project-II title, milestones, logs, expenses, and viva history.'
                  : 'This removes progress, quiz history, Project-II data, settings, and your API key from this browser. Export a backup first.'
        }
        initialFocusRef={cancelBtnRef}
      >
        <div className="space-y-4">
          {confirmAction === 'clear-all' && (
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm text-fg">
              <input
                type="checkbox"
                checked={clearAllChecked}
                onChange={(e) => setClearAllChecked(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--accent-solid)]"
              />
              <span>
                I understand this deletes my local progress, project data, and API key.
              </span>
            </label>
          )}
          <div className="flex justify-end gap-3">
            <Button
              ref={cancelBtnRef}
              variant="secondary"
              onClick={() => {
                setConfirmAction(null);
                setClearAllChecked(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={confirmAction === 'clear-all' && !clearAllChecked}
              onClick={handleConfirmAction}
            >
              {confirmAction === 'remove-key'
                ? 'Remove key'
                : confirmAction === 'reset-progress'
                  ? 'Reset progress'
                  : confirmAction === 'clear-history'
                    ? 'Clear history'
                    : confirmAction === 'clear-project'
                      ? 'Clear project'
                      : 'Clear all data'}
            </Button>
          </div>
        </div>
      </Dialog>
    </AppShell>
  );
}
