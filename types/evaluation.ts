export type EvaluationRole = "student" | "teacher";
export type EvaluationScores = Record<string, number | undefined>;

export interface Student { id: string; firstName: string; lastName: string }

export interface Presentation {
  id: string;
  title: string;
  speakers: Student[];
  order: number;
  status: "upcoming" | "in-progress" | "completed";
}

export interface Session {
  id: string;
  title: string;
  date: string;
  className: string;
  participants: Student[];
  presentations: Presentation[];
  status: "draft" | "active" | "completed";
  isDemo?: boolean;
  rubricVersion?: string;
  rubric?: EvaluationGroup[];
  updatedAt?: string;
}

export interface EvaluationCriterion { id: string; label: string; description: string; maxScore: number }
export interface EvaluationSubgroup { id: string; title: string; maxScore: number; criteria: EvaluationCriterion[] }
export interface EvaluationGroup { id: string; title: string; subtitle: string; maxScore: number; subgroups: EvaluationSubgroup[] }

export interface Evaluation {
  id: string;
  sessionId: string;
  presentationId: string;
  evaluatorId: string;
  evaluatorName: string;
  role: EvaluationRole;
  subjectStudentId?: string;
  subjectStudentName?: string;
  scores: Record<string, number>;
  comment?: string;
  groupComments?: Record<string, string>;
  strengths?: string;
  improvements?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationDraft {
  id?: string;
  sessionId: string;
  presentationId: string;
  evaluatorId: string;
  evaluatorName: string;
  role: EvaluationRole;
  subjectStudentId?: string;
  subjectStudentName?: string;
  scores: EvaluationScores;
  comment?: string;
  groupComments?: Record<string, string>;
  strengths?: string;
  improvements?: string;
}

export interface StudentExportFile {
  format: "evalpres-student-evaluations";
  version: 1;
  rubricVersion: string;
  sessionId: string;
  evaluatorId: string;
  role: "student";
  exportedAt: string;
  evaluations: Evaluation[];
}

export interface SessionConfigFile {
  format: "evalpres-session";
  version: 1;
  rubricVersion: string;
  exportedAt: string;
  session: Session;
}

export interface BackupFile {
  format: "evalpres-backup";
  version: 1;
  rubricVersion: string;
  exportedAt: string;
  session: Session;
  localEvaluations: Evaluation[];
  importedEvaluations: Evaluation[];
  teacherEvaluations: Evaluation[];
}

export interface PresentationResult {
  presentation: Presentation;
  studentCount: number;
  evaluatorCount: number;
  peerAverage: number | null;
  teacherScore: number | null;
  contentAverage: number | null;
  communicationAverage: number | null;
  status: "Non évalué" | "Pairs uniquement" | "Professeur uniquement" | "Complet";
  studentEvaluations: Evaluation[];
  teacherEvaluation?: Evaluation;
}
