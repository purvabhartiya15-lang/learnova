import { PlatformFlawItem, ResearchPaper } from '../types';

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
      'Statistical sequencing recommends "Review Module 4" without telling students or faculty which concept rule triggered the suggestion.',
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
    targetTab: 'research',
    targetActionLabel: 'Review WCAG Architecture',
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
  {
    id: 'flaw-6',
    category: 'Explainability',
    flawTitle: 'Isolated dashboards leave faculty blind until midterms',
    affectedPlatforms: 'Individual-only courseware & streak apps',
    researchEvidence:
      'Most tools optimize solitary screen completion metrics and gamified streaks instead of surfacing cohort bottlenecks for timely instructor action.',
    impactOnStudents:
      'At-risk learners fall behind silently while faculty discover conceptual bottlenecks too late to intervene.',
    learnNovaFix:
      'Faculty Cohort Insights view aggregating recurring mal-rules, calibration risks, accessibility profiles, and early intervention actions.',
    targetTab: 'faculty',
    targetActionLabel: 'Open Faculty Insights',
  },
];

export const RESEARCH_PAPERS: ResearchPaper[] = [
  {
    number: '01',
    title:
      'A Systematic Literature Review of AI-Driven Intelligent Tutoring Systems in Engineering Education: Emphasizing Personalization, Feedback, and Student Monitoring',
    authors: 'Rodrigues et al.',
    venue: 'IEEE Access, Vol. 13, pp. 190152–190177',
    year: '2025',
    doiOrUrl: 'https://doi.org/10.1109/ACCESS.2025.3626473',
    doiLabel: 'DOI: 10.1109/ACCESS.2025.3626473',
    summary:
      'Reviews AI tutoring deployments across engineering disciplines, emphasizing adaptive learning paths, timely technical feedback, and continuous student monitoring for early academic intervention.',
    designImplication:
      'Shaped LearnNova’s closed Diagnose → Recommend → Assess → Adapt loop and the Faculty Cohort Monitoring view.',
  },
  {
    number: '02',
    title:
      'Could the Use of AI in Higher Education Hinder Students With Disabilities? A Scoping Review',
    authors: 'Oriane Pierrès, Markus Christen, Farinaz Mandana Schmitt-Koopmann & Alireza Darvishy',
    venue: 'IEEE Access',
    year: '2024',
    doiOrUrl:
      'https://scholar.google.com/scholar?q=%22Could+the+Use+of+AI+in+Higher+Education+Hinder+Students+With+Disabilities%22+IEEE+Access+2024',
    doiLabel: 'View via Scholar (IEEE Access, 2024)',
    summary:
      'Identifies critical accessibility gaps in commercial AI EdTech: lack of inclusive co-design, algorithmic bias treating disabled learners as outliers, inaccessible widgets, and privacy risks.',
    designImplication:
      'Motivated Accessibility-by-Design from the first render: persistent WCAG AAA contrast, ARIA live regions, keyboard navigation, captions, and voice STT/TTS commands.',
  },
  {
    number: '03',
    title:
      'Artificial Intelligence in Adaptive Education: A Systematic Review of Techniques for Personalized Learning',
    authors: 'Hariyanto, Francisca Xaveria Diah Kristianingsih & Rizqona Maharani',
    venue: 'Discover Education (Springer Nature), Vol. 4, Article 458',
    year: '2025',
    doiOrUrl: 'https://doi.org/10.1007/s44217-025-00908-6',
    doiLabel: 'DOI: 10.1007/s44217-025-00908-6',
    summary:
      'PRISMA-compliant synthesis of machine learning, multimodal signals, and adaptive sequencing techniques that shift higher education away from rigid one-size-fits-all pacing.',
    designImplication:
      'Guided LearnNova’s multi-format lesson adaptation and Gemini syllabus-to-roadmap sequencing grounded in learner background and pace.',
  },
  {
    number: '04',
    title:
      'Design and Assessment of AI-Based Learning Tools in Higher Education: A Systematic Review',
    authors: 'Jihao Luo, Chenxu Zheng, Jiamin Yin & Hock Hai Teo',
    venue: 'International Journal of Educational Technology in Higher Education, Vol. 22, Article 42',
    year: '2025',
    doiOrUrl: 'https://doi.org/10.1186/s41239-025-00540-2',
    doiLabel: 'DOI: 10.1186/s41239-025-00540-2',
    summary:
      'Synthesizes 63 empirical studies across assessment, personalized feedback, and intelligent tutoring—highlighting that deep critical thinking improves only when AI tools are scaffolded into real curricula.',
    designImplication:
      'Directly inspired the Open-Ended Engineering Reasoning Evaluator and Confidence Calibration metrics to measure genuine conceptual transfer beyond MCQ recall.',
  },
];

export const FEASIBILITY_COLUMNS = [
  {
    heading: '01. Feasibility Analysis',
    items: [
      {
        title: 'Technology Readiness',
        detail:
          'Built on proven standards: React, TypeScript, Tailwind CSS, server-side Gemini API, and native browser Web Speech API (TTS/STT) requiring zero client installs.',
      },
      {
        title: 'Personalized Learning at Scale',
        detail:
          'Directed prerequisite graphs decouple domain accuracy from generative AI, enabling structured remediation tailored to each student’s error signature.',
      },
      {
        title: 'Subject Scalability',
        detail:
          'Syllabus-to-Roadmap engine adapts any STEM curriculum—Circuits, Mechanics, Signals, Thermodynamics, or Algorithms—into prerequisite-linked modules.',
      },
    ],
  },
  {
    heading: '02. Challenges & Risks',
    items: [
      {
        title: 'Diverse Learning Needs',
        detail:
          'Students differ in pace, sensory preferences, and prior math foundations; rigid interfaces amplify inequities instead of reducing them.',
      },
      {
        title: 'AI Accuracy & Hallucinations',
        detail:
          'Unconstrained LLM outputs can produce mathematically flawed derivations or misleading conceptual analogies in high-stakes engineering courses.',
      },
      {
        title: 'Compatibility & Privacy',
        detail:
          'Assistive technologies vary across devices, and student diagnostic histories contain sensitive academic performance data.',
      },
    ],
  },
  {
    heading: '03. Active Mitigations',
    items: [
      {
        title: 'Adaptive Scaffolding',
        detail:
          'Misconception-mapped quiz items, confidence calibration, and open-ended rubric grading prevent superficial "gaming" of progress percentages.',
      },
      {
        title: 'Persistent Accessibility',
        detail:
          'WCAG AA/AAA contrast themes, keyboard-operable schematics, live ARIA announcements, captions, and text scaling stay saved across every session.',
      },
      {
        title: 'Grounded Verification',
        detail:
          'Server-side API architecture (`store: false` stateless calls), syllabus-grounded JSON schemas, transparent reasoning traces, and user inaccuracy flagging.',
      },
    ],
  },
];

export const WORKFLOW_STEPS = [
  {
    num: '1',
    title: 'Profile & Access',
    detail: 'Choose track or bring your syllabus with persistent preferences saved automatically.',
  },
  {
    num: '2',
    title: 'Onboarding Defaults',
    detail: 'Set contrast, text scale, reading spacing, captions, and voice controls once.',
  },
  {
    num: '3',
    title: 'Syllabus & Goals',
    detail: 'Paste any engineering syllabus, set target exam timeline, and disclose math gaps.',
  },
  {
    num: '4',
    title: 'AI Prerequisite Map',
    detail: 'Gemini structures topics into Foundation → Theory → Analysis → Application nodes.',
  },
  {
    num: '5',
    title: 'Learn & Diagnose',
    detail: 'Switch between 5 lesson formats, interactive labs, misconception quizzes, and open-ended grading.',
  },
  {
    num: '6',
    title: 'Adapt & Intervene',
    detail: 'Profile updates dynamically, surfacing explainable next steps and faculty early-warning alerts.',
  },
];
