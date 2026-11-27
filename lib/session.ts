import type { Presentation, Session, Student } from "@/types/evaluation";
import { RUBRIC_VERSION } from "@/lib/rubric";

export const newId = (prefix: string) => typeof crypto !== "undefined" && "randomUUID" in crypto
  ? `${prefix}-${crypto.randomUUID()}`
  : `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function createSession(input: Pick<Session, "title" | "date" | "className">, id = newId("session")): Session {
  return { id, ...input, participants: [], presentations: [], status: "draft", rubricVersion: RUBRIC_VERSION, updatedAt: new Date().toISOString() };
}

export function createStudent(firstName: string, lastName: string, id = newId("student")): Student {
  return { id, firstName: firstName.trim(), lastName: lastName.trim() };
}

export function createPresentation(title: string, speakers: Student[], order: number, id = newId("presentation")): Presentation {
  return { id, title: title.trim(), speakers, order, status: "upcoming" };
}

export function normalizeSession(session: Session): Session {
  const participantIds = new Set(session.participants.map((student) => student.id));
  return {
    ...session,
    rubricVersion: session.rubricVersion ?? RUBRIC_VERSION,
    updatedAt: new Date().toISOString(),
    presentations: session.presentations.map((presentation, index) => ({
      ...presentation,
      order: index + 1,
      speakers: presentation.speakers.filter((speaker) => participantIds.has(speaker.id)),
    })),
  };
}

export function sessionHasEvaluationReferences(session: Session, presentationId: string | undefined, evaluatorIds: Set<string>, presentationIds: Set<string>) {
  if (presentationId) return presentationIds.has(presentationId);
  return session.participants.some((student) => evaluatorIds.has(student.id));
}
