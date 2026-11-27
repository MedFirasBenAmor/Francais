import { criteriaFromRubric, evaluationRubric } from "@/lib/rubric";
import type { EvaluationDraft, EvaluationGroup, Student } from "@/types/evaluation";

export interface ValidationResult { valid: boolean; errors: Record<string, string> }

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function studentMatchesName(name: string, student: Student) {
  return normalize(name) === normalize(`${student.firstName} ${student.lastName}`);
}

export function validateEvaluation(draft: EvaluationDraft, speakers: Student[], rubric: EvaluationGroup[] = evaluationRubric): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.evaluatorName.trim()) errors.evaluatorName = "Indiquez votre nom.";
  if (!draft.presentationId) errors.presentationId = "Choisissez une présentation.";
  if (draft.role === "student" && speakers.some((speaker) => speaker.id === draft.evaluatorId || studentMatchesName(draft.evaluatorName, speaker))) {
    errors.presentationId = "Vous ne pouvez pas évaluer votre propre présentation.";
  }
  for (const criterion of criteriaFromRubric(rubric)) {
    const value = draft.scores[criterion.id];
    if (value === undefined) errors[criterion.id] = "Note requise.";
    else if (!Number.isInteger(value) || value < 0 || value > criterion.maxScore) errors[criterion.id] = "Note invalide.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
