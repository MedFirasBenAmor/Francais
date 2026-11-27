"use client";

import { useState } from "react";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { evaluationRubric, normalizeRubric } from "@/lib/rubric";
import { newId } from "@/lib/session";
import type { EvaluationGroup } from "@/types/evaluation";

const clone = (rubric: EvaluationGroup[]) => structuredClone(rubric);

export function RubricEditor({ rubric, onApply }: { rubric?: EvaluationGroup[]; onApply: (rubric: EvaluationGroup[]) => void }) {
  const [draft,setDraft]=useState<EvaluationGroup[]>(()=>clone(rubric?.length?rubric:evaluationRubric));

  const updateGroup=(groupId:string,patch:Partial<EvaluationGroup>)=>setDraft((groups)=>groups.map((group)=>group.id===groupId?{...group,...patch}:group));
  const updateSubgroup=(groupId:string,subgroupId:string,patch:Record<string,unknown>)=>setDraft((groups)=>groups.map((group)=>group.id!==groupId?group:{...group,subgroups:group.subgroups.map((subgroup)=>subgroup.id===subgroupId?{...subgroup,...patch}:subgroup)}));
  const updateCriterion=(groupId:string,subgroupId:string,criterionId:string,patch:Record<string,unknown>)=>setDraft((groups)=>groups.map((group)=>group.id!==groupId?group:{...group,subgroups:group.subgroups.map((subgroup)=>subgroup.id!==subgroupId?subgroup:{...subgroup,criteria:subgroup.criteria.map((criterion)=>criterion.id===criterionId?{...criterion,...patch}:criterion)})}));
  const valid=draft.every((group)=>group.title.trim()&&group.subgroups.every((subgroup)=>subgroup.title.trim()&&subgroup.criteria.length&&subgroup.criteria.every((criterion)=>criterion.label.trim())));

  return <section className="form-card rubric-editor">
    <div className="form-heading"><div><h2>Grille d’évaluation</h2><p>Modifiez les rubriques, les lignes et les critères. Chaque critère reste noté de 0 à 4.</p></div></div>
    <div className="rubric-editor-groups">{draft.map((group)=><article key={group.id} className="rubric-editor-group"><label>Grande rubrique<input value={group.title} onChange={(event)=>updateGroup(group.id,{title:event.target.value})}/></label><label>Sous-titre<input value={group.subtitle} onChange={(event)=>updateGroup(group.id,{subtitle:event.target.value})}/></label>{group.subgroups.map((subgroup)=><section key={subgroup.id} className="rubric-editor-subgroup"><label>Ligne d’évaluation<input value={subgroup.title} onChange={(event)=>updateSubgroup(group.id,subgroup.id,{title:event.target.value})}/></label>{subgroup.criteria.map((criterion)=><div className="rubric-editor-criterion" key={criterion.id}><label>Critère<input value={criterion.label} onChange={(event)=>updateCriterion(group.id,subgroup.id,criterion.id,{label:event.target.value})}/></label><label>Description<input value={criterion.description} onChange={(event)=>updateCriterion(group.id,subgroup.id,criterion.id,{description:event.target.value})}/></label><span>/4</span><button type="button" aria-label={`Supprimer ${criterion.label}`} disabled={subgroup.criteria.length===1} onClick={()=>updateSubgroup(group.id,subgroup.id,{criteria:subgroup.criteria.filter((item)=>item.id!==criterion.id)})}><Trash2 size={15}/></button></div>)}<button className="dashed-button" type="button" onClick={()=>updateSubgroup(group.id,subgroup.id,{criteria:[...subgroup.criteria,{id:newId("criterion"),label:"Nouveau critère",description:"Description du critère",maxScore:4}]})}><Plus size={15}/> Ajouter un critère</button></section>)}</article>)}</div>
    <div className="form-actions"><button className="button secondary" type="button" onClick={()=>setDraft(clone(evaluationRubric))}><RotateCcw size={15}/> Grille par défaut</button><button className="button" type="button" disabled={!valid} onClick={()=>onApply(normalizeRubric(draft))}><Save size={15}/> Appliquer la grille</button></div>
  </section>;
}
