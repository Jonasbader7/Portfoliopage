// Qualität, die axe und die übrigen Tests nicht sehen: Drucken, Kontrast im SVG-Diagramm, Menü und Fokus,
// Sprachwechsel (Titel, Fehlermeldungen, ungültige Werte), Namen für Screenreader und die Zeitachse in der Zukunft.
const { test, expect } = require("@playwright/test");
const { attrappen } = require("./hilfen");
const en = require("../lang/en.json");

test.beforeEach(async ({ page }) => {
    await attrappen(page);
});

test("Drucken zeigt alles, auch was noch nie im Bild war", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("#werdegang")).toHaveClass(/is-ready/);
    await page.emulateMedia({ media: "print" });

    // Nichts im Inhalt darf unsichtbar bleiben (.reveal blendet erst beim Scrollen ein)
    const unsichtbar = await page.locator("main, aside").evaluateAll(function (bereiche) {
        const treffer = [];
        bereiche.forEach(function (bereich) {
            bereich.querySelectorAll("*").forEach(function (el) {
                if (getComputedStyle(el).opacity === "0" && el.getClientRects().length) {
                    treffer.push(el.tagName.toLowerCase() + "." + el.className);
                }
            });
        });
        return treffer;
    });
    expect(unsichtbar).toEqual([]);

    // Projektdetails offen, Kopfzeile und Formular weg
    await expect(page.locator("#details-bors")).toBeVisible();
    await expect(page.locator("#details-r")).toBeVisible();
    await expect(page.locator(".site-header")).toBeHidden();
    await expect(page.locator("#kontaktformular")).toBeHidden();
});

for (const farbschema of ["light", "dark"]) {
    test("Prozentzahlen im Diagramm erreichen 4,5 : 1 Kontrast, Farbschema " + farbschema, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: farbschema });
        await page.goto("./");
        await page.locator("#code-chart").scrollIntoViewIfNeeded();
        await expect(page.locator("#code-chart .chart-row")).toHaveCount(3);

        const kontraste = await page.locator("#code-chart .chart-label").evaluateAll(function (beschriftungen) {
            function helligkeit(farbe) {
                const kanaele = farbe.match(/\d+(\.\d+)?/g).slice(0, 3).map(function (wert) {
                    const c = Number(wert) / 255;
                    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
                });
                return 0.2126 * kanaele[0] + 0.7152 * kanaele[1] + 0.0722 * kanaele[2];
            }
            return beschriftungen
                .filter(function (text) { return text.getAttribute("display") !== "none"; })
                .map(function (text) {
                    // Der Teil des Balkens mit derselben Sprache (D3 hängt die Daten an die Elemente)
                    const sprache = window.d3.select(text).datum().sprache;
                    const teil = Array.from(text.closest(".chart-bar").querySelectorAll(".chart-seg"))
                        .find(function (seg) { return window.d3.select(seg).datum().sprache === sprache; });
                    const a = helligkeit(getComputedStyle(text).fill);
                    const b = helligkeit(getComputedStyle(teil).fill);
                    return { sprache: sprache, kontrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
                });
        });

        expect(kontraste.length).toBeGreaterThan(0);
        for (const eintrag of kontraste) {
            expect(eintrag.kontrast, eintrag.sprache).toBeGreaterThanOrEqual(4.5);
        }
    });
}

test("Handy-Menü schliesst, sobald der Fokus es verlässt", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Den Menüknopf gibt es nur auf schmalen Bildschirmen");
    await page.goto("./");
    const knopf = page.locator(".nav-toggle");
    await knopf.click();
    await expect(knopf).toHaveAttribute("aria-expanded", "true");

    // Vom letzten Link weiter: Das Menü darf nicht offen bleiben und den Fokus verdecken
    await page.locator("#hauptnav a").last().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(knopf).toHaveAttribute("aria-expanded", "false");
});

test("Titel und Beschreibung wechseln die Sprache mit", async ({ page }) => {
    await page.goto("./");
    const deutsch = await page.title();

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page).toHaveTitle(en["meta.title"]);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", en["meta.description"]);

    await page.getByRole("button", { name: "DE", exact: true }).click();
    await expect(page).toHaveTitle(deutsch);
});

test("Ein ungültiger gespeicherter Sprachwert führt zu Deutsch mit allen Texten", async ({ page }) => {
    await page.addInitScript(function () { localStorage.setItem("sprache", "it"); });
    await page.goto("./");
    await expect(page.locator("html")).toHaveAttribute("lang", "de-CH");
    // Texte, die nur JavaScript setzt, sind da (vorher fehlten sie bei einem ungültigen Wert)
    await expect(page.locator(".lightbox-close")).toHaveAttribute("aria-label", "Schliessen");
    await expect(page.locator(".zoom-hint").first()).toHaveText("Bild vergrössern");
});

test("Bei schnellem Wechsel gewinnt der letzte Klick", async ({ page }) => {
    // Die französische Datei kommt absichtlich spät an
    await page.route("**/lang/fr.json", async function (route) {
        await new Promise(function (fertig) { setTimeout(fertig, 600); });
        await route.continue();
    });
    await page.goto("./");
    await page.getByRole("button", { name: "FR", exact: true }).click();
    await page.getByRole("button", { name: "DE", exact: true }).click();
    await page.waitForTimeout(900);

    await expect(page.locator("html")).toHaveAttribute("lang", "de-CH");
    await expect(page.getByRole("button", { name: "DE", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(function () { return localStorage.getItem("sprache"); })).toBe("de");
});

test("Fehlermeldungen im Formular wechseln die Sprache mit", async ({ page }) => {
    await page.goto("./");
    await page.locator("#kontaktformular button[type=submit]").click();
    await expect(page.locator("#name-fehler")).toHaveText("Bitte gib deinen Namen ein.");

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.locator("#name-fehler")).toHaveText(en["err.name"]);
});

test("Pfeile und Plus aus dem CSS gehören nicht zum Namen für Screenreader", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Der Barrierefreiheitsbaum wird über Chromium (CDP) gelesen");
    await page.goto("./");
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const mitZeichen = nodes
        .filter(function (knoten) {
            const rolle = knoten.role && knoten.role.value;
            const name = knoten.name && knoten.name.value;
            return (rolle === "link" || rolle === "button") && /[↗→]|\+$/.test(name || "");
        })
        .map(function (knoten) { return knoten.role.value + ": " + knoten.name.value; });
    expect(mitZeichen).toEqual([]);
    await expect(page.locator(".details-toggle").first()).toHaveAccessibleName("Mehr erfahren");
    await expect(page.locator(".details-toggle").first()).toHaveAccessibleDescription("GreenRoute");
});

test("Bild-Zoom: Der Dialog hat einen Namen", async ({ page }) => {
    await page.goto("./");
    await page.locator(".project-image .zoom").first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleName(/\S/);
});

test("Nach «Mehr erfahren» führt die Tastatur in die aufgeklappten Details", async ({ page }) => {
    await page.goto("./");
    const knopf = page.locator('[aria-controls="details-bors"]');
    await knopf.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#details-bors")).toBeVisible();

    // Spätestens nach den beiden Links der Karte steht der Fokus in den Details, nicht in der nächsten Karte
    let inDetails = false;
    for (let schritt = 0; schritt < 4 && !inDetails; schritt++) {
        await page.keyboard.press("Tab");
        inDetails = await page.evaluate(function () {
            return document.activeElement.closest("#details-bors") !== null;
        });
        const naechsteKarte = await page.evaluate(function () {
            return document.activeElement.closest(".project-card") === null;
        });
        expect(naechsteKarte, "Fokus hat die Karte verlassen").toBe(false);
    }
    expect(inDetails).toBe(true);
});

test("Zeitachse: «heute» bleibt auch nach dem letzten Ende auf der Achse", async ({ page }) => {
    await page.clock.install({ time: new Date("2029-06-15T12:00:00") });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("./");
    const zeitachse = page.locator("#werdegang");
    await expect(zeitachse).toHaveClass(/is-ready/);

    await expect(zeitachse.locator(".tl-ticks span").last()).toHaveText("2030");
    const lage = await zeitachse.evaluate(function (achse) {
        const heute = achse.querySelector(".tl-today-label").getBoundingClientRect();
        const rahmen = achse.getBoundingClientRect();
        return { links: heute.left >= rahmen.left, rechts: heute.right <= rahmen.right + 1 };
    });
    expect(lage).toEqual({ links: true, rechts: true });
    const seitlich = await page.evaluate(function () {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(seitlich).toBe(false);
});
