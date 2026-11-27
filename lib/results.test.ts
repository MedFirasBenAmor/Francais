import { describe,expect,it } from "vitest";
import { calculateResults,globalStats } from "@/lib/results";
import { demoSession } from "@/lib/demo-data";
import { rubricCriteria } from "@/lib/rubric";
import type { Evaluation } from "@/types/evaluation";
const scores=(value:number)=>Object.fromEntries(rubricCriteria.map((c)=>[c.id,value]));
const base=(id:string,value:number,role:"student"|"teacher"="student"):Evaluation=>({id,sessionId:demoSession.id,presentationId:"p2",evaluatorId:role==="teacher"?"teacher":"s1",evaluatorName:"Test",role,scores:scores(value),createdAt:"2026-01-01",updatedAt:"2026-01-01"});
describe("results",()=>{
  it("affiche l’absence sans la transformer en zéro",()=>{const row=calculateResults(demoSession,[],[])[0];expect(row.peerAverage).toBeNull();expect(row.status).toBe("Non évalué")});
  it("calcule les moyennes sur les valeurs non arrondies",()=>{const row=calculateResults(demoSession,[base("a",1),base("b",2)],[]).find((r)=>r.presentation.id==="p2")!;expect(row.peerAverage).toBe(7.5);expect(row.contentAverage).toBe(6)});
  it("ne compte pas deux fois le même identifiant",()=>{const rows=calculateResults(demoSession,[base("a",2),base("a",2)],[base("t",4,"teacher")]);const row=rows.find((r)=>r.presentation.id==="p2")!;expect(row.studentCount).toBe(1);expect(row.teacherScore).toBe(20);expect(globalStats(rows).teacherScores).toBe(1)});
});
