import { criteriaFromRubric, evaluationRubric, totalFromRubric } from "@/lib/rubric";
import type { EvaluationGroup, EvaluationScores } from "@/types/evaluation";

export interface ScoreSummary {
  subgroupTotals: Record<string, number>;
  groupTotals: Record<string, number>;
  total: number;
  outOfTwenty: number;
  completedCriteria: number;
  isComplete: boolean;
}

export function calculateScores(scores: EvaluationScores, rubric: EvaluationGroup[] = evaluationRubric): ScoreSummary {
  const subgroupTotals: Record<string, number> = {};
  const groupTotals: Record<string, number> = {};

  for (const group of rubric) {
    let groupTotal = 0;
    for (const subgroup of group.subgroups) {
      const subtotal = subgroup.criteria.reduce((sum, criterion) => sum + (scores[criterion.id] ?? 0), 0);
      subgroupTotals[subgroup.id] = subtotal;
      groupTotal += subtotal;
    }
    groupTotals[group.id] = groupTotal;
  }

  const criteria = criteriaFromRubric(rubric);
  const completedCriteria = criteria.filter((criterion) => scores[criterion.id] !== undefined).length;
  const total = Object.values(groupTotals).reduce((sum, score) => sum + score, 0);
  const rubricTotal = totalFromRubric(rubric);
  return {
    subgroupTotals,
    groupTotals,
    total,
    outOfTwenty: rubricTotal ? Math.round((total / rubricTotal) * 2000) / 100 : 0,
    completedCriteria,
    isComplete: completedCriteria === criteria.length,
  };
}
