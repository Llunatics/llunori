'use client';

import { useSyncExternalStore } from 'react';

// Local Collector Profile: Llunori is a zero-backend, privacy-first app —
// "signing in" creates a local profile stored on the device (llunori_profile_v1),
// migrating seamlessly from legacy nuvellite_profile_v1 if present, and staying
// separate from the collection store so signing out never touches saved books.

export interface LocalProfile {
  name: string;
  tag?: string;
  signedInAt: string;
}

const PROFILE_KEY = 'llunori_profile_v1';
const LEGACY_PROFILE_KEY = 'nuvellite_profile_v1';

let profile: LocalProfile | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function initFromStorage(): LocalProfile | null {
  if (initialized || typeof window === 'undefined') return profile;
  initialized = true;
  try {
    const raw =
      window.localStorage.getItem(PROFILE_KEY) ??
      window.localStorage.getItem(LEGACY_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalProfile;
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
        profile = parsed;
        if (!window.localStorage.getItem(PROFILE_KEY)) {
          window.localStorage.setItem(PROFILE_KEY, raw);
        }
      }
    }
  } catch {
    profile = null;
  }
  return profile;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): LocalProfile | null {
  return initialized ? profile : initFromStorage();
}

export function useProfile() {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const signIn = (name: string, tag?: string) => {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    profile = {
      name: clean,
      tag: tag?.trim().slice(0, 40) || undefined,
      signedInAt: new Date().toISOString(),
    };
    initialized = true;
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Best-effort persistence.
    }
    emit();
  };

  const signOut = () => {
    profile = null;
    initialized = true;
    try {
      window.localStorage.removeItem(PROFILE_KEY);
      window.localStorage.removeItem(LEGACY_PROFILE_KEY);
    } catch {
      // Best-effort.
    }
    emit();
  };

  return { profile: current, isSignedIn: current !== null, signIn, signOut };
}

export function profileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
