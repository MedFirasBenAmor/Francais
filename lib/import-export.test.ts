import { describe,expect,it } from "vitest";
import { createBackup, mergeEvaluations, parseBackup, parseSessionConfig, resultsCsv, sessionConfig, studentEvaluationExport, studentEvaluationsCsv, validateStudentFile } from "@/lib/import-export";
import { demoSession } from "@/lib/demo-data";
import { rubricCriteria } from "@/lib/rubric";
import type { Evaluation } from "@/types/evaluation";

const scores=Object.fromEntries(rubricCriteria.map((c)=>[c.id,2]));
const evaluation:Evaluation={id:"e1",sessionId:demoSession.id,presentationId:"p2",evaluatorId:"s1",evaluatorName:"Lina Ben Salem",role:"student",scores,createdAt:"2026-01-01",updatedAt:"2026-01-01"};

describe("imports and exports",()=>{
  it("conserve la compatibilité d’une configuration",()=>expect(parseSessionConfig(JSON.stringify(sessionConfig(demoSession))).ok).toBe(true));
  it("accepte un fichier étudiant valide",()=>{const file=studentEvaluationExport(demoSession,"s1",[evaluation]);expect(validateStudentFile(JSON.stringify(file),demoSession).ok).toBe(true)});
  it("rejette une note hors barème",()=>{const bad={...evaluation,scores:{...scores,relevance:5}};const file={...studentEvaluationExport(demoSession,"s1",[evaluation]),evaluations:[bad]};expect(validateStudentFile(JSON.stringify(file),demoSession).ok).toBe(false)});
  it("rejette une autoévaluation collective",()=>{const own={...evaluation,presentationId:"p1"};const file={...studentEvaluationExport(demoSession,"s1",[evaluation]),evaluations:[own]};expect(validateStudentFile(JSON.stringify(file),demoSession).ok).toBe(false)});
  it("détecte doublons et conflits et reste idempotent",()=>{expect(mergeEvaluations([evaluation],[evaluation],"keep")).toMatchObject({duplicates:1,added:0});const changed={...evaluation,comment:"Nouveau"};expect(mergeEvaluations([evaluation],[changed],"keep")).toMatchObject({conflicts:1,replaced:0});expect(mergeEvaluations([evaluation],[changed],"replace")).toMatchObject({conflicts:1,replaced:1})});
  it("restaure une sauvegarde complète",()=>{const backup=createBackup(demoSession,[evaluation],[],[]);expect(parseBackup(JSON.stringify(backup))).toMatchObject({ok:true})});
  it("protège le CSV contre les formules",()=>{const csv=resultsCsv([{title:"=CMD()",speakers:"+Lina",studentCount:1,peerAverage:10,teacherScore:null,contentAverage:8,communicationAverage:8,status:"Pairs"}]);expect(csv).toContain("'=CMD()");expect(csv).toContain("'+Lina");expect(csv.charCodeAt(0)).toBe(0xfeff)});
  it("exporte les évaluations étudiantes dans un CSV compatible Excel",()=>{const csv=studentEvaluationsCsv(demoSession,"s1",[{...evaluation,comment:"=FORMULE"}]);expect(csv.charCodeAt(0)).toBe(0xfeff);expect(csv).toContain("Faut-il limiter l’usage du téléphone ?");expect(csv).toContain("Note /20");expect(csv).toContain("'=FORMULE")});
  it("identifie chaque étudiant évalué dans Excel",()=>{const targeted={...evaluation,subjectStudentId:"s3",subjectStudentName:"Inès Mansour"};const csv=studentEvaluationsCsv(demoSession,"s1",[targeted]);expect(csv).toContain("Étudiant évalué");expect(csv).toContain("Inès Mansour")});
});
