import type { EvaluationGroup } from "@/types/evaluation";

export const evaluationRubric: EvaluationGroup[] = [
  {
    id: "content",
    title: "Contenu",
    subtitle: "Fond et organisation du discours",
    maxScore: 16,
    subgroups: [
      { id: "content-quality", title: "Qualité du fond", maxScore: 8, criteria: [
        { id: "relevance", label: "Pertinence du contenu", description: "Qualité et adéquation des informations", maxScore: 4 },
        { id: "mastery", label: "Maîtrise du sujet", description: "Connaissance et assurance sur le sujet", maxScore: 4 },
      ] },
      { id: "speech-organization", title: "Organisation du discours", maxScore: 8, criteria: [
        { id: "structure", label: "Structure des idées", description: "Organisation et enchaînement du discours", maxScore: 4 },
        { id: "clarity", label: "Clarté des explications", description: "Précision et compréhension du propos", maxScore: 4 },
      ] },
    ],
  },
  {
    id: "communication",
    title: "Communication non verbale et paraverbale",
    subtitle: "Présence, voix et relation à l’auditoire",
    maxScore: 16,
    subgroups: [
      { id: "body-language", title: "Langage corporel", maxScore: 8, criteria: [
        { id: "posture", label: "Posture et gestuelle", description: "Attitude et mouvements au service du propos", maxScore: 4 },
        { id: "eye-contact", label: "Contact visuel", description: "Relation visuelle avec l’auditoire", maxScore: 4 },
      ] },
      { id: "paraverbal", title: "Communication paraverbale", maxScore: 8, criteria: [
        { id: "voice", label: "Voix et articulation", description: "Volume, diction et intelligibilité", maxScore: 4 },
        { id: "rhythm", label: "Rythme et intonation", description: "Débit, pauses et expressivité", maxScore: 4 },
      ] },
    ],
  },
];

export const RUBRIC_TOTAL = evaluationRubric.reduce((sum, group) => sum + group.maxScore, 0);
export const RUBRIC_VERSION = "1.0";
export const rubricCriteria = evaluationRubric.flatMap((group) => group.subgroups.flatMap((subgroup) => subgroup.criteria));
export const convertToTwenty = (score: number) => (score / RUBRIC_TOTAL) * 20;

export const criteriaFromRubric = (rubric: EvaluationGroup[]) => rubric.flatMap((group) => group.subgroups.flatMap((subgroup) => subgroup.criteria));
export const totalFromRubric = (rubric: EvaluationGroup[]) => criteriaFromRubric(rubric).reduce((sum, criterion) => sum + criterion.maxScore, 0);
export const rubricForSession = (session: { rubric?: EvaluationGroup[] }) => session.rubric?.length ? session.rubric : evaluationRubric;

export function normalizeRubric(rubric: EvaluationGroup[]): EvaluationGroup[] {
  return rubric.map((group) => {
    const subgroups = group.subgroups.map((subgroup) => ({ ...subgroup, maxScore: subgroup.criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0) }));
    return { ...group, subgroups, maxScore: subgroups.reduce((sum, subgroup) => sum + subgroup.maxScore, 0) };
  });
}
