import { beforeEach, describe, expect, it } from "vitest";
import { getActiveSession, getEvaluations, readEvaluations, saveEvaluation, saveSession, SESSIONS_KEY, STORAGE_KEY } from "@/lib/storage";
import { rubricCriteria } from "@/lib/rubric";
import { demoSession } from "@/lib/demo-data";
import type { EvaluationDraft } from "@/types/evaluation";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
}

const scores = Object.fromEntries(rubricCriteria.map((criterion) => [criterion.id, 2]));
const draft: EvaluationDraft = { sessionId: "session", presentationId: "p1", evaluatorId: "e1", evaluatorName: "Élève", role: "student", scores };
let storage: MemoryStorage;

beforeEach(() => { storage = new MemoryStorage(); });

describe("local evaluation storage", () => {
  it("persiste une évaluation après une nouvelle lecture", () => {
    expect(saveEvaluation(draft, storage).ok).toBe(true);
    expect(readEvaluations(storage).data[0].presentationId).toBe("p1");
  });

  it("modifie une évaluation sans la dupliquer", () => {
    const firstResult = saveEvaluation(draft, storage);
    if (!firstResult.ok) throw new Error(firstResult.error);
    const first = firstResult.data;
    saveEvaluation({ ...draft, id: first.id, scores: { ...scores, relevance: 4 } }, storage);
    expect(readEvaluations(storage).data).toHaveLength(1);
    expect(readEvaluations(storage).data[0].scores.relevance).toBe(4);
  });

  it("conserve une fiche distincte par étudiant évalué", () => {
    saveEvaluation({ ...draft, subjectStudentId: "s1", subjectStudentName: "Élève 1" }, storage);
    saveEvaluation({ ...draft, subjectStudentId: "s2", subjectStudentName: "Élève 2" }, storage);
    saveEvaluation({ ...draft, subjectStudentId: "s1", subjectStudentName: "Élève 1", scores: { ...scores, relevance: 4 } }, storage);
    expect(readEvaluations(storage).data).toHaveLength(2);
    expect(readEvaluations(storage).data.find((item)=>item.subjectStudentId==="s1")?.scores.relevance).toBe(4);
  });

  it("sépare les évaluations étudiant et professeur", () => {
    saveEvaluation(draft, storage);
    saveEvaluation({ ...draft, role: "teacher", evaluatorId: "teacher" }, storage);
    expect(getEvaluations("session", "student", storage).data).toHaveLength(1);
    expect(getEvaluations("session", "teacher", storage).data).toHaveLength(1);
  });

  it("isole les séances et rejette les données corrompues", () => {
    saveEvaluation(draft, storage);
    expect(getEvaluations("another", undefined, storage).data).toHaveLength(0);
    storage.setItem(STORAGE_KEY, "{invalide");
    expect(readEvaluations(storage)).toMatchObject({ ok: false, data: [] });
  });

  it("ne remplace pas silencieusement une collection de séances corrompue", () => {
    storage.setItem(SESSIONS_KEY, "{invalide");
    const result = saveSession({ ...demoSession, id: "nouvelle-session" }, storage);
    expect(result.ok).toBe(false);
    expect(storage.getItem(SESSIONS_KEY)).toBe("{invalide");
  });

  it("retombe sur la démonstration quand la lecture du stockage est interdite", () => {
    const unavailable = { getItem: () => { throw new Error("SecurityError"); } };
    expect(getActiveSession(unavailable).id).toBe(demoSession.id);
    expect(readEvaluations(unavailable)).toMatchObject({ ok: false, data: [] });
  });
});
