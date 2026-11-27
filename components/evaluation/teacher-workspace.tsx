"use client";
import { useEffect, useState } from "react";
import { EvaluationForm } from "@/components/evaluation/evaluation-form";
import { getActiveSession } from "@/lib/storage";
import type { Session } from "@/types/evaluation";

export function TeacherWorkspace(){
  const[session,setSession]=useState<Session>();
  const[presentationId,setPresentationId]=useState("");
  useEffect(()=>{const timer=setTimeout(()=>setSession(getActiveSession()),0);return()=>clearTimeout(timer)},[]);
  if(!session)return <div className="form-card">Chargement…</div>;
  const presentation=session.presentations.find((item)=>item.id===presentationId);
  return <div className="teacher-batch">
    <section className="form-card teacher-presentation-picker">
      <div className="form-heading"><div><h2>Présentation à évaluer</h2><p>Choisissez une présentation pour charger les fiches individuelles des présentateurs.</p></div></div>
      <label className="textarea-label">Titre de la présentation<select value={presentationId} onChange={(event)=>setPresentationId(event.target.value)}><option value="">Choisir une présentation</option>{session.presentations.map((item)=><option key={item.id} value={item.id}>{item.title} — {item.speakers.map((student)=>student.firstName).join(" et ")}</option>)}</select></label>
      {presentation&&<p className="form-notice success">{presentation.speakers.length} fiche(s) chargée(s) : {presentation.speakers.map((student)=>`${student.firstName} ${student.lastName}`).join(" · ")}</p>}
    </section>
    {!presentation?<div className="info-banner"><p>Saisissez une présentation pour afficher automatiquement une fiche par étudiant associé.</p></div>:<div className="teacher-sheets">{presentation.speakers.map((student)=><section className="teacher-sheet" key={student.id}><EvaluationForm role="teacher" session={session} lockedPresentation={presentation} targetStudent={student}/></section>)}</div>}
  </div>
}
