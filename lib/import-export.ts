import { RUBRIC_VERSION, criteriaFromRubric, rubricForSession } from "@/lib/rubric";
import { calculateScores } from "@/lib/scoring";
import { isCompleteEvaluation, isSession, parseStudentExport } from "@/lib/schemas";
import type { BackupFile, Evaluation, Session, SessionConfigFile, StudentExportFile } from "@/types/evaluation";

export const safeFilePart = (value: string) => value.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/(^-|-$)/g, "") || "sans-id";

export function sessionConfig(session: Session): SessionConfigFile {
  return { format: "evalpres-session", version: 1, rubricVersion: session.rubricVersion ?? RUBRIC_VERSION, exportedAt: new Date().toISOString(), session };
}

export function parseSessionConfig(raw: string): { ok: true; data: Session } | { ok: false; error: string } {
  try {
    const value = JSON.parse(raw) as Partial<SessionConfigFile>;
    if (value.format !== "evalpres-session" || value.version !== 1 || !isSession(value.session) || value.rubricVersion !== value.session.rubricVersion) return { ok: false, error: "Configuration incompatible ou invalide." };
    return { ok: true, data: value.session };
  } catch { return { ok: false, error: "Le fichier JSON est illisible." }; }
}

export function studentEvaluationExport(session: Session, evaluatorId: string, evaluations: Evaluation[]): StudentExportFile {
  const complete = evaluations.filter((item) => item.sessionId === session.id && item.role === "student" && item.evaluatorId === evaluatorId && isCompleteEvaluation(item,rubricForSession(session)));
  return { format: "evalpres-student-evaluations", version: 1, rubricVersion: session.rubricVersion ?? RUBRIC_VERSION, sessionId: session.id, evaluatorId, role: "student", exportedAt: new Date().toISOString(), evaluations: complete };
}

export type ConflictStrategy = "keep" | "replace";
export interface MergeReport { merged: Evaluation[]; added: number; duplicates: number; conflicts: number; replaced: number }

export function mergeEvaluations(existing: Evaluation[], incoming: Evaluation[], strategy: ConflictStrategy): MergeReport {
  const merged = [...existing]; let added = 0; let duplicates = 0; let conflicts = 0; let replaced = 0;
  for (const evaluation of incoming) {
    const index = merged.findIndex((item) => item.id === evaluation.id);
    if (index < 0) { merged.push(evaluation); added++; continue; }
    if (JSON.stringify(merged[index]) === JSON.stringify(evaluation)) { duplicates++; continue; }
    conflicts++;
    if (strategy === "replace") { merged[index] = evaluation; replaced++; }
  }
  return { merged, added, duplicates, conflicts, replaced };
}

export function validateStudentFile(raw: string, session: Session) { return parseStudentExport(raw, session); }

const formulaSafe = (value: string) => /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
const csvCell = (value: string | number | null) => `"${formulaSafe(value === null ? "Non évalué" : String(value)).replace(/"/g, '""')}"`;

export function resultsCsv(rows: Array<{ title: string; speakers: string; studentCount: number; peerAverage: number | null; teacherScore: number | null; contentAverage: number | null; communicationAverage: number | null; status: string }>) {
  const header = ["Présentation", "Présentateur(s)", "Évaluations étudiantes", "Moyenne des pairs /20", "Note professeur /20", "Contenu /16", "Communication /16", "Statut"];
  const lines = rows.map((row) => [row.title, row.speakers, row.studentCount, row.peerAverage, row.teacherScore, row.contentAverage, row.communicationAverage, row.status].map(csvCell).join(";"));
  return `\uFEFF${header.map(csvCell).join(";")}\r\n${lines.join("\r\n")}`;
}

export function studentEvaluationsCsv(session: Session, evaluatorId: string, evaluations: Evaluation[]) {
  const rubric=rubricForSession(session);const rubricCriteria=criteriaFromRubric(rubric);
  const complete = studentEvaluationExport(session, evaluatorId, evaluations).evaluations;
  const header = ["Évaluateur", "Présentation", "Étudiant évalué", ...rubricCriteria.map((criterion) => `${criterion.label} /${criterion.maxScore}`), `${rubric[0].title} /${rubric[0].maxScore}`, `${rubric[1].title} /${rubric[1].maxScore}`, `Total /${rubric.reduce((sum,group)=>sum+group.maxScore,0)}`, "Note /20", "Commentaire", "Enregistrée le"];
  const lines = complete.map((evaluation) => {
    const presentation = session.presentations.find((item) => item.id === evaluation.presentationId);
    const score = calculateScores(evaluation.scores,rubric);
    return [
      evaluation.evaluatorName,
      presentation?.title ?? evaluation.presentationId,
      evaluation.subjectStudentName ?? "Présentation entière",
      ...rubricCriteria.map((criterion) => evaluation.scores[criterion.id]),
      score.groupTotals[rubric[0].id],
      score.groupTotals[rubric[1].id],
      score.total,
      score.outOfTwenty.toFixed(2),
      evaluation.comment ?? "",
      evaluation.updatedAt,
    ].map(csvCell).join(";");
  });
  return `\uFEFF${header.map(csvCell).join(";")}\r\n${lines.join("\r\n")}`;
}

export function createBackup(session: Session, local: Evaluation[], imported: Evaluation[], teachers: Evaluation[]): BackupFile {
  return { format: "evalpres-backup", version: 1, rubricVersion: session.rubricVersion ?? RUBRIC_VERSION, exportedAt: new Date().toISOString(), session, localEvaluations: local, importedEvaluations: imported, teacherEvaluations: teachers };
}

export function parseBackup(raw: string): { ok: true; data: BackupFile } | { ok: false; error: string } {
  try {
    const value = JSON.parse(raw) as Partial<BackupFile>;
    if (value.format !== "evalpres-backup" || value.version !== 1 || !isSession(value.session) || value.rubricVersion !== value.session.rubricVersion) return { ok: false, error: "Sauvegarde incompatible." };
    const rubric=rubricForSession(value.session);
    for (const list of [value.localEvaluations, value.importedEvaluations, value.teacherEvaluations]) if (!Array.isArray(list) || list.length > 1000 || !list.every((item)=>isCompleteEvaluation(item,rubric))) return { ok: false, error: "Sauvegarde incomplète ou corrompue." };
    const students = [...(value.localEvaluations ?? []), ...(value.importedEvaluations ?? [])];
    const teachers = value.teacherEvaluations ?? [];
    if (students.some((item) => item.sessionId !== value.session?.id || item.role !== "student") || teachers.some((item) => item.sessionId !== value.session?.id || item.role !== "teacher")) return { ok: false, error: "Rôles ou identifiants de séance incohérents." };
    for (const item of students) {
      const presentation = value.session.presentations.find((candidate) => candidate.id === item.presentationId);
      if (!presentation || !value.session.participants.some((student) => student.id === item.evaluatorId) || presentation.speakers.some((student) => student.id === item.evaluatorId)) return { ok: false, error: "Évaluation étudiante incohérente dans la sauvegarde." };
    }
    return { ok: true, data: value as BackupFile };
  } catch { return { ok: false, error: "Sauvegarde JSON illisible." }; }
}

export function downloadText(filename: string, content: string, mime = "application/json") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  // Laisser au navigateur le temps de prendre en charge le téléchargement avant
  // de libérer l’URL (une révocation immédiate peut produire un fichier absent).
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
