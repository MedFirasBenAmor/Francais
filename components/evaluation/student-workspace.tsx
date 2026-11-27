"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, FileUp, Save } from "lucide-react";
import { EvaluationForm } from "@/components/evaluation/evaluation-form";
import { downloadText, parseSessionConfig, safeFilePart, studentEvaluationExport, studentEvaluationsCsv } from "@/lib/import-export";
import { getActiveSession, getEvaluations, saveSession } from "@/lib/storage";
import { studentMatchesName } from "@/lib/validation";
import type { Evaluation, Session } from "@/types/evaluation";

const normalize = (value:string) => value.trim().toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function StudentWorkspace() {
  const [session, setSession] = useState<Session>();
  const [identityName,setIdentityName]=useState("");
  const [presentationName,setPresentationName]=useState("");
  const [saved,setSaved]=useState<Evaluation[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => { const timer=setTimeout(()=>{const active=getActiveSession();setSession(active);setSaved(getEvaluations(active.id,"student").data)},0); return()=>clearTimeout(timer); },[]);

  async function load(file?:File){
    if(!file)return;
    if(file.size>2*1024*1024)return setMessage("Fichier trop volumineux (2 Mo maximum).");
    const parsed=parseSessionConfig(await file.text());
    if(!parsed.ok)return setMessage(parsed.error);
    const result=saveSession(parsed.data);
    if(!result.ok)return setMessage(result.error??"Impossible d’enregistrer cette séance.");
    setSession(parsed.data);setIdentityName("");setPresentationName("");setSaved(getEvaluations(parsed.data.id,"student").data);setMessage("Séance importée. Saisissez maintenant votre identité.");
  }

  if(!session)return <div className="empty-state"><h3>Chargement…</h3></div>;
  const evaluator=session.participants.find((student)=>studentMatchesName(identityName,student));
  const presentation=session.presentations.find((item)=>normalize(item.title)===normalize(presentationName));
  const selfEvaluation=Boolean(evaluator&&presentation?.speakers.some((student)=>student.id===evaluator.id));
  const ownEvaluations=evaluator?saved.filter((item)=>item.evaluatorId===evaluator.id):[];
  const refresh=()=>setSaved(getEvaluations(session.id,"student").data);

  return <>
    <div className="student-import"><label className="button secondary file-button"><FileUp size={16}/> Importer une séance JSON<input type="file" accept="application/json,.json" onChange={(e)=>void load(e.target.files?.[0])}/></label><span>Étape 1 sur 6 · Fichier fourni par le professeur</span>{message&&<p role="status">{message}</p>}</div>
    {session.isDemo&&<div className="info-banner"><p><strong>Séance de démonstration active.</strong> Importez la configuration JSON de votre professeur pour travailler sur une autre séance.</p></div>}
    <section className="form-card student-evaluation-picker">
      <div className="form-heading"><div><h2>Qui évalue quelle présentation ?</h2><p>Saisissez les informations exactes de la séance. Une fiche sera chargée pour chaque présentateur.</p></div></div>
      <div className="form-grid"><label>Identité déclarée<input value={identityName} onChange={(event)=>setIdentityName(event.target.value)} placeholder="Prénom et nom" aria-invalid={Boolean(identityName&&!evaluator)}/>{identityName&&!evaluator&&<span className="field-error">Participant non reconnu.</span>}</label><label>Présentation évaluée<input value={presentationName} onChange={(event)=>setPresentationName(event.target.value)} placeholder="Titre exact de la présentation" aria-invalid={Boolean(presentationName&&!presentation)||selfEvaluation}/>{presentationName&&!presentation&&<span className="field-error">Présentation non reconnue.</span>}{selfEvaluation&&<span className="field-error">Vous ne pouvez pas évaluer votre propre présentation.</span>}</label></div>
      {evaluator&&presentation&&!selfEvaluation&&<p className="form-notice success">{presentation.speakers.length} fiche(s) chargée(s) pour {presentation.speakers.map((student)=>`${student.firstName} ${student.lastName}`).join(" · ")}.</p>}
    </section>
    {evaluator&&ownEvaluations.length>0&&<section className="form-card student-global-export"><div><h2>Exporter toutes mes évaluations</h2><p>{ownEvaluations.length} fiche(s) complète(s), toutes présentations confondues.</p></div><div className="result-actions"><button className="button secondary" type="button" onClick={()=>downloadText(`evalpres_${safeFilePart(session.id)}_${safeFilePart(evaluator.id)}.csv`,studentEvaluationsCsv(session,evaluator.id,saved),"text/csv")}><FileSpreadsheet size={16}/> Excel (.csv)</button><button className="button secondary" type="button" onClick={()=>{const data=studentEvaluationExport(session,evaluator.id,saved);if(!window.confirm(`Exporter ${data.evaluations.length} fiche(s) ?`))return;downloadText(`evalpres_${safeFilePart(session.id)}_${safeFilePart(evaluator.id)}.json`,JSON.stringify(data,null,2));}}><Save size={16}/> JSON professeur</button></div></section>}
    {!evaluator||!presentation?<div className="info-banner"><p>Saisissez votre identité et une présentation pour commencer.</p></div>:selfEvaluation?<div className="info-banner warm"><p>L’autoévaluation est bloquée pour tous les membres du groupe.</p></div>:<div className="student-sheets">{presentation.speakers.map((student)=><section className="teacher-sheet" key={student.id}><EvaluationForm role="student" session={session} lockedPresentation={presentation} lockedEvaluator={evaluator} targetStudent={student} onSaved={refresh} hideStudentExports/></section>)}</div>}
  </>;
}
