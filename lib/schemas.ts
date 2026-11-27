import { RUBRIC_VERSION, criteriaFromRubric, rubricForSession } from "@/lib/rubric";
import type { Evaluation, EvaluationGroup, Session, StudentExportFile } from "@/types/evaluation";

export const MAX_FILE_SIZE = 2 * 1024 * 1024;
export const MAX_EVALUATIONS_PER_FILE = 250;
const object = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 300) => typeof value === "string" && value.length > 0 && value.length <= max;

export function isCompleteEvaluation(value: unknown, rubric?: EvaluationGroup[]): value is Evaluation {
  if (!object(value) || !text(value.id, 150) || !text(value.sessionId, 150) || !text(value.presentationId, 150) || !text(value.evaluatorId, 150) || !text(value.evaluatorName, 200)) return false;
  if (value.role !== "student" && value.role !== "teacher") return false;
  if (value.subjectStudentId !== undefined && (!text(value.subjectStudentId, 150) || !text(value.subjectStudentName, 200))) return false;
  if (!object(value.scores)) return false;
  const scores = value.scores as Record<string, unknown>;
  const criteria=rubric?criteriaFromRubric(rubric):undefined;
  if (criteria ? !criteria.every((criterion) => Number.isInteger(scores[criterion.id]) && Number(scores[criterion.id]) >= 0 && Number(scores[criterion.id]) <= criterion.maxScore) : !Object.values(scores).length || !Object.values(scores).every((score)=>Number.isInteger(score)&&Number(score)>=0&&Number(score)<=4)) return false;
  return text(value.createdAt, 100) && text(value.updatedAt, 100);
}

export function isSession(value: unknown): value is Session {
  if (!object(value) || !text(value.id, 150) || !text(value.title) || !text(value.date, 20) || !text(value.className)) return false;
  if (!["draft", "active", "completed"].includes(String(value.status)) || (value.rubricVersion !== undefined && !text(value.rubricVersion,100))) return false;
  if(value.rubric!==undefined){if(!Array.isArray(value.rubric)||value.rubric.length!==2)return false;const rubric=value.rubric as unknown[];if(!rubric.every((group)=>object(group)&&text(group.id,100)&&text(group.title)&&text(group.subtitle)&&Array.isArray(group.subgroups)&&(group.subgroups as unknown[]).length>0&&(group.subgroups as unknown[]).every((subgroup)=>object(subgroup)&&text(subgroup.id,100)&&text(subgroup.title)&&Array.isArray(subgroup.criteria)&&(subgroup.criteria as unknown[]).length>0&&(subgroup.criteria as unknown[]).every((criterion)=>object(criterion)&&text(criterion.id,100)&&text(criterion.label)&&typeof criterion.description==="string"&&criterion.description.length<=300&&criterion.maxScore===4))))return false;}
  if (!Array.isArray(value.participants) || value.participants.length > 200 || !Array.isArray(value.presentations) || value.presentations.length > 100) return false;
  const students = value.participants;
  if (!students.every((student) => object(student) && text(student.id, 150) && text(student.firstName, 100) && text(student.lastName, 100))) return false;
  const ids = new Set(students.map((student) => (student as { id: string }).id));
  if (ids.size !== students.length) return false;
  return value.presentations.every((presentation) => object(presentation) && text(presentation.id, 150) && text(presentation.title) && Number.isInteger(presentation.order) && Array.isArray(presentation.speakers) && presentation.speakers.length > 0 && presentation.speakers.every((speaker) => object(speaker) && text(speaker.id, 150) && ids.has(speaker.id as string)));
}

export function parseStudentExport(raw: string, session: Session): { ok: true; data: StudentExportFile } | { ok: false; error: string } {
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return { ok: false, error: "JSON illisible." }; }
  if (!object(value) || value.format !== "evalpres-student-evaluations" || value.version !== 1 || value.role !== "student" || !text(value.exportedAt, 100)) return { ok: false, error: "Format ou version non compatible." };
  if (value.rubricVersion !== (session.rubricVersion??RUBRIC_VERSION)) return { ok: false, error: "Version de grille incompatible." };
  if (value.sessionId !== session.id) return { ok: false, error: "Ce fichier appartient à une autre séance." };
  if (!text(value.evaluatorId, 150) || !session.participants.some((student) => student.id === value.evaluatorId)) return { ok: false, error: "Évaluateur inconnu dans cette séance." };
  if (!Array.isArray(value.evaluations) || value.evaluations.length > MAX_EVALUATIONS_PER_FILE) return { ok: false, error: "Nombre d’évaluations invalide." };
  for (const evaluation of value.evaluations) {
    if (!isCompleteEvaluation(evaluation,rubricForSession(session)) || evaluation.role !== "student" || evaluation.sessionId !== session.id || evaluation.evaluatorId !== value.evaluatorId) return { ok: false, error: "Une évaluation est incomplète ou invalide." };
    const presentation = session.presentations.find((item) => item.id === evaluation.presentationId);
    if (!presentation) return { ok: false, error: "Présentation inconnue." };
    if (presentation.speakers.some((speaker) => speaker.id === value.evaluatorId)) return { ok: false, error: "Autoévaluation détectée." };
    if (evaluation.subjectStudentId && !presentation.speakers.some((speaker) => speaker.id === evaluation.subjectStudentId)) return { ok: false, error: "Étudiant évalué inconnu pour cette présentation." };
  }
  return { ok: true, data: value as unknown as StudentExportFile };
}
