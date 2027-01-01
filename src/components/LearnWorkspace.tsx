import { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Square,
  AlertTriangle,
  CheckCircle2,
  Flag,
  Bookmark,
  Mic,
  MicOff,
  Loader2,
  BookOpen,
  ArrowRight,
  HelpCircle,
  Bot,
  FileText,
  ListOrdered,
  FlaskConical,
  Briefcase,
  Headphones,
  Send,
  Sparkles,
  Lightbulb,
  X,
} from 'lucide-react';
import {
  AcademicYear,
  ConfidenceLevel,
  ConceptNode,
  EngineeringTrack,
  GeminiDiagnosis,
  GeminiEvaluation,
  GeminiExplanation,
  GeminiHintResponse,
  GeneratedPracticeQuestion,
  LessonFormat,
  QuizAttemptRecord,
} from '../types';
import { InteractiveLabs } from './InteractiveLabs';

interface LearnWorkspaceProps {
  tracks: EngineeringTrack[];
  concepts: ConceptNode[];
  activeTrackId: string;
  activeConceptId: string;
  onSelectTrack: (trackId: string) => void;
  onSelectConcept: (conceptId: string) => void;
  yearLevel: AcademicYear;
  onChangeYearLevel: (next: AcademicYear) => void;
  attempts: QuizAttemptRecord[];
  onRecordAttempt: (attempt: QuizAttemptRecord) => void;
  misconceptionCounts: Record<string, number>;
  flaggedTopics: string[];
  onFlagTopic: (conceptId: string) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (conceptId: string) => void;
  readAloudRate: number;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  isSpeaking: boolean;
  onAnnounce: (msg: string) => void;
}

const FORMAT_TABS: { id: LessonFormat; label: string; icon: typeof FileText }[] = [
  { id: 'brief', label: 'Concise Brief', icon: FileText },
  { id: 'derivation', label: 'Derivation', icon: ListOrdered },
  { id: 'lab', label: 'Interactive Lab', icon: FlaskConical },
  { id: 'industry', label: 'Industry Case', icon: Briefcase },
  { id: 'audio', label: 'Audio & Captions', icon: Headphones },
];

export function LearnWorkspace({
  tracks,
  concepts,
  activeTrackId,
  activeConceptId,
  onSelectTrack,
  onSelectConcept,
  yearLevel,
  onChangeYearLevel,
  attempts,
  onRecordAttempt,
  misconceptionCounts,
  flaggedTopics,
  onFlagTopic,
  bookmarkedIds,
  onToggleBookmark,
  readAloudRate,
  onSpeakText,
  onStopSpeaking,
  isSpeaking,
  onAnnounce,
}: LearnWorkspaceProps) {
  const track = tracks.find((t) => t.id === activeTrackId) ?? tracks[0];
  const trackConcepts = concepts.filter((c) => track.conceptIds.includes(c.id));
  const concept =
    trackConcepts.find((c) => c.id === activeConceptId) ??
    concepts.find((c) => c.id === activeConceptId) ??
    trackConcepts[0];

  const [lessonFormat, setLessonFormat] = useState<LessonFormat>('brief');
  const [assessMode, setAssessMode] = useState<'quiz' | 'open-ended'>('quiz');

  // Quiz state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel>('moderate');
  const [showHint, setShowHint] = useState(false);

  // Gemini states
  const [studentQuestion, setStudentQuestion] = useState('');
  const [aiExplanation, setAiExplanation] = useState<GeminiExplanation | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState('');

  const [diagnosis, setDiagnosis] = useState<GeminiDiagnosis | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagError, setDiagError] = useState('');

  // Open-ended justification state
  const [oeAnswer, setOeAnswer] = useState('');
  const [oeEval, setOeEval] = useState<GeminiEvaluation | null>(null);
  const [oeLoading, setOeLoading] = useState(false);
  const [oeError, setOeError] = useState('');
  const [dictating, setDictating] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Progressive AI Hints (Quiz & Open-Ended)
  const [quizHints, setQuizHints] = useState<GeminiHintResponse[]>([]);
  const [quizHintLoading, setQuizHintLoading] = useState(false);
  const [quizHintError, setQuizHintError] = useState('');

  const [oeHints, setOeHints] = useState<GeminiHintResponse[]>([]);
  const [oeHintLoading, setOeHintLoading] = useState(false);
  const [oeHintError, setOeHintError] = useState('');

  // Dynamic AI-Generated Practice Questions
  const [genDifficulty, setGenDifficulty] = useState<'Foundational' | 'Core' | 'Applied'>('Core');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedPracticeQuestion[]>([]);
  const [genIndex, setGenIndex] = useState(0);
  const [genSelectedOptId, setGenSelectedOptId] = useState<string | null>(null);
  const [genChecked, setGenChecked] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState('');

  useEffect(() => {
    setQuestionIndex(0);
    setSelectedOptId(null);
    setShowHint(false);
    setDiagnosis(null);
    setDiagError('');
    setOeEval(null);
    setOeError('');
    setQuizHints([]);
    setQuizHintError('');
    setOeHints([]);
    setOeHintError('');
    setGeneratedQuestions([]);
    setGenIndex(0);
    setGenSelectedOptId(null);
    setGenChecked(false);
    setGenError('');
  }, [activeTrackId]);

  useEffect(() => {
    setAiExplanation(null);
    setExplainError('');
  }, [concept.id, lessonFormat]);

  useEffect(() => {
    setQuizHints([]);
    setQuizHintError('');
  }, [questionIndex]);

  const currentQ = track.questions[questionIndex % track.questions.length];
  const chosenOption = currentQ.options.find((o) => o.id === selectedOptId) ?? null;
  const trackAttempts = attempts.filter((a) => track.conceptIds.includes(a.conceptId));
  const correctCount = trackAttempts.filter((a) => a.isCorrect).length;
  const overconfidentErrors = trackAttempts.filter(
    (a) => !a.isCorrect && a.confidence === 'high'
  ).length;
  const activeMiscCount = misconceptionCounts[concept.commonMisconception.id] ?? 0;
  const isFlagged = flaggedTopics.includes(concept.id);
  const isBookmarked = bookmarkedIds.includes(concept.id);

  function handleQuizSubmit() {
    if (!chosenOption) return;
    const targetConcept = concepts.find((c) => c.id === currentQ.conceptId) ?? concept;
    const record: QuizAttemptRecord = {
      id: `${Date.now()}-${currentQ.id}`,
      timestamp: new Date().toISOString(),
      questionId: currentQ.id,
      conceptId: currentQ.conceptId,
      conceptTitle: targetConcept.title,
      selectedOptionId: chosenOption.id,
      isCorrect: chosenOption.isCorrect,
      confidence,
      misconceptionId: chosenOption.misconceptionId,
      misconceptionTitle: chosenOption.misconceptionId
        ? targetConcept.commonMisconception.title
        : undefined,
    };
    onRecordAttempt(record);
    if (!chosenOption.isCorrect) {
      onAnnounce(
        `Incorrect answer on ${targetConcept.title}. ${
          confidence === 'high' ? 'High-confidence misconception flagged. ' : ''
        }Review prerequisite tip.`
      );
      if (targetConcept.id !== concept.id) {
        onSelectConcept(targetConcept.id);
      }
    } else {
      onAnnounce(`Correct answer recorded on ${targetConcept.title}.`);
    }
  }

  async function handleAskGeminiExplain(presetQuestion?: string) {
    const q = (presetQuestion ?? studentQuestion).trim();
    if (presetQuestion) setStudentQuestion(presetQuestion);
    setExplainLoading(true);
    setExplainError('');
    try {
      const prereqNames = concept.prerequisites.map(
        (id) => concepts.find((c) => c.id === id)?.title ?? id
      );
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: concept.title,
          subject: concept.subject,
          format: lessonFormat,
          misconception: activeMiscCount > 0 ? concept.commonMisconception.title : '',
          question: q,
          prerequisiteNames: prereqNames,
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate AI explanation.');
      setAiExplanation(data as GeminiExplanation);
      onAnnounce(`Adaptive explanation ready for ${concept.title}.`);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Explanation request failed.');
    } finally {
      setExplainLoading(false);
    }
  }

  async function handleRequestQuizHint() {
    const nextLevel = Math.min(3, quizHints.length + 1) as 1 | 2 | 3;
    setQuizHintLoading(true);
    setQuizHintError('');
    try {
      const targetConcept = concepts.find((c) => c.id === currentQ.conceptId) ?? concept;
      const attemptLabel = chosenOption
        ? `Student is considering option: "${chosenOption.label}"`
        : '';
      const res = await fetch('/api/ai/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemOrQuestion: currentQ.prompt,
          studentAttempt: attemptLabel,
          hintLevel: nextLevel,
          topic: targetConcept.title,
          discipline: track.department,
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate hint.');
      setQuizHints((prev) =>
        [...prev.filter((h) => h.hintLevel !== nextLevel), data as GeminiHintResponse].sort(
          (a, b) => a.hintLevel - b.hintLevel
        )
      );
      onAnnounce(`Progressive hint ${nextLevel} of 3 ready.`);
    } catch (err) {
      setQuizHintError(err instanceof Error ? err.message : 'Hint request failed.');
    } finally {
      setQuizHintLoading(false);
    }
  }

  async function handleRequestOeHint() {
    const nextLevel = Math.min(3, oeHints.length + 1) as 1 | 2 | 3;
    setOeHintLoading(true);
    setOeHintError('');
    try {
      const oeConcept = concepts.find((c) => c.id === track.openEnded.conceptId) ?? concept;
      const res = await fetch('/api/ai/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemOrQuestion: track.openEnded.scenario,
          studentAttempt: oeAnswer.trim(),
          hintLevel: nextLevel,
          topic: oeConcept.title,
          discipline: track.department,
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate hint.');
      setOeHints((prev) =>
        [...prev.filter((h) => h.hintLevel !== nextLevel), data as GeminiHintResponse].sort(
          (a, b) => a.hintLevel - b.hintLevel
        )
      );
      onAnnounce(`Reasoning hint ${nextLevel} of 3 ready.`);
    } catch (err) {
      setOeHintError(err instanceof Error ? err.message : 'Hint request failed.');
    } finally {
      setOeHintLoading(false);
    }
  }

  async function handleGeneratePracticeQuestions() {
    setGenLoading(true);
    setGenError('');
    setGenSelectedOptId(null);
    setGenChecked(false);
    setGenIndex(0);
    try {
      const res = await fetch('/api/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: concept.title,
          subject: concept.subject,
          difficulty: genDifficulty,
          count: 3,
          yearLevel,
          context: `${concept.summary} Key equation: ${concept.keyEquation}. Common misconception: ${concept.commonMisconception.title}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate practice questions.');
      const list = Array.isArray(data.questions) ? (data.questions as GeneratedPracticeQuestion[]) : [];
      if (list.length === 0) throw new Error('Gemini did not return any practice questions.');
      setGeneratedQuestions(list);
      onAnnounce(`${list.length} AI practice questions generated for ${concept.title}.`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Question generation failed.');
    } finally {
      setGenLoading(false);
    }
  }

  async function handleRunDiagnosis() {
    if (trackAttempts.length === 0) return;
    setDiagLoading(true);
    setDiagError('');
    try {
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackTitle: track.title,
          attempts: trackAttempts.slice(-12),
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Diagnostic analysis failed.');
      setDiagnosis(data as GeminiDiagnosis);
      onAnnounce('Root-cause diagnosis generated.');
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : 'Diagnostic request failed.');
    } finally {
      setDiagLoading(false);
    }
  }

  async function handleEvaluateOpenEnded() {
    if (oeAnswer.trim().length < 10) {
      setOeError('Please write at least a brief engineering justification (10+ characters).');
      return;
    }
    setOeLoading(true);
    setOeError('');
    try {
      const oeConcept = concepts.find((c) => c.id === track.openEnded.conceptId) ?? concept;
      const res = await fetch('/api/ai/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptTitle: oeConcept.title,
          promptQuestion: track.openEnded.scenario,
          rubricCriteria: track.openEnded.rubricCriteria,
          studentResponse: oeAnswer.trim(),
          yearLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
      setOeEval(data as GeminiEvaluation);
      onAnnounce(`Reasoning evaluation complete: ${data.verdict}.`);
    } catch (err) {
      setOeError(err instanceof Error ? err.message : 'Evaluation request failed.');
    } finally {
      setOeLoading(false);
    }
  }

  function toggleDictation() {
    if (dictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictating(false);
      return;
    }
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      setOeError('Voice dictation is not supported in this browser. Please type your response.');
      return;
    }
    const recognition = new (SpeechRec as new () => {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    })();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setOeAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setDictating(false);
    recognition.onend = () => setDictating(false);
    recognitionRef.current = recognition;
    setDictating(true);
    recognition.start();
  }

  const labTypeForConcept =
    concept.labType ??
    (track.id === 'circuits' ? 'rlc' : track.id === 'statics' ? 'beam' : 'rc-step');

  return (
    <div className="space-y-6">
      {/* Jamworks-style Document Header Row: title & meta left, track switcher & year right */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[var(--ink)] leading-tight">
            {concept.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)] mt-1">
            <span>{concept.subject} · {concept.tier} · {concept.estimatedMinutes} min</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              <strong className="text-[var(--ink)]">{correctCount}/{trackAttempts.length}</strong> checks right
            </span>
            {overconfidentErrors > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[var(--warning)] font-semibold">
                  {overconfidentErrors} overconfident
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="jw-tab-track flex flex-wrap items-center gap-1 p-1 rounded-xl">
            {tracks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onSelectTrack(t.id);
                  onSelectConcept(t.conceptIds[0]);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  t.id === track.id
                    ? 'jw-tab-active'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {t.shortTitle}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
            <span className="sr-only">Academic year level</span>
            <select
              aria-label="Academic year level"
              value={yearLevel}
              onChange={(e) => onChangeYearLevel(e.target.value as AcademicYear)}
              className="px-3 py-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] text-xs font-semibold"
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>
          </label>
        </div>
      </div>

      {/* Exact Jamworks 2-Column Split Study Stage (~62% content / ~38% AI & quiz panel) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE */}
        <section className="lg:col-span-8 space-y-4" aria-label="Adaptive lesson viewer">
          {/* Concept selector strip */}
          <div className="flex flex-wrap items-center gap-2">
            {trackConcepts.map((c) => {
              const active = c.id === concept.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectConcept(c.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent)] text-white'
                      : 'jw-pill'
                  }`}
                >
                  {c.code}: {c.title}
                </button>
              );
            })}
          </div>

          {/* Signature Jamworks Segmented Horizontal Tab Bar (#f4f5f7 track + #3f67d5 active tab) */}
          <div
            className="jw-tab-track flex flex-wrap items-center gap-1 p-1.5 rounded-xl"
            role="tablist"
            aria-label="Lesson format switcher"
          >
            {FORMAT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = lessonFormat === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLessonFormat(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-wide font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'jw-tab-active'
                      : 'text-[var(--ink)]/80 hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Content reader pane + Jamworks right-edge vertical micro-toolbar */}
          <div className="flex gap-3 items-start">
            <div className="flex-1 min-w-0 surface-card rounded-2xl p-6 space-y-5">
              {/* Explainable Reason Strip */}
              <div className="rounded-xl bg-[var(--surface-muted)] p-3.5 text-xs space-y-1">
                <div className="font-semibold text-[var(--ink)]">
                  Why You Are Seeing This Concept
                </div>
                <p className="text-[var(--ink-muted)] leading-relaxed">{concept.whyRecommended}</p>
                {activeMiscCount > 0 && (
                  <p className="text-[var(--warning)] font-medium pt-1">
                    Recurring misconception logged ({activeMiscCount}x): {concept.commonMisconception.title}
                  </p>
                )}
              </div>

              {/* Format Content Area */}
              <div className="space-y-4">
            {lessonFormat === 'brief' && (
              <>
                <p className="text-sm leading-relaxed text-[var(--ink)]">{concept.summary}</p>
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-4">
                  <div className="text-xs text-[var(--ink-muted)] mb-1">Governing Equation</div>
                  <div className="font-mono text-sm font-semibold">{concept.keyEquation}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-2">
                    Screen-reader reading: {concept.equationSpoken}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--warning)] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Frequent Engineering Pitfall: {concept.commonMisconception.title}</span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {concept.commonMisconception.remediation}
                  </p>
                </div>
              </>
            )}

            {lessonFormat === 'derivation' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold">Step-by-Step First-Principles Sequence</div>
                <ol className="space-y-2.5">
                  {concept.derivationSteps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums mt-1">
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3.5 font-mono text-xs font-semibold">
                  {concept.keyEquation}
                </div>
              </div>
            )}

            {lessonFormat === 'lab' && <InteractiveLabs labType={labTypeForConcept} />}

            {lessonFormat === 'industry' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                  <BookOpen className="w-4 h-4" />
                  <span>Applied Engineering Case</span>
                </div>
                <p className="text-sm leading-relaxed">{concept.industryCase}</p>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Core principle link: {concept.keyEquation}
                </p>
              </div>
            )}

            {lessonFormat === 'audio' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold">Audio Narration &amp; Synchronized Transcript</h4>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Speech rate: {readAloudRate.toFixed(1)}x (adjustable in Accessibility Controls)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      isSpeaking
                        ? onStopSpeaking()
                        : onSpeakText(`${concept.audioScript} Key equation: ${concept.equationSpoken}`)
                    }
                    className="btn-accent-solid cta-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
                  >
                    {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{isSpeaking ? 'Stop Narration' : 'Play Narration'}</span>
                  </button>
                </div>
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-4 text-sm leading-relaxed space-y-2">
                  <div className="text-xs font-semibold text-[var(--ink-muted)]">Live Caption Transcript</div>
                  <p>{concept.audioScript}</p>
                  <p className="text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-hairline)]">
                    Equation readout: {concept.equationSpoken}
                  </p>
                </div>
              </div>
            )}
          </div>

              {/* Grounded Gemini Adaptive Explanation Box (Jamworks AI Assistant style) */}
              <div className="pt-5 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-xl bg-[#92aff9] text-[#1f2a44] inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Bot className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[var(--ink)] leading-snug">
                      Personal AI Explanation
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Ask a doubt in {lessonFormat} format calibrated for {yearLevel}.
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Explain simply',
                    'Worked analogy',
                    'Key pitfall to avoid',
                    'Check my intuition',
                  ].map((quickLabel) => (
                    <button
                      key={quickLabel}
                      type="button"
                      disabled={explainLoading}
                      onClick={() => handleAskGeminiExplain(quickLabel)}
                      className="jw-pill px-3 py-1 rounded-full text-[11px] font-semibold disabled:opacity-55 transition-colors"
                    >
                      {quickLabel}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 focus-within:border-[var(--accent)] transition-colors">
                  <input
                    type="text"
                    value={studentQuestion}
                    onChange={(e) => setStudentQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !explainLoading) {
                        e.preventDefault();
                        handleAskGeminiExplain();
                      }
                    }}
                    placeholder="Ask a question about a specific step or doubt..."
                    aria-label="Ask a specific question about this engineering concept"
                    className="flex-1 text-xs bg-transparent text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAskGeminiExplain()}
                    disabled={explainLoading}
                    className="cta-vibrant inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {explainLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{explainLoading ? 'Thinking...' : 'Adapt with Gemini'}</span>
                  </button>
                </div>

                {explainError && (
                  <div role="alert" className="p-3 rounded-xl border border-[var(--danger)] text-xs text-[var(--danger)]">
                    {explainError}
                  </div>
                )}

                {aiExplanation && (
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)]/55 p-4 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[var(--ink)]">{aiExplanation.headline}</h4>
                      <button
                        type="button"
                        onClick={() => onSpeakText(`${aiExplanation.headline}. ${aiExplanation.explanation}`)}
                        className="text-[var(--accent-ink)] font-semibold hover:underline whitespace-nowrap shrink-0"
                      >
                        Read aloud
                      </button>
                    </div>
                    <p className="text-[var(--ink)] leading-relaxed">{aiExplanation.explanation}</p>
                    {aiExplanation.steps.length > 0 && (
                      <ol className="space-y-1 list-decimal list-inside text-[var(--ink-muted)]">
                        {aiExplanation.steps.map((st, idx) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    )}
                    <div className="font-mono font-semibold text-[var(--ink)] pt-1">
                      {aiExplanation.keyEquation}
                    </div>
                    <p className="text-[var(--ink-muted)]">
                      <strong className="text-[var(--ink)]">Reasoning Trace: </strong>
                      {aiExplanation.whyThisRecommendation}
                    </p>
                    <p className="text-[var(--warning)]">
                      <strong>Watch out: </strong>
                      {aiExplanation.commonPitfall}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Signature Jamworks Vertical Micro-Toolbar beside reading pane */}
            <div className="flex flex-col gap-2 shrink-0 sticky top-[82px]">
              <button
                type="button"
                onClick={() => onToggleBookmark(concept.id)}
                aria-pressed={isBookmarked}
                title={isBookmarked ? 'Saved for review' : 'Save concept'}
                aria-label={isBookmarked ? 'Remove saved concept' : 'Save concept'}
                className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors ${
                  isBookmarked
                    ? 'bg-[var(--accent-soft-hover)] text-[var(--accent-ink)]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() =>
                  isSpeaking
                    ? onStopSpeaking()
                    : onSpeakText(`${concept.title}. ${concept.audioScript} Key equation: ${concept.equationSpoken}`)
                }
                title={isSpeaking ? 'Stop Audio' : 'Read Aloud'}
                aria-label={isSpeaking ? 'Stop Audio' : 'Read Aloud'}
                className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors ${
                  isSpeaking
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                }`}
              >
                {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onFlagTopic(concept.id)}
                aria-pressed={isFlagged}
                title={isFlagged ? 'Flagged for verification' : 'Verify content'}
                aria-label={isFlagged ? 'Remove verification flag' : 'Flag for verification'}
                className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors ${
                  isFlagged
                    ? 'bg-[#fdf6e7] text-[var(--warning)]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                }`}
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT STAGE: Jamworks-styled white card for Quiz & Open-Ended Reasoning */}
        <section className="lg:col-span-4 surface-card rounded-2xl p-5 space-y-5 lg:sticky lg:top-[82px]" aria-label="Diagnostic assessment and open-ended grading">
          <div className="jw-tab-track flex items-center gap-1 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAssessMode('quiz')}
              className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                assessMode === 'quiz'
                  ? 'jw-tab-active'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Diagnostic Quiz
            </button>
            <button
              type="button"
              onClick={() => setAssessMode('open-ended')}
              className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                assessMode === 'open-ended'
                  ? 'jw-tab-active'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Open-Ended
            </button>
          </div>

          {assessMode === 'quiz' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span className="font-mono tabular-nums">
                  Question {questionIndex + 1} of {track.questions.length} · {currentQ.difficulty}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                </button>
              </div>

              <p className="text-sm font-medium leading-relaxed">{currentQ.prompt}</p>

              {showHint && (
                <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]">
                  <strong className="text-[var(--ink)]">Prerequisite cue: </strong>
                  {currentQ.hint}
                </div>
              )}

              {/* Progressive Gemini Hints (1 -> 2 -> 3) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleRequestQuizHint}
                  disabled={quizHintLoading || quizHints.length >= 3}
                  className="w-full jw-pill inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-semibold disabled:opacity-55 transition-colors"
                >
                  {quizHintLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Lightbulb className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {quizHintLoading
                      ? 'Generating Hint...'
                      : quizHints.length === 0
                      ? 'AI Progressive Hint (1/3)'
                      : quizHints.length < 3
                      ? `Next AI Hint (${quizHints.length + 1}/3)`
                      : 'All 3 AI Hints Shown'}
                  </span>
                </button>
                {quizHintError && (
                  <div role="alert" className="p-2.5 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
                    {quizHintError}
                  </div>
                )}
                {quizHints.length > 0 && (
                  <div className="space-y-2">
                    {quizHints.map((h) => (
                      <div
                        key={h.hintLevel}
                        className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)]/50 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--ink)]">
                            Hint {h.hintLevel}/3: {h.hintTitle}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--accent-ink)] font-semibold">
                            No Spoiler
                          </span>
                        </div>
                        <p className="text-[var(--ink-muted)] leading-relaxed">{h.hint}</p>
                        {h.keyFormulaCue && (
                          <div className="font-mono text-[11px] font-semibold text-[var(--ink)] bg-[var(--surface)] px-2 py-1 rounded">
                            {h.keyFormulaCue}
                          </div>
                        )}
                        <p className="text-[var(--ink)] font-medium">Think: {h.guidingQuestion}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <fieldset className="space-y-2">
                <legend className="sr-only">Select your answer</legend>
                {currentQ.options.map((opt) => {
                  const selected = selectedOptId === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--surface-muted)] font-medium'
                          : 'border-[var(--border-hairline)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name={currentQ.id}
                        checked={selected}
                        onChange={() => setSelectedOptId(opt.id)}
                        className="mt-0.5 accent-[var(--accent)]"
                      />
                      <span className="leading-relaxed">{opt.label}</span>
                    </label>
                  );
                })}
              </fieldset>

              {/* Confidence Calibration Selector */}
              <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                <div className="text-xs font-semibold">
                  Confidence Check (Exposes Overconfident Errors)
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['low', 'moderate', 'high'] as ConfidenceLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setConfidence(lvl)}
                      aria-pressed={confidence === lvl}
                      className={`py-1.5 px-4 text-xs rounded-full capitalize font-semibold transition-colors ${
                        confidence === lvl
                          ? 'btn-accent-solid'
                          : 'jw-pill'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuizSubmit}
                  disabled={!selectedOptId}
                  className="cta-vibrant cta-primary flex-1 py-2.5 px-4 rounded-full text-xs font-semibold disabled:opacity-50"
                >
                  Check &amp; Diagnose
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuestionIndex((i) => (i + 1) % track.questions.length);
                    setSelectedOptId(null);
                    setShowHint(false);
                  }}
                  className="py-2.5 px-3 rounded-lg border border-[var(--border-hairline)] text-xs font-medium hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
                >
                  Next →
                </button>
              </div>

              {/* Instant Diagnostic Feedback */}
              {chosenOption &&
                trackAttempts.some(
                  (a) => a.questionId === currentQ.id && a.selectedOptionId === chosenOption.id
                ) && (
                  <div
                    role="status"
                    className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                      chosenOption.isCorrect
                        ? 'border-[var(--success)] bg-[var(--surface-muted)]'
                        : 'border-[var(--warning)] bg-[var(--surface-muted)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {chosenOption.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                          <span>Verified Understanding</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                          <span>
                            {confidence === 'high'
                              ? 'Overconfident Misconception Detected'
                              : 'Conceptual Gap Detected'}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[var(--ink-muted)] leading-relaxed">{chosenOption.feedback}</p>
                    {!chosenOption.isCorrect && (
                      <p className="text-[var(--ink)]">
                        <strong>Prerequisite action: </strong>
                        {currentQ.prerequisiteTip}
                      </p>
                    )}
                  </div>
                )}

              {/* Gemini Full Root-Cause Diagnosis */}
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                <button
                  type="button"
                  onClick={handleRunDiagnosis}
                  disabled={diagLoading || trackAttempts.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs font-semibold hover:border-[var(--accent)] disabled:opacity-50 transition-colors"
                >
                  {diagLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {diagLoading
                      ? 'Analyzing Root Causes...'
                      : 'Run Gemini Root-Cause Diagnosis'}
                  </span>
                </button>
                {trackAttempts.length === 0 && (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Submit at least one quiz answer above to unlock personalized AI diagnosis.
                  </p>
                )}
                {diagError && (
                  <div role="alert" className="p-3 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
                    {diagError}
                  </div>
                )}
                {diagnosis && (
                  <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs space-y-2.5">
                    <div className="font-semibold text-sm">Personalized Diagnostic Trace</div>
                    <p className="leading-relaxed">{diagnosis.rootCauseSummary}</p>
                    <p className="text-[var(--warning)]">
                      <strong>Calibration: </strong>
                      {diagnosis.calibrationAlert}
                    </p>
                    <div className="space-y-1.5 pt-1">
                      <div className="font-semibold">Recommended Sequence</div>
                      {diagnosis.recommendedSequence.map((item, i) => (
                        <div key={i} className="flex gap-2">
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" />
                          <div>
                            <span className="font-medium">{item.step}</span>{' '}
                            <span className="font-mono text-[var(--ink-muted)]">
                              ({item.estimatedMinutes} min)
                            </span>
                            <div className="text-[var(--ink-muted)]">{item.reason}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Practice Question Generator */}
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink)]">
                    AI Practice Generator
                  </span>
                  <select
                    aria-label="Generated question difficulty"
                    value={genDifficulty}
                    onChange={(e) => setGenDifficulty(e.target.value as 'Foundational' | 'Core' | 'Applied')}
                    className="px-2 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--ink)]"
                  >
                    <option value="Foundational">Foundational</option>
                    <option value="Core">Core</option>
                    <option value="Applied">Applied</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleGeneratePracticeQuestions}
                  disabled={genLoading}
                  className="w-full jw-pill inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold disabled:opacity-60 transition-colors"
                >
                  {genLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>
                    {genLoading ? 'Generating 3 Questions...' : 'Generate AI Practice Questions'}
                  </span>
                </button>
                {genError && (
                  <div role="alert" className="p-2.5 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
                    {genError}
                  </div>
                )}
                {generatedQuestions.length > 0 && (() => {
                  const gq = generatedQuestions[genIndex % generatedQuestions.length];
                  const gChosen = gq.options.find((o) => o.id === genSelectedOptId) ?? null;
                  return (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--accent-ink)]">
                          AI Q{(genIndex % generatedQuestions.length) + 1}/{generatedQuestions.length} · {gq.difficulty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setGeneratedQuestions([]);
                            setGenSelectedOptId(null);
                            setGenChecked(false);
                          }}
                          aria-label="Clear generated practice questions"
                          className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-medium text-[var(--ink)] leading-relaxed">{gq.prompt}</p>
                      <fieldset className="space-y-1.5">
                        <legend className="sr-only">Select answer for AI practice question</legend>
                        {gq.options.map((opt) => (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                              genSelectedOptId === opt.id
                                ? 'border-[var(--accent)] bg-[var(--surface)] font-medium'
                                : 'border-[var(--border-hairline)] bg-[var(--surface)]/70 hover:border-[var(--accent)]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`gen-${gq.id}`}
                              checked={genSelectedOptId === opt.id}
                              onChange={() => {
                                setGenSelectedOptId(opt.id);
                                setGenChecked(false);
                              }}
                              className="mt-0.5 accent-[var(--accent)]"
                            />
                            <span className="leading-relaxed">{opt.label}</span>
                          </label>
                        ))}
                      </fieldset>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!genSelectedOptId}
                          onClick={() => setGenChecked(true)}
                          className="cta-vibrant flex-1 py-1.5 px-3 rounded-full text-xs font-semibold disabled:opacity-50"
                        >
                          Check Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGenIndex((idx) => (idx + 1) % generatedQuestions.length);
                            setGenSelectedOptId(null);
                            setGenChecked(false);
                          }}
                          className="py-1.5 px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-medium hover:border-[var(--accent)] whitespace-nowrap"
                        >
                          Next →
                        </button>
                      </div>
                      {genChecked && gChosen && (
                        <div
                          role="status"
                          className={`p-3 rounded-lg border space-y-1 ${
                            gChosen.isCorrect
                              ? 'border-[var(--success)] bg-[var(--surface)]'
                              : 'border-[var(--warning)] bg-[var(--surface)]'
                          }`}
                        >
                          <div className={`font-semibold ${gChosen.isCorrect ? 'text-[var(--success)]' : 'text-[var(--warning)]'}`}>
                            {gChosen.isCorrect ? 'Correct — Strong Reasoning!' : 'Misconception Check'}
                          </div>
                          <p className="text-[var(--ink-muted)] leading-relaxed">{gChosen.feedback}</p>
                          <div className="font-mono text-[11px] font-semibold text-[var(--ink)] pt-1">
                            {gq.keyEquation}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            /* OPEN-ENDED ENGINEERING REASONING EVALUATOR (Solves MCQ-only flaw) */
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono text-[var(--accent)]">
                  Fixes MCQ-only grading flaw
                </div>
                <h3 className="text-sm font-semibold mt-0.5">{track.openEnded.title}</h3>
                <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">
                  {track.openEnded.scenario}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="oe-justification" className="text-xs font-semibold">
                    Your Engineering Justification
                  </label>
                  <button
                    type="button"
                    onClick={toggleDictation}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs border transition-colors ${
                      dictating
                        ? 'border-[#b91c1c] bg-[#b91c1c] text-white'
                        : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {dictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{dictating ? 'Stop Dictation' : 'Voice Dictate'}</span>
                  </button>
                </div>
                <textarea
                  id="oe-justification"
                  rows={5}
                  value={oeAnswer}
                  onChange={(e) => setOeAnswer(e.target.value)}
                  placeholder="Explain the underlying physical principle, the failure risk, and one engineering design trade-off..."
                  className="w-full p-3 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] leading-relaxed"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEvaluateOpenEnded}
                  disabled={oeLoading}
                  className="cta-vibrant cta-primary flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold disabled:opacity-60"
                >
                  {oeLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{oeLoading ? 'Evaluating...' : 'Evaluate Reasoning with Gemini'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOeAnswer(track.openEnded.sampleApproach)}
                  className="py-2.5 px-3 rounded-lg border border-[var(--border-hairline)] text-xs font-medium hover:bg-[var(--surface-muted)] whitespace-nowrap"
                >
                  Load Example
                </button>
              </div>

              <button
                type="button"
                onClick={handleRequestOeHint}
                disabled={oeHintLoading || oeHints.length >= 3}
                className="w-full jw-pill inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold disabled:opacity-55 transition-colors"
              >
                {oeHintLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lightbulb className="w-3.5 h-3.5" />}
                <span>
                  {oeHintLoading
                    ? 'Preparing Hint...'
                    : oeHints.length === 0
                    ? 'Need a Hint? (1/3)'
                    : oeHints.length < 3
                    ? `Next Reasoning Hint (${oeHints.length + 1}/3)`
                    : 'All 3 Hints Shown'}
                </span>
              </button>

              {oeHintError && (
                <div role="alert" className="p-2.5 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
                  {oeHintError}
                </div>
              )}

              {oeHints.length > 0 && (
                <div className="space-y-2">
                  {oeHints.map((h) => (
                    <div
                      key={h.hintLevel}
                      className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)]/50 text-xs space-y-1"
                    >
                      <div className="font-semibold text-[var(--ink)]">
                        Hint {h.hintLevel}/3: {h.hintTitle}
                      </div>
                      <p className="text-[var(--ink-muted)] leading-relaxed">{h.hint}</p>
                      {h.keyFormulaCue && (
                        <div className="font-mono text-[11px] font-semibold text-[var(--ink)] bg-[var(--surface)] px-2 py-1 rounded">
                          {h.keyFormulaCue}
                        </div>
                      )}
                      <p className="text-[var(--ink)] font-medium">Think: {h.guidingQuestion}</p>
                    </div>
                  ))}
                </div>
              )}

              {oeError && (
                <div role="alert" className="p-3 rounded-lg border border-[var(--danger)] text-xs text-[var(--danger)]">
                  {oeError}
                </div>
              )}

              {oeEval && (
                <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{oeEval.verdict}</span>
                    <span className="font-mono tabular-nums font-semibold">
                      Rubric: {oeEval.conceptualScore}/100
                    </span>
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{oeEval.reasoningTrace}</p>
                  {oeEval.detectedMisconception && (
                    <p className="text-[var(--warning)]">
                      <strong>Misconception Check: </strong>
                      {oeEval.detectedMisconception}
                    </p>
                  )}
                  <div className="space-y-1">
                    <div className="font-semibold">Correction / Next Steps</div>
                    <ul className="list-disc list-inside space-y-0.5 text-[var(--ink-muted)]">
                      {oeEval.correctionSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                  <p>
                    <strong>Revisit Prerequisite: </strong>
                    {oeEval.prerequisiteToRevisit}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
