import { describe, expect, it } from "vitest";
import { calculateScores } from "@/lib/scoring";
import { evaluationRubric, normalizeRubric, rubricCriteria } from "@/lib/rubric";

describe("calculateScores", () => {
  it("calcule les totaux maximaux et la note sur 20", () => {
    const scores = Object.fromEntries(rubricCriteria.map((criterion) => [criterion.id, 4]));
    expect(calculateScores(scores)).toMatchObject({ total: 32, outOfTwenty: 20, completedCriteria: 8, isComplete: true });
  });

  it("considère zéro comme une note renseignée valide", () => {
    const scores = Object.fromEntries(rubricCriteria.map((criterion) => [criterion.id, 0]));
    expect(calculateScores(scores)).toMatchObject({ total: 0, outOfTwenty: 0, completedCriteria: 8, isComplete: true });
  });

  it("distingue un critère manquant d’une note zéro", () => {
    const summary = calculateScores({ relevance: 0, mastery: 4 });
    expect(summary.total).toBe(4);
    expect(summary.completedCriteria).toBe(2);
    expect(summary.isComplete).toBe(false);
  });

  it("calcule les sous-totaux et les catégories", () => {
    const summary = calculateScores({ relevance: 4, mastery: 3, structure: 2, clarity: 1 });
    expect(summary.subgroupTotals["content-quality"]).toBe(7);
    expect(summary.subgroupTotals["speech-organization"]).toBe(3);
    expect(summary.groupTotals.content).toBe(10);
  });

  it("recalcule automatiquement une grille personnalisée",()=>{
    const custom=structuredClone(evaluationRubric);custom[0].subgroups[0].criteria.push({id:"argumentation",label:"Argumentation",description:"Qualité des arguments",maxScore:4});
    const rubric=normalizeRubric(custom);const scores=Object.fromEntries(rubric.flatMap((group)=>group.subgroups.flatMap((subgroup)=>subgroup.criteria)).map((criterion)=>[criterion.id,4]));
    expect(calculateScores(scores,rubric)).toMatchObject({total:36,outOfTwenty:20,completedCriteria:9,isComplete:true});
  });
});
