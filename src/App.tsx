import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  SlidersHorizontal,
  LogOut,
  LayoutDashboard,
  Wrench,
  BookOpen,
  GitBranch,
  TrendingUp,
  Users,
  FileText,
  Menu,
  X,
  Accessibility,
  ChevronDown,
} from 'lucide-react';
import {
  CONCEPT_NODES,
  ENGINEERING_TRACKS,
  INITIAL_FACULTY_COHORT,
} from './data/curriculum';
import {
  AcademicYear,
  AccessibilitySettings,
  AppTab,
  ConceptNode,
  ConceptStatus,
  CustomRoadmap,
  FacultyInterventionRow,
  QuizAttemptRecord,
  RealWorldSolution,
} from './types';
import {
  LocalUser,
  getActiveSession,
  getAuthToken,
  signOutLocalAccount,
  updateUserYearLevel,
} from './utils/localAuth';
import { AuthPage } from './components/AuthPage';
import { AccessibilityDrawer } from './components/AccessibilityDrawer';
import { OverviewSection } from './components/OverviewSection';
import { LearnWorkspace } from './components/LearnWorkspace';
import { RoadmapSection } from './components/RoadmapSection';
import { ProgressSection } from './components/ProgressSection';
import { FacultySection } from './components/FacultySection';
import { ResearchSection } from './components/ResearchSection';
import { ProblemSolverSection } from './components/ProblemSolverSection';
import { AIChat } from './components/aichat';

const DEFAULT_A11Y: AccessibilitySettings = {
  theme: 'light',
  textScale: 100,
  dyslexiaSpacing: false,
  reduceMotion: false,
  showCaptions: false,
  readAloudRate: 1.0,
};

const A11Y_KEY = 'learnova_a11y_v1';

function userKey(userId: string, slice: string) {
  return `learnova_u_${userId}_${slice}_v1`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const STUDENT_NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'solver', label: 'Solver' },
  { id: 'learn', label: 'Learn' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'progress', label: 'Progress' },
  { id: 'ai', label: 'AI Assistant' },
];

const FACULTY_NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'faculty', label: 'Faculty' },
  { id: 'solver', label: 'Solver' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'progress', label: 'Progress' },
  { id: 'ai', label: 'AI Assistant' },
];

const TAB_ICON: Record<AppTab, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  solver: Wrench,
  learn: BookOpen,
  roadmap: GitBranch,
  progress: TrendingUp,
  faculty: Users,
  ai: Bot,
  research: FileText,
};

const TAB_LABEL: Record<AppTab, string> = {
  overview: 'Overview',
  solver: 'Problem Solver',
  learn: 'Learn Workspace',
  roadmap: 'Prerequisite Roadmap',
  progress: 'My Progress',
  faculty: 'Faculty Insights',
  ai: 'AI Assistant',
  research: 'Research & Standards',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<LocalUser | null>(() => getActiveSession());
  const NAV_ITEMS = currentUser?.role === 'faculty' ? FACULTY_NAV_ITEMS : STUDENT_NAV_ITEMS;
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [activeTrackId, setActiveTrackId] = useState<string>('circuits');
  const [activeConceptId, setActiveConceptId] = useState<string>('phasors');
  const [initialSolverCaseId, setInitialSolverCaseId] = useState<string | null>(null);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [progressLoaded, setProgressLoaded] = useState(false);

  const [a11y, setA11y] = useState<AccessibilitySettings>(() =>
    loadJson<AccessibilitySettings>(A11Y_KEY, DEFAULT_A11Y)
  );
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>(() =>
    currentUser ? loadJson<QuizAttemptRecord[]>(userKey(currentUser.id, 'attempts'), []) : []
  );
  const [customRoadmaps, setCustomRoadmaps] = useState<CustomRoadmap[]>(() =>
    currentUser ? loadJson<CustomRoadmap[]>(userKey(currentUser.id, 'roadmaps'), []) : []
  );
  const [flaggedTopics, setFlaggedTopics] = useState<string[]>(() =>
    currentUser ? loadJson<string[]>(userKey(currentUser.id, 'flagged'), []) : []
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    currentUser ? loadJson<string[]>(userKey(currentUser.id, 'bookmarks'), []) : []
  );
  const [solutions, setSolutions] = useState<RealWorldSolution[]>(() =>
    currentUser ? loadJson<RealWorldSolution[]>(userKey(currentUser.id, 'solutions'), []) : []
  );
  const [facultyCohort, setFacultyCohort] = useState<FacultyInterventionRow[]>(() =>
    currentUser
      ? loadJson<FacultyInterventionRow[]>(userKey(currentUser.id, 'faculty'), INITIAL_FACULTY_COHORT)
      : INITIAL_FACULTY_COHORT
  );

  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [captionText, setCaptionText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastVoiceCommand, setLastVoiceCommand] = useState('');
  const [voiceSupported, setVoiceSupported] = useState(false);
  const voiceRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    setVoiceSupported(Boolean(SpeechRec));
  }, []);

  // Persist accessibility globally across sign-in and main app
  useEffect(() => {
    localStorage.setItem(A11Y_KEY, JSON.stringify(a11y));
  }, [a11y]);

  // Persist per-user progress slices

  // Persist per-user progress slices

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'attempts'), JSON.stringify(attempts));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'attempts', data: attempts }),
    }).catch((error) => console.error('Attempts save failed:', error));
  }, [currentUser, attempts, progressLoaded]);

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'roadmaps'), JSON.stringify(customRoadmaps));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'roadmaps', data: customRoadmaps }),
    }).catch((error) => console.error('Roadmaps save failed:', error));
  }, [currentUser, customRoadmaps, progressLoaded]);

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'flagged'), JSON.stringify(flaggedTopics));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'flagged', data: flaggedTopics }),
    }).catch((error) => console.error('Flagged topics save failed:', error));
  }, [currentUser, flaggedTopics, progressLoaded]);

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'bookmarks'), JSON.stringify(bookmarkedIds));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'bookmarks', data: bookmarkedIds }),
    }).catch((error) => console.error('Bookmarks save failed:', error));
  }, [currentUser, bookmarkedIds, progressLoaded]);

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'solutions'), JSON.stringify(solutions));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'solutions', data: solutions }),
    }).catch((error) => console.error('Solutions save failed:', error));
  }, [currentUser, solutions, progressLoaded]);

  useEffect(() => {
    if (!currentUser || !progressLoaded) return;

    if (currentUser.id === 'guest_local') {
      localStorage.setItem(userKey(currentUser.id, 'faculty'), JSON.stringify(facultyCohort));
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    fetch('/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataKey: 'faculty', data: facultyCohort }),
    }).catch((error) => console.error('Faculty progress save failed:', error));
  }, [currentUser, facultyCohort, progressLoaded]);


  async function handleAuthenticated(user: LocalUser) {
  setProgressLoaded(false);
  setCurrentUser(user);

  const isGuest = user.id === 'guest_local';

  if (isGuest) {
    setAttempts(loadJson<QuizAttemptRecord[]>(userKey(user.id, 'attempts'), []));
    setCustomRoadmaps(loadJson<CustomRoadmap[]>(userKey(user.id, 'roadmaps'), []));
    setFlaggedTopics(loadJson<string[]>(userKey(user.id, 'flagged'), []));
    setBookmarkedIds(loadJson<string[]>(userKey(user.id, 'bookmarks'), []));
    setSolutions(loadJson<RealWorldSolution[]>(userKey(user.id, 'solutions'), []));
    setFacultyCohort(
      loadJson<FacultyInterventionRow[]>(userKey(user.id, 'faculty'), INITIAL_FACULTY_COHORT)
    );
  } else {
    try {
      const token = getAuthToken();

      const response = await fetch('/api/progress', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Could not load progress.');
      }

      const result = await response.json();
      const progress = result.progress || {};

      setAttempts(progress.attempts || []);
      setCustomRoadmaps(progress.roadmaps || []);
      setFlaggedTopics(progress.flagged || []);
      setBookmarkedIds(progress.bookmarks || []);
      setSolutions(progress.solutions || []);
      setFacultyCohort(progress.faculty || INITIAL_FACULTY_COHORT);
    } catch (error) {
      console.error('Progress loading failed:', error);
      announce('Could not load saved progress. Please try signing in again.');
      setProgressLoaded(false);
      return;
    }
  }

  const track = ENGINEERING_TRACKS.find((t) => t.id === user.defaultTrackId) ?? ENGINEERING_TRACKS[0];
  setActiveTrackId(track.id);
  setActiveConceptId(track.conceptIds[0]);
  setActiveTab(user.role === 'faculty' ? 'faculty' : 'overview');

  setProgressLoaded(true);
  announce(`Signed in as ${user.name}.`);
}
useEffect(() => {
  const savedUser = getActiveSession();

  if (savedUser) {
    void handleAuthenticated(savedUser);
  }
}, []);
  function handleChangeYearLevel(nextYear: AcademicYear) {
    if (!currentUser || !progressLoaded) return;
    const updated = updateUserYearLevel(currentUser, nextYear);
    setCurrentUser(updated);
    announce(`Academic year updated to ${nextYear}. AI explanations and roadmaps will adapt.`);
  }

  function handleSignOut() {
    stopSpeaking();
    setProgressLoaded(false);
    signOutLocalAccount();
    setCurrentUser(null);
    setAttempts([]);
    setCustomRoadmaps([]);
    setFlaggedTopics([]);
    setBookmarkedIds([]);
    setSolutions([]);
    setFacultyCohort(INITIAL_FACULTY_COHORT);
    announce('Signed out of LearnNova.');
  }

  // Apply theme, font scale, dyslexia spacing, reduced motion to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', a11y.theme === 'dark');
    root.classList.toggle('a11y-contrast', a11y.theme === 'high-contrast');
    root.classList.toggle('a11y-dyslexia', a11y.dyslexiaSpacing);
    root.classList.toggle('a11y-reduced-motion', a11y.reduceMotion);
    root.style.fontSize = `${a11y.textScale}%`;
  }, [a11y]);

  function announce(message: string) {
    setLiveAnnouncement(message);
    if (a11y.showCaptions) {
      setCaptionText(message);
    }
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function speakText(text: string) {
    setCaptionText(text);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      announce('Text-to-speech is not available in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = a11y.readAloudRate;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function readCurrentSummary() {
    const tabSummaries: Record<AppTab, string> = {
      overview:
        'LearnNova overview. AI-powered personalized engineering learning with Diagnose, Recommend, Assess, and Adapt loop plus research audit of existing platforms.',
      learn:
        'Adaptive learning workspace. Switch between five lesson formats, run interactive engineering labs, take misconception-mapped quizzes with confidence checks, or submit open-ended reasoning.',
      solver:
        'Real-world problem solver. Pick an authentic engineering failure case or paste your own incident to get a root-cause diagnosis, step-by-step fix, trade-offs, and linked prerequisite lessons.',
      roadmap:
        'Prerequisite roadmap view. Inspect cross-subject concept dependencies or generate a custom syllabus roadmap with Gemini.',
      progress:
        'My progress and study plan. View mastery, what to study next, saved concepts, recurring misconceptions, and export your attempt log.',
      faculty:
        'Faculty cohort insights. Review weighted prerequisite bottlenecks, overconfident errors, accessibility adoption, and early intervention status.',
      ai: 'AI Assistant. Ask general questions, explore engineering concepts, learn programming, and get explanations from Gemini.',
      research:
        'Research basis and accessibility architecture. Four peer-reviewed references supporting inclusive, explainable engineering tutoring.',
    };
    speakText(tabSummaries[activeTab]);
  }

  function handleVoiceCommand(raw: string) {
    const cmd = raw.toLowerCase();
    setLastVoiceCommand(`"${raw}"`);
    if (cmd.includes('solve') || cmd.includes('problem') || cmd.includes('case')) {
      setActiveTab('solver');
      announce('Navigated to Real-World Problem Solver.');
    } else if (cmd.includes('learn') || cmd.includes('quiz')) {
      setActiveTab('learn');
      announce('Navigated to Learn workspace.');
    } else if (cmd.includes('roadmap') || cmd.includes('graph') || cmd.includes('syllabus')) {
      setActiveTab('roadmap');
      announce('Navigated to Prerequisite Roadmap.');
    } else if (cmd.includes('progress') || cmd.includes('history') || cmd.includes('saved')) {
      setActiveTab('progress');
      announce('Navigated to My Progress.');
    } else if (cmd.includes('faculty') || cmd.includes('teacher') || cmd.includes('cohort')) {
      setActiveTab('faculty');
      announce('Navigated to Faculty Insights.');
    } else if (cmd.includes('research') || cmd.includes('paper')) {
      setActiveTab('research');
      announce('Navigated to Research Basis.');
    } else if (cmd.includes('overview') || cmd.includes('home')) {
      setActiveTab('overview');
      announce('Navigated to Overview.');
    } else if (cmd.includes('dark')) {
      setA11y((prev) => ({ ...prev, theme: 'dark' }));
      announce('Switched to dark theme.');
    } else if (cmd.includes('light')) {
      setA11y((prev) => ({ ...prev, theme: 'light' }));
      announce('Switched to light theme.');
    } else if (cmd.includes('contrast')) {
      setA11y((prev) => ({ ...prev, theme: 'high-contrast' }));
      announce('Enabled WCAG AAA high contrast theme.');
    } else if (cmd.includes('bigger') || cmd.includes('larger')) {
      setA11y((prev) => ({
        ...prev,
        textScale: prev.textScale === 100 ? 112 : prev.textScale === 112 ? 125 : 140,
      }));
      announce('Increased text size.');
    } else if (cmd.includes('reset text')) {
      setA11y((prev) => ({ ...prev, textScale: 100 }));
      announce('Reset text size to 100 percent.');
    } else if (cmd.includes('read')) {
      readCurrentSummary();
    } else {
      announce(`Voice heard: ${raw}. No matching shortcut.`);
    }
  }

  function toggleVoice() {
    if (listening && voiceRef.current) {
      voiceRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new (SpeechRec as new () => {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    })();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? '';
      if (text) handleVoiceCommand(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    voiceRef.current = rec;
    setListening(true);
    rec.start();
    announce('Listening for voice command.');
  }

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && a11yOpen) {
        setA11yOpen(false);
        return;
      }
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setA11yOpen((o) => !o);
      } else if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        toggleVoice();
      } else if (e.altKey && ['1', '2', '3', '4', '5'].includes(e.key)) {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        setActiveTab(NAV_ITEMS[idx].id);
        announce(`Switched to ${NAV_ITEMS[idx].label}.`);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Compute dynamic mastery, concept statuses & misconception counts from attempts
  const misconceptionCounts: Record<string, number> = {};
  const masteryByConcept: Record<string, number> = {};
  const statusByConcept: Record<string, ConceptStatus> = {};

  attempts.forEach((a) => {
    if (a.misconceptionId) {
      misconceptionCounts[a.misconceptionId] = (misconceptionCounts[a.misconceptionId] ?? 0) + 1;
    }
  });

  CONCEPT_NODES.forEach((node) => {
    const nodeAttempts = attempts.filter((a) => a.conceptId === node.id);
    if (nodeAttempts.length === 0) {
      masteryByConcept[node.id] = 0;
      statusByConcept[node.id] = 'next';
      return;
    }
    const correctCount = nodeAttempts.filter((a) => a.isCorrect).length;
    const updated = Math.round((correctCount / nodeAttempts.length) * 100);
    masteryByConcept[node.id] = updated;
    statusByConcept[node.id] =
      updated >= 80 ? 'mastered' : updated < 60 ? 'gap' : 'review';
  });

  function handleNavigate(tab: AppTab, trackId?: string, focusConceptId?: string) {
    setActiveTab(tab);
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    if (trackId) setActiveTrackId(trackId);
    if (focusConceptId) setActiveConceptId(focusConceptId);
    window.scrollTo({ top: 0, behavior: a11y.reduceMotion ? 'auto' : 'smooth' });
  }

  function handleOpenLessonFromGraph(concept: ConceptNode) {
    setActiveTrackId(concept.trackId);
    setActiveConceptId(concept.id);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: a11y.reduceMotion ? 'auto' : 'smooth' });
  }

  function handleToggleFlag(conceptId: string) {
    setFlaggedTopics((prev) =>
      prev.includes(conceptId) ? prev.filter((id) => id !== conceptId) : [...prev, conceptId]
    );
    announce('Content verification flag updated.');
  }

  function handleToggleBookmark(conceptId: string) {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(conceptId);
      announce(exists ? 'Removed from Saved for Review.' : 'Saved concept for review.');
      return exists ? prev.filter((id) => id !== conceptId) : [...prev, conceptId];
    });
  }

  function handleLoadSampleAttempts() {
    const now = Date.now();
    const day = 86400000;
    const samples: QuizAttemptRecord[] = [
      {
        id: 'sample-1',
        timestamp: new Date(now - 6 * day).toISOString(),
        questionId: 'q-ckt-1',
        conceptId: 'phasors',
        conceptTitle: 'Phasors & Complex Impedance',
        selectedOptionId: 'a',
        isCorrect: false,
        confidence: 'high',
        misconceptionId: 'scalar-reactance-sum',
        misconceptionTitle: 'Adding R, XL, and XC as scalar magnitudes',
      },
      {
        id: 'sample-2',
        timestamp: new Date(now - 5 * day).toISOString(),
        questionId: 'q-ckt-2',
        conceptId: 'complex-algebra',
        conceptTitle: 'Complex Algebra & Euler Form',
        selectedOptionId: 'b',
        isCorrect: true,
        confidence: 'moderate',
      },
      {
        id: 'sample-3',
        timestamp: new Date(now - 4 * day).toISOString(),
        questionId: 'q-stat-1',
        conceptId: 'equilibrium',
        conceptTitle: 'Free-Body Diagrams & Equilibrium',
        selectedOptionId: 'b',
        isCorrect: true,
        confidence: 'high',
      },
      {
        id: 'sample-4',
        timestamp: new Date(now - 3 * day).toISOString(),
        questionId: 'q-stat-2',
        conceptId: 'shear-moment',
        conceptTitle: 'Shear Force & Bending Moment',
        selectedOptionId: 'a',
        isCorrect: false,
        confidence: 'high',
        misconceptionId: 'moment-sign-flip',
        misconceptionTitle: 'Confusing negative bending moment with zero stress',
      },
      {
        id: 'sample-5',
        timestamp: new Date(now - 2 * day).toISOString(),
        questionId: 'q-ckt-1',
        conceptId: 'phasors',
        conceptTitle: 'Phasors & Complex Impedance',
        selectedOptionId: 'c',
        isCorrect: false,
        confidence: 'moderate',
        misconceptionId: 'scalar-reactance-sum',
        misconceptionTitle: 'Adding R, XL, and XC as scalar magnitudes',
      },
      {
        id: 'sample-6',
        timestamp: new Date(now - 2 * day + 3600000).toISOString(),
        questionId: 'q-ctl-2',
        conceptId: 'laplace',
        conceptTitle: 'Laplace Transforms & s-Domain',
        selectedOptionId: 'b',
        isCorrect: true,
        confidence: 'low',
      },
      {
        id: 'sample-7',
        timestamp: new Date(now - 1 * day).toISOString(),
        questionId: 'q-ckt-1',
        conceptId: 'phasors',
        conceptTitle: 'Phasors & Complex Impedance',
        selectedOptionId: 'b',
        isCorrect: true,
        confidence: 'high',
      },
      {
        id: 'sample-8',
        timestamp: new Date(now - 3600000).toISOString(),
        questionId: 'q-ctl-1',
        conceptId: 'control-response',
        conceptTitle: 'Transient Step Response & Stability',
        selectedOptionId: 'b',
        isCorrect: true,
        confidence: 'moderate',
      },
    ];
    setAttempts(samples);
    announce('Loaded 8 sample diagnostic attempts to preview progress analytics.');
  }

  if (!currentUser) {
    return (
      <>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
        <AuthPage
          onAuthenticated={handleAuthenticated}
          onOpenAccessibility={() => setA11yOpen(true)}
        />
        <AccessibilityDrawer
          open={a11yOpen}
          onClose={() => setA11yOpen(false)}
          settings={a11y}
          onChange={(next) => {
            setA11y(next);
            announce('Accessibility preferences saved.');
          }}
          onReset={() => {
            setA11y(DEFAULT_A11Y);
            announce('Accessibility preferences reset to default.');
          }}
          listening={listening}
          voiceSupported={voiceSupported}
          lastVoiceCommand={lastVoiceCommand}
          onToggleVoice={toggleVoice}
          onReadSummary={readCurrentSummary}
        />
      </>
    );
  }

  const SecondaryTabIcon =
    currentUser.role === 'faculty' ? BookOpen : Users;

  const mobileDrawerContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[var(--border-hairline)] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span
            className="jw-brand-mark inline-flex items-center justify-center w-8 h-8 rounded-lg text-white font-display text-sm font-bold shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none">
              <path d="M4 11V9M7.5 14V6M11 12.5V7.5M14.5 15V5M17 11V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--ink)]">
            LearnNova
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Mobile navigation">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon = TAB_ICON[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'sidebar-nav-active font-semibold'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-4 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => handleNavigate(currentUser.role === 'faculty' ? 'learn' : 'faculty')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
              activeTab === (currentUser.role === 'faculty' ? 'learn' : 'faculty')
                ? 'sidebar-nav-active font-semibold'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            <SecondaryTabIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {currentUser.role === 'faculty' ? 'Learning Workspace' : 'Faculty Insights'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('research')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
              activeTab === 'research'
                ? 'sidebar-nav-active font-semibold'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate">Research &amp; Standards</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setA11yOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span className="truncate">Accessibility</span>
          </button>
        </div>
      </nav>

      <div className="p-3 border-t border-[var(--border-hairline)] space-y-2 shrink-0">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-lg bg-[var(--surface-muted)]">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--ink)] shrink-0"
            aria-hidden="true"
          >
            {getInitials(currentUser.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[var(--ink)] truncate">
              {currentUser.name}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] truncate">
              {currentUser.role === 'faculty' ? 'Faculty' : currentUser.yearLevel}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--danger)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
          aria-label="Sign out"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Skip to main content link for keyboard & screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--accent)] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* ARIA live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[272px] max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border-hairline)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {mobileDrawerContent}
          </aside>
        </div>
      )}

      {/* Signature Jamworks Full-Width White Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-[62px] bg-[var(--surface)] border-b border-[var(--border-hairline)] shrink-0">
        <div className="max-w-[1340px] mx-auto h-full px-4 sm:px-7 flex items-center justify-between gap-4">
          {/* Left: Brand logo + wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 -ml-1 rounded-lg text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
            >
              <span
                className="jw-brand-mark inline-flex items-center justify-center w-8 h-8 rounded-[9px] text-white shrink-0"
                aria-hidden="true"
              >
                <svg viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none">
                  <path d="M4 11V9M7.5 14.2V5.8M11 12.6V7.4M14.5 15V5M17 11V9" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                </svg>
              </span>
              <span className="font-display text-[17px] font-extrabold tracking-tight text-[var(--ink)]">
                LearnNova
              </span>
            </button>
          </div>

          {/* Center: Clean horizontal text navigation (exact Jamworks spacing & active blue ink) */}
          <nav
            className="hidden md:flex items-center justify-center gap-7 lg:gap-10"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`text-[14px] transition-colors whitespace-nowrap py-1 ${
                    active
                      ? 'text-[var(--accent)] font-semibold'
                      : 'text-[var(--ink)]/85 hover:text-[var(--accent)] font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNavigate(currentUser.role === 'faculty' ? 'learn' : 'faculty')}
              aria-current={
                activeTab === (currentUser.role === 'faculty' ? 'learn' : 'faculty')
                  ? 'page'
                  : undefined
              }
              className={`hidden lg:inline-flex text-[14px] transition-colors whitespace-nowrap py-1 ${
                activeTab === (currentUser.role === 'faculty' ? 'learn' : 'faculty')
                  ? 'text-[var(--accent)] font-semibold'
                  : 'text-[var(--ink)]/85 hover:text-[var(--accent)] font-medium'
              }`}
            >
              {currentUser.role === 'faculty' ? 'Learn' : 'Faculty'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('research')}
              aria-current={activeTab === 'research' ? 'page' : undefined}
              className={`hidden lg:inline-flex text-[14px] transition-colors whitespace-nowrap py-1 ${
                activeTab === 'research'
                  ? 'text-[var(--accent)] font-semibold'
                  : 'text-[var(--ink)]/85 hover:text-[var(--accent)] font-medium'
              }`}
            >
              Research
            </button>
          </nav>

          {/* Right: Circular accessibility icon + circular initials avatar menu */}
          <div className="flex items-center gap-2.5 shrink-0 relative">
            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              className="w-9 h-9 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[var(--ink-muted)] hover:text-[var(--accent)] inline-flex items-center justify-center transition-colors shrink-0"
              aria-label="Open accessibility and voice controls (Alt+A)"
              title="Accessibility (Alt+A)"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setProfileMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-[var(--surface-muted)] transition-colors shrink-0"
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open account menu"
            >
              <span className="w-8 h-8 rounded-full bg-[var(--surface-muted)] border border-[var(--border-strong)] inline-flex items-center justify-center text-[12px] font-bold text-[var(--ink)]">
                {getInitials(currentUser.name)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)] hidden sm:block" />
            </button>

            {profileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  aria-hidden="true"
                  onClick={() => setProfileMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-60 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-lg py-2 text-xs"
                >
                  <div className="px-4 py-2.5 border-b border-[var(--border-hairline)]">
                    <div className="font-semibold text-sm text-[var(--ink)] truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-[var(--ink-muted)] mt-0.5 truncate">
                      {currentUser.role === 'faculty' ? 'Faculty' : currentUser.yearLevel}
                    </div>
                  </div>
                  <div className="py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavigate(currentUser.role === 'faculty' ? 'learn' : 'faculty')}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <SecondaryTabIcon className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      <span>{currentUser.role === 'faculty' ? 'Learning Workspace' : 'Faculty Insights'}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavigate('research')}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      <span>Research &amp; Standards</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setA11yOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      <span>Accessibility (Alt+A)</span>
                    </button>
                  </div>
                  <div className="pt-1 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-[var(--danger)] hover:bg-[var(--surface-muted)] transition-colors font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content — full-bleed on Overview for edge-to-edge Jamworks hero gradient, centered container on workspace tabs */}
      <main
        id="main-content"
        className={
          activeTab === 'overview'
            ? 'flex-1 w-full'
            : 'flex-1 w-full max-w-[1340px] mx-auto px-4 sm:px-7 py-6 md:py-8'
        }
      >
        <div key={activeTab} className="view-enter">
            {activeTab === 'overview' && (
              <OverviewSection
                onNavigate={handleNavigate}
                onOpenAccessibility={() => setA11yOpen(true)}
                masteryByConcept={masteryByConcept}
                statusByConcept={statusByConcept}
                totalAttempts={attempts.length}
                onOpenSolverCase={(caseId) => {
                  setInitialSolverCaseId(caseId);
                  handleNavigate('solver');
                }}
              />
            )}

            {activeTab === 'solver' && (
              <ProblemSolverSection
                yearLevel={currentUser.yearLevel}
                onChangeYearLevel={handleChangeYearLevel}
                concepts={CONCEPT_NODES}
                onOpenConcept={handleOpenLessonFromGraph}
                solutions={solutions}
                onAddSolution={(sol) => setSolutions((prev) => [sol, ...prev])}
                onDeleteSolution={(id) =>
                  setSolutions((prev) => prev.filter((s) => s.id !== id))
                }
                initialCaseId={initialSolverCaseId}
                onClearInitialCase={() => setInitialSolverCaseId(null)}
                onSpeakText={speakText}
                onStopSpeaking={stopSpeaking}
                isSpeaking={isSpeaking}
                onAnnounce={announce}
              />
            )}

            {activeTab === 'learn' && (
              <LearnWorkspace
                tracks={ENGINEERING_TRACKS}
                concepts={CONCEPT_NODES}
                activeTrackId={activeTrackId}
                activeConceptId={activeConceptId}
                onSelectTrack={setActiveTrackId}
                onSelectConcept={setActiveConceptId}
                yearLevel={currentUser.yearLevel}
                onChangeYearLevel={handleChangeYearLevel}
                attempts={attempts}
                onRecordAttempt={(rec) => setAttempts((prev) => [...prev, rec])}
                misconceptionCounts={misconceptionCounts}
                flaggedTopics={flaggedTopics}
                onFlagTopic={handleToggleFlag}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={handleToggleBookmark}
                readAloudRate={a11y.readAloudRate}
                onSpeakText={speakText}
                onStopSpeaking={stopSpeaking}
                isSpeaking={isSpeaking}
                onAnnounce={announce}
              />
            )}

            {activeTab === 'roadmap' && (
              <RoadmapSection
                yearLevel={currentUser.yearLevel}
                concepts={CONCEPT_NODES}
                selectedConceptId={activeConceptId}
                onSelectConcept={setActiveConceptId}
                masteryByConcept={masteryByConcept}
                statusByConcept={statusByConcept}
                misconceptionCounts={misconceptionCounts}
                onOpenLesson={handleOpenLessonFromGraph}
                customRoadmaps={customRoadmaps}
                onAddRoadmap={(rm) => setCustomRoadmaps((prev) => [rm, ...prev])}
                onDeleteRoadmap={(ts) =>
                  setCustomRoadmaps((prev) => prev.filter((r) => r.createdAt !== ts))
                }
                onAnnounce={announce}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressSection
                studentName={currentUser.name}
                yearLevel={currentUser.yearLevel}
                onChangeYearLevel={handleChangeYearLevel}
                tracks={ENGINEERING_TRACKS}
                concepts={CONCEPT_NODES}
                masteryByConcept={masteryByConcept}
                statusByConcept={statusByConcept}
                misconceptionCounts={misconceptionCounts}
                attempts={attempts}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={handleToggleBookmark}
                onOpenConcept={handleOpenLessonFromGraph}
                onStartQuiz={() => handleNavigate('learn', activeTrackId, activeConceptId)}
                onLoadSampleAttempts={handleLoadSampleAttempts}
                onClearHistory={() => {
                  setAttempts([]);
                  announce('Diagnostic attempt history cleared.');
                }}
              />
            )}

            {activeTab === 'faculty' && (
              <FacultySection
                cohort={facultyCohort}
                onUpdateStatus={(id, status) =>
                  setFacultyCohort((prev) =>
                    prev.map((row) => (row.id === id ? { ...row, status } : row))
                  )
                }
                attempts={attempts}
                concepts={CONCEPT_NODES}
                misconceptionCounts={misconceptionCounts}
              />
            )}

            {activeTab === 'research' && <ResearchSection />}
            {activeTab === 'ai' && <AIChat />}
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface)] mt-8">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-7 py-5 pb-16 sm:pb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
          <div className="sm:pl-14">
            LearnNova · Signed in as <strong className="text-[var(--ink)]">{currentUser.name}</strong> ({currentUser.role === 'faculty' ? 'Faculty' : currentUser.yearLevel})
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate(currentUser.role === 'faculty' ? 'learn' : 'faculty')}
              className="hover:text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              {currentUser.role === 'faculty' ? 'Learning Workspace' : 'Faculty Insights'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('research')}
              className="hover:text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              Research &amp; Standards
            </button>
            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              className="hover:text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              Accessibility (Alt+A)
            </button>
          </div>
        </div>
      </footer>

      {/* Signature Jamworks Bottom-Left Floating Accessibility Button (#877cf2) */}
      <button
        type="button"
        onClick={() => setA11yOpen(true)}
        className="jw-a11y-fab fixed bottom-5 left-5 z-40 w-11 h-11 rounded-full inline-flex items-center justify-center no-print"
        aria-label="Open accessibility controls (Alt+A)"
        title="Accessibility & Voice Controls (Alt+A)"
      >
        <Accessibility className="w-5 h-5" />
      </button>

      {/* Optional Persistent Live Caption Strip */}
      {(a11y.showCaptions || isSpeaking) && captionText && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[calc(100%-6rem)] px-4 py-2.5 rounded-xl bg-[var(--navy)] text-white border border-white/20 text-xs leading-relaxed shadow-xl"
          role="region"
          aria-label="Live audio captions"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="truncate sm:whitespace-normal">{captionText}</span>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setCaptionText('');
              }}
              className="text-[#c7d9fd] font-semibold whitespace-nowrap shrink-0 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <AccessibilityDrawer
        open={a11yOpen}
        onClose={() => setA11yOpen(false)}
        settings={a11y}
        onChange={(next) => {
          setA11y(next);
          announce('Accessibility preferences saved.');
        }}
        onReset={() => {
          setA11y(DEFAULT_A11Y);
          announce('Accessibility preferences reset to default.');
        }}
        listening={listening}
        voiceSupported={voiceSupported}
        lastVoiceCommand={lastVoiceCommand}
        onToggleVoice={toggleVoice}
        onReadSummary={readCurrentSummary}
      />
    </div>
  );
}
