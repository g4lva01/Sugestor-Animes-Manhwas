const STORAGE_KEY = "sugestor_privacy_history_v1";

export interface HistoryEntry {
  id: string;
  title: string;
  media_type: "anime" | "manhwa";
  query: string;
  viewedAt: string;
}

export interface HistoryState {
  excludedIds: string[];
  entries: HistoryEntry[];
}

const DEFAULT_STATE: HistoryState = {
  excludedIds: [],
  entries: [],
};

export function loadHistoryState(): HistoryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<HistoryState>;
    return {
      excludedIds: Array.isArray(parsed.excludedIds) ? parsed.excludedIds : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveHistoryState(state: HistoryState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function excludeWorkId(workId: string): HistoryState {
  const current = loadHistoryState();
  if (current.excludedIds.includes(workId)) return current;
  const next: HistoryState = {
    ...current,
    excludedIds: [...current.excludedIds, workId],
  };
  saveHistoryState(next);
  return next;
}

export function recordRecommendations(
  query: string,
  items: Array<{ id: string; title: string; media_type: "anime" | "manhwa" }>
): HistoryState {
  const current = loadHistoryState();
  const now = new Date().toISOString();
  const newEntries: HistoryEntry[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    media_type: item.media_type,
    query,
    viewedAt: now,
  }));

  const deduped = [
    ...newEntries,
    ...current.entries.filter((e) => !items.some((i) => i.id === e.id)),
  ].slice(0, 40);

  const next: HistoryState = {
    ...current,
    entries: deduped,
  };
  saveHistoryState(next);
  return next;
}

export function clearHistoryState(): HistoryState {
  localStorage.removeItem(STORAGE_KEY);
  return DEFAULT_STATE;
}