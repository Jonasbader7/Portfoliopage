// Startseite als Ganzes: lädt sauber, hält die Sicherheitsregeln ein, ist barrierefrei,
// passt auf schmale Handys und bleibt ohne JavaScript lesbar.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { attrappen, sammleFehler, REPO_LISTE } = require("./hilfen");

test("lädt ohne Fehler und ohne Verstoss gegen die Content Security Policy", async ({ page }) => {
    const fehler = await sammleFehler(page);
    await attrappen(page);

    const antwort = await page.goto("./");
    expect(antwort.status()).toBe(200);
    await expect(page).toHaveTitle("Jonas Bader | Portfolio: Datenanalyse, Geodaten & Web-Apps");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jonas Bader");

    // Bis zum Diagramm scrollen: Erst dann lädt D3 (mit SRI) und zeichnet die Balken
    await page.locator("#code-chart").scrollIntoViewIfNeeded();
    await expect(page.locator("#code-chart .chart-row")).toHaveCount(3);
    await page.locator("footer").scrollIntoViewIfNeeded();
    await expect(page.locator("#bern-zeit")).toHaveText(/^\d{2}:\d{2}$/);

    expect(fehler).toEqual([]);
});

test("CSP erlaubt weder Inline-JavaScript noch Inline-CSS und steht vor allen Ressourcen", async ({ page }) => {
    await attrappen(page);
    const antwort = await page.goto("./");

    // Im ausgelieferten HTML steht kein einziges style-Attribut und kein <style>-Block
    const quelltext = await antwort.text();
    expect(quelltext).not.toMatch(/\sstyle\s*=/i);
    expect(quelltext).not.toMatch(/<style[\s>]/i);

    const regel = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(regel).not.toContain("unsafe-inline");
    const teile = Object.fromEntries(regel.split(";").map(function (teil) {
        const woerter = teil.trim().split(/\s+/);
        return [woerter[0], woerter.slice(1)];
    }));
    expect(teile["default-src"]).toEqual(["'self'"]);
    expect(teile["script-src"]).not.toContain("'unsafe-inline'");
    expect(teile["script-src"]).not.toContain("'unsafe-eval'");
    expect(teile["object-src"]).toEqual(["'none'"]);

    // Ein Meta-Tag gilt erst ab seiner Stelle im Dokument: Er muss vor CSS und Skripten stehen
    const reihenfolge = await page.evaluate(function () {
        const kopf = Array.from(document.head.children);
        const csp = kopf.findIndex(function (el) { return el.httpEquiv === "Content-Security-Policy"; });
        const erstesCss = kopf.findIndex(function (el) { return el.rel === "stylesheet" || el.rel === "preload"; });
        return { csp: csp, erstesCss: erstesCss };
    });
    expect(reihenfolge.csp).toBeGreaterThanOrEqual(0);
    expect(reihenfolge.csp).toBeLessThan(reihenfolge.erstesCss);
});

for (const farbschema of ["light", "dark"]) {
    test("ist barrierefrei nach WCAG 2.2 AA (axe), Farbschema " + farbschema, async ({ page }) => {
        // Ohne Animationen, damit axe keine halb eingeblendeten Texte misst
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: farbschema });
        await attrappen(page);
        await page.goto("./");
        await page.locator("#code-chart").scrollIntoViewIfNeeded();
        await expect(page.locator("#code-chart .chart-row")).toHaveCount(3);

        const ergebnis = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
        const verstoesse = ergebnis.violations.map(function (v) {
            return v.id + ": " + v.nodes.map(function (n) { return n.target.join(" "); }).join(", ");
        });
        expect(verstoesse).toEqual([]);
    });
}

test("hat auch auf einem 320 px schmalen Handy keinen seitlichen Bildlauf", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await attrappen(page);
    await page.goto("./");

    // Alle Projektdetails aufklappen, auch dort darf nichts überstehen
    for (const knopf of await page.locator(".details-toggle").all()) {
        await knopf.click();
    }
    await page.locator("#code-chart").scrollIntoViewIfNeeded();
    await expect(page.locator("#code-chart .chart-row")).toHaveCount(3);

    const breiten = await page.evaluate(function () {
        return { inhalt: document.documentElement.scrollWidth, fenster: document.documentElement.clientWidth };
    });
    expect(breiten.inhalt).toBeLessThanOrEqual(breiten.fenster);
});

// Die Datentabelle unter dem Diagramm darf auf schmalen Handys keine eigene Scrollleiste brauchen.
// Ein zusätzliches Repository mit dem längsten echten Namen macht die erste Spalte so breit wie live.
for (const breite of [320, 360, 375]) {
    test(`Datentabelle passt bei ${breite} px ohne eigene Scrollleiste in die Karte`, async ({ page }) => {
        await page.setViewportSize({ width: breite, height: 700 });
        await attrappen(page);
        const cors = { "Access-Control-Allow-Origin": "*" };
        const langerName = "life-expectancy-analysis-r";
        // Später angemeldete Routen haben Vorrang vor denen aus attrappen()
        await page.route(REPO_LISTE + "&page=2", function (route) {
            return route.fulfill({
                headers: cors,
                json: [{
                    name: langerName,
                    fork: false,
                    language: "R",
                    html_url: "https://github.com/Jonasbader7/" + langerName,
                    pushed_at: "2026-11-25T10:00:00Z",
                    languages_url: "https://api.github.com/repos/Jonasbader7/" + langerName + "/languages"
                }]
            });
        });
        await page.route("https://api.github.com/repos/Jonasbader7/" + langerName + "/languages", function (route) {
            return route.fulfill({ headers: cors, json: { R: 18000, PowerShell: 1100000 } });
        });
        await page.goto("./");

        await page.locator("#code-chart").scrollIntoViewIfNeeded();
        await expect(page.locator("#code-chart .chart-table tbody th").filter({ hasText: langerName })).toHaveCount(1);
        await page.locator("#code-chart .chart-table summary").click();

        const tabelle = await page.locator("#code-chart .table-scroll").evaluate(function (element) {
            return { inhalt: element.scrollWidth, box: element.clientWidth };
        });
        expect(tabelle.inhalt).toBeLessThanOrEqual(tabelle.box);

        // Grösse und Anteil bleiben auf einer Zeile («1,1 MB», nicht «1,1» über «MB»)
        const umgebrochen = await page.locator("#code-chart .chart-table td.num").evaluateAll(function (zellen) {
            return zellen.filter(function (zelle) {
                const bereich = document.createRange();
                bereich.selectNodeContents(zelle);
                return bereich.getClientRects().length > 1;
            }).map(function (zelle) { return zelle.textContent; });
        });
        expect(umgebrochen).toEqual([]);
    });
}

test.describe("ohne JavaScript", function () {
    test.use({ javaScriptEnabled: false });

    test("bleibt jeder Inhalt erreichbar", async ({ page }) => {
        await page.goto("./");

        // noscript.css: Projektdetails offen, Knöpfe ohne Funktion weg
        await expect(page.locator("#details-bors")).toBeVisible();
        await expect(page.locator(".details-toggle").first()).toBeHidden();
        await expect(page.locator(".lang-switch")).toBeHidden();

        // Das Menü ist auch auf dem Handy ohne Klappknopf da
        await expect(page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name: "Kontakt" }))
            .toBeVisible();

        // Das Formular geht direkt an Web3Forms, per POST (Eingaben nie in der Adresse)
        const formular = page.locator("#kontaktformular");
        await expect(formular).toHaveAttribute("method", "post");
        await expect(formular).toHaveAttribute("action", "https://api.web3forms.com/submit");
    });
});
