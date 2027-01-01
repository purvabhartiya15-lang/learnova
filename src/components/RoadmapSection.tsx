import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ConceptGraph } from './ConceptGraph';
import { CurriculumEffortChart } from './AnalyticsCharts';
import { AcademicYear, ConceptNode, ConceptStatus, CustomRoadmap } from '../types';

interface RoadmapSectionProps {
  yearLevel: AcademicYear;
  concepts: ConceptNode[];
  selectedConceptId: string;
  onSelectConcept: (id: string) => void;
  masteryByConcept: Record<string, number>;
  statusByConcept: Record<string, ConceptStatus>;
  misconceptionCounts: Record<string, number>;
  onOpenLesson: (concept: ConceptNode) => void;
  customRoadmaps: CustomRoadmap[];
  onAddRoadmap: (roadmap: CustomRoadmap) => void;
  onDeleteRoadmap: (createdAt: string) => void;
  onAnnounce: (msg: string) => void;
}

const SAMPLE_SYLLABUS = `Unit 1: First & Second Laws of Thermodynamics, Control Volumes, Entropy
Unit 2: Vapor & Gas Power Cycles (Rankine, Otto, Diesel)
Unit 3: Refrigeration & Heat Pump Cycles, Psychrometrics
Unit 4: Conduction, Convection & Radiation Heat Transfer Basics
Unit 5: Heat Exchanger Design (LMTD & NTU methods)`;

export function RoadmapSection({
  yearLevel,
  concepts,
  selectedConceptId,
  onSelectConcept,
  masteryByConcept,
  statusByConcept,
  misconceptionCounts,
  onOpenLesson,
  customRoadmaps,
  onAddRoadmap,
  onDeleteRoadmap,
  onAnnounce,
}: RoadmapSectionProps) {
  const [syllabus, setSyllabus] = useState('');
  const [goal, setGoal] = useState('Midterm Exam Preparation');
  const [pace, setPace] = useState('3 weeks (6 hrs/week)');
  const [background, setBackground] = useState('Comfortable with calculus; shaky on differential equations');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGenerateRoadmap(e: React.FormEvent) {
    e.preventDefault();
    if (syllabus.trim().length < 15) {
      setError('Please paste a syllabus excerpt or load the Thermodynamics sample first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syllabus: syllabus.trim(), goal, pace, background, yearLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate roadmap.');
      const roadmap: CustomRoadmap = {
        ...data,
        createdAt: new Date().toISOString(),
        goal,
      };
      onAddRoadmap(roadmap);
      onAnnounce(`Generated custom prerequisite roadmap: ${roadmap.courseTitle}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Roadmap generation failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-10">
      <div className="max-w-2xl space-y-1.5">
        <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
          Prerequisite Mapping
        </p>
        <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight leading-tight">
          Prerequisite Roadmap &amp; Syllabus Generator
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Inspect how engineering concepts depend on upstream foundations, or paste any university syllabus to generate an explainable study sequence with Gemini.
        </p>
      </div>

      {/* Interactive Core DAG */}
      <ConceptGraph
        nodes={concepts}
        selectedId={selectedConceptId}
        onSelect={onSelectConcept}
        masteryByConcept={masteryByConcept}
        statusByConcept={statusByConcept}
        misconceptionCounts={misconceptionCounts}
        onOpenLesson={onOpenLesson}
      />

      {/* Syllabus-to-Roadmap Generator */}
      <section className="surface-card rounded-2xl p-6 space-y-6" aria-labelledby="syllabus-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="syllabus-heading" className="text-lg font-semibold tracking-tight">
              AI Syllabus-to-Roadmap Generator
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Scales LearnNova beyond bundled tracks to any engineering subject—automatically tailored for <strong>{yearLevel}</strong> depth and prerequisites.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSyllabus(SAMPLE_SYLLABUS);
              setError('');
            }}
            className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
          >
            Load Thermodynamics Sample
          </button>
        </div>

        <form onSubmit={handleGenerateRoadmap} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-2">
            <label htmlFor="syllabus-input" className="block text-xs font-semibold">
              Paste Course Syllabus or Exam Topics
            </label>
            <textarea
              id="syllabus-input"
              rows={6}
              value={syllabus}
              onChange={(e) => setSyllabus(e.target.value)}
              placeholder="Paste units, chapter titles, or learning outcomes..."
              className="w-full p-3 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] leading-relaxed"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="space-y-1">
              <label htmlFor="goal-select" className="block text-xs font-semibold">
                Target Goal
              </label>
              <select
                id="goal-select"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]"
              >
                <option>Midterm Exam Preparation</option>
                <option>Deep Conceptual Mastery</option>
                <option>Lab Practical Readiness</option>
                <option>Competitive / GATE Exam Prep</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="pace-input" className="block text-xs font-semibold">
                Target Timeline / Pace
              </label>
              <input
                id="pace-input"
                type="text"
                value={pace}
                onChange={(e) => setPace(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="bg-input" className="block text-xs font-semibold">
                Self-Reported Background / Gaps
              </label>
              <input
                id="bg-input"
                type="text"
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cta-vibrant cta-primary mt-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>{loading ? 'Analyzing Prerequisites...' : 'Generate AI Roadmap'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div role="alert" className="p-3 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        {/* Saved Custom Roadmaps */}
        {customRoadmaps.length > 0 && (
          <div className="space-y-6 pt-4 border-t border-[var(--border-hairline)]">
            {customRoadmaps.map((rm) => (
              <div key={rm.createdAt} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">{rm.courseTitle}</h3>
                    <div className="text-xs text-[var(--ink-muted)] font-mono mt-0.5">
                      {rm.goal} · {rm.estimatedHours} hrs estimated · {rm.modules.length} modules
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRoadmap(rm.createdAt)}
                    className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--danger)]"
                    aria-label={`Remove roadmap ${rm.courseTitle}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  <strong className="text-[var(--ink)]">Sequencing rationale: </strong>
                  {rm.reasoningSummary}
                </p>

                <CurriculumEffortChart modules={rm.modules} />

                <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
                  <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] font-semibold text-[var(--ink-muted)]">
                        <th className="py-2.5 px-3">Module &amp; Tier</th>
                        <th className="py-2.5 px-3">Why This Comes Now</th>
                        <th className="py-2.5 px-3">Likely Misconception</th>
                        <th className="py-2.5 px-3 text-right">Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {rm.modules.map((m) => (
                        <tr key={m.id} className="align-top">
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[var(--ink)]">{m.title}</div>
                            <div className="text-[var(--ink-muted)]">{m.tier}</div>
                          </td>
                          <td className="py-3 px-3 text-[var(--ink-muted)] leading-relaxed">
                            {m.whyNow}
                          </td>
                          <td className="py-3 px-3 text-[var(--ink-muted)] leading-relaxed">
                            {m.commonMisconception}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {m.estimatedHours}h
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[var(--ink-muted)] italic">
                  Verification note: {rm.verificationNote}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
