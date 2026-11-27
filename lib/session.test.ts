import { describe, expect, it } from "vitest";
import { createPresentation, createSession, createStudent, normalizeSession } from "@/lib/session";

describe("session management",()=>{
  it("crée des identifiants stables indépendants des noms",()=>{const session=createSession({title:"Oral",date:"2026-11-12",className:"2B"},"session-stable");const student=createStudent("Lina","Ben Salem","student-stable");expect(session.id).toBe("session-stable");expect(student.id).toBe("student-stable")});
  it("gère une présentation collective",()=>{const a=createStudent("A","Un","a"),b=createStudent("B","Deux","b");const presentation=createPresentation("Duo",[a,b],1,"duo");expect(presentation.speakers.map((s)=>s.id)).toEqual(["a","b"])});
  it("retire les références à des participants absents",()=>{const a=createStudent("A","Un","a"),b=createStudent("B","Deux","b");const session={...createSession({title:"Oral",date:"2026-11-12",className:"2B"}),participants:[a],presentations:[createPresentation("Duo",[a,b],3)]};expect(normalizeSession(session).presentations[0].speakers).toEqual([a]);expect(normalizeSession(session).presentations[0].order).toBe(1)});
});
