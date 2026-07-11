import type { MatchProfile } from "@/lib/types";

export const PROFILE_STORAGE_KEY = "deinwettbewerb:suchpass:v1";
export const PROFILE_CHANGE_EVENT = "deinwettbewerb:profile-change";

export function emptyProfile(path: MatchProfile["path"] = "discover"): MatchProfile {
  return {
    path,
    interests: [],
    projectTypes: [],
    outcomes: [],
    formats: [],
  };
}

export function readProfile(): MatchProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? "null") as MatchProfile | null;
    if (!value || !Array.isArray(value.interests) || !Array.isArray(value.formats)) return null;
    return value;
  } catch {
    return null;
  }
}

export function writeProfile(profile: MatchProfile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_EVENT));
  } catch {
    // Matching remains usable in the current tab even when storage is unavailable.
  }
}

export function clearProfile() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_EVENT));
  } catch {
    // No-op: there is nothing else to clear safely.
  }
}
