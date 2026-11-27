import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const artifacts = path.join(os.tmpdir(), "evalpres-e2e-artifacts");

async function saveDownload(page: Page, buttonName: string | RegExp, filename: string) {
  await mkdir(artifacts, { recursive: true });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: buttonName }).click();
  const download = await downloadPromise;
  const target = path.join(artifacts, filename);
  await download.saveAs(target);
  return target;
}

async function addStudent(page: Page, firstName: string, lastName: string) {
  await page.getByPlaceholder("Prénom").fill(firstName);
  await page.getByPlaceholder("Nom", { exact: true }).fill(lastName);
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
}

async function addPresentation(page: Page, title: string, students: string[]) {
  const builder = page.locator(".presentation-builder");
  await builder.getByPlaceholder("Titre de la présentation").fill(title);
  for (const student of students) await builder.getByLabel(new RegExp(`^${student} `)).check();
  await builder.getByRole("button", { name: "Créer la présentation" }).click();
}

async function evaluate(context: BrowserContext, configPath: string, identity: string, presentation: string, score: number, output: string) {
  const page = await context.newPage();
  await page.goto("/etudiant/");
  await page.locator('.student-import input[type="file"]').setInputFiles(configPath);
  await expect(page.getByText("Séance importée")).toBeVisible();
  await page.getByLabel("Identité déclarée").fill(identity);
  await page.getByLabel("Présentation évaluée").fill(presentation);
  const radios = page.locator(`input[type="radio"][value="${score}"]`);
  await expect(radios).toHaveCount(16);
  const criteria = page.locator(".criterion-field");
  for (let index = 0; index < 16; index++) await criteria.nth(index).locator(".score-options label").nth(score).click();
  const comments=page.getByLabel(/Votre commentaire/);
  await comments.nth(0).fill(`Retour 1 de ${identity}`);
  await comments.nth(1).fill(`Retour 2 de ${identity}`);
  const saveButtons=page.getByRole("button", { name: "Enregistrer l’évaluation" });
  await saveButtons.nth(0).click();
  await saveButtons.nth(1).click();
  await expect(page.getByText("Évaluation enregistrée sur cet appareil.")).toHaveCount(2);
  const excelPath = await saveDownload(page, /Excel \(\.csv\)/, output.replace(/\.json$/, ".csv"));
  const excel = await readFile(excelPath, "utf8");
  expect(excel.charCodeAt(0)).toBe(0xfeff);
  expect(excel).toContain(presentation);
  page.once("dialog", (dialog) => dialog.accept());
  return saveDownload(page, /JSON professeur/, output);
}

test("parcours complet professeur → élèves → professeur", async ({ browser }) => {
  await mkdir(artifacts, { recursive: true });
  const teacher = await browser.newContext();
  const professor = await teacher.newPage();
  await professor.goto("/professeur/seance/");
  await professor.getByRole("button", { name: "Nouvelle séance" }).click();
  await professor.getByLabel("Titre", { exact: true }).fill("Séance E2E");
  await professor.getByLabel("Classe").fill("Classe QA");
  await addStudent(professor, "Alice", "Alpha");
  await addStudent(professor, "Benoît", "Beta");
  await addStudent(professor, "Chloé", "Gamma");
  await addStudent(professor, "David", "Delta");
  await addPresentation(professor, "Présentation AB", ["Alice", "Benoît"]);
  await addPresentation(professor, "Présentation CD", ["Chloé", "David"]);
  await professor.getByRole("button", { name: "Enregistrer la configuration" }).click();
  await expect(professor.getByText("Séance enregistrée localement.")).toBeVisible();
  const configPath = await saveDownload(professor, "Exporter", "session.json");

  const aliceContext = await browser.newContext();
  const chloeContext = await browser.newContext();
  const aliceFile = await evaluate(aliceContext, configPath, "Alice Alpha", "Présentation CD", 4, "alice.json");
  const chloeFile = await evaluate(chloeContext, configPath, "Chloé Gamma", "Présentation AB", 2, "chloe.json");

  await professor.goto("/professeur/resultats/");
  const importInput = professor.locator('.import-panel input[type="file"]');
  await importInput.setInputFiles([]);
  await importInput.setInputFiles([aliceFile, chloeFile]);
  await expect(professor.getByText(/2 valide\(s\)/)).toHaveCount(2);
  await professor.getByRole("button", { name: "Confirmer l’import valide" }).click();
  await expect(professor.getByText(/4 ajout\(s\)/)).toBeVisible();
  await expect(professor.getByRole("cell", { name: /20\.00 \/ 20/ })).toBeVisible();
  await expect(professor.getByRole("cell", { name: /10\.00 \/ 20/ })).toBeVisible();

  await importInput.setInputFiles([]);
  await importInput.setInputFiles([aliceFile, chloeFile]);
  await expect(professor.getByText(/2 doublon\(s\)/)).toHaveCount(2);
  await professor.getByRole("button", { name: "Confirmer l’import valide" }).click();
  await expect(professor.getByText(/0 ajout\(s\), 4 doublon\(s\)/)).toBeVisible();

  const csvPath = await saveDownload(professor, "CSV", "resultats.csv");
  const csv = await readFile(csvPath, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain("Présentation AB");
  expect(csv).toContain("10");
  const backupPath = await saveDownload(professor, "Sauvegarde JSON", "backup.json");

  const fresh = await browser.newContext();
  const restored = await fresh.newPage();
  await restored.goto("/professeur/resultats/");
  restored.once("dialog", (dialog) => dialog.accept("REMPLACER"));
  await restored.locator('.result-actions input[type="file"]').setInputFiles(backupPath);
  await expect(restored.getByText("Sauvegarde remplacée avec succès.")).toBeVisible();
  await expect(restored.getByRole("cell", { name: /20\.00 \/ 20/ })).toBeVisible();

  await aliceContext.close();
  await chloeContext.close();
  await fresh.close();
  await teacher.close();
});
