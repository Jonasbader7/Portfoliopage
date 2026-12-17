/* Mehrsprachigkeit (Deutsch, Englisch, Französisch).
   Deutsch steht direkt im HTML. Elemente mit data-i18n bekommen beim Sprachwechsel den Text aus
   lang/en.json oder lang/fr.json; data-i18n-alt und data-i18n-aria übersetzen alt-Texte und aria-labels.
   Dieses Modul kennt die anderen Module nicht: Wer eigene Texte per JavaScript setzt, meldet sich mit
   beiSprachwechsel() an und wird nach jedem Wechsel aufgerufen. */

// Texte, die nur im JavaScript vorkommen (Deutsch). Englisch und Französisch stehen in lang/*.json.
const texteDe = {
    "menu.open": "Menü öffnen",
    "menu.close": "Menü schliessen",
    "toggle.more": "Mehr erfahren",
    "toggle.less": "Weniger anzeigen",
    "bors.liveTitle": "GreenRoute-Web-App, Live-Vorschau",
    "form.sending": "Wird gesendet …",
    "form.success": "Danke! Deine Nachricht ist angekommen. Ich melde mich bald.",
    "form.fail": "Die Nachricht konnte leider nicht gesendet werden. Versuch es bitte später nochmals.",
    "err.name": "Bitte gib deinen Namen ein.",
    "err.email": "Bitte gib eine gültige E-Mail-Adresse ein.",
    "err.message": "Bitte schreib mindestens 10 Zeichen (aktuell {n}).",
    "repo.empty": "Noch keine öffentlichen Projekte.",
    "repo.error": "Gerade nicht erreichbar.",
    "vault.unlock": "Entschlüsseln",
    "vault.lock": "Wieder verschliessen",
    "vault.stampLocked": "Unter Verschluss",
    "vault.stampOpen": "Vorschau freigegeben",
    "vault.heartbeat": "Zuletzt daran gearbeitet: {zeit}",
    "zoom.open": "Bild vergrössern",
    "zoom.close": "Schliessen",
    "github.datei": "Gespeicherte Auswahl vom {datum}",
    "github.cache": "Letzter Abruf vom {datum}",
    "chart.partial": "Für einzelne Projekte fehlen Sprachdaten.",
    "chart.files": "Berechnet aus den Dateigrössen der ausgewählten Projekte.",
    "chart.empty": "Keine Sprachdaten verfügbar.",
    "chart.loading": "Daten werden von GitHub geladen …",
    "chart.meta": "{repos} Projekte · {sprachen} Sprachen · {groesse} Code · aktualisiert {zeit}",
    "chart.other": "Andere",
    "chart.error": "GitHub ist gerade nicht erreichbar. Das Diagramm erscheint beim nächsten Besuch.",
    "chart.libError": "Das Diagramm konnte nicht geladen werden. Die Zahlen stehen in der Tabelle."
};

// Die Sprachen der Seite. Alles andere (z. B. ein alter Wert im Speicher) gilt als Deutsch.
const SPRACHEN = ["de", "en", "fr"];

// Für die Datumsanzeige: welches Sprachformat gehört zu welcher Sprache
export const sprachformat = { de: "de-CH", en: "en-GB", fr: "fr-CH" };

// Dezimalzahlen auf Deutsch mit Komma wie im übrigen Text (de-CH schreibt 6.4), daher ein eigenes Format
export const dezimalformat = { de: "de-DE", en: "en-GB", fr: "fr-CH" };

// «export let»: Andere Module lesen diese Variable und sehen immer den aktuellen Wert (Live-Binding).
// Ändern kann sie nur dieses Modul, und zwar in setzeSprache().
export let aktuelleSprache = "de";
let aktuelleTexte = texteDe;
const geladeneSprachen = {}; // einmal geladene JSON-Dateien merken, damit sie nicht erneut geladen werden

// Funktionen anderer Module, die nach einem Sprachwechsel ihre eigenen Texte neu schreiben
const zuhoerer = [];

// Zählt die Sprachwechsel. Wer schnell zweimal klickt, startet zwei Ladevorgänge; es gilt der letzte Klick,
// auch wenn die Datei des ersten später ankommt.
let letzterWechsel = 0;

export function beiSprachwechsel(funktion) {
    zuhoerer.push(funktion);
}

// Die deutschen Originaltexte aus dem HTML sichern, damit man zurück auf Deutsch wechseln kann
const originaleDe = {
    text: new Map(),
    alt: new Map(),
    aria: new Map(),
    titel: "",
    beschreibung: ""
};
const beschreibung = document.querySelector('meta[name="description"]');

// Zahlen mit data-zahl im Format der Sprache schreiben (DE 20'867 und 6,4; EN 20,867 und 6.4).
// Mit Dezimalpunkt im Attribut: eine Nachkommastelle, sonst ganze Zahl.
function formatiereZahlen() {
    document.querySelectorAll("[data-zahl]").forEach(function (el) {
        const roh = el.dataset.zahl;
        const stellen = roh.includes(".") ? 1 : 0;
        const format = stellen ? dezimalformat[aktuelleSprache] : sprachformat[aktuelleSprache];
        el.textContent = Number(roh).toLocaleString(format, {
            minimumFractionDigits: stellen,
            maximumFractionDigits: stellen
        });
    });
}

// Bei einem API-Ausfall den Stand in Liste und Diagramm gleich kennzeichnen.
export function datenstand(daten) {
    if (!daten.quelle) return "";
    const datum = new Date(daten.zeit).toLocaleDateString(sprachformat[aktuelleSprache], {
        day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Zurich"
    });
    return t("github." + daten.quelle).replace("{datum}", datum);
}

// Einen Text in der aktuellen Sprache holen; fehlt er, gilt der deutsche
export function t(schluessel) {
    return aktuelleTexte[schluessel] || texteDe[schluessel] || schluessel;
}

async function ladeTexte(sprache) {
    if (!geladeneSprachen[sprache]) {
        const antwort = await fetch("lang/" + sprache + ".json");
        if (!antwort.ok) {
            throw new Error("HTTP " + antwort.status);
        }
        geladeneSprachen[sprache] = await antwort.json();
    }
    return geladeneSprachen[sprache];
}

export async function setzeSprache(gewuenscht) {
    const gewaehlt = SPRACHEN.includes(gewuenscht) ? gewuenscht : "de";
    let sprache = gewaehlt;
    const wechsel = ++letzterWechsel;

    if (sprache !== "de") {
        try {
            await ladeTexte(sprache);
        } catch (fehler) {
            // Übersetzung nicht ladbar: Die Seite bleibt in der bisherigen Sprache. Die Texte werden trotzdem
            // gesetzt, sonst fehlten beim ersten Laden die Texte, die nur JavaScript schreibt.
            sprache = aktuelleSprache;
        }
    }
    if (wechsel !== letzterWechsel) {
        return; // inzwischen wurde eine andere Sprache gewählt
    }

    if (sprache === "de") {
        aktuelleTexte = texteDe;
        originaleDe.text.forEach(function (html, el) { el.innerHTML = html; });
        originaleDe.alt.forEach(function (alt, el) { el.alt = alt; });
        originaleDe.aria.forEach(function (aria, el) { el.setAttribute("aria-label", aria); });
        document.title = originaleDe.titel;
        beschreibung.content = originaleDe.beschreibung;
    } else {
        aktuelleTexte = geladeneSprachen[sprache];

        // innerHTML ist hier unbedenklich: die Texte stammen aus unseren eigenen Dateien, nicht von aussen
        document.querySelectorAll("[data-i18n]").forEach(function (el) {
            const text = aktuelleTexte[el.dataset.i18n];
            if (text) el.innerHTML = text;
        });
        document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
            const text = aktuelleTexte[el.dataset.i18nAlt];
            if (text) el.alt = text;
        });
        document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
            const text = aktuelleTexte[el.dataset.i18nAria];
            if (text) el.setAttribute("aria-label", text);
        });
        // Titel im Tab und Beschreibung passend zur Sprache (lang am <html> wechselt unten mit)
        document.title = aktuelleTexte["meta.title"] || originaleDe.titel;
        beschreibung.content = aktuelleTexte["meta.description"] || originaleDe.beschreibung;
    }

    aktuelleSprache = sprache;
    document.documentElement.lang = sprachformat[sprache];

    // Aktiven Knopf markieren
    document.querySelectorAll(".lang-switch button").forEach(function (knopf) {
        knopf.setAttribute("aria-pressed", knopf.dataset.lang === sprache);
    });

    // Wahl merken, aber nur, wenn sie geklappt hat. try/catch, weil manche Browser localStorage blockieren.
    if (sprache === gewaehlt) {
        try {
            localStorage.setItem("sprache", sprache);
        } catch (fehler) {
            // nicht gespeichert, Seite funktioniert trotzdem
        }
    }

    // Zahlen neu formatieren, dann allen angemeldeten Modulen Bescheid geben:
    // Sie schreiben die Texte neu, die sie selbst per JavaScript gesetzt haben
    formatiereZahlen();
    zuhoerer.forEach(function (funktion) { funktion(); });
}

// Startsprache: gespeicherte Wahl, sonst die Sprache des Browsers, sonst Deutsch
export function startSprache() {
    try {
        const gespeichert = localStorage.getItem("sprache");
        if (SPRACHEN.includes(gespeichert)) return gespeichert;
    } catch (fehler) {
        // ignorieren
    }
    const browser = navigator.language.slice(0, 2);
    return ["en", "fr"].includes(browser) ? browser : "de";
}

// Einmal beim Laden: deutsche Originale sichern und die drei Sprachknöpfe anschliessen.
// Muss laufen, bevor ein anderes Modul das DOM verändert (main.js ruft es deshalb zuerst auf).
export function starteSprache() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
        originaleDe.text.set(el, el.innerHTML);
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
        originaleDe.alt.set(el, el.alt);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
        originaleDe.aria.set(el, el.getAttribute("aria-label"));
    });
    originaleDe.titel = document.title;
    originaleDe.beschreibung = beschreibung.content;

    document.querySelectorAll(".lang-switch button").forEach(function (knopf) {
        knopf.addEventListener("click", function () {
            setzeSprache(knopf.dataset.lang);
        });
    });
}
