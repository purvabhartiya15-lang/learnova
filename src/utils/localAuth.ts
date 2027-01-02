
import { AcademicYear } from '../types';

export type UserRole = 'student';

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  yearLevel: AcademicYear;
  defaultTrackId: string;
  createdAt: string;
}

const SESSION_KEY = 'learnova_active_session_v1';
const TOKEN_KEY = 'learnova_auth_token_v1';

interface AuthResponse {
  user?: LocalUser;
  token?: string;
  error?: string;
}

export function getActiveSession(): LocalUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<LocalUser>;

    if (!parsed.id || !parsed.email || !parsed.name) return null;
    if (parsed.role && parsed.role !== 'student') return null;

    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: 'student',
      yearLevel: parsed.yearLevel || '1st Year',
      defaultTrackId: parsed.defaultTrackId || 'circuits',
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveActiveSession(user: LocalUser | null) {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

export async function registerLocalAccount(input: {
  name: string;
  email: string;
  password: string;
  yearLevel: AcademicYear;
  defaultTrackId: string;
}): Promise<{ user?: LocalUser; error?: string }> {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: 'Please enter a valid email address.' };
  }

  if (input.password.length < 8) {
    return { error: 'Password must be at least 8 characters.' };
  }

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        password: input.password,
        role: 'student',
        yearLevel: input.yearLevel,
        defaultTrackId: input.defaultTrackId,
      }),
    });

    const result = (await response.json()) as AuthResponse;

    if (!response.ok || !result.user || !result.token) {
      return { error: result.error || 'Could not create account. Please try again.' };
    }

    localStorage.setItem(TOKEN_KEY, result.token);
    saveActiveSession(result.user);

    return { user: result.user };
  } catch {
    return { error: 'Cannot connect to the server. Please try again.' };
  }
}

export async function signInLocalAccount(input: {
  email: string;
  password: string;
}): Promise<{ user?: LocalUser; error?: string }> {
  const cleanEmail = input.email.trim().toLowerCase();

  if (!cleanEmail || !input.password) {
    return { error: 'Please enter both your email address and password.' };
  }

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password: input.password,
      }),
    });

    const result = (await response.json()) as AuthResponse;

    if (!response.ok || !result.user || !result.token) {
      return { error: result.error || 'Sign-in failed. Please try again.' };
    }

    if (result.user.role !== 'student') {
      return { error: 'Only student accounts can sign in.' };
    }

    localStorage.setItem(TOKEN_KEY, result.token);
    saveActiveSession(result.user);

    return { user: result.user };
  } catch {
    return { error: 'Cannot connect to the server. Please try again.' };
  }
}

export function createGuestSession(yearLevel: AcademicYear = '1st Year'): LocalUser {
  const guest: LocalUser = {
    id: 'guest_local',
    name: 'Guest Learner',
    email: 'guest@local.browser',
    role: 'student',
    yearLevel,
    defaultTrackId: 'circuits',
    createdAt: new Date().toISOString(),
  };

  localStorage.removeItem(TOKEN_KEY);
  saveActiveSession(guest);

  return guest;
}

export function updateUserYearLevel(user: LocalUser, yearLevel: AcademicYear): LocalUser {
  const updated: LocalUser = { ...user, yearLevel };
  saveActiveSession(updated);
  return updated;
}

export function signOutLocalAccount() {
  saveActiveSession(null);
}
