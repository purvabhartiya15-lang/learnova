import { useState } from 'react';
import { Eye, EyeOff, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { AcademicYear } from '../types';
import {
  LocalUser,
  UserRole,
  createGuestSession,
  registerLocalAccount,
  signInLocalAccount,
} from '../utils/localAuth';

interface AuthPageProps {
  onAuthenticated: (user: LocalUser) => void;
  onOpenAccessibility: () => void;
}

const PILLARS = [
  {
    index: '01',
    title: 'Prerequisite Concept Tracing',
    detail: 'Isolate upstream math and physics gaps instead of repeating isolated drills.',
  },
  {
    index: '02',
    title: 'Explainable Reasoning Feedback',
    detail: 'Review confidence calibration alongside AI-evaluated open-ended justifications.',
  },
  {
    index: '03',
    title: 'Persistent Accessibility',
    detail: 'High contrast, text scaling, dyslexia spacing, voice commands, and live captions stay saved.',
  },
];

export function AuthPage({ onAuthenticated, onOpenAccessibility }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [yearLevel, setYearLevel] = useState<AcademicYear>('1st Year');
  const [defaultTrackId, setDefaultTrackId] = useState('circuits');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await registerLocalAccount({
          name,
          email,
          password,
          role,
          yearLevel,
          defaultTrackId,
        });
        if (res.error || !res.user) {
          setError(res.error || 'Could not create account.');
          return;
        }
        onAuthenticated(res.user);
      } else {
        const res = await signInLocalAccount({ email, password });
        if (res.error || !res.user) {
          setError(res.error || 'Sign-in failed.');
          return;
        }
        onAuthenticated(res.user);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <div className="brand-ribbon w-full" aria-hidden="true" />
      {/* Quiet utility top bar */}
      <header className="w-full max-w-[1140px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className="jw-brand-mark inline-flex items-center justify-center w-8 h-8 rounded-[9px] text-white"
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none">
              <path d="M4 11V9M7.5 14.2V5.8M11 12.6V7.4M14.5 15V5M17 11V9" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display text-[17px] font-extrabold tracking-tight whitespace-nowrap">
            LearnNova
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenAccessibility}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
          aria-label="Open accessibility and voice controls (Alt+A)"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Accessibility</span>
        </button>
      </header>

      {/* Centered, unified two-panel Jamworks-inspired auth frame */}
      <main className="flex-1 w-full max-w-[1140px] mx-auto px-5 sm:px-8 py-6 sm:py-10 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--surface)] shadow-[0_8px_30px_rgba(16,24,40,0.06)] dark:shadow-none">
          {/* Left Editorial Brand Panel */}
          <aside className="hero-navy auth-grid-bg lg:col-span-5 text-white p-8 sm:p-10 lg:p-11 flex flex-col justify-between gap-10">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-[#dbe7fe]">
                Adaptive Engineering Platform
              </p>
              <h1 className="font-display text-[clamp(1.75rem,2.5vw,2.3rem)] font-bold leading-[1.12] tracking-tight text-balance">
                Engineering mastery, built from first principles.
              </h1>
              <p className="text-sm text-white/85 leading-relaxed max-w-sm">
                Sign in to resume your diagnostic progress, saved syllabus roadmaps, and tailored reading settings.
              </p>
            </div>

            <ol className="space-y-5 border-t border-white/15 pt-7">
              {PILLARS.map((item, idx) => {
                const indexColor =
                  idx === 0 ? 'text-[#dbe7fe]' : idx === 1 ? 'text-[#9ff2cd]' : 'text-[#fde68a]';
                return (
                <li key={item.index} className="grid grid-cols-[24px_1fr] gap-3 items-start">
                  <span className={`font-mono text-xs font-semibold tabular-nums pt-0.5 ${indexColor}`}>
                    {item.index}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <p className="text-xs text-white/80 leading-relaxed">{item.detail}</p>
                  </div>
                </li>
                );
              })}
            </ol>

            <div className="space-y-5">
              <svg
                viewBox="0 0 320 48"
                className="w-full h-12 opacity-90"
                aria-hidden="true"
                fill="none"
              >
                <line x1="0" y1="24" x2="320" y2="24" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                <path
                  d="M0 24 C 26 2, 52 2, 78 24 C 104 46, 130 46, 156 24 C 182 2, 208 2, 234 24 C 260 46, 286 46, 320 14"
                  stroke="#cfe0fd"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M0 32 C 28 8, 56 8, 84 26 C 112 44, 140 42, 168 20 C 196 4, 224 8, 252 28 C 280 46, 300 40, 320 26"
                  stroke="#9ff2cd"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  opacity="0.88"
                />
                <circle cx="78" cy="24" r="3.5" fill="#fde68a" />
                <circle cx="234" cy="24" r="3.5" fill="#9ff2cd" />
              </svg>
              <p className="text-[11px] text-white/75 leading-relaxed">
                Accounts are stored privately on this browser using salted SHA-256 hashing. No data leaves your device until you use AI tutoring features.
              </p>
            </div>
          </aside>

          {/* Right Form Panel */}
          <section
            className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex items-center justify-center bg-[var(--surface)]"
            aria-labelledby="auth-form-title"
          >
            <div className="w-full max-w-[390px] space-y-7">
              {/* Segmented tab switcher */}
              <div
                className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-hairline)]"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => {
                    setMode('signin');
                    setError('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                    mode === 'signin'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                    mode === 'signup'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="space-y-1">
                <h2 id="auth-form-title" className="text-2xl font-bold tracking-tight">
                  {mode === 'signin' ? 'Welcome back' : 'Create your profile'}
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  {mode === 'signin'
                    ? 'Enter your email and password to open your workspace.'
                    : 'Set your role and starting track to personalize diagnostics.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-[var(--ink)]">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Kulkarni"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-[var(--ink)]">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-[var(--ink)]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label htmlFor="auth-role" className="block text-xs font-semibold text-[var(--ink)]">
                          Role
                        </label>
                        <select
                          id="auth-role"
                          value={role}
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          className="w-full px-3 py-2.5 text-xs rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty / Instructor</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="auth-year" className="block text-xs font-semibold text-[var(--ink)]">
                          Academic Year
                        </label>
                        <select
                          id="auth-year"
                          value={yearLevel}
                          onChange={(e) => setYearLevel(e.target.value as AcademicYear)}
                          className="w-full px-3 py-2.5 text-xs rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="auth-track" className="block text-xs font-semibold text-[var(--ink)]">
                        Starting Track
                      </label>
                      <select
                        id="auth-track"
                        value={defaultTrackId}
                        onChange={(e) => setDefaultTrackId(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                      >
                        <option value="circuits">Circuit Theory</option>
                        <option value="statics">Mechanics &amp; Statics</option>
                        <option value="control">Signals &amp; Control</option>
                      </select>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger)]/6 text-xs text-[var(--danger)]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="cta-vibrant cta-primary w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : mode === 'signin'
                        ? 'Sign In'
                        : 'Create Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-[var(--border-hairline)]" />
                <span className="text-[11px] text-[var(--ink-muted)]">or</span>
                <div className="flex-1 h-px bg-[var(--border-hairline)]" />
              </div>

              <button
                type="button"
                onClick={() => onAuthenticated(createGuestSession())}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)] hover:border-[var(--accent)] transition-colors"
              >
                Continue as Guest
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full max-w-[1140px] mx-auto px-5 sm:px-8 py-5 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
        <span>LearnNova</span>
        <span>Press Alt+A anytime for accessibility settings</span>
      </footer>
    </div>
  );
}
