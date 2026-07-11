const STORAGE_VERSION = 1;

export const SAVED_STORAGE_KEY = `deinwettbewerb:saved:v${STORAGE_VERSION}`;
export const SAVED_CHANGE_EVENT = "deinwettbewerb:saved-change";

type SavedStore = {
  version: typeof STORAGE_VERSION;
  ids: string[];
};

function normalizeIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];

  return Array.from(
    new Set(
      ids.filter(
        (id): id is string => typeof id === "string" && id.trim().length > 0,
      ),
    ),
  );
}

function parseStore(raw: string | null): SavedStore | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);

    if (
      typeof value !== "object" ||
      value === null ||
      !("version" in value) ||
      !("ids" in value) ||
      value.version !== STORAGE_VERSION
    ) {
      return null;
    }

    return {
      version: STORAGE_VERSION,
      ids: normalizeIds(value.ids),
    };
  } catch {
    return null;
  }
}

function dispatchSavedChange(ids: string[]) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<{ ids: string[] }>(SAVED_CHANGE_EVENT, {
      detail: { ids },
    }),
  );
}

export function getSavedIds(): string[] {
  if (typeof window === "undefined") return [];

  try {
    return parseStore(window.localStorage.getItem(SAVED_STORAGE_KEY))?.ids ?? [];
  } catch {
    return [];
  }
}

export function isCompetitionSaved(competitionId: string): boolean {
  return getSavedIds().includes(competitionId);
}

export function setSavedIds(ids: string[]): string[] {
  const normalizedIds = normalizeIds(ids);
  const store: SavedStore = {
    version: STORAGE_VERSION,
    ids: normalizedIds,
  };

  if (typeof window === "undefined") return normalizedIds;

  try {
    window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(store));
    dispatchSavedChange(normalizedIds);
    return normalizedIds;
  } catch {
    return getSavedIds();
  }
}

export function setCompetitionSaved(
  competitionId: string,
  shouldSave: boolean,
): boolean {
  const currentIds = getSavedIds();
  const alreadySaved = currentIds.includes(competitionId);

  if (alreadySaved === shouldSave) return alreadySaved;

  const nextIds = shouldSave
    ? [...currentIds, competitionId]
    : currentIds.filter((id) => id !== competitionId);

  return setSavedIds(nextIds).includes(competitionId);
}

export function toggleCompetitionSaved(competitionId: string): boolean {
  return setCompetitionSaved(
    competitionId,
    !isCompetitionSaved(competitionId),
  );
}

export function subscribeToSaved(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SAVED_STORAGE_KEY || event.key === null) {
      onStoreChange();
    }
  };
  const handleLocalChange = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SAVED_CHANGE_EVENT, handleLocalChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SAVED_CHANGE_EVENT, handleLocalChange);
  };
}
