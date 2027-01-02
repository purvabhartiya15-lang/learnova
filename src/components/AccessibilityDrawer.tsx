import { useEffect, useRef } from 'react';
import {
  X,
  Sun,
  Moon,
  Contrast,
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Keyboard,
} from 'lucide-react';
import { AccessibilitySettings, ContrastTheme, TextScale } from '../types';

interface AccessibilityDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
  onReset: () => void;
  listening: boolean;
  voiceSupported: boolean;
  lastVoiceCommand: string;
  onToggleVoice: () => void;
  onReadSummary: () => void;
}

const TEXT_SCALES: TextScale[] = [100, 112, 125, 140];

const THEMES: { id: ContrastTheme; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'high-contrast', label: 'High Contrast', icon: Contrast },
];

export function AccessibilityDrawer({
  open,
  onClose,
  settings,
  onChange,
  onReset,
  listening,
  voiceSupported,
  lastVoiceCommand,
  onToggleVoice,
  onReadSummary,
}: AccessibilityDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border-l border-[var(--border-hairline)] p-6 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <h2 id="a11y-drawer-title" className="text-lg font-semibold tracking-tight">
              Accessibility &amp; Voice Controls
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Settings persist automatically across sessions and tabs.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--surface-muted)] transition-colors"
            aria-label="Close accessibility controls"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contrast Theme */}
        <section className="space-y-3" aria-label="Color contrast theme">
          <div className="text-sm font-semibold">Color &amp; Contrast Theme</div>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map(({ id, label, icon: Icon }) => {
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ ...settings, theme: id })}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'btn-accent-solid border-transparent'
                      : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border-hairline)] hover:border-[var(--accent)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            High Contrast meets WCAG AAA legibility with crisp black, white, and yellow focus states.
          </p>
        </section>

        {/* Text Size */}
        <section className="space-y-3" aria-label="Text size scaling">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Adjustable Text Size</span>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
              {settings.textScale}%
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {TEXT_SCALES.map((scale) => {
              const active = settings.textScale === scale;
              return (
                <button
                  key={scale}
                  type="button"
                  onClick={() => onChange({ ...settings, textScale: scale })}
                  aria-pressed={active}
                  className={`py-2 px-3 rounded-xl border text-xs font-mono tabular-nums font-medium transition-colors ${
                    active
                      ? 'btn-accent-solid border-transparent'
                      : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border-hairline)] hover:border-[var(--accent)]'
                  }`}
                >
                  {scale}%
                </button>
              );
            })}
          </div>
        </section>

        {/* Reading & Motion Toggles */}
        <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
          <div className="text-sm font-semibold">Reading &amp; Sensory Preferences</div>

          <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
            <span>
              <span className="block text-sm font-medium">Dyslexia-Friendly Spacing</span>
              <span className="block text-xs text-[var(--ink-muted)] mt-0.5">
                Increases letter spacing, word spacing, and line height.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.dyslexiaSpacing}
              onChange={(e) => onChange({ ...settings, dyslexiaSpacing: e.target.checked })}
              className="mt-1 h-5 w-5 accent-[var(--accent)]"
            />
          </label>

          <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
            <span>
              <span className="block text-sm font-medium">Reduce Motion</span>
              <span className="block text-xs text-[var(--ink-muted)] mt-0.5">
                Minimizes transitions and animation effects across the workspace.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => onChange({ ...settings, reduceMotion: e.target.checked })}
              className="mt-1 h-5 w-5 accent-[var(--accent)]"
            />
          </label>

          <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
            <span>
              <span className="block text-sm font-medium">Always Show Caption Strip</span>
              <span className="block text-xs text-[var(--ink-muted)] mt-0.5">
                Displays live captions for spoken lessons and voice commands.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.showCaptions}
              onChange={(e) => onChange({ ...settings, showCaptions: e.target.checked })}
              className="mt-1 h-5 w-5 accent-[var(--accent)]"
            />
          </label>
        </section>

        {/* Speech Controls */}
        <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
          <div className="text-sm font-semibold">Voice Commands &amp; Screen Narration</div>

          <div className="space-y-2">
            <label htmlFor="tts-rate-slider" className="flex items-center justify-between text-xs">
              <span className="font-medium">Read-Aloud Speech Rate</span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                {settings.readAloudRate.toFixed(1)}x
              </span>
            </label>
            <input
              id="tts-rate-slider"
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={settings.readAloudRate}
              onChange={(e) =>
                onChange({ ...settings, readAloudRate: parseFloat(e.target.value) })
              }
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              disabled={!voiceSupported}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                listening
                  ? 'bg-[#c84032] text-white border-[#c84032]'
                  : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border-hairline)] hover:border-[var(--accent)] disabled:opacity-50'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{listening ? 'Stop Listening' : 'Start Voice Commands'}</span>
            </button>

            <button
              type="button"
              onClick={onReadSummary}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--border-hairline)] bg-[var(--surface-muted)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              <span>Read Current View</span>
            </button>
          </div>

          {!voiceSupported && (
            <p className="text-xs text-[var(--ink-muted)]">
              Voice recognition is unavailable in this browser; full keyboard shortcuts and Read-Aloud remain active.
            </p>
          )}

          {lastVoiceCommand && (
            <div className="p-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-hairline)] text-xs">
              <span className="font-semibold">Last Voice Event: </span>
              <span className="text-[var(--ink-muted)]">{lastVoiceCommand}</span>
            </div>
          )}

          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Try saying: &ldquo;go to learn&rdquo;, &ldquo;open roadmap&rdquo;, &ldquo;open progress&rdquo;,
            &ldquo;dark mode&rdquo;, &ldquo;high contrast&rdquo;, &ldquo;bigger text&rdquo;, or &ldquo;read page&rdquo;.
          </p>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Keyboard className="w-4 h-4" />
            <span>Keyboard Navigation Shortcuts</span>
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
            <dt className="font-mono text-[var(--ink-muted)]">Alt + A</dt>
            <dd>Toggle Accessibility Panel</dd>
            <dt className="font-mono text-[var(--ink-muted)]">Alt + V</dt>
            <dd>Toggle Voice Commands</dd>
            <dt className="font-mono text-[var(--ink-muted)]">Alt + 1–5</dt>
            <dd>Switch Primary Views</dd>
            <dt className="font-mono text-[var(--ink-muted)]">Escape</dt>
            <dd>Close Open Drawer</dd>
          </dl>
        </section>

        <div className="mt-auto pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cta-vibrant cta-primary px-4 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
