// Gemeinsame Hilfen für alle Tests: Testdaten und nachgebaute fremde Dienste.
// Die Tests sprechen nie mit dem echten GitHub, Web3Forms oder jsDelivr. So sind sie schnell,
// laufen auch offline und hängen nicht vom API-Limit von GitHub ab (60 Anfragen pro Stunde).
const path = require("node:path");

const API = "https://api.github.com";
const REPO_LISTE = API + "/users/Jonasbader7/repos?per_page=100&sort=pushed";

function repo(name, sprache, gepusht, extra) {
    return Object.assign({
        name: name,
        fork: false,
        language: sprache,
        html_url: "https://github.com/Jonasbader7/" + name,
        pushed_at: gepusht,
        languages_url: API + "/repos/Jonasbader7/" + name + "/languages"
    }, extra);
}

// Zwei Seiten, damit auch die Pagination über den Link-Header geprüft wird.
// EMPR_HW1 ist ausgeblendet, der Fork zählt nicht, Projekt-Transparenz hat keinen Code (language null).
const SEITE_1 = [
    repo("Portfoliopage", "HTML", "2026-12-07T10:00:00Z"),
    repo("GreenRoute", "Python", "2026-12-01T10:00:00Z"),
    repo("EMPR_HW1", "R", "2026-11-30T10:00:00Z")
];
const SEITE_2 = [
    repo("SplitMate", "TypeScript", "2026-11-20T10:00:00Z"),
    repo("Projekt-Transparenz", null, "2026-11-10T10:00:00Z"),
    repo("ein-fork", "JavaScript", "2026-12-06T10:00:00Z", { fork: true })
];

const SPRACHEN = {
    Portfoliopage: { CSS: 75000, HTML: 60000, JavaScript: 60000 },
    GreenRoute: { Python: 700000, HTML: 200000, JavaScript: 100000 },
    SplitMate: { TypeScript: 100000, Vue: 50000, PowerShell: 1000 }
};

const D3_DATEI = path.join(__dirname, "..", "node_modules", "d3", "dist", "d3.min.js");

// Die Seite fragt fremde Server an (Cross-Origin). Wie die echten Dienste müssen die Attrappen das
// per CORS erlauben, sonst blockiert der Browser die Antwort. Den Link-Header gibt GitHub frei.
const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Expose-Headers": "Link"
};

/**
 * Ersetzt alle fremden Dienste durch Attrappen und protokolliert, was die Seite anfragt.
 * @param {import("@playwright/test").Page} page
 * @param {{ github?: "ok" | "fehler", d3?: "ok" | "fehler" }} [modus]
 */
async function attrappen(page, modus) {
    const einstellung = Object.assign({ github: "ok", d3: "ok" }, modus);
    const protokoll = { github: [], web3forms: [] };

    await page.route(API + "/**", function (route) {
        const adresse = route.request().url();
        protokoll.github.push(adresse);
        if (einstellung.github === "fehler") {
            return route.fulfill({ status: 403, headers: CORS, json: { message: "API rate limit exceeded" } });
        }
        if (adresse === REPO_LISTE) {
            const naechste = "<" + REPO_LISTE + "&page=2>; rel=\"next\", <" + REPO_LISTE + "&page=2>; rel=\"last\"";
            return route.fulfill({ headers: Object.assign({ Link: naechste }, CORS), json: SEITE_1 });
        }
        if (adresse === REPO_LISTE + "&page=2") {
            return route.fulfill({ headers: CORS, json: SEITE_2 });
        }
        const treffer = adresse.match(/\/repos\/Jonasbader7\/([^/]+)\/languages$/);
        if (treffer && SPRACHEN[treffer[1]]) {
            return route.fulfill({ headers: CORS, json: SPRACHEN[treffer[1]] });
        }
        return route.fulfill({ status: 404, headers: CORS, json: { message: "Not Found" } });
    });

    // D3 kommt aus node_modules (gleiche Version 7.9.2). Weil die Seite die Datei mit SRI lädt,
    // prüft jeder Test nebenbei, dass der Hash im Code zur echten Datei passt.
    await page.route("https://cdn.jsdelivr.net/**", function (route) {
        if (einstellung.d3 === "fehler") return route.abort("connectionfailed");
        return route.fulfill({
            path: D3_DATEI,
            headers: Object.assign({ "Content-Type": "text/javascript" }, CORS)
        });
    });

    await page.route("https://api.web3forms.com/**", function (route) {
        // Vorabanfrage (Preflight) des Browsers, weil JSON gesendet wird
        if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
        protokoll.web3forms.push(route.request().postDataJSON());
        return route.fulfill({ headers: CORS, json: { success: true, message: "Email sent successfully!" } });
    });

    // Die GreenRoute-Vorschau (iframe) nicht wirklich laden
    await page.route("https://jonasbader7.github.io/**", function (route) {
        return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>GreenRoute</title><p>Vorschau</p>" });
    });

    return protokoll;
}

/**
 * Sammelt JavaScript-Fehler, Fehler in der Konsole und Verstösse gegen die Content Security Policy.
 * Am Ende eines Tests muss die Liste leer sein.
 * @param {import("@playwright/test").Page} page
 */
async function sammleFehler(page) {
    const fehler = [];
    page.on("pageerror", function (fehlerObjekt) { fehler.push("JS: " + fehlerObjekt.message); });
    page.on("console", function (meldung) {
        if (meldung.type() === "error") fehler.push("Konsole: " + meldung.text());
    });
    await page.addInitScript(function () {
        document.addEventListener("securitypolicyviolation", function (ereignis) {
            console.error("CSP: " + ereignis.violatedDirective + " blockiert " + ereignis.blockedURI);
        });
    });
    return fehler;
}

module.exports = { attrappen, sammleFehler, REPO_LISTE, SPRACHEN };
