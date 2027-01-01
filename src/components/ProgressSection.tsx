import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Download,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Printer,
  BarChart3,
} from 'lucide-react';
import {
  AcademicYear,
  ConceptNode,
  ConceptStatus,
  EngineeringTrack,
  QuizAttemptRecord,
} from '../types';
import {
  AccuracyTrendChart,
  AnalyticalProgressChart,
  CalibrationMatrixChart,
  MasteryRadarChart,
  ReadinessArc,
  TrackBreakdownChart,
} from './AnalyticsCharts';

interface ProgressSectionProps {
  studentName: string;
  yearLevel: AcademicYear;
  onChangeYearLevel: (next: AcademicYear) => void;
  tracks: EngineeringTrack[];
  concepts: ConceptNode[];
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  misconceptionCounts: Record<string, number>;
  attempts: QuizAttemptRecord[];
  bookmarkedIds: string[];
  onToggleBookmark: (conceptId: string) => void;
  onOpenConcept: (concept: ConceptNode) => void;
  onStartQuiz: () => void;
  onLoadSampleAttempts: () => void;
  onClearHistory: () => void;
}

const YEAR_OPTIONS: { value: AcademicYear; desc: string }[] = [
  { value: '1st Year', desc: 'Intuitive visual foundations & guided steps' },
  { value: '2nd Year', desc: 'Core theory, derivations & analysis' },
  { value: '3rd Year', desc: 'Applied modeling & multi-subject synthesis' },
  { value: '4th Year', desc: 'System-level design & engineering trade-offs' },
];

const TARGET_OPTIONS = [
  { value: 70, label: '70% Pass' },
  { value: 80, label: '80% Honors' },
  { value: 90, label: '90% Mastery' },
];

export function ProgressSection({
  studentName,
  yearLevel,
  onChangeYearLevel,
  tracks,
  concepts,
  masteryByConcept,
  statusByConcept,
  misconceptionCounts,
  attempts,
  bookmarkedIds,
  onToggleBookmark,
  onOpenConcept,
  onStartQuiz,
  onLoadSampleAttempts,
  onClearHistory,
}: ProgressSectionProps) {
  const [targetThreshold, setTargetThreshold] = useState<number>(80);

  const avgMastery = Math.round(
    concepts.reduce((sum, c) => sum + (masteryByConcept[c.id] ?? 0), 0) /
      Math.max(1, concepts.length)
  );
  const atTargetCount = concepts.filter(
    (c) => (masteryByConcept[c.id] ?? 0) >= targetThreshold
  ).length;
  const correctAttempts = attempts.filter((a) => a.isCorrect).length;
  const accuracy = attempts.length > 0 ? Math.round((correctAttempts / attempts.length) * 100) : 0;
  const overconfidentErrors = attempts.filter(
    (a) => !a.isCorrect && a.confidence === 'high'
  ).length;

  const isSampleActive = attempts.some((a) => a.id.startsWith('sample-'));

  // Priority queue: Prerequisite Gaps first, then Needs Review, then Unlocked Next
  const priorityQueue = [...concepts]
    .filter((c) => (masteryByConcept[c.id] ?? 0) < targetThreshold)
    .sort((a, b) => {
      const rank = (s: ConceptStatus) =>
        s === 'gap' ? 0 : s === 'review' ? 1 : s === 'next' ? 2 : 3;
      const ra = rank(statusByConcept[a.id] ?? 'next');
      const rb = rank(statusByConcept[b.id] ?? 'next');
      if (ra !== rb) return ra - rb;
      return (
        (masteryByConcept[a.id] ?? 0) -
        (masteryByConcept[b.id] ?? 0)
      );
    })
    .slice(0, 4);

  const recurringMisconceptions = concepts
    .map((c) => ({
      concept: c,
      count: misconceptionCounts[c.commonMisconception.id] ?? 0,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const bookmarkedConcepts = concepts.filter((c) => bookmarkedIds.includes(c.id));

  function handleExportCsv() {
    const header = ['Timestamp', 'Concept', 'Result', 'Confidence', 'Misconception'];
    const rows = attempts.map((a) => [
      a.timestamp,
      `"${a.conceptTitle.replace(/"/g, '""')}"`,
      a.isCorrect ? 'Correct' : 'Incorrect',
      a.confidence,
      `"${(a.misconceptionTitle || 'None').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `learnova-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      {/* Header + Academic Year Level + Report Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
            Student Analytics
          </p>
          <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight leading-tight">
            My Progress &amp; Study Analytics
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Visual readiness profile for <strong className="text-[var(--ink)]">{studentName}</strong> ({yearLevel}) — compare mastery against your target benchmark, spot overconfident blind spots, and export a professor-ready report.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 no-print">
          <div className="space-y-1">
            <label htmlFor="progress-year" className="block text-xs font-semibold text-[var(--ink)]">
              Academic Year
            </label>
            <select
              id="progress-year"
              value={yearLevel}
              onChange={(e) => onChangeYearLevel(e.target.value as AcademicYear)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]"
            >
              {YEAR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value} — {opt.desc}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip with Radial Readiness Gauge */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 py-5 border-y border-[var(--border-hairline)] items-center">
        <div className="flex items-center gap-4 lg:col-span-2">
          <ReadinessArc
            percent={avgMastery}
            target={targetThreshold}
            size={84}
            label="Overall Concept Readiness"
          />
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--ink)]">Readiness Target</div>
            <div
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] no-print"
              role="group"
              aria-label="Target mastery threshold"
            >
              {TARGET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTargetThreshold(opt.value)}
                  aria-pressed={targetThreshold === opt.value}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    targetThreshold === opt.value
                      ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] font-semibold'
                      : 'text-[var(--ink-muted)] border border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
              {atTargetCount}/{concepts.length} concepts ≥ {targetThreshold}%
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--ink-muted)]">Diagnostic Accuracy</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {attempts.length > 0 ? `${accuracy}%` : '—'}
          </div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">
            {attempts.length} total check{attempts.length === 1 ? '' : 's'}
            {isSampleActive ? ' (includes sample)' : ''}
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--ink-muted)]">Overconfident Errors</div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              overconfidentErrors > 0 ? 'text-[var(--warning)]' : ''
            }`}
          >
            {overconfidentErrors}
          </div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">High confidence + wrong</div>
        </div>

        <div>
          <div className="text-xs text-[var(--ink-muted)]">Saved for Review</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {bookmarkedConcepts.length}
          </div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">Bookmarked concepts</div>
        </div>
      </div>

      {/* Hero Centerpiece: Multi-Series Analytical Progress Graph */}
      <section className="surface-card rounded-2xl p-6 space-y-4" aria-labelledby="analytical-progress-heading">
        <div>
          <h2 id="analytical-progress-heading" className="text-base font-semibold tracking-tight">
            Analytical Progress Graph
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Track session outcomes alongside your overall mastery curve, or switch to Baseline vs. Current to inspect growth on every concept.
          </p>
        </div>
        <AnalyticalProgressChart
          concepts={concepts}
          masteryByConcept={masteryByConcept}
          attempts={attempts}
          targetThreshold={targetThreshold}
          onSelectConcept={onOpenConcept}
          onLoadSampleAttempts={onLoadSampleAttempts}
        />
      </section>

      {/* Primary Visual Analytics Row: Mastery Radar + Accuracy Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-6 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Concept Mastery Profile
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Hover or click any concept node to jump straight to its lesson and close gaps below {targetThreshold}%.
              </p>
            </div>
          </div>
          <MasteryRadarChart
            concepts={concepts}
            masteryByConcept={masteryByConcept}
            statusByConcept={statusByConcept}
            targetThreshold={targetThreshold}
            onSelectConcept={onOpenConcept}
          />
        </section>

        <section className="lg:col-span-6 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Diagnostic Accuracy Trajectory
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Cumulative quiz performance tracked attempt-by-attempt against your {targetThreshold}% benchmark.
              </p>
            </div>
            {attempts.length === 0 && (
              <button
                type="button"
                onClick={onLoadSampleAttempts}
                className="no-print inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Load Sample Session</span>
              </button>
            )}
          </div>
          <AccuracyTrendChart attempts={attempts} targetThreshold={targetThreshold} />
        </section>
      </div>

      {/* Secondary Visual Analytics Row: Confidence Calibration + Track Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Confidence vs. Accuracy Calibration Matrix
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Separates genuine mastery from lucky guesses and high-confidence blind spots.
            </p>
          </div>
          <CalibrationMatrixChart attempts={attempts} />
        </section>

        <section className="lg:col-span-5 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Track Readiness Breakdown
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              How each engineering track stacks up against your {targetThreshold}% goal.
            </p>
          </div>
          <TrackBreakdownChart
            tracks={tracks}
            concepts={concepts}
            masteryByConcept={masteryByConcept}
            statusByConcept={statusByConcept}
            targetThreshold={targetThreshold}
          />
        </section>
      </div>

      {/* 2-Column Actionable Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Priority Queue */}
        <section className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">What to Study Next</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Ordered from prerequisite gaps below {targetThreshold}% upward—calibrated for {yearLevel} explanations.
            </p>
          </div>

          {priorityQueue.length === 0 ? (
            <p className="text-sm text-[var(--success)] font-medium py-4">
              Every built-in concept meets or exceeds your {targetThreshold}% target! Raise the target benchmark or generate a custom syllabus roadmap.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {priorityQueue.map((c) => {
                const st = statusByConcept[c.id] ?? 'next';
                const pct = masteryByConcept[c.id] ?? 0;
                const gapPts = Math.max(0, targetThreshold - pct);
                return (
                  <div
                    key={c.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-mono">{c.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className={st === 'gap' ? 'text-[var(--warning)] font-semibold' : ''}>
                          {st === 'gap'
                            ? 'Prerequisite Gap'
                            : st === 'review'
                              ? 'Needs Review'
                              : 'Next Up'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {pct}% ({gapPts} pts to goal)
                        </span>
                      </div>
                      <div className="text-sm font-semibold">{c.title}</div>
                      <div className="text-xs text-[var(--ink-muted)] line-clamp-1">
                        {c.whyRecommended}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenConcept(c)}
                      className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Review</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Misconceptions & Bookmarks */}
        <div className="lg:col-span-5 space-y-6">
          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold tracking-tight">Saved for Review</h2>
            {bookmarkedConcepts.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Click <strong>Save</strong> on any lesson in Learn to build a quick exam checklist here.
              </p>
            ) : (
              <ul className="space-y-2">
                {bookmarkedConcepts.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0 border-[var(--border-hairline)]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenConcept(c)}
                      className="font-medium text-left hover:text-[var(--accent)] hover:underline truncate"
                    >
                      {c.code}: {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(c.id)}
                      aria-label={`Remove bookmark for ${c.title}`}
                      className="no-print p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] shrink-0"
                    >
                      <Bookmark className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold tracking-tight">Recurring Misconceptions</h2>
            {recurringMisconceptions.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                No recurring mistakes logged yet. Complete diagnostic checks in Learn to detect patterns automatically.
              </p>
            ) : (
              <ul className="space-y-3">
                {recurringMisconceptions.map(({ concept, count }) => (
                  <li key={concept.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--warning)] inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{concept.commonMisconception.title}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)] shrink-0">
                        {count}x
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenConcept(concept)}
                      className="no-print text-[var(--accent)] hover:underline"
                    >
                      Open {concept.code} fix →
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Diagnostic Attempt History Table */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Diagnostic Attempt History</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {isSampleActive
                ? 'Currently showing clearly marked sample entries so you can preview analytics. Clear anytime to record real attempts only.'
                : 'Export your log as CSV to share with a professor, TA, or study partner.'}
            </p>
          </div>
          {attempts.length > 0 && (
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs font-semibold hover:border-[var(--accent)] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--ink-muted)] hover:text-[var(--danger)] transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {attempts.length === 0 ? (
          <div className="p-10 text-center space-y-3 no-print">
            <p className="text-sm text-[var(--ink-muted)]">
              You haven&apos;t taken any diagnostic checks yet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartQuiz}
                className="cta-vibrant cta-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold"
              >
                <span>Start First Diagnostic</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onLoadSampleAttempts}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-semibold hover:border-[var(--accent)] transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Preview With Sample Data</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[680px]">
              <thead>
                <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] font-semibold text-[var(--ink-muted)]">
                  <th className="py-3 px-4">Concept</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-4">Detected Misconception</th>
                  <th className="py-3 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {[...attempts].reverse().slice(0, 25).map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[var(--ink)]">
                      {a.conceptTitle}
                      {a.id.startsWith('sample-') && (
                        <span className="ml-2 text-[10px] font-mono text-[var(--ink-muted)]">
                          (sample)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {a.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-[var(--success)] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[var(--warning)] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Review Needed
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 capitalize text-[var(--ink-muted)]">{a.confidence}</td>
                    <td className="py-3 px-4 text-[var(--ink-muted)]">
                      {a.misconceptionTitle || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--ink-muted)]">
                      {new Date(a.timestamp).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
