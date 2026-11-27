import { calculateScores } from "@/lib/scoring";
import { isCompleteEvaluation } from "@/lib/schemas";
import { rubricForSession } from "@/lib/rubric";
import type { Evaluation, PresentationResult, Session } from "@/types/evaluation";

const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
export function uniqueEvaluations(evaluations: Evaluation[]) { return [...new Map(evaluations.map((item) => [item.id, item])).values()]; }

export function calculateResults(session: Session, studentEvaluations: Evaluation[], teacherEvaluations: Evaluation[]): PresentationResult[] {
  const rubric=rubricForSession(session);
  const validStudents = uniqueEvaluations(studentEvaluations).filter((item) => item.role === "student" && item.sessionId === session.id && isCompleteEvaluation(item));
  const validTeachers = uniqueEvaluations(teacherEvaluations).filter((item) => item.role === "teacher" && item.sessionId === session.id && isCompleteEvaluation(item));
  return session.presentations.map((presentation) => {
    const students = validStudents.filter((item) => item.presentationId === presentation.id);
    const teachers = validTeachers.filter((item) => item.presentationId === presentation.id);
    const teacher = teachers.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    const studentScores = students.map((item) => calculateScores(item.scores,rubric));
    const peerAverage = average(studentScores.map((score) => score.outOfTwenty));
    const contentAverage = average(studentScores.map((score) => score.groupTotals[rubric[0].id]));
    const communicationAverage = average(studentScores.map((score) => score.groupTotals[rubric[1].id]));
    const individualTeachers = teachers.filter((item) => item.subjectStudentId);
    const teacherPool = individualTeachers.length ? individualTeachers : teacher ? [teacher] : [];
    const teacherScore = average(teacherPool.map((item) => calculateScores(item.scores,rubric).outOfTwenty));
    const status = peerAverage !== null && teacherScore !== null ? "Complet" : peerAverage !== null ? "Pairs uniquement" : teacherScore !== null ? "Professeur uniquement" : "Non évalué";
    return { presentation, studentCount: students.length, evaluatorCount: new Set(students.map((item) => item.evaluatorId)).size, peerAverage, teacherScore, contentAverage, communicationAverage, status, studentEvaluations: students, teacherEvaluation: teacher };
  });
}

export function globalStats(results: PresentationResult[]) {
  return { presentations: results.length, studentEvaluations: results.reduce((sum, row) => sum + row.studentCount, 0), evaluators: new Set(results.flatMap((row) => row.studentEvaluations.map((item) => item.evaluatorId))).size, evaluatedPresentations: results.filter((row) => row.studentCount > 0).length, teacherScores: results.filter((row) => row.teacherScore !== null).length };
}
