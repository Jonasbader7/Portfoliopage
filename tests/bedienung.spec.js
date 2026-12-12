// Bedienung: Sprachwechsel, Menü, Projektdetails, Live-Vorschau, Bild-Zoom und Kontaktformular.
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
