export type AppTab = 'overview' | 'learn' | 'solver' | 'roadmap' | 'progress' | 'faculty' | 'research' | 'ai';

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export type ContrastTheme = 'light' | 'dark' | 'high-contrast';

export type TextScale = 100 | 112 | 125 | 140;

export type LessonFormat =
  | 'brief'
  | 'derivation'
  | 'lab'
  | 'industry'
  | 'audio';

export type ConfidenceLevel = 'low' | 'moderate' | 'high';

export type ConceptStatus = 'mastered' | 'review' | 'gap' | 'next';

export interface AccessibilitySettings {
  theme: ContrastTheme;
  textScale: TextScale;
  dyslexiaSpacing: boolean;
  reduceMotion: boolean;
  showCaptions: boolean;
  readAloudRate: number;
}

export interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
  misconceptionId?: string;
  feedback: string;
}

export interface DiagnosticQuestion {
  id: string;
  conceptId: string;
  prompt: string;
  difficulty: 'Foundational' | 'Core' | 'Applied';
  options: QuizOption[];
  hint: string;
  prerequisiteTip: string;
}

export interface OpenEndedPrompt {
  id: string;
  conceptId: string;
  title: string;
  scenario: string;
  rubricCriteria: string;
  sampleApproach: string;
}

export interface ConceptNode {
  id: string;
  code: string;
  title: string;
  subject: string;
  trackId: string;
  tier: 'Foundation' | 'Core Theory' | 'Analysis' | 'Application';
  x: number;
  y: number;
  prerequisites: string[];
  defaultMastery: number;
  defaultStatus: ConceptStatus;
  estimatedMinutes: number;
  whyRecommended: string;
  summary: string;
  keyEquation: string;
  equationSpoken: string;
  derivationSteps: string[];
  industryCase: string;
  audioScript: string;
  commonMisconception: {
    id: string;
    title: string;
    description: string;
    remediation: string;
  };
  labType?: 'rlc' | 'beam' | 'rc-step';
}

export interface EngineeringTrack {
  id: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  department: string;
  conceptIds: string[];
  questions: DiagnosticQuestion[];
  openEnded: OpenEndedPrompt;
}

export interface QuizAttemptRecord {
  id: string;
  timestamp: string;
  questionId: string;
  conceptId: string;
  conceptTitle: string;
  selectedOptionId: string;
  isCorrect: boolean;
  confidence: ConfidenceLevel;
  misconceptionId?: string;
  misconceptionTitle?: string;
}

export interface CustomRoadmapModule {
  id: string;
  title: string;
  tier: 'Foundation' | 'Core Theory' | 'Analysis' | 'Application';
  estimatedHours: number;
  prerequisites: string[];
  whyNow: string;
  commonMisconception: string;
  practiceTask: string;
}

export interface CustomRoadmap {
  courseTitle: string;
  estimatedHours: number;
  reasoningSummary: string;
  verificationNote: string;
  modules: CustomRoadmapModule[];
  createdAt: string;
  goal: string;
}

export interface GeminiExplanation {
  headline: string;
  explanation: string;
  steps: string[];
  keyEquation: string;
  equationSpoken: string;
  commonPitfall: string;
  whyThisRecommendation: string;
  selfCheckQuestion: string;
}

export interface GeminiEvaluation {
  verdict: 'Sound Reasoning' | 'Partial Mastery' | 'Misconception Detected';
  conceptualScore: number;
  detectedMisconception: string;
  strengths: string[];
  correctionSteps: string[];
  prerequisiteToRevisit: string;
  reasoningTrace: string;
}

export interface GeminiDiagnosis {
  rootCauseSummary: string;
  calibrationAlert: string;
  priorityAction: string;
  recommendedSequence: {
    step: string;
    reason: string;
    estimatedMinutes: number;
  }[];
  facultyFlagRecommended: boolean;
  facultyNote: string;
}

export interface PlatformFlawItem {
  id: string;
  category: 'Pedagogy' | 'Accessibility' | 'Assessment' | 'Explainability';
  flawTitle: string;
  affectedPlatforms: string;
  researchEvidence: string;
  impactOnStudents: string;
  learnNovaFix: string;
  targetTab: AppTab;
  targetActionLabel: string;
}

export interface ResearchPaper {
  number: string;
  title: string;
  authors: string;
  venue: string;
  year: string;
  doiOrUrl: string;
  doiLabel: string;
  summary: string;
  designImplication: string;
}

export interface FacultyInterventionRow {
  id: string;
  studentCode: string;
  track: string;
  bottleneckConcept: string;
  recurringMisconception: string;
  attemptsCount: number;
  calibrationRisk: 'Overconfident Error' | 'Hesitant Gap' | 'Repeated Mal-Rule';
  accessibilityNeeds: string;
  status: 'Open' | 'Scheduled' | 'Resolved';
}

export interface RealWorldSolution {
  id: string;
  createdAt: string;
  title: string;
  discipline: string;
  yearLevel: AcademicYear;
  problemStatement: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  rootCause: string;
  summary: string;
  steps: {
    title: string;
    detail: string;
    equation?: string;
  }[];
  keyEquation: string;
  equationSpoken: string;
  tradeOffs: {
    option: string;
    benefit: string;
    constraint: string;
  }[];
  fieldPitfall: string;
  relatedConceptId: string;
  verificationCheck: string;
}

export interface GeneratedQuestionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
  misconceptionNote?: string;
}

export interface GeneratedPracticeQuestion {
  id: string;
  conceptTitle: string;
  difficulty: 'Foundational' | 'Core' | 'Applied';
  prompt: string;
  options: GeneratedQuestionOption[];
  governingPrinciple: string;
  keyEquation: string;
  equationSpoken: string;
}

export interface GeminiHintResponse {
  hintLevel: 1 | 2 | 3;
  hintTitle: string;
  hint: string;
  guidingQuestion: string;
  keyFormulaCue?: string;
  nextStepPrompt: string;
  revealsAnswer: boolean;
}

