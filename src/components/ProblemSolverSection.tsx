import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Bot,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import {
  AcademicYear,
  ConceptNode,
  GeminiExplanation,
  GeminiHintResponse,
  GeneratedPracticeQuestion,
  RealWorldSolution,
} from '../types';

export interface FieldCasePreset {
  id: string;
  label: string;
  discipline: string;
  toneBg: string;
  toneText: string;
  constraints: string;
  problemStatement: string;
  relatedConceptId: string;
}

export const FIELD_CASE_PRESETS: FieldCasePreset[] = [
  {
    id: 'pf-factory',
    label: 'Factory Power Factor Drop',
    discipline: 'Electrical & Circuits',
    toneBg: 'bg-[#e6eefc] border-[#3f67d5] dark:bg-[#3f67d5]/16',
    toneText: 'text-[#284290] dark:text-[#9bb6fa]',
    constraints: '415 V 3-phase supply, 240 kW active load, lagging PF = 0.72, target PF = 0.95',
    problemStatement:
      'A manufacturing plant running heavy induction motors faces monthly utility penalty fees and warm main feeder cables. Measured active power is 240 kW, yet apparent power is much higher at 0.72 lagging power factor. Diagnose why cables overheat and design a shunt capacitor correction plan.',
    relatedConceptId: 'phasors',
  },
  {
    id: 'ev-cap',
    label: 'EV Wireless Charger Failure',
    discipline: 'Electrical & Circuits',
    toneBg: 'bg-[#efedfd] border-[#6c5de8] dark:bg-[#6c5de8]/16',
    toneText: 'text-[#4e3fc4] dark:text-[#c7c0fa]',
    constraints: '12 V RMS inverter at 85 kHz, series RLC coil Q = 15, installed capacitor rated 25 V',
    problemStatement:
      'A prototype wireless EV charging pad keeps blowing its series tuning capacitors within minutes of hitting 85 kHz resonance, even though the drive source is only 12 V RMS. Explain the physical failure mechanism and propose a safe component or Q-factor redesign.',
    relatedConceptId: 'rlc-resonance',
  },
  {
    id: 'balcony-crack',
    label: 'Cantilever Balcony Cracking',
    discipline: 'Mechanical & Structural',
    toneBg: 'bg-[#fdf6e7] border-[#b76e00]/60 dark:bg-[#b76e00]/16',
    toneText: 'text-[#9a5c00] dark:text-[#f5c46b]',
    constraints: '2.4 m cantilever span, uniform service load w = 8 kN/m, cracks on top surface near wall',
    problemStatement:
      'During inspection of a residential concrete balcony beam, hairline tension cracks appear along the TOP face right next to the building wall—not under midspan. Identify the structural cause using shear/moment equilibrium and specify where primary reinforcement must sit.',
    relatedConceptId: 'shear-moment',
  },
  {
    id: 'oven-overshoot',
    label: 'Wafer Oven Thermal Overshoot',
    discipline: 'Control & Systems',
    toneBg: 'bg-[#e8f5ee] border-[#2a784f]/60 dark:bg-[#2a784f]/16',
    toneText: 'text-[#236341] dark:text-[#7ed4a7]',
    constraints: 'Target 450 C step rise, settling time ~400 s, overshoot +35 C ruining wafer batches',
    problemStatement:
      'An industrial semiconductor annealing oven takes 400 seconds to settle within 2% of 450 C, and after operators raised proportional heater gain to speed it up, temperature began swinging 35 C above target. Diagnose the dynamic trade-off and recommend a stable tuning fix.',
    relatedConceptId: 'control-response',
  },
];

interface ProblemSolverSectionProps {
  yearLevel: AcademicYear;
  onChangeYearLevel: (next: AcademicYear) => void;
  concepts: ConceptNode[];
  onOpenConcept: (concept: ConceptNode) => void;
  solutions: RealWorldSolution[];
  onAddSolution: (sol: RealWorldSolution) => void;
  onDeleteSolution: (id: string) => void;
  initialCaseId?: string | null;
  onClearInitialCase: () => void;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  isSpeaking: boolean;
  onAnnounce: (msg: string) => void;
}

const SEVERITY_STYLE: Record<RealWorldSolution['severity'], string> = {
  Low: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  Moderate: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/35',
  High: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35',
  Critical: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35',
};

export function ProblemSolverSection({
  yearLevel,
  onChangeYearLevel,
  concepts,
  onOpenConcept,
  solutions,
  onAddSolution,
  onDeleteSolution,
  initialCaseId,
  onClearInitialCase,
  onSpeakText,
  onStopSpeaking,
  isSpeaking,
  onAnnounce,
}: ProblemSolverSectionProps) {
  const [problemStatement, setProblemStatement] = useState(FIELD_CASE_PRESETS[0].problemStatement);
  const [constraints, setConstraints] = useState(FIELD_CASE_PRESETS[0].constraints);
  const [discipline, setDiscipline] = useState(FIELD_CASE_PRESETS[0].discipline);
  const [activePresetId, setActivePresetId] = useState<string>(FIELD_CASE_PRESETS[0].id);
  const [activeSolutionId, setActiveSolutionId] = useState<string | null>(solutions[0]?.id ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // AI Tutor: Progressive hints (before revealing the full brief)
  const [hints, setHints] = useState<GeminiHintResponse[]>([]);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  // AI Tutor: Follow-up explanation on active solution
  const [tutorQuery, setTutorQuery] = useState('');
  const [tutorReply, setTutorReply] = useState<GeminiExplanation | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState('');

  // AI Tutor: Similar practice question from active solution
  const [simQuestion, setSimQuestion] = useState<GeneratedPracticeQuestion | null>(null);
  const [simSelectedOpt, setSimSelectedOpt] = useState<string | null>(null);
  const [simChecked, setSimChecked] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState('');

  useEffect(() => {
    if (!initialCaseId) return;
    const match = FIELD_CASE_PRESETS.find((p) => p.id === initialCaseId);
    if (match) {
      setActivePresetId(match.id);
      setProblemStatement(match.problemStatement);
      setConstraints(match.constraints);
      setDiscipline(match.discipline);
      setError('');
      setHints([]);
      setHintError('');
    }
    onClearInitialCase();
  }, [initialCaseId, onClearInitialCase]);

  const activeSolution =
    solutions.find((s) => s.id === activeSolutionId) ?? solutions[0] ?? null;

  useEffect(() => {
    setTutorReply(null);
    setTutorError('');
    setTutorQuery('');
    setSimQuestion(null);
    setSimSelectedOpt(null);
    setSimChecked(false);
    setSimError('');
  }, [activeSolution?.id]);

  const linkedConcept = activeSolution
    ? concepts.find((c) => c.id === activeSolution.relatedConceptId) ?? concepts[0]
    : null;

  function loadPreset(p: FieldCasePreset) {
    setActivePresetId(p.id);
    setProblemStatement(p.problemStatement);
    setConstraints(p.constraints);
    setDiscipline(p.discipline);
    setError('');
    setHints([]);
    setHintError('');
  }

  async function handleRequestHint() {
    if (problemStatement.trim().length < 15) {
      setHintError('Describe the engineering failure or symptom (at least 15 characters) first.');
      return;
    }
    const nextLevel = Math.min(3, hints.length + 1) as 1 | 2 | 3;
    setHintLoading(true);
    setHintError('');
    try {
      const res = await fetch('/api/ai/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemOrQuestion: constraints.trim()
            ? `${problemStatement.trim()}\nConstraints: ${constraints.trim()}`
            : problemStatement.trim(),
          hintLevel: nextLevel,
          topic: activePresetId
            ? FIELD_CASE_PRESETS.find((p) => p.id === activePresetId)?.label
            : discipline,
          discipline,
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate a hint.');
      setHints((prev) => [...prev.filter((h) => h.hintLevel !== nextLevel), data as GeminiHintResponse].sort((a, b) => a.hintLevel - b.hintLevel));
      onAnnounce(`Progressive hint ${nextLevel} of 3 ready.`);
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Hint request failed.');
    } finally {
      setHintLoading(false);
    }
  }

  async function handleAskCaseTutor(customQuestion?: string) {
    if (!activeSolution) return;
    const q = (customQuestion ?? tutorQuery).trim();
    if (!q) {
      setTutorError('Enter a question about this failure brief or pick a quick prompt.');
      return;
    }
    if (customQuestion) setTutorQuery(customQuestion);
    setTutorLoading(true);
    setTutorError('');
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeSolution.title,
          subject: activeSolution.discipline,
          format: 'industry',
          misconception: activeSolution.fieldPitfall,
          question: `${q} (Context: Root cause is ${activeSolution.rootCause}. Key equation: ${activeSolution.keyEquation}.)`,
          prerequisiteNames: linkedConcept ? [linkedConcept.title] : [],
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reach AI Tutor.');
      setTutorReply(data as GeminiExplanation);
      onAnnounce('AI Tutor follow-up ready.');
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'AI Tutor request failed.');
    } finally {
      setTutorLoading(false);
    }
  }

  async function handleGenerateSimilarQuestion() {
    if (!activeSolution) return;
    setSimLoading(true);
    setSimError('');
    setSimSelectedOpt(null);
    setSimChecked(false);
    try {
      const res = await fetch('/api/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeSolution.title,
          subject: activeSolution.discipline,
          difficulty: 'Applied',
          count: 1,
          yearLevel,
          context: `Problem: ${activeSolution.problemStatement}\nRoot cause: ${activeSolution.rootCause}\nKey equation: ${activeSolution.keyEquation}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate a practice question.');
      const first = Array.isArray(data.questions) ? data.questions[0] : null;
      if (!first) throw new Error('No question was returned.');
      setSimQuestion(first as GeneratedPracticeQuestion);
      onAnnounce('Similar practice question generated.');
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Question generation failed.');
    } finally {
      setSimLoading(false);
    }
  }

  async function handleSolve(e: React.FormEvent) {
    e.preventDefault();
    if (problemStatement.trim().length < 15) {
      setError('Describe the engineering failure or symptom (at least 15 characters).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemStatement: problemStatement.trim(),
          constraints: constraints.trim(),
          discipline,
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze this problem.');
      const newSol: RealWorldSolution = {
        ...data,
        id: `sol-${Date.now()}`,
        createdAt: new Date().toISOString(),
        discipline,
        yearLevel,
        problemStatement: problemStatement.trim(),
      };
      onAddSolution(newSol);
      setActiveSolutionId(newSol.id);
      onAnnounce(`Solved real-world problem: ${newSol.title}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Problem analysis failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
            Real-World Problem Solver
          </p>
          <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight leading-tight">
            Diagnose &amp; Fix Real Engineering Failures
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Pick an authentic field incident or paste your own lab problem. LearnNova traces root physical causes, gives step-by-step solutions with trade-offs, and links back to the prerequisite concepts you need.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs shrink-0">
          <span className="font-semibold text-[var(--ink)]">Solution Depth:</span>
          <select
            value={yearLevel}
            onChange={(e) => onChangeYearLevel(e.target.value as AcademicYear)}
            className="px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] text-xs font-medium"
          >
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
        </label>
      </div>

      {/* Authentic Field Incident Preset Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FIELD_CASE_PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset)}
              className={`text-left p-4 rounded-xl border transition-all ${
                active
                  ? `${preset.toneBg} shadow-sm`
                  : 'border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className={`text-[11px] font-mono font-semibold ${preset.toneText}`}>
                {preset.discipline}
              </div>
              <div className="text-xs font-semibold text-[var(--ink)] mt-1 leading-snug">
                {preset.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Solver Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Input Form */}
        <section className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[var(--accent-2)]" />
            <h2 className="text-base font-semibold tracking-tight">Describe the Incident</h2>
          </div>

          <form onSubmit={handleSolve} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="solver-discipline" className="block text-xs font-semibold">
                Engineering Discipline
              </label>
              <select
                id="solver-discipline"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)]"
              >
                <option>Electrical &amp; Circuits</option>
                <option>Mechanical &amp; Structural</option>
                <option>Control &amp; Systems</option>
                <option>Thermodynamics &amp; Fluids</option>
                <option>General Engineering</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solver-constraints" className="block text-xs font-semibold">
                Known Measurements / Constraints
              </label>
              <input
                id="solver-constraints"
                type="text"
                value={constraints}
                onChange={(e) => {
                  setConstraints(e.target.value);
                  setActivePresetId('');
                }}
                placeholder="e.g., 12 V RMS, Q = 15, f = 85 kHz"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solver-problem" className="block text-xs font-semibold">
                Symptom, Failure, or Design Problem
              </label>
              <textarea
                id="solver-problem"
                rows={6}
                value={problemStatement}
                onChange={(e) => {
                  setProblemStatement(e.target.value);
                  setActivePresetId('');
                  setHints([]);
                  setHintError('');
                }}
                placeholder="Paste a real lab issue, overheating symptom, beam crack observation, or tough engineering problem..."
                className="w-full p-3 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] leading-relaxed"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-[var(--danger)]/60 bg-[var(--danger)]/5 text-xs text-[var(--danger)]"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={loading}
                className="cta-vibrant cta-primary flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full text-xs font-semibold disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wrench className="w-4 h-4" />}
                <span>
                  {loading ? 'Analyzing Root Cause...' : `Solve Problem (${yearLevel})`}
                </span>
              </button>
              <button
                type="button"
                onClick={handleRequestHint}
                disabled={hintLoading || hints.length >= 3}
                className="jw-pill inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-semibold disabled:opacity-55 whitespace-nowrap shrink-0"
              >
                {hintLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lightbulb className="w-3.5 h-3.5" />}
                <span>
                  {hintLoading
                    ? 'Thinking...'
                    : hints.length === 0
                    ? 'Get Hint (1/3)'
                    : hints.length < 3
                    ? `Next Hint (${hints.length + 1}/3)`
                    : 'All 3 Hints Shown'}
                </span>
              </button>
            </div>

            {hintError && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-[var(--danger)]/60 bg-[var(--danger)]/5 text-xs text-[var(--danger)]"
              >
                {hintError}
              </div>
            )}

            {hints.length > 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)]">
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Progressive AI Hints ({hints.length}/3)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHints([])}
                    aria-label="Clear progressive hints"
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  {hints.map((h) => (
                    <div
                      key={h.hintLevel}
                      className="rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--ink)]">
                          Step {h.hintLevel}: {h.hintTitle}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-full">
                          No Spoiler
                        </span>
                      </div>
                      <p className="text-[var(--ink-muted)] leading-relaxed">{h.hint}</p>
                      {h.keyFormulaCue && (
                        <div className="font-mono text-[11px] font-semibold text-[var(--ink)] bg-[var(--surface-muted)] px-2.5 py-1 rounded-md">
                          {h.keyFormulaCue}
                        </div>
                      )}
                      <p className="text-[var(--ink)] font-medium">
                        Think: {h.guidingQuestion}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Saved Case History List */}
          {solutions.length > 0 && (
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
              <div className="text-xs font-semibold text-[var(--ink-muted)]">
                Saved Case Briefs ({solutions.length})
              </div>
              <ul className="space-y-1.5">
                {solutions.slice(0, 6).map((sol) => {
                  const selected = activeSolution?.id === sol.id;
                  return (
                    <li
                      key={sol.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--ink)] font-semibold'
                          : 'hover:bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSolutionId(sol.id)}
                        className="text-left truncate flex-1"
                      >
                        {sol.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSolution(sol.id)}
                        aria-label={`Delete case brief ${sol.title}`}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* RIGHT: Engineering Solution Brief */}
        <section className="lg:col-span-7 surface-card rounded-2xl overflow-hidden min-h-[460px] flex flex-col">
          {!activeSolution ? (
            <div className="flex-1 p-10 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
                <Wrench className="w-5 h-5 text-[var(--accent)]" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-base font-semibold tracking-tight">
                  Ready to produce a principal-engineer brief
                </h2>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Click <strong>Solve Problem</strong> to generate a root-cause failure diagnosis, step-by-step fix with equations, real-world trade-offs, safety pitfalls, and the prerequisite lesson to master next.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-3 text-left text-xs text-[var(--ink-muted)] max-w-md w-full border-t border-[var(--border-hairline)]">
                <div>
                  <div className="font-mono font-bold text-[#284290] dark:text-[#9bb6fa]">01</div>
                  <div>Root cause</div>
                </div>
                <div>
                  <div className="font-mono font-bold text-[#4e3fc4] dark:text-[#c7c0fa]">02</div>
                  <div>Trade-offs</div>
                </div>
                <div>
                  <div className="font-mono font-bold text-[#236341] dark:text-[#7ed4a7]">03</div>
                  <div>Field check</div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="p-6 bg-[var(--surface-muted)] border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-md border font-semibold font-mono text-[11px] ${SEVERITY_STYLE[activeSolution.severity]}`}
                    >
                      {activeSolution.severity} Risk
                    </span>
                    <span className="text-[var(--ink-muted)] font-mono">
                      {activeSolution.discipline} · {activeSolution.yearLevel}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight">{activeSolution.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    isSpeaking
                      ? onStopSpeaking()
                      : onSpeakText(
                          `${activeSolution.title}. Root cause: ${activeSolution.rootCause}. Key equation: ${activeSolution.equationSpoken}. ${activeSolution.summary}`
                        )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-medium hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
                >
                  {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Brief'}</span>
                </button>
              </div>

              <div className="p-6 space-y-6 text-xs leading-relaxed">
                {/* Root Cause & Summary */}
                <div className="space-y-2">
                  <div className="font-semibold text-[var(--ink)] text-sm">Physical Root Cause</div>
                  <p className="text-[var(--ink)]">{activeSolution.rootCause}</p>
                  <p className="text-[var(--ink-muted)]">{activeSolution.summary}</p>
                </div>

                {/* Key Equation Highlight */}
                <div className="rounded-xl p-4 bg-[var(--surface-muted)] border border-[var(--border-hairline)] space-y-1">
                  <div className="text-[11px] font-mono text-[var(--accent)] font-semibold">
                    Governing Equation
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--ink)] break-words">
                    {activeSolution.keyEquation}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Spoken: {activeSolution.equationSpoken}
                  </div>
                </div>

                {/* Step-by-step Fix */}
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)] text-sm">
                    Step-by-Step Engineering Fix
                  </div>
                  <ol className="space-y-3">
                    {activeSolution.steps.map((st, idx) => (
                      <li
                        key={`${st.title}-${idx}`}
                        className="grid grid-cols-[28px_1fr] gap-3 items-start"
                      >
                        <span className="font-mono font-bold text-xs text-[var(--accent-ink)] bg-[var(--accent-soft)] rounded-full h-7 flex items-center justify-center tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="space-y-1">
                          <div className="font-semibold text-[var(--ink)]">{st.title}</div>
                          <p className="text-[var(--ink-muted)]">{st.detail}</p>
                          {st.equation && (
                            <div className="font-mono text-[11px] text-[var(--ink)] bg-[var(--surface-muted)] px-2.5 py-1 rounded-md inline-block mt-0.5">
                              {st.equation}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Real-World Trade-Offs */}
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)] text-sm">
                    Real-World Design Trade-Offs
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSolution.tradeOffs.map((t, idx) => (
                      <div
                        key={`${t.option}-${idx}`}
                        className="rounded-xl p-4 border border-[var(--border-hairline)] bg-[var(--surface-muted)]/60 space-y-1.5"
                      >
                        <div className="font-semibold text-[var(--ink)]">{t.option}</div>
                        <div className="text-[var(--success)]">
                          <strong>Gain:</strong> {t.benefit}
                        </div>
                        <div className="text-[var(--warning)]">
                          <strong>Trade-off:</strong> {t.constraint}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Field Pitfall + Verification Check */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl p-4 border border-amber-500/40 bg-amber-500/8 space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--warning)]">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Field Pitfall to Avoid</span>
                    </div>
                    <p className="text-[var(--ink)]">{activeSolution.fieldPitfall}</p>
                  </div>
                  <div className="rounded-xl p-4 border border-emerald-500/40 bg-emerald-500/8 space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Verification Check</span>
                    </div>
                    <p className="text-[var(--ink)]">{activeSolution.verificationCheck}</p>
                  </div>
                </div>

                {/* Gemini AI Tutor Follow-Up & Similar Practice */}
                <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-xl bg-[#92aff9] text-[#1f2a44] inline-flex items-center justify-center shrink-0"
                        aria-hidden="true"
                      >
                        <Bot className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[var(--ink)]">Ask AI Tutor About This Case</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          Follow-up Q&amp;A and applied practice calibrated for {yearLevel}.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateSimilarQuestion}
                      disabled={simLoading}
                      className="jw-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                    >
                      {simLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>{simLoading ? 'Generating...' : 'Similar Practice Question'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Explain the root cause simply',
                      'Give a quick sanity check formula',
                      'What happens if we ignore this?',
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={tutorLoading}
                        onClick={() => handleAskCaseTutor(chip)}
                        className="px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-[11px] font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)] disabled:opacity-50 transition-colors"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 focus-within:border-[var(--accent)] transition-colors">
                    <input
                      type="text"
                      value={tutorQuery}
                      onChange={(e) => setTutorQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !tutorLoading) {
                          e.preventDefault();
                          handleAskCaseTutor();
                        }
                      }}
                      placeholder="Ask a follow-up question about this fix or trade-off..."
                      aria-label="Ask AI Tutor a follow-up question about this case"
                      className="flex-1 text-xs bg-transparent text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAskCaseTutor()}
                      disabled={tutorLoading}
                      className="cta-vibrant inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {tutorLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{tutorLoading ? 'Thinking...' : 'Ask'}</span>
                    </button>
                  </div>

                  {tutorError && (
                    <div role="alert" className="p-3 rounded-xl border border-[var(--danger)] text-xs text-[var(--danger)]">
                      {tutorError}
                    </div>
                  )}

                  {tutorReply && (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)]/55 p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-[var(--ink)] text-sm">{tutorReply.headline}</div>
                        <button
                          type="button"
                          onClick={() => onSpeakText(`${tutorReply.headline}. ${tutorReply.explanation}`)}
                          className="text-[var(--accent-ink)] font-semibold hover:underline whitespace-nowrap shrink-0"
                        >
                          Read aloud
                        </button>
                      </div>
                      <p className="text-[var(--ink)] leading-relaxed">{tutorReply.explanation}</p>
                      {tutorReply.steps.length > 0 && (
                        <ol className="list-decimal list-inside space-y-1 text-[var(--ink-muted)]">
                          {tutorReply.steps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ol>
                      )}
                      <div className="font-mono font-semibold text-[var(--ink)]">{tutorReply.keyEquation}</div>
                    </div>
                  )}

                  {simError && (
                    <div role="alert" className="p-3 rounded-xl border border-[var(--danger)] text-xs text-[var(--danger)]">
                      {simError}
                    </div>
                  )}

                  {simQuestion && (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[var(--accent-ink)]">
                          AI Practice Check · {simQuestion.difficulty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSimQuestion(null);
                            setSimSelectedOpt(null);
                            setSimChecked(false);
                          }}
                          className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                          aria-label="Close practice question"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-medium text-[var(--ink)] leading-relaxed">{simQuestion.prompt}</p>
                      <fieldset className="space-y-1.5">
                        <legend className="sr-only">Choose your answer</legend>
                        {simQuestion.options.map((opt) => (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                              simSelectedOpt === opt.id
                                ? 'border-[var(--accent)] bg-[var(--surface)] font-medium'
                                : 'border-[var(--border-hairline)] bg-[var(--surface)]/70 hover:border-[var(--accent)]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`sim-${simQuestion.id}`}
                              checked={simSelectedOpt === opt.id}
                              onChange={() => {
                                setSimSelectedOpt(opt.id);
                                setSimChecked(false);
                              }}
                              className="mt-0.5 accent-[var(--accent)]"
                            />
                            <span className="leading-relaxed">{opt.label}</span>
                          </label>
                        ))}
                      </fieldset>
                      <button
                        type="button"
                        disabled={!simSelectedOpt}
                        onClick={() => setSimChecked(true)}
                        className="cta-vibrant px-4 py-1.5 rounded-full text-xs font-semibold disabled:opacity-50"
                      >
                        Check Answer
                      </button>
                      {simChecked && simSelectedOpt && (() => {
                        const chosen = simQuestion.options.find((o) => o.id === simSelectedOpt);
                        if (!chosen) return null;
                        return (
                          <div
                            role="status"
                            className={`p-3 rounded-lg border space-y-1 ${
                              chosen.isCorrect
                                ? 'border-[var(--success)] bg-[var(--surface)]'
                                : 'border-[var(--warning)] bg-[var(--surface)]'
                            }`}
                          >
                            <div className={`font-semibold ${chosen.isCorrect ? 'text-[var(--success)]' : 'text-[var(--warning)]'}`}>
                              {chosen.isCorrect ? 'Correct — Principle Applied!' : 'Not Quite — Check the Physics'}
                            </div>
                            <p className="text-[var(--ink-muted)] leading-relaxed">{chosen.feedback}</p>
                            <div className="font-mono text-[11px] text-[var(--ink)] pt-1">
                              {simQuestion.keyEquation}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Link to build lasting foundation */}
                {linkedConcept && (
                  <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        Close the underlying prerequisite gap
                      </div>
                      <div className="font-semibold text-sm text-[var(--ink)]">
                        {linkedConcept.code}: {linkedConcept.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenConcept(linkedConcept)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--accent-2)] hover:border-[var(--accent-2)] transition-colors whitespace-nowrap"
                    >
                      <span>Open Interactive Lesson</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
