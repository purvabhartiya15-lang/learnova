import { useState } from 'react';
import { Search } from 'lucide-react';
import { ConceptNode, FacultyInterventionRow, QuizAttemptRecord } from '../types';
import { AccessibilityAdoptionChart, CohortRiskChart } from './AnalyticsCharts';

interface FacultySectionProps {
  cohort: FacultyInterventionRow[];
  onUpdateStatus: (id: string, next: FacultyInterventionRow['status']) => void;
  attempts: QuizAttemptRecord[];
  concepts: ConceptNode[];
  misconceptionCounts: Record<string, number>;
}

export function FacultySection({
  cohort,
  onUpdateStatus,
  attempts,
  concepts,
  misconceptionCounts,
}: FacultySectionProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | FacultyInterventionRow['status']>('All');

  const openCount = cohort.filter((r) => r.status === 'Open').length;
  const overconfCount = cohort.filter((r) => r.calibrationRisk === 'Overconfident Error').length;
  const accessUsersCount = cohort.filter((r) => r.accessibilityNeeds !== 'Standard Defaults').length;
  const liveErrorsCount = attempts.filter((a) => !a.isCorrect).length;
  const liveOverconfidentCount = attempts.filter((a) => !a.isCorrect && a.confidence === 'high').length;

  const filtered = cohort.filter((row) => {
    const matchesStatus = statusFilter === 'All' || row.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      row.studentCode.toLowerCase().includes(q) ||
      row.bottleneckConcept.toLowerCase().includes(q) ||
      row.recurringMisconception.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  // Aggregate misconception frequency combining baseline cohort + live session
  const bottleneckData = concepts
    .map((c) => {
      const cohortHits = cohort.filter((r) => r.bottleneckConcept.includes(c.title.split(' ')[0])).length;
      const liveHits = misconceptionCounts[c.commonMisconception.id] ?? 0;
      return {
        id: c.id,
        label: c.code,
        title: c.title,
        hits: cohortHits * 3 + liveHits,
        liveHits,
      };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 6);

  const maxHits = Math.max(1, ...bottleneckData.map((d) => d.hits));

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-1.5">
        <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
          Instructor Insights
        </p>
        <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight leading-tight">
          Faculty Insights &amp; Early Academic Intervention
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Solves the instructor blind-spot flaw of individual-only courseware by aggregating recurring mal-rules, confidence calibration risks, and accessibility adoption before midterms. Illustrative cohort rows are paired live with your current session attempts.
        </p>
      </div>

      {/* Unboxed KPI Row with tabular numerals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-5 border-y border-[var(--border-hairline)]">
        <div>
          <div className="text-xs text-[var(--ink-muted)]">Open Intervention Flags</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{openCount}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">Active anonymized learners</div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">Overconfident Errors</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-[var(--warning)]">
            {overconfCount}
          </div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">High confidence + wrong answer</div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">Custom Access Profiles</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {accessUsersCount}/{cohort.length}
          </div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">Saved assistive preferences</div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">Your Live Session Errors</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{liveErrorsCount}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">Synced into bottleneck chart</div>
        </div>
      </div>

      {/* Bottleneck Horizontal SVG Chart */}
      <section className="surface-card rounded-2xl p-6 space-y-4" aria-labelledby="bottleneck-heading">
        <div>
          <h2 id="bottleneck-heading" className="text-base font-semibold">
            Prerequisite Bottlenecks Across Cohort (Weighted Error Incidents)
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Helps faculty decide which 15-minute review topic unlocks the entire class next lecture.
          </p>
        </div>

        <div className="space-y-3 pt-1">
          {bottleneckData.map((row) => {
            const pct = Math.max(4, Math.round((row.hits / maxHits) * 100));
            return (
              <div key={row.id} className="grid grid-cols-12 gap-3 items-center text-xs">
                <div className="col-span-5 sm:col-span-4 truncate">
                  <span className="font-mono text-[var(--ink-muted)] mr-1.5">{row.label}</span>
                  <span className="font-medium">{row.title}</span>
                </div>
                <div className="col-span-5 sm:col-span-6 h-5 bg-[var(--surface-muted)] rounded-md overflow-hidden">
                  <div
                    className="h-full rounded-md transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundImage:
                        row.liveHits > 0
                          ? 'linear-gradient(90deg, #b76e00 0%, #c84032 100%)'
                          : 'linear-gradient(90deg, #3f67d5 0%, #7da0f5 100%)',
                    }}
                    role="img"
                    aria-label={`${row.title}: ${row.hits} weighted error incidents`}
                  />
                </div>
                <div className="col-span-2 text-right font-mono tabular-nums text-[var(--ink-muted)]">
                  {row.hits} {row.liveHits > 0 ? `(+${row.liveHits})` : ''}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Secondary Visual Analytics Row: Risk Distribution + Accessibility Adoption */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-6 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Calibration Risk Breakdown
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Distribution of cohort flags synced with your live session&apos;s overconfident errors.
            </p>
          </div>
          <CohortRiskChart
            cohort={cohort}
            liveOverconfidentCount={liveOverconfidentCount}
          />
        </section>

        <section className="lg:col-span-6 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Accessibility Profile Adoption
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Ensures faculty handouts and exam formats match active student assistive preferences.
            </p>
          </div>
          <AccessibilityAdoptionChart cohort={cohort} />
        </section>
      </div>

      {/* Intervention Roster Table */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student code or concept..."
              aria-label="Filter intervention roster"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)]">
            {(['All', 'Open', 'Scheduled', 'Resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[780px]">
            <thead>
              <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-semibold">
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Bottleneck &amp; Mal-Rule</th>
                <th className="py-3 px-4">Calibration Risk</th>
                <th className="py-3 px-4">Access Profile</th>
                <th className="py-3 px-4 text-right">Status Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-[var(--ink-muted)]">
                    No cohort records match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-semibold">{row.studentCode}</div>
                      <div className="text-[var(--ink-muted)]">{row.track}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--ink)]">{row.bottleneckConcept}</div>
                      <div className="text-[var(--ink-muted)] mt-0.5">
                        {row.recurringMisconception} ({row.attemptsCount} attempts)
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium">{row.calibrationRisk}</td>
                    <td className="py-3.5 px-4 text-[var(--ink-muted)]">{row.accessibilityNeeds}</td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        aria-label={`Update status for ${row.studentCode}`}
                        value={row.status}
                        onChange={(e) =>
                          onUpdateStatus(row.id, e.target.value as FacultyInterventionRow['status'])
                        }
                        className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] text-xs font-medium"
                      >
                        <option value="Open">Open</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
