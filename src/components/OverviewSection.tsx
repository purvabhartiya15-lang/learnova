import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import { CONCEPT_NODES, ENGINEERING_TRACKS } from '../data/curriculum';
import { PLATFORM_FLAWS_RESEARCH } from '../data/research';
import { AppTab, ConfidenceLevel, ConceptStatus, PlatformFlawItem } from '../types';
import { CapabilityComparisonMatrix, ReadinessArc } from './AnalyticsCharts';
import { FIELD_CASE_PRESETS } from './ProblemSolverSection';

interface OverviewSectionProps {
  onNavigate: (tab: AppTab, trackId?: string, focusConceptId?: string) => void;
  onOpenAccessibility: () => void;
  onOpenSolverCase: (caseId: string) => void;
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  totalAttempts: number;
}

type FlawFilter = 'All' | PlatformFlawItem['category'];

const PREVIEW_OPTIONS = [
  {
    id: 'scalar',
    label: '150 ohm (30 + 80 + 40)',
    correct: false,
    trace:
      'Mal-rule caught: scalar addition ignores the 90° phase shift between resistance and reactance. Routed back to Complex Algebra & Phasor vectors.',
  },
  {
    id: 'vector',
    label: '50 ohm (√(30² + (80 − 40)²))',
    correct: true,
    trace:
      'Verified: inductive (+j80) and capacitive (−j40) reactances oppose each other, yielding net +j40 ohm in quadrature with 30 ohm.',
  },
];

const LEARNING_STEPS = [
  {
    index: '01',
    title: 'Diagnose root gaps',
    accent: '#3f67d5',
    bgClass: 'bg-[#e6eefc] dark:bg-[#3f67d5]/20',
    textClass: 'text-[#284290] dark:text-[#b4ccfb]',
    body: 'Instead of repeating isolated drills after a wrong answer, LearnNova traces upstream through prerequisite dependencies to pinpoint the exact foundation gap.',
  },
  {
    index: '02',
    title: 'Adapt every explanation',
    accent: '#6c5de8',
    bgClass: 'bg-[#efedfd] dark:bg-[#6c5de8]/20',
    textClass: 'text-[#4e3fc4] dark:text-[#c7c0fa]',
    body: 'Switch between concise briefs, step-by-step derivations, interactive SVG labs, industry cases, and audio narration—automatically calibrated to your academic year.',
  },
  {
    index: '03',
    title: 'Verify true mastery',
    accent: '#2a784f',
    bgClass: 'bg-[#e8f5ee] dark:bg-[#2a784f]/20',
    textClass: 'text-[#236341] dark:text-[#7ed4a7]',
    body: 'Pair multiple-choice checks with confidence calibration and open-ended written reasoning, eliminating lucky guesses and blind spots before exams.',
  },
];

const TRACK_THEME: Record<
  string,
  {
    primary: string;
    secondary: string;
    bannerBg: string;
    barColor: string;
    labelColor: string;
  }
> = {
  circuits: {
    primary: '#3f67d5',
    secondary: '#6c5de8',
    bannerBg: 'bg-[#f4f7fe] dark:bg-[#3f67d5]/10',
    barColor: 'linear-gradient(90deg, #3f67d5, #6c8ef0)',
    labelColor: 'text-[#284290] dark:text-[#9bb6fa]',
  },
  statics: {
    primary: '#b76e00',
    secondary: '#3f67d5',
    bannerBg: 'bg-[#fdf8ee] dark:bg-[#b76e00]/10',
    barColor: 'linear-gradient(90deg, #b76e00, #e59b20)',
    labelColor: 'text-[#9a5c00] dark:text-[#f5c46b]',
  },
  control: {
    primary: '#2a784f',
    secondary: '#3f67d5',
    bannerBg: 'bg-[#f1f9f4] dark:bg-[#2a784f]/10',
    barColor: 'linear-gradient(90deg, #2a784f, #46a06f)',
    labelColor: 'text-[#236341] dark:text-[#7ed4a7]',
  },
};

function TrackSchematic({ trackId }: { trackId: string }) {
  const t = TRACK_THEME[trackId] ?? TRACK_THEME.circuits;
  if (trackId === 'circuits') {
    return (
      <svg viewBox="0 0 260 64" className="w-full h-16" aria-hidden="true" fill="none">
        <line x1="0" y1="32" x2="260" y2="32" stroke="var(--border-hairline)" strokeWidth="1" />
        <line x1="0" y1="12" x2="260" y2="12" stroke="var(--border-hairline)" strokeWidth="0.7" strokeDasharray="3 4" />
        <line x1="0" y1="52" x2="260" y2="52" stroke="var(--border-hairline)" strokeWidth="0.7" strokeDasharray="3 4" />
        <path
          d="M0 32 C 18 6, 36 6, 54 32 C 72 58, 90 58, 108 32 C 126 6, 144 6, 162 32 C 180 58, 198 58, 216 32 C 234 6, 252 6, 260 22"
          stroke={t.primary}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M0 44 C 22 14, 44 14, 66 36 C 88 58, 110 50, 132 28 C 154 8, 176 12, 198 36 C 220 58, 240 50, 260 32"
          stroke={t.secondary}
          strokeWidth="1.6"
          strokeDasharray="4 3"
          opacity="0.85"
        />
        <circle cx="108" cy="32" r="4" fill={t.primary} />
        <circle cx="216" cy="32" r="4" fill={t.secondary} />
      </svg>
    );
  }
  if (trackId === 'statics') {
    return (
      <svg viewBox="0 0 260 64" className="w-full h-16" aria-hidden="true" fill="none">
        <line x1="16" y1="46" x2="244" y2="46" stroke="var(--border-hairline)" strokeWidth="1.5" />
        <path
          d="M 16 46 Q 130 -8 244 46"
          fill={t.primary}
          fillOpacity="0.18"
          stroke={t.primary}
          strokeWidth="2.3"
        />
        <line x1="130" y1="19" x2="130" y2="46" stroke={t.secondary} strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="130" cy="19" r="4" fill={t.secondary} />
        <polygon points="16,46 10,56 22,56" fill={t.primary} opacity="0.7" />
        <circle cx="244" cy="51" r="4.5" stroke={t.primary} strokeWidth="1.6" opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 64" className="w-full h-16" aria-hidden="true" fill="none">
      <line x1="14" y1="54" x2="248" y2="54" stroke="var(--border-hairline)" strokeWidth="1" />
      <line x1="14" y1="14" x2="248" y2="14" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4 4" />
      <path
        d="M 14 54 C 34 54, 42 18, 72 20 C 98 22, 118 14, 154 14 L 248 14"
        stroke={t.primary}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M 14 54 C 46 46, 68 30, 96 22 C 130 14, 180 14, 248 14"
        stroke={t.secondary}
        strokeWidth="1.6"
        strokeDasharray="4 3"
        opacity="0.85"
      />
      <circle cx="72" cy="20" r="4" fill={t.primary} />
      <line x1="72" y1="20" x2="72" y2="54" stroke="var(--border-hairline)" strokeWidth="1" strokeDasharray="2 3" />
    </svg>
  );
}

export function OverviewSection({
  onNavigate,
  onOpenAccessibility,
  onOpenSolverCase,
  masteryByConcept,
  statusByConcept,
  totalAttempts,
}: OverviewSectionProps) {
  const [previewChoice, setPreviewChoice] = useState<string>('scalar');
  const [previewConfidence, setPreviewConfidence] = useState<ConfidenceLevel>('high');
  const [flawFilter, setFlawFilter] = useState<FlawFilter>('All');
  const [compareView, setCompareView] = useState<'matrix' | 'audit'>('matrix');

  const avgMastery = Math.round(
    CONCEPT_NODES.reduce((s, c) => s + (masteryByConcept[c.id] ?? 0), 0) /
      Math.max(1, CONCEPT_NODES.length)
  );
  const masteredCount = CONCEPT_NODES.filter(
    (c) => (statusByConcept[c.id] ?? 'next') === 'mastered'
  ).length;
  const topGap = [...CONCEPT_NODES].sort(
    (a, b) =>
      (masteryByConcept[a.id] ?? 0) -
      (masteryByConcept[b.id] ?? 0)
  )[0];

  const selectedPreview =
    PREVIEW_OPTIONS.find((o) => o.id === previewChoice) ?? PREVIEW_OPTIONS[0];

  const filteredFlaws =
    flawFilter === 'All'
      ? PLATFORM_FLAWS_RESEARCH
      : PLATFORM_FLAWS_RESEARCH.filter((f) => f.category === flawFilter);

  return (
    <div className="space-y-20 pb-12">
      {/* Full-Bleed Centered Jamworks-Style Hero */}
      <section className="jw-hero-pastel w-full border-b border-[var(--border-hairline)]/60">
        <div className="max-w-[960px] mx-auto px-5 sm:px-8 pt-20 pb-16 sm:pt-28 sm:pb-24 md:pt-32 md:pb-28 text-center flex flex-col items-center">
          <p className="text-xs sm:text-[13px] font-semibold tracking-[0.04em] text-[var(--accent)] mb-6">
            Adaptive Engineering Education
          </p>

          <h1 className="jw-hero-title text-balance">
            Solve real problems.
            <br />
            Master first principles.
          </h1>

          <p className="mt-7 text-[16px] sm:text-[18px] text-[var(--ink-muted)] max-w-[600px] mx-auto leading-[1.65] font-normal">
            Diagnose authentic field incidents—from factory power-factor drops to structural cracking—trace the exact math or physics gap behind them, and build lasting mastery with adaptive labs and accessible tutoring.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('solver')}
              className="cta-vibrant cta-primary inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-[15px] font-semibold whitespace-nowrap"
            >
              <span>Open Problem Solver</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learn', 'circuits', 'phasors')}
              className="jw-pill inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-[15px] font-semibold whitespace-nowrap"
            >
              Start Diagnostic Quiz
            </button>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[var(--ink-muted)]">
            <span className="font-mono tabular-nums text-[var(--ink)] font-medium">
              3 interactive tracks
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[var(--ink)] font-medium">
              5 lesson formats
            </span>
            <span aria-hidden="true">·</span>
            <span>Year 1–4 AI calibration</span>
            <span aria-hidden="true">·</span>
            <span>WCAG AAA ready</span>
          </div>
        </div>
      </section>

      {/* Centered Product Showcase Below Hero (Live Diagnostic Preview + Readiness Snapshot) */}
      <div className="max-w-[1340px] mx-auto px-4 sm:px-7 space-y-20">
        <section className="max-w-[920px] mx-auto space-y-6" aria-label="Interactive diagnostic preview">
          <div className="relative flex flex-col">
            <div
              className="blueprint-dots absolute -inset-2.5 rounded-3xl pointer-events-none opacity-75"
              aria-hidden="true"
            />
            <div className="relative surface-card rounded-2xl overflow-hidden flex flex-col flex-1">
              <div className="px-6 py-4 bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-[var(--accent)] font-semibold">
                    EE-104 · Live Diagnostic Preview
                  </div>
                  <div className="text-sm font-semibold mt-0.5">
                    Try how LearnNova catches an AC impedance error
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                  {totalAttempts > 0 ? `${totalAttempts} logged` : 'Interactive'}
                </span>
              </div>

              <div className="p-6 flex flex-col justify-between gap-5 flex-1">
                <div className="space-y-4">
                  <p className="text-sm font-medium leading-relaxed">
                    A series AC circuit has <span className="font-mono">R = 30 Ω</span>,{' '}
                    <span className="font-mono">X_L = 80 Ω</span>, and{' '}
                    <span className="font-mono">X_C = 40 Ω</span>. What is{' '}
                    <span className="font-mono">|Z|</span>?
                  </p>

                  <div className="space-y-2.5" role="radiogroup" aria-label="Sample impedance question">
                    {PREVIEW_OPTIONS.map((opt) => {
                      const active = previewChoice === opt.id;
                      const activeTone = opt.correct
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-amber-500 bg-amber-500/10';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setPreviewChoice(opt.id)}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-between gap-3 ${
                            active
                              ? `${activeTone} text-[var(--ink)]`
                              : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="text-[11px] font-mono font-semibold">
                            {active ? 'Selected' : 'Select'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs pt-1">
                    <span className="text-[var(--ink-muted)] font-medium">Your confidence:</span>
                    <div className="jw-tab-track flex items-center gap-1 p-1 rounded-lg">
                      {(['low', 'moderate', 'high'] as ConfidenceLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setPreviewConfidence(lvl)}
                          aria-pressed={previewConfidence === lvl}
                          className={`px-3 py-1 rounded-md text-xs capitalize transition-colors ${
                            previewConfidence === lvl
                              ? 'jw-tab-active font-semibold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)] font-medium'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Instant Explainable Diagnostic Output */}
                <div
                  role="status"
                  className={`rounded-xl p-4 border text-xs space-y-2 transition-colors ${
                    selectedPreview.correct
                      ? 'border-emerald-500/50 bg-emerald-500/8'
                      : 'border-amber-500/50 bg-amber-500/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      {selectedPreview.correct ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                          <span>Concept Verified — Ready for RLC Resonance</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                          <span>
                            {previewConfidence === 'high'
                              ? 'Overconfident Error Flagged'
                              : 'Prerequisite Gap Flagged'}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{selectedPreview.trace}</p>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        'learn',
                        'circuits',
                        selectedPreview.correct ? 'rlc-resonance' : 'phasors'
                      )
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-2)] hover:underline pt-1"
                  >
                    <span>
                      {selectedPreview.correct
                        ? 'Open RLC Resonance Lab'
                        : 'Fix Phasors Prerequisite Now'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Learning Readiness Snapshot Strip (JamA11y crisp flat card) */}
          <div className="surface-card rounded-2xl overflow-hidden">
          <div className="p-5 sm:px-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <ReadinessArc
                percent={avgMastery}
                target={80}
                size={76}
                label="Current Track Readiness"
              />
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[var(--accent)]">
                  Your Live Readiness Snapshot
                </div>
                <div className="text-base font-semibold tracking-tight">
                  {masteredCount} of {CONCEPT_NODES.length} core concepts mastered
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Top priority:{' '}
                  <strong className="text-[var(--ink)]">
                    {topGap.code} {topGap.title}
                  </strong>{' '}
                  <span className="font-mono tabular-nums text-[var(--warning)] font-semibold">
                    ({masteryByConcept[topGap.id] ?? 0}%)
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="jw-pill px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap"
              >
                Open Progress Graphs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learn', topGap.trackId, topGap.id)}
                className="cta-vibrant cta-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap"
              >
                <span>Resume {topGap.code}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          </div>
        </section>

      {/* Real-World Failures You Can Solve Today */}
      <section className="space-y-6 pt-10 border-t border-[var(--border-hairline)]" aria-labelledby="real-cases-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[var(--accent-2)]">
              Applied Field Cases
            </p>
            <h2 id="real-cases-heading" className="text-2xl font-bold tracking-tight mt-1">
              Real-World Problems You Can Diagnose Right Now
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Launch any real incident inside the Problem Solver to get a physical root-cause brief, equations, safety trade-offs, and the exact lesson behind it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('solver')}
            className="text-xs font-semibold text-[var(--accent-2)] hover:underline whitespace-nowrap"
          >
            Paste your own problem →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {[FIELD_CASE_PRESETS[0], FIELD_CASE_PRESETS[2], FIELD_CASE_PRESETS[3]].map((c) => (
            <article
              key={c.id}
              className="surface-card surface-card-interactive rounded-2xl p-6 flex flex-col gap-3 h-full"
            >
              <div className={`text-[11px] font-mono font-semibold ${c.toneText}`}>
                {c.discipline}
              </div>
              <h3 className="text-base font-semibold tracking-tight leading-snug">
                {c.label}
              </h3>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-3 flex-1">
                {c.problemStatement}
              </p>
              <div className="pt-3 mt-auto border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[var(--ink-muted)] truncate max-w-[180px]">
                  {c.constraints.split(',')[0]}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSolverCase(c.id)}
                  className={`inline-flex items-center gap-1 font-semibold hover:underline whitespace-nowrap shrink-0 ${c.toneText}`}
                >
                  <span>Solve Case</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Color-Coded 3-Step Adaptive Learning Loop */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-10 border-t border-[var(--border-hairline)]">
        {LEARNING_STEPS.map((step) => (
          <div key={step.index} className="surface-card rounded-2xl p-6 space-y-3">
            <div
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl font-mono text-xs font-bold tabular-nums ${step.bgClass} ${step.textClass}`}
            >
              {step.index}
            </div>
            <h2 className="text-base font-semibold tracking-tight">{step.title}</h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{step.body}</p>
          </div>
        ))}
      </section>

      {/* Interactive Engineering Tracks Showcase with distinct track color identity */}
      <section className="space-y-6" aria-labelledby="tracks-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="tracks-heading" className="text-2xl font-bold tracking-tight">
              Interactive Engineering Tracks
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Jump straight into a curated curriculum with live simulations, or paste your own university syllabus in Roadmap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="text-xs font-semibold text-[var(--accent-2)] hover:underline whitespace-nowrap"
          >
            Bring your own syllabus →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {ENGINEERING_TRACKS.map((track) => {
            const theme = TRACK_THEME[track.id] ?? TRACK_THEME.circuits;
            const trackConcepts = CONCEPT_NODES.filter((c) => track.conceptIds.includes(c.id));
            const avg = Math.round(
              trackConcepts.reduce(
                (sum, c) => sum + (masteryByConcept[c.id] ?? 0),
                0
              ) / Math.max(1, trackConcepts.length)
            );
            return (
              <article
                key={track.id}
                className="surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col h-full"
              >
                {/* Distinct colorful SVG schematic banner */}
                <div className={`px-5 pt-5 pb-3 border-b border-[var(--border-hairline)] ${theme.bannerBg}`}>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className={`font-semibold ${theme.labelColor}`}>{track.department}</span>
                    <span className="font-mono tabular-nums font-bold text-[var(--ink)]">
                      {avg}%
                    </span>
                  </div>
                  <TrackSchematic trackId={track.id} />
                </div>

                <div className="p-6 flex flex-col gap-4 flex-1">
                  <div className="space-y-1.5 flex-1">
                    <h3 className="text-lg font-semibold tracking-tight leading-snug">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {track.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 mt-auto border-t border-[var(--border-hairline)]">
                    <div className="w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${avg}%`,
                          backgroundImage: theme.barColor,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--ink-muted)] font-mono tabular-nums">
                        {trackConcepts.length} concepts · {track.questions.length} checks
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('learn', track.id, track.conceptIds[0])}
                        className={`inline-flex items-center gap-1 font-semibold hover:underline whitespace-nowrap shrink-0 ${theme.labelColor}`}
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Product Differentiation: How LearnNova Fixes Existing Platform Flaws */}
      <section className="space-y-6" aria-labelledby="compare-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 id="compare-heading" className="text-2xl font-bold tracking-tight">
              Built to Solve Where Existing Learning Platforms Fall Short
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1.5">
              Grounded in published reviews of ALEKS, Knewton Alta, Khanmigo, Century Tech, MOOCs, and standard LMS tools.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="jw-tab-track flex items-center gap-1 p-1 rounded-xl"
              role="group"
              aria-label="Comparison view mode"
            >
              <button
                type="button"
                onClick={() => setCompareView('matrix')}
                aria-pressed={compareView === 'matrix'}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  compareView === 'matrix'
                    ? 'jw-tab-active'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Feature Matrix
              </button>
              <button
                type="button"
                onClick={() => setCompareView('audit')}
                aria-pressed={compareView === 'audit'}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  compareView === 'audit'
                    ? 'jw-tab-active'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Detailed Audit
              </button>
            </div>

            {compareView === 'audit' && (
              <div
                className="jw-tab-track flex flex-wrap items-center gap-1 p-1 rounded-xl"
                role="tablist"
                aria-label="Filter comparison by area"
              >
                {(['All', 'Pedagogy', 'Accessibility', 'Assessment', 'Explainability'] as FlawFilter[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={flawFilter === cat}
                      onClick={() => setFlawFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        flawFilter === cat
                          ? 'jw-tab-active'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {compareView === 'matrix' ? (
          <CapabilityComparisonMatrix />
        ) : (
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--ink-muted)]">
                    <th className="py-3.5 px-4 w-[28%]">Limitation in Older Platforms</th>
                    <th className="py-3.5 px-4 w-[26%]">Why It Hurts Learners</th>
                    <th className="py-3.5 px-4 w-[32%]">How LearnNova Fixes It</th>
                    <th className="py-3.5 px-4 text-right w-[14%]">Try Live</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                  {filteredFlaws.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--surface-muted)]/60 transition-colors align-top"
                    >
                      <td className="py-4 px-4 space-y-1">
                        <div className="font-semibold text-[var(--ink)] text-[13px] leading-snug">
                          {item.flawTitle}
                        </div>
                        <div className="text-[var(--ink-muted)]">
                          {item.category} · {item.affectedPlatforms}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-[var(--ink-muted)] leading-relaxed">
                        {item.impactOnStudents}
                      </td>
                      <td className="py-4 px-4 text-[var(--ink)] leading-relaxed">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--success)]" />
                          <span>{item.learnNovaFix}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate(item.targetTab)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-2)] hover:underline whitespace-nowrap"
                        >
                          <span>{item.targetActionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Signature Jamworks Blue-Indigo Accessibility Callout Band */}
      <section className="hero-navy auth-grid-bg rounded-2xl text-white px-7 py-9 md:px-11 md:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-[#dbe7fe]">Inclusive by design</p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Accessibility settings that stay with you everywhere
          </h2>
          <p className="text-sm text-white/85 leading-relaxed">
            Switch to WCAG AAA high contrast, adjust text scaling up to 140%, enable dyslexia-friendly spacing, reduce motion, navigate by keyboard shortcuts, or control views with live voice commands and captions.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAccessibility}
          className="cta-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#284290] text-xs font-bold hover:bg-[#e6eefc] shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#3f67d5]" />
          <span>Customize Accessibility</span>
        </button>
      </section>
      </div>
    </div>
  );
}
