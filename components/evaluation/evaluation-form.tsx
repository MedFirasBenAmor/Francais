"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, FileSpreadsheet, Pencil, Save, ShieldAlert, UserRound } from "lucide-react";
import { calculateScores } from "@/lib/scoring";
import { demoSession } from "@/lib/demo-data";
import { downloadText, safeFilePart, studentEvaluationExport, studentEvaluationsCsv } from "@/lib/import-export";
import { criteriaFromRubric, rubricForSession } from "@/lib/rubric";
import { getEvaluations, saveEvaluation } from "@/lib/storage";
import { studentMatchesName, validateEvaluation } from "@/lib/validation";
import type { Evaluation, EvaluationDraft, EvaluationRole, EvaluationScores, Presentation, Session, Student } from "@/types/evaluation";

const emptyScores = (criteria: ReturnType<typeof criteriaFromRubric>): EvaluationScores => Object.fromEntries(criteria.map((criterion) => [criterion.id, undefined]));
const slug = (value: string) => value.trim().toLocaleLowerCase("fr").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const normalizeText = (value: string) => value.trim().toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function EvaluationForm({ role, session = demoSession, lockedPresentation, targetStudent, lockedEvaluator, onSaved, hideStudentExports = false }: { role: EvaluationRole; session?: Session; lockedPresentation?: Presentation; targetStudent?: Student; lockedEvaluator?: Student; onSaved?: () => void; hideStudentExports?: boolean }) {
  const isTeacher = role === "teacher";
  const rubric = rubricForSession(session);
  const criteria = criteriaFromRubric(rubric);
  const [evaluatorName, setEvaluatorName] = useState(lockedEvaluator ? `${lockedEvaluator.firstName} ${lockedEvaluator.lastName}` : "");
  const [evaluatorId, setEvaluatorId] = useState(isTeacher ? "teacher" : lockedEvaluator?.id ?? "");
  const [presentationId, setPresentationId] = useState(lockedPresentation?.id ?? "");
  const [presentationName, setPresentationName] = useState(lockedPresentation?.title ?? "");
  const [scores, setScores] = useState<EvaluationScores>(()=>emptyScores(criteria));
  const [comment, setComment] = useState("");
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [groupComments, setGroupComments] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string>();
  const [saved, setSaved] = useState<Evaluation[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string }>();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const result = getEvaluations(session.id, role);
      setSaved(result.data);
      if (!result.ok) setNotice({ type: "error", text: result.error ?? "Stockage local indisponible." });
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [role, session.id]);

  const summary = useMemo(() => calculateScores(scores,rubric), [scores,rubric]);
  const presentation = session.presentations.find((item) => item.id === presentationId);
  const declaredStudent = isTeacher ? undefined : lockedEvaluator ?? session.participants.find((student) => studentMatchesName(evaluatorName, student));
  const isSelfEvaluation = Boolean(!isTeacher && declaredStudent && presentation?.speakers.some((student) => student.id === declaredStudent.id));

  function resetForm(keepIdentity = true) {
    setPresentationId(lockedPresentation?.id ?? "");
    setPresentationName(lockedPresentation?.title ?? "");
    setScores(emptyScores(criteria));
    setComment("");
    setStrengths("");
    setImprovements("");
    setGroupComments({});
    setEditingId(undefined);
    setErrors({});
    if (!keepIdentity && !lockedEvaluator) setEvaluatorName("");
  }

  function editEvaluation(evaluation: Evaluation) {
    setEvaluatorName(evaluation.evaluatorName);
    setEvaluatorId(evaluation.evaluatorId);
    setPresentationId(evaluation.presentationId);
    setPresentationName(session.presentations.find((item) => item.id === evaluation.presentationId)?.title ?? "");
    setScores(evaluation.scores);
    setComment(evaluation.comment ?? "");
    setStrengths(evaluation.strengths ?? "");
    setImprovements(evaluation.improvements ?? "");
    setGroupComments(evaluation.groupComments ?? {});
    setEditingId(evaluation.id);
    setErrors({});
    setNotice(undefined);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isTeacher && !declaredStudent) {
      setErrors((current) => ({ ...current, evaluatorName: "Saisissez le prénom et le nom exacts d’un participant." }));
      setNotice({ type: "error", text: "L’identité saisie ne correspond pas à un participant de la séance." });
      return;
    }
    if (!presentation) {
      setErrors((current) => ({ ...current, presentationId: "Saisissez le titre exact d’une présentation." }));
      setNotice({ type: "error", text: "La présentation saisie n’existe pas dans cette séance." });
      return;
    }
    const draft: EvaluationDraft = {
      id: editingId,
      sessionId: session.id,
      presentationId,
      evaluatorId: isTeacher ? "teacher" : (declaredStudent?.id ?? evaluatorId) || slug(evaluatorName),
      evaluatorName: evaluatorName.trim(),
      role,
      subjectStudentId: targetStudent?.id,
      subjectStudentName: targetStudent ? `${targetStudent.firstName} ${targetStudent.lastName}` : undefined,
      scores,
      comment: comment.trim() || undefined,
      strengths: isTeacher ? strengths.trim() || undefined : undefined,
      improvements: isTeacher ? improvements.trim() || undefined : undefined,
      groupComments: isTeacher ? groupComments : undefined,
    };
    const validation = validateEvaluation(draft, presentation?.speakers ?? [],rubric);
    if (!validation.valid) {
      setErrors(validation.errors);
      setNotice({ type: "error", text: "Vérifiez les champs signalés avant d’enregistrer." });
      return;
    }
    const result = saveEvaluation(draft);
    if (!result.ok) {
      setNotice({ type: "error", text: result.error ?? "L’enregistrement a échoué." });
      return;
    }
    const refreshed = getEvaluations(session.id, role);
    setSaved(refreshed.data);
    onSaved?.();
    setNotice({ type: "success", text: editingId ? "Évaluation mise à jour." : "Évaluation enregistrée sur cet appareil." });
    resetForm();
  }

  return (
    <div className="evaluation-workspace">
      <form className="evaluation-form" onSubmit={handleSubmit} noValidate>
        <section className="form-card identity-card">
          <div className="form-heading"><span className="icon-box"><UserRound size={20} /></span><div><h2>{targetStudent ? `Fiche de ${targetStudent.firstName} ${targetStudent.lastName}` : isTeacher ? "Évaluation professorale" : "Votre identification"}</h2><p>{isTeacher ? "Cette évaluation restera distincte de celles des élèves." : "Identité déclarative uniquement — aucune authentification."}</p></div></div>
          <div className="form-grid">
            <label>{isTeacher ? "Nom de l’évaluateur" : "Identité déclarée"}<input value={evaluatorName} readOnly={Boolean(lockedEvaluator)} placeholder={isTeacher?"Saisissez votre nom":"Prénom et nom tels qu’ils figurent dans la séance"} onChange={(event) => { const name=event.target.value;const student=session.participants.find((item)=>studentMatchesName(name,item));setEvaluatorName(name);if(!isTeacher)setEvaluatorId(student?.id??"");setErrors((current)=>({...current,evaluatorName:""})); }} aria-invalid={Boolean(errors.evaluatorName)} autoComplete="name" />{errors.evaluatorName && <span className="field-error">{errors.evaluatorName}</span>}</label>
            <label>Présentation évaluée<input value={presentationName} readOnly={Boolean(lockedPresentation)} placeholder="Titre exact de la présentation" onChange={(event)=>{const name=event.target.value;const item=session.presentations.find((candidate)=>normalizeText(candidate.title)===normalizeText(name));setPresentationName(name);setPresentationId(item?.id??"");setErrors((current)=>({...current,presentationId:""}));}} aria-invalid={Boolean(errors.presentationId)||isSelfEvaluation} />{(errors.presentationId||isSelfEvaluation) && <span className="field-error"><ShieldAlert size={13} />{isSelfEvaluation?"Vous ne pouvez pas évaluer votre propre présentation.":errors.presentationId}</span>}</label>
          </div>
        </section>

        {rubric.map((group, groupIndex) => (
          <section className="form-card scoring-group" key={group.id}>
            <div className="score-group-heading"><div><p className="eyebrow">Partie {groupIndex + 1}</p><h2>{group.title}</h2><p>{group.subtitle}</p></div><div className="live-score"><strong>{summary.groupTotals[group.id]}</strong><span>/ {group.maxScore}</span></div></div>
            {group.subgroups.map((subgroup) => <div className="score-subgroup" key={subgroup.id}><div className="subgroup-heading"><h3>{subgroup.title}</h3><span>{summary.subgroupTotals[subgroup.id]} / {subgroup.maxScore}</span></div>{subgroup.criteria.map((criterion) => <fieldset className={`criterion-field ${errors[criterion.id] ? "has-error" : ""}`} key={criterion.id}><legend><strong>{criterion.label}</strong><span>{criterion.description}</span></legend><div className="score-options">{[0, 1, 2, 3, 4].map((value) => <label key={value} className={scores[criterion.id] === value ? "selected" : ""}><input type="radio" name={criterion.id} value={value} checked={scores[criterion.id] === value} onChange={() => { setScores((current) => ({ ...current, [criterion.id]: value })); setErrors((current) => ({ ...current, [criterion.id]: "" })); }} /><span>{value}</span></label>)}</div>{errors[criterion.id] && <small className="field-error">{errors[criterion.id]}</small>}</fieldset>)}</div>)}
            {isTeacher && <label className="textarea-label">Commentaire sur {group.title.toLocaleLowerCase("fr")}<textarea value={groupComments[group.id] ?? ""} onChange={(event) => setGroupComments((current) => ({ ...current, [group.id]: event.target.value }))} placeholder="Observation facultative…" rows={3} /></label>}
          </section>
        ))}

        <section className="form-card comments-card">
          <h2>{isTeacher ? "Appréciation" : "Commentaire général"}</h2>
          {isTeacher && <div className="teacher-comments"><label className="textarea-label">Points forts<textarea value={strengths} onChange={(event) => setStrengths(event.target.value)} rows={3} placeholder="Ce qui a été particulièrement réussi…" /></label><label className="textarea-label">Axes d’amélioration<textarea value={improvements} onChange={(event) => setImprovements(event.target.value)} rows={3} placeholder="Conseils concrets pour progresser…" /></label></div>}
          <label className="textarea-label">{isTeacher ? "Appréciation générale" : "Votre commentaire (facultatif)"}<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} placeholder="Formulez un retour précis et bienveillant…" /></label>
        </section>

        {notice && <div className={`form-notice ${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}<span>{notice.text}</span></div>}
        <div className="evaluation-submit"><div><span>{summary.completedCriteria} / {criteria.length} critères renseignés {!summary.isComplete && "· complétez la grille pour enregistrer"}</span><div className="progress"><span style={{ width: `${criteria.length?(summary.completedCriteria / criteria.length) * 100:0}%` }} /></div></div><button className="button" type="submit" disabled={!summary.isComplete||!presentationId||!evaluatorName||(!isTeacher&&!evaluatorId)||isSelfEvaluation}><Save size={17} />{editingId ? "Mettre à jour" : "Enregistrer l’évaluation"}</button></div>
      </form>

      <aside className="score-sidebar">
        <section className="score-summary"><p className="eyebrow">Résultat en direct</p><div className="final-score"><strong>{summary.outOfTwenty.toFixed(2)}</strong><span>/ 20</span></div><div className="total-32"><span>Total brut</span><strong>{summary.total} / {rubric.reduce((sum,group)=>sum+group.maxScore,0)}</strong></div>{rubric.map((group) => <div className="summary-row" key={group.id}><span>{group.title}</span><strong>{summary.groupTotals[group.id]} / {group.maxScore}</strong></div>)}<small>Les critères non renseignés ne sont pas confondus avec la note 0.</small></section>
        <section className="saved-panel"><div className="saved-heading"><h2>{isTeacher ? "Évaluations professeur" : "Mes évaluations"}</h2><span>{saved.filter((item)=>(isTeacher||item.evaluatorId===evaluatorId)&&(!targetStudent||item.subjectStudentId===targetStudent.id)).length}</span></div>{!hydrated ? <p className="saved-empty">Chargement…</p> : !isTeacher&&!evaluatorId ? <p className="saved-empty">Saisissez votre identité pour retrouver vos évaluations.</p> : saved.filter((item)=>(isTeacher||item.evaluatorId===evaluatorId)&&(!targetStudent||item.subjectStudentId===targetStudent.id)).length === 0 ? <p className="saved-empty">Aucune évaluation enregistrée pour cette fiche.</p> : <div className="saved-list">{saved.filter((item)=>(isTeacher||item.evaluatorId===evaluatorId)&&(!targetStudent||item.subjectStudentId===targetStudent.id)).map((evaluation) => { const item = session.presentations.find((candidate) => candidate.id === evaluation.presentationId); const score = calculateScores(evaluation.scores,rubric); return <article key={evaluation.id}><div><strong>{evaluation.subjectStudentName??item?.title??"Présentation"}</strong><small>{evaluation.evaluatorName} · {score.outOfTwenty.toFixed(2)} / 20</small></div><button type="button" onClick={() => editEvaluation(evaluation)} aria-label={`Modifier l’évaluation de ${evaluation.subjectStudentName??item?.title}`}><Pencil size={15} /> Modifier</button></article>; })}</div>}{!hideStudentExports&&!isTeacher&&evaluatorId&&saved.some((item)=>item.evaluatorId===evaluatorId)&&<><button className="button secondary full export-evaluations" type="button" onClick={()=>downloadText(`evalpres_${safeFilePart(session.id)}_${safeFilePart(evaluatorId)}.csv`,studentEvaluationsCsv(session,evaluatorId,saved),"text/csv")}><FileSpreadsheet size={15}/> Extraire pour Excel (.csv)</button><button className="button secondary full export-evaluations" type="button" onClick={()=>{const data=studentEvaluationExport(session,evaluatorId,saved);if(!data.evaluations.length)return setNotice({type:"error",text:"Aucune évaluation complète à exporter."});if(!window.confirm(`Exporter ${data.evaluations.length} évaluation(s) pour cette séance ?`))return;downloadText(`evalpres_${safeFilePart(session.id)}_${safeFilePart(evaluatorId)}.json`,JSON.stringify(data,null,2));}}><Save size={15}/> Exporter mes évaluations JSON</button></>}</section>
      </aside>
    </div>
  );
}
