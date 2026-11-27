"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileJson, Upload } from "lucide-react";
import { EvaluationImporter } from "@/components/import-export/evaluation-importer";
import { createBackup, downloadText, mergeEvaluations, parseBackup, resultsCsv, safeFilePart } from "@/lib/import-export";
import { calculateResults, globalStats } from "@/lib/results";
import { criteriaFromRubric, rubricForSession } from "@/lib/rubric";
import { commitSessionData, getActiveSession, getEvaluations, readEvaluations, readImportedEvaluations } from "@/lib/storage";
import { demoSession } from "@/lib/demo-data";
import type { Evaluation, Session } from "@/types/evaluation";

const display = (value: number | null, max = 20) => value === null ? "Non évalué" : `${value.toFixed(2)} / ${max}`;

export function ResultsDashboard() {
  const [session, setSession] = useState<Session>(demoSession);
  const [local, setLocal] = useState<Evaluation[]>([]);
  const [imported, setImported] = useState<Evaluation[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string }>();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const active = getActiveSession();
      const localResult = getEvaluations(active.id);
      const importedResult = readImportedEvaluations();
      setSession(active);
      setLocal(localResult.data);
      setImported(importedResult.data.filter((evaluation) => evaluation.sessionId === active.id));
      if (!localResult.ok || !importedResult.ok) setMessage({ type: "error", text: localResult.error ?? importedResult.error ?? "Certaines données locales sont illisibles." });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const results = useMemo(() => calculateResults(session, [...local.filter((evaluation) => evaluation.role === "student"), ...imported], local.filter((evaluation) => evaluation.role === "teacher")), [session, local, imported]);
  const rubric=rubricForSession(session);const rubricCriteria=criteriaFromRubric(rubric);const contentMax=rubric[0]?.maxScore??16;const communicationMax=rubric[1]?.maxScore??16;
  const stats = globalStats(results);
  const rows = results.map((result) => ({ title: result.presentation.title, speakers: result.presentation.speakers.map((student) => `${student.firstName} ${student.lastName}`).join(" · "), studentCount: result.studentCount, peerAverage: result.peerAverage, teacherScore: result.teacherScore, contentAverage: result.contentAverage, communicationAverage: result.communicationAverage, status: result.status }));

  function exportBackup() {
    downloadText(`evalpres_${safeFilePart(session.id)}_sauvegarde.json`, JSON.stringify(createBackup(session, local.filter((evaluation) => evaluation.role === "student"), imported, local.filter((evaluation) => evaluation.role === "teacher")), null, 2));
  }

  async function restore(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setMessage({ type: "error", text: "Sauvegarde trop volumineuse (5 Mo maximum)." });
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) return setMessage({ type: "error", text: parsed.error });
    const choice = window.prompt("Tapez REMPLACER pour remplacer cette séance, ou FUSIONNER pour conserver les données existantes.");
    if (choice !== "REMPLACER" && choice !== "FUSIONNER") return setMessage({ type: "error", text: "Restauration annulée : aucune donnée n’a été modifiée." });

    const allLocalResult = readEvaluations();
    const allImportedResult = readImportedEvaluations();
    if (!allLocalResult.ok || !allImportedResult.ok) return setMessage({ type: "error", text: "Restauration impossible tant que les données locales sont illisibles." });

    const backupLocal = [...parsed.data.localEvaluations, ...parsed.data.teacherEvaluations];
    const nextLocal = choice === "REMPLACER"
      ? [...allLocalResult.data.filter((evaluation) => evaluation.sessionId !== parsed.data.session.id), ...backupLocal]
      : [...allLocalResult.data.filter((evaluation) => evaluation.sessionId !== parsed.data.session.id), ...mergeEvaluations(allLocalResult.data.filter((evaluation) => evaluation.sessionId === parsed.data.session.id), backupLocal, "keep").merged];
    const nextImported = choice === "REMPLACER"
      ? [...allImportedResult.data.filter((evaluation) => evaluation.sessionId !== parsed.data.session.id), ...parsed.data.importedEvaluations]
      : mergeEvaluations(allImportedResult.data, parsed.data.importedEvaluations, "keep").merged;
    const result = commitSessionData(parsed.data.session, nextLocal, nextImported);
    if (!result.ok) return setMessage({ type: "error", text: result.error ?? "Restauration impossible." });
    setMessage({ type: "success", text: `Sauvegarde ${choice === "REMPLACER" ? "remplacée" : "fusionnée"} avec succès.` });
    setRefresh((value) => value + 1);
  }

  return <div className="results-dashboard">
    <div className="result-actions"><button className="button secondary" onClick={() => downloadText(`evalpres_${safeFilePart(session.id)}_resultats.csv`, resultsCsv(rows), "text/csv")}><Download size={16}/> CSV</button><button className="button secondary" onClick={exportBackup}><FileJson size={16}/> Sauvegarde JSON</button><label className="button secondary file-button"><Upload size={16}/> Restaurer<input type="file" accept="application/json,.json" onChange={(event) => void restore(event.target.files?.[0])}/></label></div>
    {message && <p className={`form-notice ${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
    <div className="stats result-stats">{[["Présentations", stats.presentations], ["Évaluations étudiantes", stats.studentEvaluations], ["Évaluateurs distincts", stats.evaluators], ["Présentations évaluées", stats.evaluatedPresentations], ["Notes professeur", stats.teacherScores]].map(([label, value]) => <article className="stat-card" key={label}><div><p>{label}</p><strong>{value}</strong></div></article>)}</div>
    <EvaluationImporter session={session} onImported={() => setRefresh((value) => value + 1)}/>
    <section className="panel results-panel"><div className="section-header"><div><p className="eyebrow">Synthèse réelle</p><h2>Résultats par présentation</h2></div></div><div className="table-wrap"><table><thead><tr><th>Présentation</th><th>Pairs</th><th>Professeur</th><th>{rubric[0]?.title??"Partie 1"}</th><th>{rubric[1]?.title??"Partie 2"}</th><th>Statut</th></tr></thead><tbody>{results.map((row) => <tr key={row.presentation.id}><td data-label="Présentation"><strong>{row.presentation.title}</strong><small>{row.presentation.speakers.map((student) => `${student.firstName} ${student.lastName}`).join(" · ")}</small></td><td data-label="Pairs">{display(row.peerAverage)}<small>{row.studentCount} avis</small></td><td data-label="Professeur">{display(row.teacherScore)}</td><td data-label={rubric[0]?.title??"Partie 1"}>{display(row.contentAverage, contentMax)}</td><td data-label={rubric[1]?.title??"Partie 2"}>{display(row.communicationAverage, communicationMax)}</td><td data-label="Statut"><span className={`result-status ${row.status === "Complet" ? "complete" : ""}`}>{row.status}</span></td></tr>)}</tbody></table></div></section>
    <section className="panel charts"><h2>Visualisations</h2>{results.map((row) => <article key={row.presentation.id}><strong>{row.presentation.title}</strong><div className="chart-row"><span>Pairs</span><i style={{ width: `${(row.peerAverage ?? 0) * 5}%` }}/><b>{display(row.peerAverage)}</b></div><div className="chart-row teacher"><span>Prof.</span><i style={{ width: `${(row.teacherScore ?? 0) * 5}%` }}/><b>{display(row.teacherScore)}</b></div><div className="chart-row content"><span>{rubric[0]?.title}</span><i style={{ width: `${contentMax?(row.contentAverage ?? 0)*100/contentMax:0}%` }}/><b>{display(row.contentAverage, contentMax)}</b></div><div className="chart-row communication"><span>{rubric[1]?.title}</span><i style={{ width: `${communicationMax?(row.communicationAverage ?? 0)*100/communicationMax:0}%` }}/><b>{display(row.communicationAverage, communicationMax)}</b></div><details><summary>Critères et commentaires</summary>{row.studentEvaluations.map((evaluation) => <p key={evaluation.id}><strong>{evaluation.evaluatorName}</strong> — {rubricCriteria.map((criterion) => `${criterion.label} : ${evaluation.scores[criterion.id]}/4`).join(" · ")}<br/>{evaluation.comment || "Sans commentaire"}</p>)}{row.teacherEvaluation && <p><strong>Professeur :</strong> {rubricCriteria.map((criterion) => `${criterion.label} : ${row.teacherEvaluation?.scores[criterion.id]}/4`).join(" · ")}<br/>{row.teacherEvaluation.comment || "Sans appréciation"}</p>}</details></article>)}</section>
  </div>;
}
