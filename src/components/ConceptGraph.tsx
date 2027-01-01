import { ArrowRight, CheckCircle2, AlertTriangle, Clock, Circle } from 'lucide-react';
import { ConceptNode, ConceptStatus } from '../types';

interface ConceptGraphProps {
  nodes: ConceptNode[];
  selectedId: string;
  onSelect: (conceptId: string) => void;
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  misconceptionCounts: Record<string, number>;
  onOpenLesson: (concept: ConceptNode) => void;
}

const STATUS_META: Record<
  ConceptStatus,
  { label: string; color: string; icon: typeof CheckCircle2 }
> = {
  mastered: { label: 'Mastered', color: 'var(--success)', icon: CheckCircle2 },
  review: { label: 'Needs Review', color: 'var(--accent)', icon: Clock },
  gap: { label: 'Prerequisite Gap', color: 'var(--warning)', icon: AlertTriangle },
  next: { label: 'Unlocked Next', color: 'var(--ink-muted)', icon: Circle },
};

export function ConceptGraph({
  nodes,
  selectedId,
  onSelect,
  masteryByConcept,
  statusByConcept,
  misconceptionCounts,
  onOpenLesson,
}: ConceptGraphProps) {
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const edges: { from: ConceptNode; to: ConceptNode }[] = [];
  nodes.forEach((n) => {
    n.prerequisites.forEach((preId) => {
      const pre = nodeMap.get(preId);
      if (pre) edges.push({ from: pre, to: n });
    });
  });

  const selStatus = statusByConcept[selectedNode.id] ?? 'next';
  const SelIcon = STATUS_META[selStatus].icon;
  const selMastery = masteryByConcept[selectedNode.id] ?? 0;
  const prereqObjs = selectedNode.prerequisites
    .map((id) => nodeMap.get(id))
    .filter((x): x is ConceptNode => Boolean(x));

  const dependents = nodes.filter((n) => n.prerequisites.includes(selectedNode.id));
  const miscCount = misconceptionCounts[selectedNode.commonMisconception.id] ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* SVG DAG Stage */}
      <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold tracking-tight">
              Cross-Subject Prerequisite Concept Graph
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Select any node (mouse or Tab + Enter) to trace upstream gaps and downstream engineering impact.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-muted)]">
            {(['mastered', 'review', 'gap', 'next'] as ConceptStatus[]).map((st) => {
              const Icon = STATUS_META[st].icon;
              return (
                <span key={st} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Icon className="w-3.5 h-3.5" style={{ color: STATUS_META[st].color }} />
                  <span>{STATUS_META[st].label}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 overflow-x-auto">
          <svg
            viewBox="0 0 680 465"
            className="w-full h-auto min-w-[540px]"
            role="group"
            aria-label="Engineering prerequisite knowledge graph"
          >
            <defs>
              <marker
                id="kg-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
              </marker>
              <marker
                id="kg-arrow-active"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
              </marker>
            </defs>

            {/* Tier lane headers */}
            {[
              { label: 'Foundation', x: 100 },
              { label: 'Core Theory', x: 310 },
              { label: 'Analysis & Application', x: 525 },
            ].map((col) => (
              <text
                key={col.label}
                x={col.x}
                y={28}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="var(--ink-muted)"
                fontFamily="Public Sans, sans-serif"
              >
                {col.label}
              </text>
            ))}

            {/* Directed prerequisite edges */}
            {edges.map(({ from, to }) => {
              const isHighlighted = from.id === selectedId || to.id === selectedId;
              const startX = from.x + 82;
              const startY = from.y;
              const endX = to.x - 86;
              const endY = to.y;
              const midX = (startX + endX) / 2;
              const d = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
              return (
                <path
                  key={`${from.id}-${to.id}`}
                  d={d}
                  fill="none"
                  stroke={isHighlighted ? 'var(--accent)' : 'var(--border-hairline)'}
                  strokeWidth={isHighlighted ? 2.5 : 1.75}
                  markerEnd={isHighlighted ? 'url(#kg-arrow-active)' : 'url(#kg-arrow)'}
                />
              );
            })}

            {/* Interactive Nodes */}
            {nodes.map((node) => {
              const isSelected = node.id === selectedId;
              const status = statusByConcept[node.id] ?? 'next';
              const mastery = masteryByConcept[node.id] ?? 0;
              const meta = STATUS_META[status];
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x - 82}, ${node.y - 36})`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${node.title}, ${meta.label}, mastery ${mastery} percent`}
                  onClick={() => onSelect(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(node.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    width="164"
                    height="72"
                    rx="10"
                    fill="var(--surface)"
                    stroke={isSelected ? 'var(--accent)' : 'var(--border-hairline)'}
                    strokeWidth={isSelected ? 2.5 : 1.25}
                  />
                  <text
                    x="12"
                    y="19"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="var(--ink-muted)"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.code} · {mastery}%
                  </text>
                  <text
                    x="12"
                    y="38"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="var(--ink)"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.title.length > 22 ? node.title.slice(0, 21) + '…' : node.title}
                  </text>
                  <rect x="12" y="51" width="140" height="5" rx="2.5" fill="var(--surface-muted)" />
                  <rect
                    x="12"
                    y="51"
                    width={Math.max(8, (140 * mastery) / 100)}
                    height="5"
                    rx="2.5"
                    fill={meta.color}
                  />
                  <text
                    x="12"
                    y="66"
                    fontSize="9"
                    fill={meta.color}
                    fontWeight="600"
                    fontFamily="Public Sans, sans-serif"
                  >
                    {meta.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Node Inspector Panel */}
      <aside className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col gap-4">
        <div className="space-y-1 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] font-mono">
            <span>{selectedNode.code}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedNode.subject}</span>
          </div>
          <h3 className="text-lg font-semibold tracking-tight">{selectedNode.title}</h3>
          <div className="flex items-center gap-3 pt-1 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5" style={{ color: STATUS_META[selStatus].color }}>
              <SelIcon className="w-3.5 h-3.5" />
              {STATUS_META[selStatus].label}
            </span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
            <span className="font-mono tabular-nums">{selMastery}% mastery</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--ink)]">
            Why LearnNova Prioritizes This Node
          </div>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            {selectedNode.whyRecommended}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold">Upstream Prerequisites</div>
          {prereqObjs.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">Entry-level foundation (no upstream prerequisites).</p>
          ) : (
            <ul className="space-y-1">
              {prereqObjs.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(p.id)}
                    className="text-xs text-[var(--accent)] hover:underline text-left"
                  >
                    {p.code} — {p.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {dependents.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold">Unlocks Downstream</div>
            <ul className="space-y-1">
              {dependents.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(d.id)}
                    className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline text-left"
                  >
                    {d.code} — {d.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] space-y-1">
          <div className="text-xs font-semibold">
            Known Misconception {miscCount > 0 ? `(${miscCount} logged)` : ''}
          </div>
          <p className="text-xs font-medium text-[var(--warning)]">
            {selectedNode.commonMisconception.title}
          </p>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            {selectedNode.commonMisconception.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenLesson(selectedNode)}
          className="cta-vibrant cta-primary mt-auto w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold whitespace-nowrap"
        >
          <span>Open Adaptive Lesson &amp; Lab</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </aside>
    </div>
  );
}
