// Verlauf und Favoriten – nur lokal im Browser gespeichert.

export interface HistoryEntry {
  /** Codetyp (bcid) */
  bcid: string;
  /** QR-Vorlage (nur bei QR) */
  template?: string;
  /** Formularwerte (QR) oder Klartext (andere Codes) */
  values?: Record<string, string>;
  text?: string;
  /** Kurzbeschreibung für die Liste */
  label: string;
  pinned?: boolean;
  ts: number;
}

export const MAX_UNPINNED = 12;

/** Gleicher Inhalt = gleicher Eintrag */
export const entryKey = (e: Pick<HistoryEntry, 'bcid' | 'template' | 'values' | 'text'>) =>
  JSON.stringify([e.bcid, e.template ?? '', e.text ?? '', Object.entries(e.values ?? {}).sort()]);

/** Fügt einen Eintrag vorne ein, entfernt Duplikate (Pin bleibt erhalten) und begrenzt nicht angeheftete Einträge. */
export function addEntry(list: HistoryEntry[], e: HistoryEntry): HistoryEntry[] {
  const key = entryKey(e);
  const existing = list.find((x) => entryKey(x) === key);
  const rest = list.filter((x) => entryKey(x) !== key);
  const merged = [{ ...e, pinned: existing?.pinned || e.pinned }, ...rest];
  let unpinned = 0;
  return merged.filter((x) => x.pinned || ++unpinned <= MAX_UNPINNED);
}

export function togglePin(list: HistoryEntry[], key: string): HistoryEntry[] {
  return list.map((x) => (entryKey(x) === key ? { ...x, pinned: !x.pinned } : x));
}

export function removeEntry(list: HistoryEntry[], key: string): HistoryEntry[] {
  return list.filter((x) => entryKey(x) !== key);
}

/** Angeheftete zuerst, sonst nach Zeit */
export const sortEntries = (list: HistoryEntry[]) => [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.ts - a.ts);

const KEY = 'codes:history';

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(list: HistoryEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* privater Modus o. Ä. */
  }
}
