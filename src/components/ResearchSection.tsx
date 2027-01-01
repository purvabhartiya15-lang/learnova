import { ExternalLink, CheckCircle2 } from 'lucide-react';
import { RESEARCH_PAPERS } from '../data/research';

const WCAG_CHECKLIST = [
  {
    criterion: 'WCAG 2.2 AA / AAA Contrast Themes',
    detail:
      'Three persistent themes (Light, Dark, High-Contrast Black/White/Yellow) with zero color-only state indicators.',
  },
  {
    criterion: 'Keyboard-Operable Interactive Schematics',
    detail:
      'All concept graph nodes, tabs, sliders, and modals support Tab, Enter, Space, Escape, and Alt shortcut navigation.',
  },
  {
    criterion: 'Screen-Reader Live Announcements',
    detail:
      'Dedicated polite aria-live region announces quiz diagnostics, theme switches, voice events, and AI updates dynamically.',
  },
  {
    criterion: 'Multi-Modal Speech & Live Captions',
    detail:
      'Web Speech API read-aloud narration (adjustable speed), spoken equation alternatives, voice dictation, and live caption strip.',
  },
  {
    criterion: 'Neurodivergent & Low-Vision Support',
    detail:
      'Root text scaling (100%–140%), dyslexia-friendly tracking/line-height toggle, and reduced-motion enforcement.',
  },
  {
    criterion: 'Persistent Preference Storage',
    detail:
      'All accessibility defaults save automatically across reloads so learners never have to reconfigure assistive settings.',
  },
];

export function ResearchSection() {
  return (
    <div className="space-y-12">
      <div className="max-w-2xl space-y-1.5">
        <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
          Evidence &amp; Accessibility
        </p>
        <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight leading-tight">
          Learning Science &amp; Accessibility Standards
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Peer-reviewed literature shaping LearnNova&apos;s adaptive pedagogy, misconception diagnostics, and inclusive interface design.
        </p>
      </div>

      {/* Verified 4 Papers Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-label="Selected academic papers">
        {RESEARCH_PAPERS.map((paper, idx) => {
          const accents = [
            { bg: 'bg-[#e6eefc]/70 dark:bg-[#3f67d5]/15', text: 'text-[#284290] dark:text-[#9bb6fa]' },
            { bg: 'bg-[#efedfd]/80 dark:bg-[#6c5de8]/15', text: 'text-[#4e3fc4] dark:text-[#c7c0fa]' },
            { bg: 'bg-[#e8f5ee]/80 dark:bg-[#2a784f]/15', text: 'text-[#236341] dark:text-[#7ed4a7]' },
            { bg: 'bg-[#fdf6e7]/90 dark:bg-[#b76e00]/15', text: 'text-[#9a5c00] dark:text-[#f5c46b]' },
          ][idx % 4];
          return (
          <article key={paper.number} className="surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col">
            <div className={`px-6 py-3 ${accents.bg} border-b border-[var(--border-hairline)] flex items-center justify-between text-xs font-mono font-semibold`}>
              <span className={accents.text}>Study {paper.number}</span>
              <span className="text-[var(--ink-muted)]">{paper.year}</span>
            </div>
            <div className="p-6 flex flex-col gap-3 flex-1">
            <h2 className="text-base font-semibold leading-snug tracking-tight">
              {paper.title}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {paper.authors} · {paper.venue}
            </p>
            <p className="text-xs text-[var(--ink)] leading-relaxed">{paper.summary}</p>
            <div className="pt-3 mt-auto border-t border-[var(--border-hairline)] space-y-2.5">
              <p className="text-xs text-[var(--ink-muted)]">
                <strong className="text-[var(--ink)]">How we applied it: </strong>
                {paper.designImplication}
              </p>
              <a
                href={paper.doiOrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                <span>{paper.doiLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            </div>
          </article>
          );
        })}
      </section>

      {/* Accessibility Engineering Checklist */}
      <section className="surface-card rounded-2xl p-6 space-y-5" aria-labelledby="wcag-heading">
        <div>
          <h2 id="wcag-heading" className="text-lg font-semibold tracking-tight">
            Accessibility Architecture &amp; Compliance
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Designed from day one to avoid the exclusion barriers documented in scoping reviews of AI higher-education tools.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {WCAG_CHECKLIST.map((item) => (
            <div key={item.criterion} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--success)]" />
              <div className="space-y-1">
                <div className="text-xs font-semibold">{item.criterion}</div>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
