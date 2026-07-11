"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  PROFILE_CHANGE_EVENT,
  PROFILE_STORAGE_KEY,
  readProfile,
} from "@/lib/profile";

function subscribeToProfile(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROFILE_STORAGE_KEY || event.key === null) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(PROFILE_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PROFILE_CHANGE_EVENT, onStoreChange);
  };
}

function hasStoredProfile() {
  return readProfile() !== null;
}

export function HomeLastMatchLink() {
  const hasLastMatch = useSyncExternalStore(
    subscribeToProfile,
    hasStoredProfile,
    () => false,
  );

  if (!hasLastMatch) return null;

  return (
    <Link className="home-last-match-link" href="/treffer">
      <span>Letztes Matching anzeigen</span>
      <span aria-hidden="true">&#8599;</span>
    </Link>
  );
}
