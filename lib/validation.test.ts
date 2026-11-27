import { describe, expect, it } from "vitest";
import { validateEvaluation } from "@/lib/validation";
import { rubricCriteria } from "@/lib/rubric";
import type { EvaluationDraft } from "@/types/evaluation";

const completeScores = Object.fromEntries(rubricCriteria.map((criterion) => [criterion.id, 0]));
const base: EvaluationDraft = { sessionId: "s1", presentationId: "p1", evaluatorId: "lina", evaluatorName: "Lina Ben Salem", role: "student", scores: completeScores };

describe("validateEvaluation", () => {
  it("accepte toutes les notes à zéro", () => expect(validateEvaluation(base, []).valid).toBe(true));
  it("signale les critères manquants", () => expect(validateEvaluation({ ...base, scores: { relevance: 2 } }, []).errors.mastery).toBeDefined());
  it("refuse l’autoévaluation", () => {
    const speakers = [{ id: "s1", firstName: "Lina", lastName: "Ben Salem" }];
    expect(validateEvaluation(base, speakers).errors.presentationId).toContain("propre");
  });
});
