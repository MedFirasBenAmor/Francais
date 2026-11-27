"use client";

import { useEffect, useState } from "react";
import { Download, FileUp, Plus, Save, Trash2 } from "lucide-react";
import { createPresentation, createSession, createStudent, normalizeSession } from "@/lib/session";
import { downloadText, parseSessionConfig, safeFilePart, sessionConfig } from "@/lib/import-export";
import { commitSessionData, getActiveSession, getEvaluations, readEvaluations, readImportedEvaluations, readSessions, saveSession, setActiveSession } from "@/lib/storage";
import type { Session } from "@/types/evaluation";
import { demoSession } from "@/lib/demo-data";
import { RubricEditor } from "@/components/evaluation/rubric-editor";
import type { EvaluationGroup } from "@/types/evaluation";

export function SessionManager() {
  const [session, setSession] = useState<Session>(demoSession);
  const [sessions, setSessions] = useState<Session[]>([demoSession]);
  const [studentName, setStudentName] = useState({ firstName: "", lastName: "" });
  const [presentationTitle, setPresentationTitle] = useState("");
  const [speakerIds, setSpeakerIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => { const timer = window.setTimeout(() => { const result=readSessions();setSession(getActiveSession());setSessions(result.data);if(!result.ok)setMessage(result.error??"Impossible de lire les séances locales."); }, 0); return () => clearTimeout(timer); }, []);
  const evaluations = [...getEvaluations(session.id).data, ...readImportedEvaluations().data.filter((item) => item.sessionId === session.id)];
  const configurationValid = Boolean(session.title.trim() && session.date && session.className.trim() && session.participants.length && session.presentations.length && session.presentations.every((presentation)=>presentation.title.trim()&&presentation.speakers.length));
  const persist = (next: Session) => { if(!configurationValid)return setMessage("Complétez le titre, la date, la classe, les participants et les présentations avant d’enregistrer.");const normalized = normalizeSession(next); const result = saveSession(normalized); if(result.ok){setSession(normalized);setSessions(readSessions().data)} setMessage(result.ok ? "Séance enregistrée localement." : result.error ?? "Enregistrement impossible."); };
  const destructive = (label: string) => evaluations.length === 0 || window.confirm(`${label} peut invalider ou supprimer des évaluations associées. Confirmer cette action explicite ?`);

  function removeStudent(id: string) {
    if (!destructive("Retirer cet étudiant")) return;
    const presentationIds = session.presentations.filter((p) => p.speakers.some((s) => s.id === id)).map((p) => p.id);
    const next = { ...session, participants: session.participants.filter((s) => s.id !== id), presentations: session.presentations.map((p) => ({ ...p, speakers: p.speakers.filter((s) => s.id !== id) })).filter((p) => p.speakers.length) };
    const result=commitSessionData(normalizeSession(next),readEvaluations().data.filter((e) => e.sessionId !== session.id || (e.evaluatorId !== id && !presentationIds.includes(e.presentationId))),readImportedEvaluations().data.filter((e) => e.sessionId !== session.id || (e.evaluatorId !== id && !presentationIds.includes(e.presentationId))));
    if(result.ok){setSession(result.data);setSessions(readSessions().data);setMessage("Étudiant et données associées supprimés.")}else setMessage(result.error??"Suppression impossible.");
  }

  function removePresentation(id: string) {
    if (!destructive("Retirer cette présentation")) return;
    const next=normalizeSession({ ...session, presentations: session.presentations.filter((p) => p.id !== id) });const result=commitSessionData(next,readEvaluations().data.filter((e) => e.sessionId !== session.id || e.presentationId !== id),readImportedEvaluations().data.filter((e) => e.sessionId !== session.id || e.presentationId !== id));if(result.ok){setSession(next);setSessions(readSessions().data);setMessage("Présentation et données associées supprimées.")}else setMessage(result.error??"Suppression impossible.");
  }

  function toggleSpeaker(presentationId:string,studentId:string){const presentation=session.presentations.find((p)=>p.id===presentationId);if(!presentation)return;const removing=presentation.speakers.some((s)=>s.id===studentId);if(removing&&presentation.speakers.length===1)return setMessage("Une présentation doit conserver au moins un présentateur.");if(evaluations.some((e)=>e.presentationId===presentationId)&&!window.confirm("Modifier les membres de ce groupe peut rendre des évaluations incohérentes ou créer une autoévaluation. Confirmer ?"))return;const student=session.participants.find((s)=>s.id===studentId);if(!student)return;setSession({...session,isDemo:false,presentations:session.presentations.map((p)=>p.id!==presentationId?p:{...p,speakers:removing?p.speakers.filter((s)=>s.id!==studentId):[...p.speakers,student]})})}

  function applyRubric(rubric:EvaluationGroup[]){
    if(evaluations.length&&!window.confirm("Modifier la grille rend les évaluations existantes incompatibles. Confirmer la nouvelle grille et supprimer les évaluations de cette séance ?"))return;
    const next=normalizeSession({...session,rubric,rubricVersion:`custom-${Date.now()}`,isDemo:false});
    const result=evaluations.length?commitSessionData(next,readEvaluations().data.filter((evaluation)=>evaluation.sessionId!==session.id),readImportedEvaluations().data.filter((evaluation)=>evaluation.sessionId!==session.id)):saveSession(next);
    if(!result.ok)return setMessage(result.error??"Impossible d’appliquer la grille.");
    setSession(next);setSessions(readSessions().data);setMessage(evaluations.length?"Nouvelle grille appliquée. Les anciennes évaluations de cette séance ont été supprimées.":"Nouvelle grille appliquée à la séance.");
  }

  async function importConfig(file?: File) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setMessage("Fichier trop volumineux (2 Mo maximum).");
    const parsed = parseSessionConfig(await file.text());
    if (!parsed.ok) return setMessage(parsed.error);
    if (evaluations.length && !window.confirm("Importer cette configuration peut changer la séance active. Continuer sans supprimer les évaluations existantes ?")) return;
    const result=saveSession(parsed.data);if(!result.ok)return setMessage(result.error??"Import impossible : aucune donnée n’a été remplacée.");setSession(parsed.data); setSessions(readSessions().data); setMessage("Configuration importée et activée.");
  }

  return <div className="session-editor">
    <div className="editor-toolbar"><label className="session-picker">Séance enregistrée<select value={session.id} onChange={(e)=>{const selected=sessions.find((item)=>item.id===e.target.value);if(selected){setSession(selected);const active=setActiveSession(selected.id);if(!active.ok)setMessage("Impossible d’activer cette séance dans le stockage local.")}}}>{sessions.map((item)=><option key={item.id} value={item.id}>{item.title}{item.isDemo?" — démonstration":""}</option>)}</select></label><button className="button secondary" type="button" onClick={() => setSession(createSession({ title: "Nouvelle séance", date: new Date().toISOString().slice(0, 10), className: "Classe" }))}><Plus size={16}/> Nouvelle séance</button><label className="button secondary file-button"><FileUp size={16}/> Importer JSON<input type="file" accept="application/json,.json" onChange={(e) => void importConfig(e.target.files?.[0])}/></label><button className="button secondary" type="button" disabled={!configurationValid} title={!configurationValid?"Complétez la configuration avant l’export.":undefined} onClick={() => downloadText(`evalpres_${safeFilePart(session.id)}_configuration.json`, JSON.stringify(sessionConfig(normalizeSession(session)), null, 2))}><Download size={16}/> Exporter</button></div>
    {session.isDemo && <div className="info-banner"><p><strong>Séance de démonstration.</strong> Vous pouvez la modifier ou créer une nouvelle séance ; son identifiant reste compatible avec les évaluations Phase 2.</p></div>}
    <section className="form-card"><div className="form-heading"><h2>Informations générales</h2></div><div className="form-grid"><label className="span-2">Titre<input value={session.title} onChange={(e) => setSession({ ...session, title: e.target.value, isDemo: false })}/></label><label>Date<input type="date" value={session.date} onChange={(e) => setSession({ ...session, date: e.target.value, isDemo: false })}/></label><label>Classe<input value={session.className} onChange={(e) => setSession({ ...session, className: e.target.value, isDemo: false })}/></label></div></section>
    <RubricEditor key={`${session.id}-${session.rubricVersion}`} rubric={session.rubric} onApply={applyRubric}/>
    <section className="form-card"><div className="form-heading"><div><h2>Participants</h2><p>Chaque étudiant conserve un identifiant technique stable.</p></div></div><div className="editable-list">{session.participants.map((student) => <div key={student.id}><input aria-label="Prénom" value={student.firstName} onChange={(e) => setSession({ ...session, isDemo:false, participants: session.participants.map((s) => s.id === student.id ? { ...s, firstName:e.target.value } : s) })}/><input aria-label="Nom" value={student.lastName} onChange={(e) => setSession({ ...session, isDemo:false, participants: session.participants.map((s) => s.id === student.id ? { ...s, lastName:e.target.value } : s) })}/><code>{student.id}</code><button type="button" onClick={() => removeStudent(student.id)} aria-label="Retirer l’étudiant"><Trash2 size={16}/></button></div>)}</div><div className="inline-add"><input aria-label="Prénom du nouvel étudiant" placeholder="Prénom" value={studentName.firstName} onChange={(e) => setStudentName({ ...studentName, firstName:e.target.value })}/><input aria-label="Nom du nouvel étudiant" placeholder="Nom" value={studentName.lastName} onChange={(e) => setStudentName({ ...studentName, lastName:e.target.value })}/><button className="button secondary" type="button" onClick={() => { if(!studentName.firstName.trim()||!studentName.lastName.trim()) return; setSession({ ...session, isDemo:false, participants:[...session.participants, createStudent(studentName.firstName, studentName.lastName)]}); setStudentName({firstName:"",lastName:""}); }}><Plus size={15}/> Ajouter</button></div></section>
    <section className="form-card"><div className="form-heading"><div><h2>Présentations</h2><p>Un passage peut être individuel ou collectif.</p></div></div><div className="configured-presentations">{session.presentations.map((p) => <article key={p.id}><span>{p.order}</span><div><input aria-label="Titre de la présentation" value={p.title} onChange={(e)=>setSession({...session,isDemo:false,presentations:session.presentations.map((item)=>item.id===p.id?{...item,title:e.target.value}:item)})}/><div className="speaker-checks">{session.participants.map((student)=><label key={student.id}><input type="checkbox" checked={p.speakers.some((speaker)=>speaker.id===student.id)} onChange={()=>toggleSpeaker(p.id,student.id)}/>{student.firstName}</label>)}</div></div><button type="button" onClick={() => removePresentation(p.id)} aria-label={`Retirer la présentation ${p.title}`}><Trash2 size={15}/></button></article>)}</div><div className="presentation-builder"><input aria-label="Titre de la nouvelle présentation" placeholder="Titre de la présentation" value={presentationTitle} onChange={(e) => setPresentationTitle(e.target.value)}/><div className="speaker-checks">{session.participants.map((student) => <label key={student.id}><input type="checkbox" checked={speakerIds.includes(student.id)} onChange={() => setSpeakerIds((ids) => ids.includes(student.id) ? ids.filter((id) => id!==student.id) : [...ids,student.id])}/>{student.firstName} {student.lastName}</label>)}</div><button className="button secondary" type="button" onClick={() => { const speakers=session.participants.filter((s)=>speakerIds.includes(s.id)); if(!presentationTitle.trim()||!speakers.length) return setMessage("Indiquez un titre et au moins un présentateur."); setSession({...session,isDemo:false,presentations:[...session.presentations,createPresentation(presentationTitle,speakers,session.presentations.length+1)]});setPresentationTitle("");setSpeakerIds([]); }}><Plus size={15}/> Créer la présentation</button></div></section>
    <div className="form-actions"><p role="status">{message||(!configurationValid?"Complétez tous les éléments pour activer l’enregistrement et l’export.":"")}</p><button className="button" type="button" disabled={!configurationValid} onClick={() => persist(session)}><Save size={16}/> Enregistrer la configuration</button></div>
  </div>;
}
