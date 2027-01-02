import { PlatformFlawItem } from '../types';

export const PLATFORM_FLAWS_RESEARCH: PlatformFlawItem[] = [
  {
    id: 'flaw-1',
    category: 'Pedagogy',
    flawTitle: 'Reductionist drill loops hide prerequisite structure',
    affectedPlatforms: 'ALEKS, Knewton Alta',
    researchEvidence:
      'Atomized micro-skill mastery lists break holistic engineering subjects into isolated calculations without revealing why a failure happened upstream.',
    impactOnStudents:
      'Learners memorize plug-and-chug steps for isolated quizzes yet fail multi-concept exams and design labs.',
    learnNovaFix:
      'Interactive cross-subject Prerequisite Concept Graph (DAG) tracing every quiz gap back to its root foundation.',
    targetTab: 'roadmap',
    targetActionLabel: 'Inspect Concept Graph',
  },
  {
    id: 'flaw-2',
    category: 'Explainability',
    flawTitle: 'Black-box recommendations with no reasoning trace',
    affectedPlatforms: 'Century Tech, legacy adaptive LMS',
    researchEvidence:
      'Statistical sequencing recommends "Review Module 4" without telling students which concept rule triggered the suggestion.',
    impactOnStudents:
      'Erodes trust in AI pacing and causes learners to skip remediation because it feels arbitrary.',
    learnNovaFix:
      'Every recommendation displays a traceable "Why Now" rationale grounded in prerequisites and quiz history, plus a Gemini accuracy verification control.',
    targetTab: 'learn',
    targetActionLabel: 'View Explainable Tutor',
  },
  {
    id: 'flaw-3',
    category: 'Accessibility',
    flawTitle: 'WCAG failures, unannounced dynamic AI, lost preferences',
    affectedPlatforms: 'Khanmigo, generic LLM chat wrappers',
    researchEvidence:
      '2024–2025 scoping reviews document missing ARIA live regions, keyboard traps in multi-pane dashboards, and zero persistence for assistive settings.',
    impactOnStudents:
      'Screen-reader, low-vision, motor-impaired, and neurodivergent learners face compounding barriers inside tools marketed as inclusive.',
    learnNovaFix:
      'Persistent Accessibility Drawer (WCAG AAA high contrast, text scaling, dyslexia spacing, reduced motion, ARIA live announcements, Web Speech STT/TTS & captions).',
    targetTab: 'learn',
    targetActionLabel: 'Try Accessible Workspace',
  },
  {
    id: 'flaw-4',
    category: 'Assessment',
    flawTitle: 'Convergent MCQ-only grading ignores reasoning & mal-rules',
    affectedPlatforms: 'Standard LMS quizzes (Moodle, Canvas banks)',
    researchEvidence:
      'Binary right/wrong scoring misses recurring qualitative misconceptions and cannot assess open-ended engineering justification.',
    impactOnStudents:
      'Students repeat the exact same sign, phase, or free-body error across semesters without targeted diagnosis.',
    learnNovaFix:
      'Misconception-mapped distractors paired with Confidence Calibration and a Gemini-powered Open-Ended Engineering Reasoning Evaluator.',
    targetTab: 'learn',
    targetActionLabel: 'Try Reasoning Evaluator',
  },
  {
    id: 'flaw-5',
    category: 'Pedagogy',
    flawTitle: 'Single-format passive video fatigue & ungrounded LLM errors',
    affectedPlatforms: 'MOOC platforms (Coursera, edX) & raw chatbots',
    researchEvidence:
      'One-format lectures fatigue diverse learners, while unconstrained LLM chats can hallucinate technical derivations without syllabus guardrails.',
    impactOnStudents:
      'Students either disengage passively or unknowingly memorize flawed formulas.',
    learnNovaFix:
      '5-format instant lesson switcher (Brief, Derivation, Interactive Lab, Industry Case, Audio + Captions) anchored to syllabus equations with Flag Inaccuracy feedback.',
    targetTab: 'learn',
    targetActionLabel: 'Open Multi-Format Lab',
  },
];
