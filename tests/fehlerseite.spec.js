// Eigene 404-Seite: GitHub Pages zeigt sie für jede unbekannte Adresse unter /Portfoliopage/.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { sammleFehler } = require("./hilfen");

for (const pfad of ["gibts-nicht", "ordner/tief/drin.html"]) {
    test("unbekannte Adresse «" + pfad + "» zeigt die Fehlerseite mit Design", async ({ page }) => {
        const fehler = await sammleFehler(page);
        // Jede Datei, die die Fehlerseite nachlädt (CSS, Schriften, Icon), muss es geben
        const fehlendeDateien = [];
        page.on("response", function (antwort) {
            if (!antwort.request().isNavigationRequest() && antwort.status() >= 400) fehlendeDateien.push(antwort.url());
        });
        const antwort = await page.goto(pfad);

        expect(antwort.status()).toBe(404);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diese Seite gibt es nicht.");
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
        // Absolute Pfade: Das CSS lädt auch in tiefen Ordnern (sonst wäre die Schrift die des Browsers)
        const schrift = await page.evaluate(function () { return getComputedStyle(document.body).fontFamily; });
        expect(schrift).toContain("Inter");
        expect(fehlendeDateien).toEqual([]);
        // Die Konsole meldet den Status 404 der Seite selbst; das ist hier gewollt
        expect(fehler.filter(function (f) { return !f.includes("status of 404"); })).toEqual([]);
    });
}

test("führt zurück zur Startseite und zu den Projekten", async ({ page }) => {
    await page.goto("gibts-nicht");
    await page.getByRole("link", { name: "Projekte ansehen" }).click();
    await expect(page).toHaveURL(/\/Portfoliopage\/#projects$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jonas Bader");
});

test("Fehlerseite ist barrierefrei (axe), hell und dunkel", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("gibts-nicht");
    const dunkel = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    expect(dunkel.violations.map(function (v) { return v.id; })).toEqual([]);

    await page.emulateMedia({ colorScheme: "light" });
    const ergebnis = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
    expect(ergebnis.violations.map(function (v) { return v.id; })).toEqual([]);
});
