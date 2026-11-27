import { expect, test } from "@playwright/test";

test("rejette les fichiers invalides et bloque l’autoévaluation", async ({ page }) => {
  await page.goto("/etudiant/");
  await page.locator('.student-import input[type="file"]').setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{invalide") });
  await expect(page.getByText("Le fichier JSON est illisible.")).toBeVisible();
  await page.getByLabel("Identité déclarée").fill("Lina Ben Salem");
  await page.getByLabel("Présentation évaluée").fill("Les réseaux sociaux et l’information");
  await expect(page.getByText("Vous ne pouvez pas évaluer votre propre présentation.")).toBeVisible();
});

for (const width of [360, 768, 1440]) {
  test(`aucun débordement horizontal à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/etudiant/", "/professeur/seance/", "/professeur/resultats/"]) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, route).toBeLessThanOrEqual(1);
    }
  });
}

test("navigation clavier et focus visible", async ({ page }) => {
  await page.goto("/etudiant/");
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
  const outline = await focused.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).not.toBe("none");
});

test("charge une fiche professeur par membre de la présentation", async ({ page }) => {
  await page.goto("/professeur/evaluation/");
  await page.getByLabel("Titre de la présentation").selectOption({ label: "Les réseaux sociaux et l’information — Lina et Youssef" });
  await expect(page.getByRole("heading", { name: "Fiche de Lina Ben Salem" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fiche de Youssef Trabelsi" })).toBeVisible();
  await expect(page.locator(".teacher-sheet")).toHaveCount(2);
});

test("l’administrateur personnalise la grille de la séance",async({page})=>{
  await page.goto("/professeur/seance/");
  const firstCriterion=page.locator(".rubric-editor-criterion").first();
  await firstCriterion.getByLabel("Critère").fill("Qualité de l’argumentation");
  await firstCriterion.getByLabel("Description").fill("Arguments précis et convaincants");
  await page.getByRole("button",{name:"Appliquer la grille"}).click();
  await expect(page.getByText("Nouvelle grille appliquée à la séance.")).toBeVisible();
  await page.goto("/professeur/evaluation/");
  await page.getByLabel("Titre de la présentation").selectOption({label:"Les réseaux sociaux et l’information — Lina et Youssef"});
  await expect(page.getByText("Qualité de l’argumentation",{exact:true})).toHaveCount(2);
});

test("aucune donnée métier n’est transmise à un domaine externe", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (request) => { if (!request.url().startsWith("http://127.0.0.1:4173")) external.push(request.url()); });
  await page.goto("/professeur/resultats/");
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);
});
