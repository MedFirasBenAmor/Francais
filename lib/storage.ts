import type { Evaluation, EvaluationDraft, EvaluationRole, Session } from "@/types/evaluation";
import { demoSession } from "@/lib/demo-data";
import { isCompleteEvaluation, isSession } from "@/lib/schemas";

export const STORAGE_KEY = "evalpres:evaluations";
export const STORAGE_VERSION = 1;
export const SESSIONS_KEY = "evalpres:sessions:v1";
export const ACTIVE_SESSION_KEY = "evalpres:active-session";
export const IMPORTED_EVALUATIONS_KEY = "evalpres:imported-evaluations:v1";

interface StorageEnvelope { version: number; evaluations: Evaluation[] }
export interface StorageResult<T> { ok: boolean; data: T; error?: string }
export type SaveResult = { ok: true; data: Evaluation } | { ok: false; error: string; data?: Evaluation };

function isEvaluation(value: unknown): value is Evaluation {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Evaluation>;
  return typeof item.id === "string" && typeof item.sessionId === "string" && typeof item.presentationId === "string" &&
    typeof item.evaluatorId === "string" && typeof item.evaluatorName === "string" &&
    (item.role === "student" || item.role === "teacher") && typeof item.scores === "object" && item.scores !== null &&
    Object.values(item.scores).length > 0 && Object.values(item.scores).every((score)=>Number.isInteger(score)&&Number(score)>=0&&Number(score)<=4) &&
    typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}

function browserStorage(): Storage | null {
  try { return typeof window !== "undefined" ? window.localStorage : null; }
  catch { return null; }
}
type ReadWriteStorage = Pick<Storage, "getItem" | "setItem">;

function readCollection<T>(key: string, guard: (item: unknown) => item is T, fallback: T[], storage: Pick<Storage, "getItem"> | null): StorageResult<T[]> {
  if (!storage) return { ok: false, data: fallback, error: "Stockage indisponible." };
  try {
    const raw = storage.getItem(key);
    if (!raw) return { ok: true, data: fallback };
    const parsed = JSON.parse(raw) as { version?: number; items?: unknown[] };
    if (parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.items) || !parsed.items.every(guard)) return { ok: false, data: fallback, error: "Données locales invalides." };
    return { ok: true, data: parsed.items };
  } catch { return { ok: false, data: fallback, error: "Impossible de lire les données locales." }; }
}

function writeCollection<T>(key: string, items: T[], storage: Pick<Storage, "setItem"> | null): StorageResult<T[]> {
  if (!storage) return { ok: false, data: items, error: "Stockage indisponible." };
  try { storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, items })); return { ok: true, data: items }; }
  catch { return { ok: false, data: items, error: "L’espace de stockage est indisponible ou saturé." }; }
}

export function readSessions(storage: Pick<Storage, "getItem"> | null = browserStorage()) {
  return readCollection(SESSIONS_KEY, isSession, [demoSession], storage);
}

export function saveSession(session: Session, storage: ReadWriteStorage | null = browserStorage()) {
  const current = readSessions(storage);
  if (!current.ok) return { ...current, session };
  const next = current.data.filter((item) => item.id !== session.id);
  next.push(session);
  const written = writeCollection(SESSIONS_KEY, next, storage);
  if (written.ok) {
    try { storage?.setItem(ACTIVE_SESSION_KEY, session.id); }
    catch { return { ok: false, data: written.data, error: "Séance enregistrée, mais impossible de la définir comme active.", session }; }
  }
  return { ...written, session };
}

export function getActiveSession(storage: Pick<Storage, "getItem"> | null = browserStorage()): Session {
  const sessions = readSessions(storage).data;
  let activeId: string | null = null;
  try { activeId = storage?.getItem(ACTIVE_SESSION_KEY) ?? null; } catch { /* use a safe fallback */ }
  return sessions.find((session) => session.id === activeId) ?? sessions.find((session) => !session.isDemo) ?? demoSession;
}

export function setActiveSession(id: string, storage: Pick<Storage, "setItem"> | null = browserStorage()) {
  try { storage?.setItem(ACTIVE_SESSION_KEY, id); return { ok: Boolean(storage) }; } catch { return { ok: false }; }
}

export function readImportedEvaluations(storage: Pick<Storage, "getItem"> | null = browserStorage()) {
  return readCollection(IMPORTED_EVALUATIONS_KEY, (item): item is Evaluation => isCompleteEvaluation(item), [], storage);
}

export function writeImportedEvaluations(evaluations: Evaluation[], storage: Pick<Storage, "setItem"> | null = browserStorage()) {
  return writeCollection(IMPORTED_EVALUATIONS_KEY, evaluations, storage);
}

export function commitSessionData(session: Session, evaluations: Evaluation[], imported: Evaluation[], storage: Storage | null = browserStorage()): StorageResult<Session> {
  if (!storage) return { ok: false, data: session, error: "Stockage indisponible." };
  const keys = [SESSIONS_KEY, ACTIVE_SESSION_KEY, STORAGE_KEY, IMPORTED_EVALUATIONS_KEY] as const;
  const previous = new Map<string, string | null>();
  try {
    for (const key of keys) previous.set(key, storage.getItem(key));
    const sessions = readSessions(storage);
    if (!sessions.ok) return { ok: false, data: session, error: sessions.error };
    storage.setItem(SESSIONS_KEY, JSON.stringify({ version: STORAGE_VERSION, items: [...sessions.data.filter((item) => item.id !== session.id), session] }));
    storage.setItem(ACTIVE_SESSION_KEY, session.id);
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, evaluations } satisfies StorageEnvelope));
    storage.setItem(IMPORTED_EVALUATIONS_KEY, JSON.stringify({ version: STORAGE_VERSION, items: imported }));
    return { ok: true, data: session };
  } catch {
    for (const [key, value] of previous) {
      try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); } catch { /* best-effort rollback */ }
    }
    return { ok: false, data: session, error: "Échec de l’opération : les données précédentes ont été restaurées autant que possible." };
  }
}

export function readEvaluations(storage: Pick<Storage, "getItem"> | null = browserStorage()): StorageResult<Evaluation[]> {
  if (!storage) return { ok: false, data: [], error: "Stockage indisponible." };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ok: true, data: [] };
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope>;
    if (parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.evaluations) || !parsed.evaluations.every(isEvaluation)) {
      return { ok: false, data: [], error: "Les données locales sont invalides ou incompatibles." };
    }
    return { ok: true, data: parsed.evaluations };
  } catch {
    return { ok: false, data: [], error: "Impossible de lire les données locales." };
  }
}

export function writeEvaluations(evaluations: Evaluation[], storage: Pick<Storage, "setItem"> | null = browserStorage()): StorageResult<Evaluation[]> {
  if (!storage) return { ok: false, data: evaluations, error: "Stockage indisponible." };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, evaluations } satisfies StorageEnvelope));
    return { ok: true, data: evaluations };
  } catch {
    return { ok: false, data: evaluations, error: "L’espace de stockage est indisponible ou saturé." };
  }
}

function uniqueId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `evaluation-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function saveEvaluation(draft: EvaluationDraft, storage?: Pick<Storage, "getItem" | "setItem">): SaveResult {
  const selectedStorage = storage ?? browserStorage();
  const current = readEvaluations(selectedStorage);
  if (!current.ok && current.error !== undefined && current.data.length === 0) {
    let rawExists: string | null = null;
    try { rawExists = selectedStorage?.getItem(STORAGE_KEY) ?? null; } catch { /* handled below */ }
    if (rawExists) return { ok: false, error: current.error ?? "Données locales invalides." };
  }
  const now = new Date().toISOString();
  const existingIndex = current.data.findIndex((item) => item.id === draft.id || (!draft.id && item.role === draft.role && item.sessionId === draft.sessionId && item.presentationId === draft.presentationId && item.evaluatorId === draft.evaluatorId && item.subjectStudentId === draft.subjectStudentId));
  const existing = existingIndex >= 0 ? current.data[existingIndex] : undefined;
  const evaluation: Evaluation = {
    ...draft,
    id: existing?.id ?? uniqueId(),
    scores: Object.fromEntries(Object.entries(draft.scores).filter((entry): entry is [string, number] => entry[1] !== undefined)),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const next = [...current.data];
  if (existingIndex >= 0) next[existingIndex] = evaluation;
  else next.push(evaluation);
  const written = writeEvaluations(next, selectedStorage);
  return written.ok ? { ok: true, data: evaluation } : { ok: false, data: evaluation, error: written.error ?? "L’enregistrement local a échoué." };
}

export function getEvaluations(sessionId: string, role?: EvaluationRole, storage?: Pick<Storage, "getItem">) {
  const result = readEvaluations(storage ?? browserStorage());
  return { ...result, data: result.data.filter((item) => item.sessionId === sessionId && (!role || item.role === role)) };
}
