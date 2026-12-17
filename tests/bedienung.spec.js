// Bedienung: Sprachwechsel, Menü, Projektdetails, Zeitachse, Tresor, Live-Vorschau, Bild-Zoom und Kontaktformular.
const { test, expect } = require("@playwright/test");
const { attrappen, sammleFehler } = require("./hilfen");

test.beforeEach(async ({ page }) => {
    await attrappen(page);
});

test("Sprachwechsel übersetzt die Seite und merkt sich die Wahl", async ({ page }) => {
    await page.goto("./");
    const kontakt = page.locator("#contact h2");
    await expect(kontakt).toHaveText("Kontakt");

    await page.locator('.lang-switch button[data-lang="en"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(kontakt).toHaveText("Contact");
    await expect(page.locator('.lang-switch button[data-lang="en"]')).toHaveAttribute("aria-pressed", "true");

    // Auch Texte, die erst JavaScript setzt, wechseln mit: Jedes Modul hat sich dafür
    // beim Sprachmodul angemeldet (beiSprachwechsel in js/sprache.js)
    await expect(page.locator(".details-toggle").first()).toHaveText("Learn more");
    await expect(page.locator("#nav-toggle-text")).toHaveText("Open menu");
    await expect(page.locator("#vault .vault-toggle-text")).toHaveText("Decrypt");
    await expect(page.locator(".lightbox-close")).toHaveAttribute("aria-label", "Close");

    // Nach dem Neuladen bleibt Englisch (localStorage)
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(kontakt).toHaveText("Contact");

    await page.locator('.lang-switch button[data-lang="fr"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr-CH");

    await page.locator('.lang-switch button[data-lang="de"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "de-CH");
    await expect(kontakt).toHaveText("Kontakt");
});

test("Handy-Menü öffnet und schliesst, auch mit Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Den Menüknopf gibt es nur auf schmalen Bildschirmen");
    await page.goto("./");
    const knopf = page.locator(".nav-toggle");
    const kontaktLink = page.locator("#hauptnav").getByRole("link", { name: "Kontakt" });

    await expect(kontaktLink).toBeHidden();
    await knopf.click();
    await expect(knopf).toHaveAttribute("aria-expanded", "true");
    await expect(kontaktLink).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(knopf).toHaveAttribute("aria-expanded", "false");
    await expect(kontaktLink).toBeHidden();
    await expect(knopf).toBeFocused();

    // Ein Link im Menü führt zum Abschnitt und schliesst das Menü
    await knopf.click();
    await kontaktLink.click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(knopf).toHaveAttribute("aria-expanded", "false");
});

test("Projektdetails klappen auf und zu", async ({ page }) => {
    await page.goto("./");
    const knopf = page.locator('.details-toggle[aria-controls="details-bors"]');
    const details = page.locator("#details-bors");

    await expect(details).toBeHidden();
    await knopf.click();
    await expect(details).toBeVisible();
    await expect(knopf).toHaveAttribute("aria-expanded", "true");
    await expect(knopf).toHaveText("Weniger anzeigen");

    await knopf.click();
    await expect(details).toBeHidden();
    await expect(knopf).toHaveText("Mehr erfahren");
});

test("Werdegang wird zur Zeitachse: Jahresachse, Positionen und laufende Stationen", async ({ page }) => {
    await page.goto("./");
    const zeitachse = page.locator("#werdegang");
    await expect(zeitachse).toHaveClass(/is-ready/);

    // Achse vom ersten geraden Jahr (2016) bis nach dem spätesten Ende, eine Jahreszahl alle zwei Jahre
    await expect(zeitachse.locator(".tl-ticks span"))
        .toHaveText(["2016", "2018", "2020", "2022", "2024", "2026", "2028"]);

    // Jede Zeile gibt Beginn und Ende aus data-von / data-bis als CSS-Variable weiter.
    // Stationen, die nach «heute» enden, sind als laufend markiert.
    const zeilen = await zeitachse.locator(".tl-row").evaluateAll(function (elemente) {
        const heute = parseFloat(elemente[0].closest(".timeline").style.getPropertyValue("--heute"));
        return elemente.map(function (el) {
            return {
                vonStimmt: el.style.getPropertyValue("--von") === String(parseFloat(el.dataset.von)),
                laufendStimmt: el.classList.contains("is-laufend") === (parseFloat(el.dataset.bis) > heute)
            };
        });
    });
    expect(zeilen).toHaveLength(7);
    for (const zeile of zeilen) {
        expect(zeile).toEqual({ vonStimmt: true, laufendStimmt: true });
    }
});

test("Linie «heute» im Werdegang läuft bei keiner Breite durch einen Text", async ({ page }) => {
    // Ohne Einblend-Animation: Sonst stehen die Texte noch 18 px tiefer (.reveal) und es zählt nicht das fertige Layout
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    const zeitachse = page.locator("#werdegang");
    await expect(zeitachse).toHaveClass(/is-ready/);

    for (const breite of [320, 412, 768, 1024, 1440]) {
        await page.setViewportSize({ width: breite, height: 900 });
        const ergebnis = await zeitachse.evaluate(function (achse) {
            // Sichtbare Stücke der Linie: am Stück über die Liste (ab Tablet) oder eines pro Spur (Handy)
            const stuecke = [];
            const liste = achse.querySelector(".tl-list");
            const ganzeLinie = getComputedStyle(liste, "::after");
            if (ganzeLinie.display !== "none") {
                const rahmen = liste.getBoundingClientRect();
                stuecke.push({ x: rahmen.left + parseFloat(ganzeLinie.left), oben: rahmen.top, unten: rahmen.bottom });
            }
            achse.querySelectorAll(".tl-track").forEach(function (spur) {
                const stueck = getComputedStyle(spur, "::after");
                if (stueck.display !== "none") {
                    const rahmen = spur.getBoundingClientRect();
                    stuecke.push({
                        x: rahmen.left + parseFloat(stueck.left),
                        oben: rahmen.top + parseFloat(stueck.top),
                        unten: rahmen.bottom - parseFloat(stueck.bottom)
                    });
                }
            });

            // Jede gesetzte Textzeile der Beschriftungen als Rechteck
            const texte = [];
            achse.querySelectorAll(".tl-label").forEach(function (beschriftung) {
                const bereich = document.createRange();
                bereich.selectNodeContents(beschriftung);
                texte.push(...bereich.getClientRects());
            });

            const kreuzungen = [];
            for (const stueck of stuecke) {
                for (const text of texte) {
                    if (stueck.x > text.left && stueck.x < text.right && stueck.oben < text.bottom && stueck.unten > text.top) {
                        kreuzungen.push(Math.round(stueck.x) + " px");
                    }
                }
            }
            return { stuecke: stuecke.length, kreuzungen: kreuzungen };
        });
        expect(ergebnis.stuecke, breite + " px: Linie sichtbar").toBeGreaterThan(0);
        expect(ergebnis.kreuzungen, breite + " px: Linie kreuzt Text").toEqual([]);
    }
});

test("Tresor entschlüsselt auf Klick und zeigt den letzten Stand von GitHub", async ({ page }) => {
    await page.goto("./");
    const tresor = page.locator("#vault");
    const knopf = tresor.locator(".vault-toggle");
    const schritte = page.locator("#vault-more");

    // Verschlossen: die Schritte sind verborgen
    await expect(knopf).toHaveAttribute("aria-expanded", "false");
    await expect(schritte).toBeHidden();
    await expect(tresor.locator(".vault-stamp")).toHaveText("Unter Verschluss");
    // «Zuletzt daran gearbeitet» kommt aus denselben GitHub-Daten wie Seitenleiste und Diagramm
    await expect(tresor.locator(".vault-heartbeat")).toHaveText(/^Zuletzt daran gearbeitet: \S/);

    await knopf.click();
    await expect(knopf).toHaveAttribute("aria-expanded", "true");
    await expect(schritte).toBeVisible();
    await expect(knopf).toHaveText("Wieder verschliessen");
    await expect(tresor.locator(".vault-stamp")).toHaveText("Vorschau freigegeben");
});

test("Balken im GreenRoute-Vergleich sind so breit wie ihre Fahrzeit", async ({ page }) => {
    await page.goto("./");
    await page.locator('.details-toggle[aria-controls="details-bors"]').click();

    // Erstes Beispiel: 6,4 / 13,8 / 24,1 Minuten auf der gemeinsamen Skala von 25 Minuten (data-skala)
    const zeilen = page.locator("#details-bors .example").first().locator(".bars > div");
    const anteile = await zeilen.evaluateAll(function (elemente) {
        return elemente.map(function (el) { return el.style.getPropertyValue("--w"); });
    });
    expect(anteile).toEqual(["25.6%", "55.2%", "96.4%"]);

    // Gezeichnet wird der Balken als ::before; seine Breite folgt dem Anteil
    const pixel = await zeilen.evaluateAll(function (elemente) {
        return elemente.map(function (el) { return parseFloat(getComputedStyle(el, "::before").width); });
    });
    expect(pixel[0]).toBeLessThan(pixel[1]);
    expect(pixel[1]).toBeLessThan(pixel[2]);
    expect(pixel[2] / pixel[0]).toBeCloseTo(24.1 / 6.4, 1);
});

test("GreenRoute-Vorschau lädt erst auf Klick und hält die CSP ein", async ({ page }) => {
    const fehler = await sammleFehler(page);
    await page.goto("./");
    await page.locator('.details-toggle[aria-controls="details-bors"]').click();
    await expect(page.locator("#bors-live iframe")).toHaveCount(0);

    await page.locator("#bors-live-button").click();
    const vorschau = page.locator("#bors-live iframe");
    await expect(vorschau).toHaveAttribute("src", "https://jonasbader7.github.io/GreenRoute/");
    await expect(page.frameLocator("#bors-live iframe").getByText("Vorschau")).toBeVisible();
    expect(fehler).toEqual([]);
});

test("Bild-Zoom öffnet einen Dialog, Escape schliesst ihn", async ({ page }) => {
    await page.goto("./");
    const zoom = page.locator(".project-image .zoom").first();
    await zoom.click();

    const dialog = page.locator("dialog.lightbox");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("img")).toHaveAttribute("alt", /GreenRoute/);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(zoom).toBeFocused();
});

test.describe("Kontaktformular", function () {
    test("zeigt bei leeren Feldern alle Fehler und springt zum ersten", async ({ page }) => {
        await page.goto("./");
        await page.getByRole("button", { name: "Nachricht senden" }).click();

        await expect(page.locator("#name-fehler")).toHaveText("Bitte gib deinen Namen ein.");
        await expect(page.locator("#email-fehler")).toHaveText("Bitte gib eine gültige E-Mail-Adresse ein.");
        await expect(page.locator("#nachricht-fehler")).toHaveText("Bitte schreib mindestens 10 Zeichen (aktuell 0).");
        await expect(page.locator("#name")).toBeFocused();
        await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");

        // Ein Fehler verschwindet, sobald die Eingabe stimmt
        await page.locator("#name").fill("Test Person");
        await expect(page.locator("#name-fehler")).toHaveText("");
    });

    test("sendet gültige Eingaben an Web3Forms und bestätigt", async ({ page }) => {
        const protokoll = await attrappen(page);
        await page.goto("./");

        await page.locator("#name").fill("Test Person");
        await page.locator("#email").fill("test@example.com");
        await page.locator("#nachricht").fill("Hallo Jonas, das ist ein Test.");
        await page.getByRole("button", { name: "Nachricht senden" }).click();

        await expect(page.locator("#formular-status"))
            .toHaveText("Danke! Deine Nachricht ist angekommen. Ich melde mich bald.");
        expect(protokoll.web3forms).toHaveLength(1);
        expect(protokoll.web3forms[0]).toMatchObject({
            access_key: await page.locator('input[name="access_key"]').inputValue(),
            name: "Test Person",
            email: "test@example.com",
            message: "Hallo Jonas, das ist ein Test.",
            botcheck: false
        });
        await expect(page.locator("#name")).toHaveValue(""); // Formular geleert
    });
});
