// Daten von der GitHub-API (js/github.js, js/repo-liste.js) und das D3-Diagramm (js/diagramm.js):
// Pagination, Kombination, Zwischenspeicher und was passiert, wenn GitHub oder D3 fehlen.
const { test, expect } = require("@playwright/test");
const { attrappen, REPO_LISTE } = require("./hilfen");

test("lädt alle Seiten, kombiniert die Sprachen und zeigt die drei neuesten Repos", async ({ page }) => {
    const protokoll = await attrappen(page);
    await page.goto("./");

    await expect(page.locator("#repo-liste a")).toHaveText(["Portfoliopage", "GreenRoute", "SplitMate"]);

    // Seite 2 über den Link-Header, Sprachen nur für eigene Repos mit Code
    expect(protokoll.github).toContain(REPO_LISTE + "&page=2");
    const sprachAnfragen = protokoll.github.filter(function (url) { return url.endsWith("/languages"); });
    expect(sprachAnfragen.map(function (url) { return url.split("/")[5]; }).sort())
        .toEqual(["GreenRoute", "Portfoliopage", "SplitMate"]);
});

test("zeichnet das Diagramm mit D3, grösstes Projekt zuerst", async ({ page }) => {
    await attrappen(page);
    await page.goto("./");
    const diagramm = page.locator("#code-chart");
    await diagramm.scrollIntoViewIfNeeded();

    await expect(diagramm.locator(".chart-row")).toHaveCount(3);
    await expect(diagramm.locator(".chart-name").first()).toHaveText("GreenRoute");
    await expect(diagramm.locator(".chart-meta")).toContainText("3 Projekte · 7 Sprachen");

    // Legende: eine Sprache pro Farbe, PowerShell zählt als «Andere»
    await expect(diagramm.locator(".chart-legend button")).toHaveText(
        ["Python", "HTML", "JavaScript", "TypeScript", "Vue", "CSS", "Andere"]);
    const python = diagramm.locator(".chart-legend button", { hasText: "Python" });
    await python.click();
    await expect(python).toHaveAttribute("aria-pressed", "true");

    // Die Tabelle daneben enthält alle Zahlen, eine Gruppe pro Repository
    await expect(diagramm.locator(".chart-table tbody")).toHaveCount(3);
});

test("fragt GitHub innerhalb einer Stunde nur einmal an (Zwischenspeicher)", async ({ page }) => {
    const protokoll = await attrappen(page);
    await page.goto("./");
    await expect(page.locator("#repo-liste a")).toHaveCount(3);
    const anzahl = protokoll.github.length;
    expect(anzahl).toBe(5); // 2 Seiten Repos + 3 × Sprachen

    await page.reload();
    await expect(page.locator("#repo-liste a")).toHaveCount(3);
    expect(protokoll.github.length).toBe(anzahl);
});

test("zeigt eine Meldung, wenn GitHub nicht erreichbar ist", async ({ page }) => {
    await attrappen(page, { github: "fehler" });
    await page.goto("./");

    await expect(page.locator("#repo-liste")).toHaveText("Gerade nicht erreichbar.");
    await page.locator("#code-chart").scrollIntoViewIfNeeded();
    await expect(page.locator("#code-chart .chart-meta"))
        .toHaveText("GitHub ist gerade nicht erreichbar. Das Diagramm erscheint beim nächsten Besuch.");
});

test("zeigt die Tabelle, wenn D3 nicht geladen werden kann", async ({ page }) => {
    await attrappen(page, { d3: "fehler" });
    await page.goto("./");
    const diagramm = page.locator("#code-chart");
    await diagramm.scrollIntoViewIfNeeded();

    await expect(diagramm.locator(".chart-fallback"))
        .toHaveText("Das Diagramm konnte nicht geladen werden. Die Zahlen stehen in der Tabelle.");
    await expect(diagramm.locator(".chart-table")).toHaveAttribute("open", "");
    await expect(diagramm.locator(".chart-table tbody")).toHaveCount(3);
    await expect(diagramm.locator(".chart-row")).toHaveCount(0);
});
