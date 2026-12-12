// Datenschutzseite (analytics/datenschutz.html): gleiches Design wie die Startseite, ohne JavaScript.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { sammleFehler } = require("./hilfen");

const SEITE = "analytics/datenschutz.html";

test("Datenschutzseite lädt im Design der Startseite, ohne Inline-CSS und ohne JavaScript", async ({ page }) => {
    const fehler = await sammleFehler(page);
    // Jede Datei, die die Seite nachlädt (CSS, Schriften, Icon), muss es geben
    const fehlendeDateien = [];
    page.on("response", function (antwort) {
        if (antwort.status() >= 400) fehlendeDateien.push(antwort.url());
    });
    const antwort = await page.goto(SEITE);
    const quelltext = await antwort.text();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Datenschutz: Nutzungsstatistik und Sicherheitsprotokolle");
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(7);

    // Schrift und Hintergrund kommen aus styles.css, nicht aus einem eigenen Block in der Seite
    const aussehen = await page.evaluate(function () {
        return {
            schrift: getComputedStyle(document.body).fontFamily,
            papierfarbe: getComputedStyle(document.documentElement).getPropertyValue("--color-bg").trim()
        };
    });
    expect(aussehen.schrift).toContain("Inter");
    expect(aussehen.papierfarbe).not.toBe(""); // Design-Tokens aus styles.css sind da
    expect(quelltext).not.toMatch(/<style[\s>]/i);
    expect(quelltext).not.toMatch(/\sstyle\s*=/i);
    expect(quelltext).not.toMatch(/<script[\s>]/i);

    const regel = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(regel).toContain("script-src 'none'");
    expect(regel).not.toContain("unsafe-inline");

    expect(fehlendeDateien).toEqual([]);
    expect(fehler).toEqual([]);
});

test("Datenschutzseite führt zurück zur Startseite und bietet das Abschalten der Zählung an", async ({ page }) => {
    await page.goto(SEITE);
    await expect(page.getByRole("link", { name: "Zählung in diesem Browser abschalten" })).toHaveAttribute("href", "../?analytics=off");
    await expect(page.getByRole("link", { name: "wieder einschalten" })).toHaveAttribute("href", "../?analytics=on");

    await page.getByRole("link", { name: "← Zur Portfolio-Webseite" }).click();
    await expect(page).toHaveURL(/\/Portfoliopage\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jonas Bader");
});

test("Datenschutzseite hat auch auf einem 320 px schmalen Handy keinen seitlichen Bildlauf", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(SEITE);
    const breiten = await page.evaluate(function () {
        return { inhalt: document.documentElement.scrollWidth, fenster: document.documentElement.clientWidth };
    });
    expect(breiten.inhalt).toBeLessThanOrEqual(breiten.fenster);
});

// Jedes Farbschema mit eigenem Seitenaufruf und ohne Animationen (wie bei Start- und Fehlerseite)
for (const farbschema of ["light", "dark"]) {
    test("Datenschutzseite ist barrierefrei (axe), Farbschema " + farbschema, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: farbschema });
        await page.goto(SEITE);
        const ergebnis = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
        const verstoesse = ergebnis.violations.map(function (v) {
            return v.id + ": " + v.nodes.map(function (n) { return n.target.join(" "); }).join(", ");
        });
        expect(verstoesse).toEqual([]);
    });
}
