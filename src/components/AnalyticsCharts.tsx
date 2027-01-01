import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Circle,
  Minus,
} from 'lucide-react';
import {
  ConceptNode,
  ConceptStatus,
  CustomRoadmapModule,
  EngineeringTrack,
  FacultyInterventionRow,
  QuizAttemptRecord,
} from '../types';

/* -------------------------------------------------------------------------- */
/* 1. Radial Readiness Arc (Compact KPI Gauge for Overview & Progress)        */
/* -------------------------------------------------------------------------- */
interface ReadinessArcProps {
  percent: number;
  target?: number;
  size?: number;
  label?: string;
}

export function ReadinessArc({
  percent,
  target = 80,
  size = 84,
  label = 'Overall Readiness',
}: ReadinessArcProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  const color = clamped >= target ? 'var(--success)' : clamped >= 60 ? 'var(--accent)' : 'var(--warning)';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label}: ${clamped} percent`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-mono font-bold tabular-nums text-base leading-none text-[var(--ink)]">
          {clamped}%
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Concept Mastery Radar (Spider Chart with Interactive Target Ring)       */
/* -------------------------------------------------------------------------- */
interface MasteryRadarChartProps {
  concepts: ConceptNode[];
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  targetThreshold: number;
  onSelectConcept?: (concept: ConceptNode) => void;
}

export function MasteryRadarChart({
  concepts,
  masteryByConcept,
  statusByConcept,
  targetThreshold,
  onSelectConcept,
}: MasteryRadarChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const cx = 230;
  const cy = 160;
  const maxR = 98;
  const n = Math.max(3, concepts.length);

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointAt = (i: number, valuePct: number) => {
    const a = angleFor(i);
    const radius = (Math.max(0, Math.min(100, valuePct)) / 100) * maxR;
    return {
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius,
    };
  };
  const labelAt = (i: number, scale = 1.22) => {
    const a = angleFor(i);
    const radius = maxR * scale;
    return {
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius,
    };
  };

  const rings = [25, 50, 75, 100];
  const masteryPolygon = concepts
    .map((c, i) => {
      const p = pointAt(i, masteryByConcept[c.id] ?? 0);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const targetPolygon = concepts
    .map((_, i) => {
      const p = pointAt(i, targetThreshold);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const activeConcept = activeId
    ? concepts.find((c) => c.id === activeId) ?? null
    : concepts.reduce<ConceptNode | null>((lowest, c) => {
        if (!lowest) return c;
        const mC = masteryByConcept[c.id] ?? 0;
        const mL = masteryByConcept[lowest.id] ?? 0;
        return mC < mL ? c : lowest;
      }, null);

  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 460 320"
        className="w-full h-auto max-w-[460px] mx-auto"
        role="img"
        aria-label={`Radar chart comparing mastery across ${concepts.length} engineering concepts against a ${targetThreshold}% readiness benchmark`}
      >
        {/* Concentric grid polygons */}
        {rings.map((ring) => {
          const pts = concepts
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth={1}
            />
          );
        })}

        {/* Radial spoke axes */}
        {concepts.map((c, i) => {
          const outer = pointAt(i, 100);
          return (
            <line
              key={`spoke-${c.id}`}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="var(--border-hairline)"
              strokeWidth={1}
            />
          );
        })}

        {/* Target threshold ring */}
        <polygon
          points={targetPolygon}
          fill="none"
          stroke="var(--warning)"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />

        {/* Mastery filled shape */}
        <polygon
          points={masteryPolygon}
          fill="var(--accent-2)"
          fillOpacity={0.22}
          stroke="var(--accent-2)"
          strokeWidth={2.5}
        />

        {/* Ring numeric labels on vertical axis */}
        {[50, 100].map((ring) => (
          <text
            key={`lbl-${ring}`}
            x={cx + 5}
            y={cy - (ring / 100) * maxR + 3}
            fill="var(--ink-muted)"
            fontSize="9"
            className="font-mono tabular-nums"
          >
            {ring}%
          </text>
        ))}

        {/* Interactive vertices & code labels */}
        {concepts.map((c, i) => {
          const val = masteryByConcept[c.id] ?? 0;
          const st = statusByConcept[c.id] ?? 'next';
          const p = pointAt(i, val);
          const lblP = labelAt(i, i === 0 ? 1.26 : 1.22);
          const isActive = activeConcept?.id === c.id;
          const dotColor =
            val >= targetThreshold
              ? 'var(--success)'
              : st === 'gap'
                ? 'var(--warning)'
                : 'var(--accent)';
          const textAnchor =
            Math.abs(lblP.x - cx) < 18 ? 'middle' : lblP.x > cx ? 'start' : 'end';

          return (
            <g
              key={c.id}
              tabIndex={0}
              role="button"
              aria-label={`${c.code} ${c.title}: ${val}% mastery`}
              onMouseEnter={() => setActiveId(c.id)}
              onFocus={() => setActiveId(c.id)}
              onClick={() => {
                setActiveId(c.id);
                onSelectConcept?.(c);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectConcept?.(c);
                }
              }}
              className="cursor-pointer outline-none"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 7 : 4.5}
                fill={dotColor}
                stroke="var(--surface)"
                strokeWidth={2}
                style={{ transition: 'r 150ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
              <text
                x={lblP.x}
                y={lblP.y}
                textAnchor={textAnchor}
                dominantBaseline="middle"
                fontSize="10"
                fontWeight={isActive ? 700 : 500}
                fill={isActive ? 'var(--ink)' : 'var(--ink-muted)'}
                className="font-mono"
              >
                {c.code}
              </text>
              <text
                x={lblP.x}
                y={lblP.y + 12}
                textAnchor={textAnchor}
                dominantBaseline="middle"
                fontSize="9.5"
                fill={val >= targetThreshold ? 'var(--success)' : 'var(--ink-muted)'}
                className="font-mono tabular-nums"
              >
                {val}%
              </text>
            </g>
          );
        })}
      </svg>

      {/* Live legend & inspected concept readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div className="flex items-center gap-4 text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-[var(--accent)]" aria-hidden="true" />
            <span>Your Mastery</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-0 border-t-2 border-dashed border-[var(--warning)]"
              aria-hidden="true"
            />
            <span className="font-mono tabular-nums">Target {targetThreshold}%</span>
          </span>
        </div>

        {activeConcept && (
          <div className="text-[var(--ink)] font-medium truncate max-w-[260px]">
            <span className="font-mono text-[var(--ink-muted)] mr-1">{activeConcept.code}</span>
            <span>{activeConcept.title}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Diagnostic Accuracy Trajectory (Line + Area Trend Chart)                */
/* -------------------------------------------------------------------------- */
interface AccuracyTrendChartProps {
  attempts: QuizAttemptRecord[];
  targetThreshold: number;
}

export function AccuracyTrendChart({
  attempts,
  targetThreshold,
}: AccuracyTrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (attempts.length === 0) {
    return (
      <div className="h-[220px] flex flex-col items-center justify-center text-center px-4 rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--surface-muted)]/40">
        <p className="text-xs font-medium text-[var(--ink)]">
          No diagnostic trend yet
        </p>
        <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-xs">
          Complete quiz checks—or load the sample session above—to trace your cumulative accuracy over time.
        </p>
      </div>
    );
  }

  let runningCorrect = 0;
  const series = attempts.map((a, idx) => {
    if (a.isCorrect) runningCorrect += 1;
    return {
      idx,
      attempt: a,
      pct: Math.round((runningCorrect / (idx + 1)) * 100),
    };
  });

  const w = 480;
  const h = 210;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xFor = (i: number) =>
    series.length === 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW;
  const yFor = (pct: number) => padT + (1 - pct / 100) * plotH;

  const linePoints = series.map((s) => `${xFor(s.idx).toFixed(1)},${yFor(s.pct).toFixed(1)}`).join(' ');
  const areaPoints = [
    `${xFor(0).toFixed(1)},${(padT + plotH).toFixed(1)}`,
    ...series.map((s) => `${xFor(s.idx).toFixed(1)},${yFor(s.pct).toFixed(1)}`),
    `${xFor(series.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`,
  ].join(' ');

  const inspected = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1];
  const yTarget = yFor(targetThreshold);

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Cumulative accuracy trend across ${attempts.length} attempts, currently ${series[series.length - 1].pct}%`}
      >
        {/* Horizontal guide lines */}
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line
              x1={padL}
              y1={yFor(v)}
              x2={w - padR}
              y2={yFor(v)}
              stroke="var(--border-hairline)"
              strokeWidth={1}
            />
            <text
              x={padL - 8}
              y={yFor(v) + 3}
              textAnchor="end"
              fontSize="9.5"
              fill="var(--ink-muted)"
              className="font-mono tabular-nums"
            >
              {v}%
            </text>
          </g>
        ))}

        {/* Target reference line */}
        <line
          x1={padL}
          y1={yTarget}
          x2={w - padR}
          y2={yTarget}
          stroke="var(--warning)"
          strokeWidth={1.3}
          strokeDasharray="5 4"
        />
        <text
          x={w - padR}
          y={yTarget - 5}
          textAnchor="end"
          fontSize="9"
          fill="var(--warning)"
          className="font-mono tabular-nums"
        >
          Goal {targetThreshold}%
        </text>

        {/* Area fill */}
        {series.length > 1 && (
          <polygon points={areaPoints} fill="var(--accent)" fillOpacity={0.14} />
        )}

        {/* Trend line */}
        {series.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={linePoints}
          />
        )}

        {/* Interactive points */}
        {series.map((s) => {
          const isActive = inspected.idx === s.idx;
          return (
            <g
              key={s.attempt.id}
              tabIndex={0}
              role="button"
              aria-label={`Attempt ${s.idx + 1}: ${s.attempt.conceptTitle}, ${s.attempt.isCorrect ? 'Correct' : 'Incorrect'}, cumulative ${s.pct}%`}
              onMouseEnter={() => setHoverIdx(s.idx)}
              onFocus={() => setHoverIdx(s.idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer outline-none"
            >
              <circle cx={xFor(s.idx)} cy={yFor(s.pct)} r={12} fill="transparent" />
              <circle
                cx={xFor(s.idx)}
                cy={yFor(s.pct)}
                r={isActive ? 6 : 4}
                fill={s.attempt.isCorrect ? 'var(--success)' : 'var(--warning)'}
                stroke="var(--surface)"
                strokeWidth={2}
              />
            </g>
          );
        })}

        {/* X axis ticks */}
        <text
          x={padL}
          y={h - 8}
          fontSize="9.5"
          fill="var(--ink-muted)"
          className="font-mono tabular-nums"
        >
          Attempt 1
        </text>
        {series.length > 1 && (
          <text
            x={w - padR}
            y={h - 8}
            textAnchor="end"
            fontSize="9.5"
            fill="var(--ink-muted)"
            className="font-mono tabular-nums"
          >
            Attempt {series.length}
          </text>
        )}
      </svg>

      {/* Inspected attempt summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {inspected.attempt.isCorrect ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--success)] shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-[var(--warning)] shrink-0" />
          )}
          <span className="font-medium truncate">
            #{inspected.idx + 1}: {inspected.attempt.conceptTitle}
          </span>
          <span className="text-[var(--ink-muted)] capitalize">
            · {inspected.attempt.confidence} confidence
          </span>
        </div>
        <span className="font-mono font-semibold tabular-nums text-[var(--ink)] shrink-0">
          {inspected.pct}% cumulative
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Confidence vs. Accuracy Calibration Matrix (3x2 Heatmap Grid)           */
/* -------------------------------------------------------------------------- */
interface CalibrationMatrixChartProps {
  attempts: QuizAttemptRecord[];
}

export function CalibrationMatrixChart({ attempts }: CalibrationMatrixChartProps) {
  const levels: { key: 'low' | 'moderate' | 'high'; label: string }[] = [
    { key: 'low', label: 'Low Confidence' },
    { key: 'moderate', label: 'Moderate' },
    { key: 'high', label: 'High Confidence' },
  ];

  const count = (lvl: 'low' | 'moderate' | 'high', correct: boolean) =>
    attempts.filter((a) => a.confidence === lvl && a.isCorrect === correct).length;

  const total = Math.max(1, attempts.length);
  const maxCell = Math.max(
    1,
    ...levels.flatMap((l) => [count(l.key, true), count(l.key, false)])
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-12 gap-2 text-xs items-stretch">
        {/* Corner */}
        <div className="col-span-3" />
        {levels.map((l) => (
          <div
            key={l.key}
            className="col-span-3 text-center font-medium text-[var(--ink-muted)] pb-1"
          >
            {l.label}
          </div>
        ))}

        {/* Row: Correct */}
        <div className="col-span-3 flex items-center text-[var(--success)] font-semibold pr-2">
          Correct
        </div>
        {levels.map((l) => {
          const val = count(l.key, true);
          const alpha = val === 0 ? 0 : 0.14 + (val / maxCell) * 0.42;
          const caption =
            l.key === 'high' ? 'Verified Mastery' : l.key === 'low' ? 'Lucky / Unsure' : 'Developing';
          return (
            <div
              key={`c-${l.key}`}
              className="col-span-3 rounded-lg border border-[var(--border-hairline)] p-3 text-center flex flex-col justify-center"
              style={{
                backgroundColor: val > 0 ? `color-mix(in srgb, var(--success) ${Math.round(alpha * 100)}%, transparent)` : 'var(--surface-muted)',
              }}
              aria-label={`Correct with ${l.label}: ${val} attempts`}
            >
              <span className="font-mono font-bold tabular-nums text-lg text-[var(--ink)]">
                {val}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)] leading-tight mt-0.5">
                {attempts.length > 0 ? `${Math.round((val / total) * 100)}%` : caption}
              </span>
            </div>
          );
        })}

        {/* Row: Incorrect */}
        <div className="col-span-3 flex items-center text-[var(--warning)] font-semibold pr-2">
          Incorrect
        </div>
        {levels.map((l) => {
          const val = count(l.key, false);
          const alpha = val === 0 ? 0 : 0.14 + (val / maxCell) * 0.45;
          const isBlindSpot = l.key === 'high';
          const caption =
            isBlindSpot ? 'Blind Spot' : l.key === 'low' ? 'Known Gap' : 'Misconception';
          return (
            <div
              key={`w-${l.key}`}
              className="col-span-3 rounded-lg border p-3 text-center flex flex-col justify-center"
              style={{
                borderColor:
                  isBlindSpot && val > 0 ? 'var(--warning)' : 'var(--border-hairline)',
                backgroundColor:
                  val > 0
                    ? `color-mix(in srgb, ${isBlindSpot ? 'var(--danger)' : 'var(--warning)'} ${Math.round(alpha * 100)}%, transparent)`
                    : 'var(--surface-muted)',
              }}
              aria-label={`Incorrect with ${l.label}: ${val} attempts`}
            >
              <span className="font-mono font-bold tabular-nums text-lg text-[var(--ink)]">
                {val}
              </span>
              <span
                className={`text-[11px] leading-tight mt-0.5 ${
                  isBlindSpot && val > 0 ? 'font-semibold text-[var(--danger)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                {attempts.length > 0 ? `${Math.round((val / total) * 100)}%` : caption}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-hairline)]">
        High-confidence wrong answers indicate deeply rooted mal-rules—prioritize these before exam review.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Track Readiness Stacked Bar Breakdown                                   */
/* -------------------------------------------------------------------------- */
interface TrackBreakdownChartProps {
  tracks: EngineeringTrack[];
  concepts: ConceptNode[];
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  targetThreshold: number;
}

export function TrackBreakdownChart({
  tracks,
  concepts,
  masteryByConcept,
  statusByConcept,
  targetThreshold,
}: TrackBreakdownChartProps) {
  return (
    <div className="space-y-4">
      {tracks.map((track) => {
        const items = concepts.filter((c) => track.conceptIds.includes(c.id));
        const total = Math.max(1, items.length);
        const ready = items.filter((c) => (masteryByConcept[c.id] ?? 0) >= targetThreshold).length;
        const review = items.filter((c) => {
          const m = masteryByConcept[c.id] ?? 0;
          const st = statusByConcept[c.id] ?? 'next';
          return m < targetThreshold && st !== 'gap';
        }).length;
        const gap = items.filter((c) => {
          const m = masteryByConcept[c.id] ?? 0;
          const st = statusByConcept[c.id] ?? 'next';
          return m < targetThreshold && st === 'gap';
        }).length;
        const avg = Math.round(
          items.reduce((s, c) => s + (masteryByConcept[c.id] ?? 0), 0) / total
        );

        return (
          <div key={track.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-[var(--ink)]">{track.shortTitle}</span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                {avg}% avg · {ready}/{items.length} at target
              </span>
            </div>
            <div
              className="w-full h-3 rounded-full overflow-hidden flex bg-[var(--surface-muted)]"
              role="img"
              aria-label={`${track.shortTitle}: ${ready} at target, ${review} in review, ${gap} gap`}
            >
              {ready > 0 && (
                <div
                  style={{ width: `${(ready / total) * 100}%`, backgroundColor: 'var(--success)' }}
                  title={`${ready} concept(s) at target`}
                />
              )}
              {review > 0 && (
                <div
                  style={{ width: `${(review / total) * 100}%`, backgroundColor: 'var(--accent)' }}
                  title={`${review} concept(s) in progress`}
                />
              )}
              {gap > 0 && (
                <div
                  style={{ width: `${(gap / total) * 100}%`, backgroundColor: 'var(--warning)' }}
                  title={`${gap} prerequisite gap(s)`}
                />
              )}
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[var(--success)]" aria-hidden="true" />
          <span>Meets Target ({targetThreshold}%+)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent)]" aria-hidden="true" />
          <span>In Progress / Next</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[var(--warning)]" aria-hidden="true" />
          <span>Prerequisite Gap</span>
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Faculty Charts: Risk Distribution Donut & Accessibility Adoption Bars   */
/* -------------------------------------------------------------------------- */
interface CohortRiskChartProps {
  cohort: FacultyInterventionRow[];
  liveOverconfidentCount: number;
}

export function CohortRiskChart({
  cohort,
  liveOverconfidentCount,
}: CohortRiskChartProps) {
  const segments = [
    {
      label: 'Overconfident Error',
      value:
        cohort.filter((r) => r.calibrationRisk === 'Overconfident Error').length +
        liveOverconfidentCount,
      color: 'var(--danger)',
    },
    {
      label: 'Repeated Mal-Rule',
      value: cohort.filter((r) => r.calibrationRisk === 'Repeated Mal-Rule').length,
      color: 'var(--warning)',
    },
    {
      label: 'Hesitant Gap',
      value: cohort.filter((r) => r.calibrationRisk === 'Hesitant Gap').length,
      color: 'var(--accent)',
    },
  ];

  const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
  const r = 46;
  const c = 2 * Math.PI * r;
  let runningOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-32 h-32 shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label="Calibration risk distribution donut chart">
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--surface-muted)" strokeWidth={16} />
          {segments.map((seg) => {
            if (seg.value === 0) return null;
            const len = (seg.value / total) * c;
            const el = (
              <circle
                key={seg.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={16}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-runningOffset}
              />
            );
            runningOffset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono font-bold tabular-nums text-lg leading-none">{total}</span>
          <span className="text-[10px] text-[var(--ink-muted)] mt-0.5">flags</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-[var(--ink)]">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span>{seg.label}</span>
            </span>
            <span className="font-mono tabular-nums text-[var(--ink-muted)]">
              {seg.value} ({Math.round((seg.value / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccessibilityAdoptionChart({ cohort }: { cohort: FacultyInterventionRow[] }) {
  const categories = [
    { label: 'High Contrast / Text Scale', match: ['High Contrast', 'Text'] },
    { label: 'Screen Reader / Captions', match: ['Screen Reader', 'Captions'] },
    { label: 'Voice / Keyboard Only', match: ['Voice', 'Keyboard'] },
    { label: 'Dyslexia Spacing', match: ['Dyslexia'] },
    { label: 'Standard Defaults', match: ['Standard Defaults'] },
  ];

  const rows = categories.map((cat) => ({
    label: cat.label,
    count: cohort.filter((r) => cat.match.some((m) => r.accessibilityNeeds.includes(m))).length,
  }));
  const maxCount = Math.max(1, cohort.length);

  const barColors = [
    'var(--accent-2)',
    'var(--accent)',
    'var(--success)',
    'var(--warning)',
    'var(--ink-muted)',
  ];

  return (
    <div className="space-y-3">
      {rows.map((row, idx) => (
        <div key={row.label} className="space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--ink)]">{row.label}</span>
            <span className="font-mono tabular-nums text-[var(--ink-muted)]">
              {row.count}/{cohort.length} ({Math.round((row.count / maxCount) * 100)}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(row.count > 0 ? 6 : 0, (row.count / maxCount) * 100)}%`,
                backgroundColor: barColors[idx % barColors.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Roadmap Study Effort by Tier (Horizontal Stacked Allocation Bar)        */
/* -------------------------------------------------------------------------- */
export function CurriculumEffortChart({ modules }: { modules: CustomRoadmapModule[] }) {
  const tiers: { key: CustomRoadmapModule['tier']; color: string }[] = [
    { key: 'Foundation', color: 'var(--success)' },
    { key: 'Core Theory', color: 'var(--accent)' },
    { key: 'Analysis', color: 'var(--warning)' },
    { key: 'Application', color: 'var(--chart-4)' },
  ];

  const totals = tiers.map((t) => ({
    ...t,
    hours: modules
      .filter((m) => m.tier === t.key)
      .reduce((sum, m) => sum + m.estimatedHours, 0),
  }));
  const totalHours = Math.max(0.5, totals.reduce((s, t) => s + t.hours, 0));

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--ink)]">Study Time Allocation by Prerequisite Tier</span>
        <span className="font-mono tabular-nums text-[var(--ink-muted)]">
          {totalHours.toFixed(1).replace(/\.0$/, '')} hrs total
        </span>
      </div>
      <div
        className="w-full h-3.5 rounded-full overflow-hidden flex bg-[var(--surface-muted)] border border-[var(--border-hairline)]"
        role="img"
        aria-label="Study time distribution across Foundation, Core Theory, Analysis, and Application tiers"
      >
        {totals
          .filter((t) => t.hours > 0)
          .map((t) => (
            <div
              key={t.key}
              style={{ width: `${(t.hours / totalHours) * 100}%`, backgroundColor: t.color }}
              title={`${t.key}: ${t.hours}h`}
            />
          ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--ink-muted)]">
        {totals
          .filter((t) => t.hours > 0)
          .map((t) => (
            <span key={t.key} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0 border border-[var(--border-hairline)]"
                style={{ backgroundColor: t.color }}
                aria-hidden="true"
              />
              <span>
                {t.key} <strong className="font-mono tabular-nums text-[var(--ink)]">{t.hours}h</strong>
              </span>
            </span>
          ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Platform Capability Matrix (Overview Qualitative Feature Visual)        */
/* -------------------------------------------------------------------------- */
type SupportLevel = 'built-in' | 'partial' | 'missing';

const CAPABILITY_ROWS: {
  capability: string;
  learnNova: SupportLevel;
  adaptiveCourseware: SupportLevel;
  moocVideo: SupportLevel;
  standardLms: SupportLevel;
}[] = [
  {
    capability: 'Cross-subject prerequisite tracing',
    learnNova: 'built-in',
    adaptiveCourseware: 'partial',
    moocVideo: 'missing',
    standardLms: 'missing',
  },
  {
    capability: 'Open-ended reasoning evaluation',
    learnNova: 'built-in',
    adaptiveCourseware: 'missing',
    moocVideo: 'missing',
    standardLms: 'partial',
  },
  {
    capability: 'Confidence vs. accuracy calibration',
    learnNova: 'built-in',
    adaptiveCourseware: 'missing',
    moocVideo: 'missing',
    standardLms: 'missing',
  },
  {
    capability: 'Explainable recommendation rationale',
    learnNova: 'built-in',
    adaptiveCourseware: 'partial',
    moocVideo: 'missing',
    standardLms: 'missing',
  },
  {
    capability: 'Persistent WCAG AAA, captions & voice',
    learnNova: 'built-in',
    adaptiveCourseware: 'partial',
    moocVideo: 'partial',
    standardLms: 'partial',
  },
  {
    capability: 'Faculty bottleneck & early warning view',
    learnNova: 'built-in',
    adaptiveCourseware: 'partial',
    moocVideo: 'missing',
    standardLms: 'partial',
  },
];

function SupportCell({ level }: { level: SupportLevel }) {
  if (level === 'built-in') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[var(--success)] font-semibold">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Built-in</span>
      </span>
    );
  }
  if (level === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[var(--warning)] font-medium">
        <Circle className="w-3.5 h-3.5 shrink-0" />
        <span>Partial</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]">
      <Minus className="w-3.5 h-3.5 shrink-0" />
      <span>Limited</span>
    </span>
  );
}

export function CapabilityComparisonMatrix() {
  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[660px]">
          <thead>
            <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-semibold">
              <th className="py-3 px-4 w-[36%]">Core Capability</th>
              <th className="py-3 px-4 text-[var(--ink)]">LearnNova</th>
              <th className="py-3 px-4">Adaptive Drill Tools</th>
              <th className="py-3 px-4">Video MOOCs</th>
              <th className="py-3 px-4">Standard LMS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {CAPABILITY_ROWS.map((row) => (
              <tr key={row.capability} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                <td className="py-3 px-4 font-medium text-[var(--ink)]">{row.capability}</td>
                <td className="py-3 px-4 bg-[var(--surface-muted)]/40">
                  <SupportCell level={row.learnNova} />
                </td>
                <td className="py-3 px-4">
                  <SupportCell level={row.adaptiveCourseware} />
                </td>
                <td className="py-3 px-4">
                  <SupportCell level={row.moocVideo} />
                </td>
                <td className="py-3 px-4">
                  <SupportCell level={row.standardLms} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Analytical Progress Graph (Combo Session Bar+Line & Baseline Comparison)*/
/* -------------------------------------------------------------------------- */
interface AnalyticalProgressChartProps {
  concepts: ConceptNode[];
  masteryByConcept: Record<string, number>;
  attempts: QuizAttemptRecord[];
  targetThreshold: number;
  onSelectConcept?: (concept: ConceptNode) => void;
  onLoadSampleAttempts?: () => void;
}

export function AnalyticalProgressChart({
  concepts,
  masteryByConcept,
  attempts,
  targetThreshold,
  onSelectConcept,
  onLoadSampleAttempts,
}: AnalyticalProgressChartProps) {
  const [view, setView] = useState<'session' | 'comparison'>('session');
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const baselineAvg = Math.round(
    concepts.reduce((s, c) => s + c.defaultMastery, 0) / Math.max(1, concepts.length)
  );
  const currentAvg = Math.round(
    concepts.reduce((s, c) => s + (masteryByConcept[c.id] ?? 0), 0) /
      Math.max(1, concepts.length)
  );
  const netGain = currentAvg - baselineAvg;

  // Compute longest correct streak
  let bestStreak = 0;
  let curStreak = 0;
  attempts.forEach((a) => {
    if (a.isCorrect) {
      curStreak += 1;
      if (curStreak > bestStreak) bestStreak = curStreak;
    } else {
      curStreak = 0;
    }
  });

  // Most improved concept vs baseline
  const deltas = concepts.map((c) => {
    const cur = masteryByConcept[c.id] ?? 0;
    return { concept: c, baseline: c.defaultMastery, current: cur, delta: cur - c.defaultMastery };
  });
  const mostImproved = [...deltas].sort((a, b) => b.delta - a.delta)[0];
  const biggestGap = [...deltas].sort((a, b) => a.current - b.current)[0];

  // Build daily/session timeline matching App.tsx mastery formula (+10 / -8 clamped 15..99)
  const orderedAttempts = [...attempts].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const runningMastery: Record<string, number> = {};
  concepts.forEach((c) => {
    runningMastery[c.id] = c.defaultMastery;
  });

  interface SessionBucket {
    key: string;
    label: string;
    correct: number;
    incorrect: number;
    masteryAvg: number;
  }

  const buckets: SessionBucket[] = [
    { key: 'baseline', label: 'Start', correct: 0, incorrect: 0, masteryAvg: baselineAvg },
  ];

  orderedAttempts.forEach((a) => {
    const d = new Date(a.timestamp);
    const dayKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const prevM = runningMastery[a.conceptId];
    if (prevM !== undefined) {
      runningMastery[a.conceptId] = Math.max(15, Math.min(99, prevM + (a.isCorrect ? 10 : -8)));
    }
    const avgNow = Math.round(
      concepts.reduce((s, c) => s + (runningMastery[c.id] ?? 0), 0) /
        Math.max(1, concepts.length)
    );

    const existing = buckets.find((b) => b.key === dayKey);
    if (existing) {
      if (a.isCorrect) existing.correct += 1;
      else existing.incorrect += 1;
      existing.masteryAvg = avgNow;
    } else {
      buckets.push({
        key: dayKey,
        label,
        correct: a.isCorrect ? 1 : 0,
        incorrect: a.isCorrect ? 0 : 1,
        masteryAvg: avgNow,
      });
    }
  });

  // Chart dimensions
  const w = 780;
  const h = 264;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxChecks = Math.max(
    3,
    ...buckets.map((b) => b.correct + b.incorrect)
  );
  const yMastery = (pct: number) => padT + (1 - Math.max(0, Math.min(100, pct)) / 100) * plotH;
  const yBarH = (count: number) => (count / maxChecks) * (plotH * 0.68);
  const yTarget = yMastery(targetThreshold);

  const slotW = plotW / Math.max(1, buckets.length);
  const barW = Math.min(34, Math.max(14, slotW * 0.36));

  const masteryLinePts = buckets
    .map((b, i) => {
      const cx = padL + slotW * i + slotW / 2;
      return `${cx.toFixed(1)},${yMastery(b.masteryAvg).toFixed(1)}`;
    })
    .join(' ');

  const masteryAreaPts = [
    `${(padL + slotW / 2).toFixed(1)},${(padT + plotH).toFixed(1)}`,
    ...buckets.map((b, i) => {
      const cx = padL + slotW * i + slotW / 2;
      return `${cx.toFixed(1)},${yMastery(b.masteryAvg).toFixed(1)}`;
    }),
    `${(padL + slotW * (buckets.length - 1) + slotW / 2).toFixed(1)},${(padT + plotH).toFixed(1)}`,
  ].join(' ');

  const activeBucket = hoverKey
    ? buckets.find((b) => b.key === hoverKey) ?? buckets[buckets.length - 1]
    : buckets[buckets.length - 1];

  const activeDelta = hoverKey
    ? deltas.find((d) => d.concept.id === hoverKey) ?? null
    : null;

  return (
    <div className="space-y-4">
      {/* Header Controls inside chart card */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] no-print"
          role="group"
          aria-label="Analytical progress view mode"
        >
          <button
            type="button"
            onClick={() => {
              setView('session');
              setHoverKey(null);
            }}
            aria-pressed={view === 'session'}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              view === 'session'
                ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
            }`}
          >
            By Session
          </button>
          <button
            type="button"
            onClick={() => {
              setView('comparison');
              setHoverKey(null);
            }}
            aria-pressed={view === 'comparison'}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              view === 'comparison'
                ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
            }`}
          >
            Baseline vs. Current
          </button>
        </div>

        {/* Dynamic legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-muted)]">
          {view === 'session' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-0.5 bg-[var(--accent)]" aria-hidden="true" />
                <span>Overall Mastery %</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--success)]" aria-hidden="true" />
                <span>Correct Checks</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--warning)]" aria-hidden="true" />
                <span>Review Needed</span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--ink-muted)]/45" aria-hidden="true" />
                <span>Initial Baseline</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--accent)]" aria-hidden="true" />
                <span>Current Mastery</span>
              </span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-0 border-t-2 border-dashed border-[var(--warning)]"
              aria-hidden="true"
            />
            <span className="font-mono tabular-nums">Target {targetThreshold}%</span>
          </span>
        </div>
      </div>

      {/* Main Chart Stage */}
      {view === 'session' ? (
        attempts.length === 0 ? (
          <div className="h-[248px] flex flex-col items-center justify-center text-center px-4 rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--surface-muted)]/40 gap-2.5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Ready to map your analytical progress curve
            </p>
            <p className="text-xs text-[var(--ink-muted)] max-w-md">
              Each quiz session plots your correct vs. review-needed checks alongside your evolving overall mastery score across all engineering concepts.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 no-print">
              {onLoadSampleAttempts && (
                <button
                  type="button"
                  onClick={onLoadSampleAttempts}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
                >
                  Preview With Sample Session
                </button>
              )}
              <button
                type="button"
                onClick={() => setView('comparison')}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Inspect Baseline vs. Current →
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="w-full h-auto min-w-[540px]"
              role="img"
              aria-label={`Analytical progress combo chart across ${buckets.length - 1} session day(s), current mastery ${currentAvg}%`}
            >
              {/* Horizontal mastery guide lines */}
              {[0, 25, 50, 75, 100].map((v) => (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={yMastery(v)}
                    x2={w - padR}
                    y2={yMastery(v)}
                    stroke="var(--border-hairline)"
                    strokeWidth={1}
                  />
                  <text
                    x={padL - 8}
                    y={yMastery(v) + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--ink-muted)"
                    className="font-mono tabular-nums"
                  >
                    {v}%
                  </text>
                </g>
              ))}

              {/* Right Y-axis label for quiz checks count */}
              {[0, maxChecks].map((cnt) => (
                <text
                  key={`rc-${cnt}`}
                  x={w - padR + 8}
                  y={padT + plotH - yBarH(cnt) + 3}
                  textAnchor="start"
                  fontSize="9.5"
                  fill="var(--ink-muted)"
                  className="font-mono tabular-nums"
                >
                  {cnt}q
                </text>
              ))}

              {/* Target line */}
              <line
                x1={padL}
                y1={yTarget}
                x2={w - padR}
                y2={yTarget}
                stroke="var(--warning)"
                strokeWidth={1.4}
                strokeDasharray="6 4"
              />

              {/* Stacked session outcome bars */}
              {buckets.map((b, i) => {
                const cx = padL + slotW * i + slotW / 2;
                const hCorrect = yBarH(b.correct);
                const hWrong = yBarH(b.incorrect);
                const baseY = padT + plotH;
                const isActive = activeBucket.key === b.key;

                return (
                  <g
                    key={b.key}
                    tabIndex={0}
                    role="button"
                    aria-label={`${b.label}: ${b.correct} correct, ${b.incorrect} review needed, overall mastery ${b.masteryAvg}%`}
                    onMouseEnter={() => setHoverKey(b.key)}
                    onFocus={() => setHoverKey(b.key)}
                    className="cursor-pointer outline-none"
                  >
                    {/* Subtle hover band */}
                    {isActive && (
                      <rect
                        x={padL + slotW * i + 4}
                        y={padT}
                        width={Math.max(12, slotW - 8)}
                        height={plotH}
                        fill="var(--surface-muted)"
                        opacity={0.7}
                        rx={6}
                      />
                    )}

                    {/* Correct bar (bottom) */}
                    {b.correct > 0 && (
                      <rect
                        x={cx - barW / 2}
                        y={baseY - hCorrect}
                        width={barW}
                        height={hCorrect}
                        rx={b.incorrect > 0 ? 0 : 4}
                        fill="var(--success)"
                        opacity={0.82}
                      />
                    )}
                    {/* Incorrect bar (stacked on top) */}
                    {b.incorrect > 0 && (
                      <rect
                        x={cx - barW / 2}
                        y={baseY - hCorrect - hWrong}
                        width={barW}
                        height={hWrong}
                        rx={4}
                        fill="var(--warning)"
                        opacity={0.85}
                      />
                    )}

                    {/* X-axis label */}
                    <text
                      x={cx}
                      y={h - 14}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isActive ? 700 : 500}
                      fill={isActive ? 'var(--ink)' : 'var(--ink-muted)'}
                      className="font-mono"
                    >
                      {b.label}
                    </text>
                  </g>
                );
              })}

              {/* Overall Mastery area & trend line on top of bars */}
              {buckets.length > 1 && (
                <>
                  <polygon points={masteryAreaPts} fill="var(--accent)" fillOpacity={0.12} />
                  <polyline
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2.6}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={masteryLinePts}
                  />
                </>
              )}

              {/* Mastery data nodes & numeric callouts */}
              {buckets.map((b, i) => {
                const cx = padL + slotW * i + slotW / 2;
                const cy = yMastery(b.masteryAvg);
                const isActive = activeBucket.key === b.key;
                return (
                  <g
                    key={`pt-${b.key}`}
                    onMouseEnter={() => setHoverKey(b.key)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6.5 : 4.5}
                      fill="var(--accent)"
                      stroke="var(--surface)"
                      strokeWidth={2}
                    />
                    <text
                      x={cx}
                      y={Math.max(padT - 4, cy - 11)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isActive ? 700 : 600}
                      fill="var(--ink)"
                      className="font-mono tabular-nums"
                    >
                      {b.masteryAvg}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )
      ) : (
        /* Grouped Column Chart: Initial Baseline vs. Current Mastery */
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto min-w-[540px]"
            role="img"
            aria-label={`Grouped bar chart comparing initial baseline mastery against current mastery across ${concepts.length} engineering concepts`}
          >
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line
                  x1={padL}
                  y1={yMastery(v)}
                  x2={w - padR}
                  y2={yMastery(v)}
                  stroke="var(--border-hairline)"
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={yMastery(v) + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--ink-muted)"
                  className="font-mono tabular-nums"
                >
                  {v}%
                </text>
              </g>
            ))}

            {/* Target line */}
            <line
              x1={padL}
              y1={yTarget}
              x2={w - padR}
              y2={yTarget}
              stroke="var(--warning)"
              strokeWidth={1.4}
              strokeDasharray="6 4"
            />
            <text
              x={w - padR - 2}
              y={yTarget - 5}
              textAnchor="end"
              fontSize="9.5"
              fill="var(--warning)"
              className="font-mono tabular-nums"
            >
              Goal {targetThreshold}%
            </text>

            {deltas.map((d, i) => {
              const groupW = plotW / Math.max(1, deltas.length);
              const cx = padL + groupW * i + groupW / 2;
              const bw = Math.min(24, groupW * 0.28);
              const baseY = padT + plotH;
              const hBase = (d.baseline / 100) * plotH;
              const hCur = (d.current / 100) * plotH;
              const isSelected = activeDelta?.concept.id === d.concept.id;
              const deltaColor =
                d.delta > 0
                  ? 'var(--success)'
                  : d.delta < 0
                    ? 'var(--warning)'
                    : 'var(--ink-muted)';
              const curBarColor =
                d.current >= targetThreshold
                  ? 'var(--success)'
                  : d.current < 60
                    ? 'var(--warning)'
                    : 'var(--accent)';

              return (
                <g
                  key={d.concept.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${d.concept.code} ${d.concept.title}: baseline ${d.baseline}%, current ${d.current}%`}
                  onMouseEnter={() => setHoverKey(d.concept.id)}
                  onFocus={() => setHoverKey(d.concept.id)}
                  onClick={() => onSelectConcept?.(d.concept)}
                  className="cursor-pointer outline-none"
                >
                  {isSelected && (
                    <rect
                      x={padL + groupW * i + 4}
                      y={padT}
                      width={Math.max(12, groupW - 8)}
                      height={plotH}
                      fill="var(--surface-muted)"
                      opacity={0.7}
                      rx={6}
                    />
                  )}
                  {/* Baseline bar */}
                  <rect
                    x={cx - bw - 2}
                    y={baseY - hBase}
                    width={bw}
                    height={hBase}
                    rx={3}
                    fill="var(--ink-muted)"
                    opacity={0.38}
                  />
                  {/* Current bar */}
                  <rect
                    x={cx + 2}
                    y={baseY - hCur}
                    width={bw}
                    height={hCur}
                    rx={3}
                    fill={curBarColor}
                  />
                  {/* Delta badge text above pair */}
                  <text
                    x={cx}
                    y={Math.min(baseY - hBase, baseY - hCur) - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={700}
                    fill={deltaColor}
                    className="font-mono tabular-nums"
                  >
                    {d.delta > 0 ? `+${d.delta}` : d.delta === 0 ? `${d.current}%` : `${d.delta}`}
                  </text>
                  {/* Concept code */}
                  <text
                    x={cx}
                    y={h - 14}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isSelected ? 700 : 500}
                    fill={isSelected ? 'var(--ink)' : 'var(--ink-muted)'}
                    className="font-mono"
                  >
                    {d.concept.code}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Analytical Insights Strip (purely derived from real state) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[var(--border-hairline)] text-xs">
        <div>
          <div className="text-[var(--ink-muted)]">Net Mastery Gain</div>
          <div
            className={`font-mono font-bold tabular-nums text-sm mt-0.5 ${
              netGain > 0
                ? 'text-[var(--success)]'
                : netGain < 0
                  ? 'text-[var(--warning)]'
                  : 'text-[var(--ink)]'
            }`}
          >
            {netGain > 0 ? `+${netGain}%` : `${netGain}%`} ({baselineAvg}% → {currentAvg}%)
          </div>
        </div>

        <div>
          <div className="text-[var(--ink-muted)]">Best Correct Streak</div>
          <div className="font-mono font-bold tabular-nums text-sm mt-0.5 text-[var(--ink)]">
            {attempts.length > 0 ? `${bestStreak} in a row` : '—'}
          </div>
        </div>

        <div>
          <div className="text-[var(--ink-muted)]">Most Improved</div>
          <div className="font-semibold text-sm mt-0.5 text-[var(--ink)] truncate">
            {mostImproved && mostImproved.delta > 0
              ? `${mostImproved.concept.code} (+${mostImproved.delta}%)`
              : '—'}
          </div>
        </div>

        <div>
          <div className="text-[var(--ink-muted)]">
            {view === 'session' && attempts.length > 0 ? `Selected: ${activeBucket.label}` : 'Largest Gap to Goal'}
          </div>
          <div className="font-semibold text-sm mt-0.5 text-[var(--ink)] truncate">
            {view === 'session' && attempts.length > 0 ? (
              <span className="font-mono tabular-nums">
                {activeBucket.correct} ok · {activeBucket.incorrect} review · {activeBucket.masteryAvg}%
              </span>
            ) : biggestGap ? (
              `${biggestGap.concept.code} (${biggestGap.current}%)`
            ) : (
              '—'
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

