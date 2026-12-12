/* =========================================================
   Portfolio Jonas Bader – JavaScript
   1. Mehrsprachigkeit (Deutsch, Englisch, Französisch)
   2. Mobile Navigation (Menü auf-/zuklappen)
   3. Projektdetails auf-/zuklappen
   4. GreenRoute: Live-Vorschau erst auf Klick laden, Balkenbreite im Vergleich berechnen
   5. Daten von der GitHub-API (alle Seiten, Sprachen pro Repo, Zwischenspeicher)
   6. Kontaktformular prüfen und über Web3Forms senden
   7. Jahr und Ortszeit Bern im Footer, Bilder weich einblenden
   8. Kopfzeile, Lesefortschritt und aktiver Menüpunkt
   9. Inhalte beim Scrollen einblenden
  10. Werdegang als Zeitachse
  11. Projekt Transparenz: der Tresor
  12. Bilder vergrössern
  13. Diagramm «Woraus meine Projekte bestehen» (D3.js)
   ========================================================= */


/* ---------- 1. Mehrsprachigkeit ---------- */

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
    "chart.loading": "Daten werden von GitHub geladen …",
    "chart.meta": "{repos} Projekte · {sprachen} Sprachen · {groesse} Code · aktualisiert {zeit}",
    "chart.other": "Andere",
    "chart.error": "GitHub ist gerade nicht erreichbar. Das Diagramm erscheint beim nächsten Besuch.",
    "chart.libError": "Das Diagramm konnte nicht geladen werden. Die Zahlen stehen in der Tabelle."
};

// Für die Datumsanzeige: welches Sprachformat gehört zu welcher Sprache
const sprachformat = { de: "de-CH", en: "en-GB", fr: "fr-CH" };

let aktuelleSprache = "de";
let aktuelleTexte = texteDe;
const geladeneSprachen = {}; // einmal geladene JSON-Dateien merken, damit sie nicht erneut geladen werden

// Die deutschen Originaltexte aus dem HTML sichern, damit man zurück auf Deutsch wechseln kann
const originaleDe = {
    text: new Map(),
    alt: new Map(),
    aria: new Map()
};
document.querySelectorAll("[data-i18n]").forEach(function (el) {
    originaleDe.text.set(el, el.innerHTML);
});
document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
    originaleDe.alt.set(el, el.alt);
});
document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
    originaleDe.aria.set(el, el.getAttribute("aria-label"));
});

// Zahlen mit data-zahl im Format der Sprache schreiben (DE 20'867 und 6,4; EN 20,867 und 6.4).
// Mit Dezimalpunkt im Attribut: eine Nachkommastelle, sonst ganze Zahl.
// Dezimalzahlen auf Deutsch mit Komma wie im übrigen Text (de-CH schreibt 6.4), daher eigenes Format.
const dezimalformat = { de: "de-DE", en: "en-GB", fr: "fr-CH" };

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

// Einen Text in der aktuellen Sprache holen; fehlt er, gilt der deutsche
function t(schluessel) {
    return aktuelleTexte[schluessel] || texteDe[schluessel] || schluessel;
}

async function setzeSprache(sprache) {
    if (sprache === "de") {
        aktuelleTexte = texteDe;
        originaleDe.text.forEach(function (html, el) { el.innerHTML = html; });
        originaleDe.alt.forEach(function (alt, el) { el.alt = alt; });
        originaleDe.aria.forEach(function (aria, el) { el.setAttribute("aria-label", aria); });
    } else {
        try {
            if (!geladeneSprachen[sprache]) {
                const antwort = await fetch("lang/" + sprache + ".json");
                if (!antwort.ok) {
                    throw new Error("HTTP " + antwort.status);
                }
                geladeneSprachen[sprache] = await antwort.json();
            }
        } catch (fehler) {
            return; // Übersetzung nicht ladbar: Seite bleibt in der bisherigen Sprache
        }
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
    }

    aktuelleSprache = sprache;
    document.documentElement.lang = sprachformat[sprache];

    // Aktiven Knopf markieren
    document.querySelectorAll(".lang-switch button").forEach(function (knopf) {
        knopf.setAttribute("aria-pressed", knopf.dataset.lang === sprache);
    });

    // Wahl merken. try/catch, weil manche Browser localStorage blockieren.
    try {
        localStorage.setItem("sprache", sprache);
    } catch (fehler) {
        // nicht gespeichert, Seite funktioniert trotzdem
    }

    // Texte, die JavaScript selbst setzt, ebenfalls neu schreiben
    formatiereZahlen();
    aktualisiereToggleTexte();
    setzeMenu(nav.classList.contains("is-open"));
    zeigeRepos();
    aktualisiereTresor();
    aktualisiereZoomTexte();
    zeichneSprachDiagramm();
}

document.querySelectorAll(".lang-switch button").forEach(function (knopf) {
    knopf.addEventListener("click", function () {
        setzeSprache(knopf.dataset.lang);
    });
});

// Startsprache: gespeicherte Wahl, sonst die Sprache des Browsers, sonst Deutsch
function startSprache() {
    try {
        const gespeichert = localStorage.getItem("sprache");
        if (gespeichert) return gespeichert;
    } catch (fehler) {
        // ignorieren
    }
    const browser = navigator.language.slice(0, 2);
    return ["en", "fr"].includes(browser) ? browser : "de";
}


/* ---------- 2. Mobile Navigation ---------- */
const navButton = document.querySelector(".nav-toggle");
const nav = document.querySelector("#hauptnav");

function setzeMenu(offen) {
    nav.classList.toggle("is-open", offen);
    // aria-expanded sagt Screenreadern, ob das Menü offen ist; das CSS macht daraus das X
    navButton.setAttribute("aria-expanded", offen);
    document.querySelector("#nav-toggle-text").textContent = offen ? t("menu.close") : t("menu.open");
}

navButton.addEventListener("click", function () {
    const istOffen = navButton.getAttribute("aria-expanded") === "true";
    setzeMenu(!istOffen);
});

// Nach dem Klick auf einen Link das Menü wieder schliessen
nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
        setzeMenu(false);
    });
});

// Wie man es von Menüs kennt: Escape oder ein Tippen neben das Menü schliesst es
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setzeMenu(false);
        navButton.focus(); // Tastatur-Nutzer landen wieder beim Menüknopf
    }
});

document.addEventListener("click", function (event) {
    if (nav.classList.contains("is-open") && !event.target.closest(".site-header")) {
        setzeMenu(false);
    }
});


/* ---------- 3. Projektdetails auf-/zuklappen ---------- */
const detailKnoepfe = document.querySelectorAll(".details-toggle");

// Knopftext passend zum Zustand und zur Sprache setzen
function aktualisiereToggleTexte() {
    detailKnoepfe.forEach(function (knopf) {
        const offen = knopf.getAttribute("aria-expanded") === "true";
        knopf.textContent = offen ? t("toggle.less") : t("toggle.more");
    });
}

detailKnoepfe.forEach(function (knopf) {
    knopf.addEventListener("click", function () {
        // aria-controls enthält die id des Detailbereichs, der zu diesem Knopf gehört
        const details = document.getElementById(knopf.getAttribute("aria-controls"));
        const offen = knopf.getAttribute("aria-expanded") === "true";
        const vorher = knopf.getBoundingClientRect().top;

        details.hidden = offen;
        knopf.setAttribute("aria-expanded", !offen);
        aktualisiereToggleTexte();

        // Beim Zuklappen schrumpft die Seite über dem Knopf (bei GreenRoute um mehrere Bildschirme).
        // Damit man nicht irgendwo im nächsten Abschnitt landet, bleibt der Knopf an derselben Stelle.
        if (offen) {
            window.scrollBy({ top: knopf.getBoundingClientRect().top - vorher, behavior: "instant" });
        }
    });
});


/* ---------- 4. GreenRoute: Live-Vorschau und Balken im Vergleich ---------- */
// Die GreenRoute-App ist gross. Sie wird deshalb erst geladen, wenn jemand darauf klickt.
const liveButton = document.querySelector("#bors-live-button");

liveButton.addEventListener("click", function () {
    const iframe = document.createElement("iframe");
    iframe.src = "https://jonasbader7.github.io/GreenRoute/";
    iframe.title = t("bors.liveTitle");
    iframe.loading = "lazy";

    // Knopf durch die eingebettete App ersetzen
    liveButton.replaceWith(iframe);
});

// Balken im Vergleich «Vier Beispiele»: Die Breite steht nicht im HTML, sondern entsteht aus der
// Fahrzeit selbst (data-zahl) und der gemeinsamen Skala in Minuten (data-skala an der Liste).
// So gibt es jede Zahl nur an einer Stelle, und das HTML braucht kein style-Attribut.
// Das CSS liest den Wert als --w; ohne JavaScript gilt dort ein Ersatzwert.
document.querySelectorAll(".example-list[data-skala]").forEach(function (liste) {
    const skala = Number(liste.dataset.skala);
    liste.querySelectorAll(".bars > div").forEach(function (zeile) {
        const minuten = Number(zeile.querySelector("[data-zahl]").dataset.zahl);
        const anteil = Math.min(100, minuten / skala * 100);
        zeile.style.setProperty("--w", anteil.toFixed(1) + "%");
    });
});


/* ---------- 5. Daten von der GitHub-API ---------- */
// Eine Abfrage-Runde liefert die Daten für drei Stellen: die Liste in der Seitenleiste,
// den Tresor (Teil 11) und das Diagramm «Woraus meine Projekte bestehen» (Teil 13).
// 1. Alle Repositories laden, Seite für Seite (Pagination über den Link-Header)
// 2. Für jedes Repository mit Code die Sprachen abfragen, alle Anfragen parallel
// 3. Beides zu einer Liste kombinieren und eine Stunde im Browser zwischenspeichern
let githubDaten = null;   // { zeit, repos: [...], transparenz }, null = noch am Laden
let githubFehler = false; // true, wenn die API nicht erreichbar war und kein Zwischenspeicher da ist

const GITHUB_BENUTZER = "Jonasbader7";

// Ohne Anmeldung erlaubt die GitHub-API nur 60 Abfragen pro Stunde und IP-Adresse. Eine Runde
// braucht etwa sieben (1 Liste + 1 pro Repo mit Code). Damit alles auch in einem gemeinsamen Netz
// (z. B. bei einer Präsentation) erscheint, wird das Ergebnis eine Stunde zwischengespeichert.
// «-v4»: neuer Aufbau (mit Sprachen), deshalb ein neuer Name; der alte Speicher wird gelöscht.
const GITHUB_CACHE_KEY = "github-daten-v4";
const GITHUB_CACHE_MS = 60 * 60 * 1000;

// Repositories, die nicht erscheinen sollen: Hausaufgaben und das Profil-README
// (das Repo mit dem eigenen Benutzernamen zeigt GitHub oben auf der Profilseite an)
const REPOS_AUSGEBLENDET = ["EMPR_HW1", "Jonasbader7"];

function leseGithubCache() {
    try {
        localStorage.removeItem("github-repos-v3"); // Speicher der früheren Version aufräumen
        const roh = localStorage.getItem(GITHUB_CACHE_KEY);
        return roh ? JSON.parse(roh) : null;
    } catch (fehler) {
        return null; // localStorage blockiert oder Inhalt beschädigt
    }
}

function schreibeGithubCache(daten) {
    try {
        localStorage.setItem(GITHUB_CACHE_KEY, JSON.stringify(daten));
    } catch (fehler) {
        // nicht gespeichert, die Daten werden beim nächsten Besuch neu geladen
    }
}

// Adresse der nächsten Seite aus dem Link-Header lesen, z. B.
// <https://api.github.com/user/123/repos?per_page=100&page=2>; rel="next", <…>; rel="last"
function naechsteSeite(linkHeader) {
    if (!linkHeader) return null;
    const treffer = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
    return treffer ? treffer[1] : null;
}

// Eine Liste der GitHub-API vollständig laden. GitHub liefert höchstens 100 Einträge pro Seite
// und nennt die nächste Seite im Link-Header. Höchstens 10 Seiten, damit nie eine Endlosschleife entsteht.
async function holeAlleSeiten(url) {
    const eintraege = [];
    let adresse = url;
    for (let seite = 0; adresse && seite < 10; seite++) {
        const antwort = await fetch(adresse, { headers: { "Accept": "application/vnd.github+json" } });
        if (!antwort.ok) {
            throw new Error("HTTP " + antwort.status);
        }
        eintraege.push.apply(eintraege, await antwort.json());
        adresse = naechsteSeite(antwort.headers.get("Link"));
    }
    return eintraege;
}

async function holeSprachen(repo) {
    // Repos ohne erkannte Sprache enthalten nur Text (README): keine Anfrage nötig
    if (!repo.language) return {};
    const antwort = await fetch(repo.languages_url, { headers: { "Accept": "application/vnd.github+json" } });
    if (!antwort.ok) {
        throw new Error("HTTP " + antwort.status);
    }
    return antwort.json(); // { "Python": 708162, "HTML": 278945, … } in Bytes
}

async function holeGithubDaten() {
    const alle = await holeAlleSeiten(
        "https://api.github.com/users/" + GITHUB_BENUTZER + "/repos?per_page=100&sort=pushed"
    );
    const eigene = alle.filter(function (repo) {
        return !repo.fork && !REPOS_AUSGEBLENDET.includes(repo.name);
    });
    // Datenkombination: Liste und Sprachen zusammenführen. Promise.all schickt alle Anfragen
    // gleichzeitig ab; schlägt eine fehl, gilt die ganze Runde als fehlgeschlagen.
    const sprachen = await Promise.all(eigene.map(holeSprachen));

    const transparenz = alle.find(function (repo) { return repo.name === "Projekt-Transparenz"; });
    // Gespeichert wird nur, was die Seite braucht
    return {
        zeit: Date.now(),
        transparenz: transparenz ? transparenz.pushed_at : null,
        repos: eigene.map(function (repo, i) {
            return { name: repo.name, html_url: repo.html_url, pushed_at: repo.pushed_at, sprachen: sprachen[i] };
        })
    };
}

async function ladeGithub() {
    const cache = leseGithubCache();

    // 1. Frischer Zwischenspeicher: gar keine Anfrage an GitHub
    if (cache && Date.now() - cache.zeit < GITHUB_CACHE_MS) {
        githubDaten = cache;
    } else {
        // 2. Sonst bei GitHub nachfragen
        try {
            githubDaten = await holeGithubDaten();
            schreibeGithubCache(githubDaten);
        } catch (fehler) {
            // 3. GitHub nicht erreichbar (offline, API-Limit): lieber ältere Daten als keine
            if (cache) {
                githubDaten = cache;
            } else {
                githubFehler = true;
            }
        }
    }
    zeigeRepos();
    aktualisiereTresor();
    zeichneSprachDiagramm();
}

// Letzter Push im Repo Projekt-Transparenz (für den Tresor, Teil 11)
function transparenzStand() {
    return githubDaten ? githubDaten.transparenz : null;
}

// Seitenleiste: die drei zuletzt bearbeiteten Repositories in der aktuellen Sprache
// (wird auch beim Sprachwechsel aufgerufen)
function zeigeRepos() {
    const liste = document.querySelector("#repo-liste");
    if (githubDaten === null && !githubFehler) {
        return; // lädt noch, Platzhalter bleibt stehen
    }
    liste.innerHTML = "";

    const repos = githubFehler ? [] : githubDaten.repos
        .slice()
        .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); })
        .slice(0, 3);

    if (repos.length === 0) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = githubFehler ? t("repo.error") : t("repo.empty");
        liste.append(li);
        return;
    }

    repos.forEach(function (repo) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = repo.html_url;
        // textContent statt innerHTML: Text von aussen wird nie als HTML ausgeführt
        link.textContent = repo.name;

        const datum = document.createElement("span");
        datum.textContent = " · " + new Date(repo.pushed_at).toLocaleDateString(sprachformat[aktuelleSprache]);

        li.append(link, datum);
        liste.append(li);
    });
}


/* ---------- 6. Kontaktformular ---------- */
// Web3Forms leitet das Formular per E-Mail weiter. Der Zugangsschlüssel steht als verstecktes Feld
// im HTML, damit das Formular auch ohne JavaScript funktioniert. Er darf öffentlich sein:
// er erlaubt nur, Nachrichten an die hinterlegte Adresse zu schicken.
const formular = document.querySelector("#kontaktformular");
const WEB3FORMS_KEY = formular.elements.access_key.value;
const statusText = document.querySelector("#formular-status");
const sendenKnopf = formular.querySelector("button[type=submit]");
const felder = formular.querySelectorAll("input:not(.honeypot):not([type=hidden]), textarea");

// Kurz genug für «Bitte um Rückruf», lang genug gegen versehentliches Absenden
const MIN_NACHRICHT = 10;

// Prüfregeln: pro Feld eine Funktion, die eine Fehlermeldung oder "" zurückgibt
const regeln = {
    name: function (wert) {
        return wert.length < 2 ? t("err.name") : "";
    },
    email: function (wert) {
        // einfaches Muster: etwas@etwas.etwas
        const muster = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        return muster.test(wert) ? "" : t("err.email");
    },
    nachricht: function (wert) {
        return wert.length < MIN_NACHRICHT ? t("err.message").replace("{n}", wert.length) : "";
    }
};

// Ein Feld prüfen und die Meldung darunter anzeigen
function pruefeFeld(feld) {
    const meldung = regeln[feld.name](feld.value.trim());
    document.querySelector("#" + feld.id + "-fehler").textContent = meldung;
    feld.classList.toggle("is-invalid", meldung !== "");
    feld.setAttribute("aria-invalid", meldung !== "");
    return meldung === "";
}

felder.forEach(function (feld) {
    // Prüfen, sobald man das Feld verlässt
    feld.addEventListener("blur", function () {
        pruefeFeld(feld);
    });
    // Ein angezeigter Fehler verschwindet, sobald die Eingabe stimmt
    feld.addEventListener("input", function () {
        if (feld.classList.contains("is-invalid")) {
            pruefeFeld(feld);
        }
    });
});

function zeigeStatus(text, istFehler) {
    statusText.textContent = text;
    statusText.classList.toggle("is-error", istFehler);
    statusText.hidden = false;
}

formular.addEventListener("submit", async function (event) {
    event.preventDefault(); // Seite nicht neu laden

    // 1. Alle Felder prüfen, beim ersten Fehler dorthin springen
    let erstesFehlerfeld = null;
    felder.forEach(function (feld) {
        if (!pruefeFeld(feld) && erstesFehlerfeld === null) {
            erstesFehlerfeld = feld;
        }
    });
    if (erstesFehlerfeld !== null) {
        statusText.hidden = true;
        erstesFehlerfeld.focus();
        return;
    }

    // 2. An Web3Forms senden
    sendenKnopf.disabled = true;
    zeigeStatus(t("form.sending"), false);

    try {
        const antwort = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
                access_key: WEB3FORMS_KEY,
                subject: "Neue Nachricht über das Portfolio",
                from_name: "Portfolio Jonas Bader",
                // formular.elements.name statt formular.name: formular.name wäre das name-Attribut des Formulars
                name: formular.elements.name.value.trim(),
                email: formular.elements.email.value.trim(),
                message: formular.elements.nachricht.value.trim(),
                botcheck: formular.elements.botcheck.checked
            })
        });
        const resultat = await antwort.json();
        if (!resultat.success) {
            throw new Error(resultat.message);
        }

        zeigeStatus(t("form.success"), false);
        formular.reset();
    } catch (fehler) {
        zeigeStatus(t("form.fail"), true);
    } finally {
        sendenKnopf.disabled = false; // Knopf in jedem Fall wieder freigeben
    }
});


/* ---------- 7. Jahr und Ortszeit Bern im Footer ---------- */
document.querySelector("#year").textContent = new Date().getFullYear();

const bernZeit = document.querySelector("#bern-zeit");
const bernFormat = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich",
    hour: "2-digit",
    minute: "2-digit"
});

function zeigeBernZeit() {
    const jetzt = new Date();
    bernZeit.textContent = bernFormat.format(jetzt);
    bernZeit.dateTime = jetzt.toISOString();
    // Genau zum nächsten Minutenwechsel wieder aktualisieren
    setTimeout(zeigeBernZeit, 60000 - (jetzt.getTime() % 60000) + 50);
}
zeigeBernZeit();

// Bilder, die erst beim Scrollen laden, weich einblenden statt plötzlich erscheinen zu lassen
document.querySelectorAll('img[loading="lazy"]').forEach(function (bild) {
    if (bild.complete) return;
    bild.classList.add("is-loading");
    function fertig() { bild.classList.remove("is-loading"); }
    bild.addEventListener("load", fertig, { once: true });
    bild.addEventListener("error", fertig, { once: true });
});


/* ---------- 8. Kopfzeile, Lesefortschritt und aktiver Menüpunkt ---------- */
const kopfzeile = document.querySelector(".site-header");
const fortschritt = document.querySelector(".scroll-progress");
const nachOben = document.querySelector(".to-top");
let scrollGeplant = false;

// Beim Scrollen höchstens einmal pro Bild rechnen (requestAnimationFrame)
function aktualisiereScroll() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const anteil = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    fortschritt.style.setProperty("--progress", anteil.toFixed(4));
    kopfzeile.classList.toggle("is-scrolled", window.scrollY > 8);
    // «Nach oben» erst zeigen, wenn man gut eineinhalb Bildschirme weit gescrollt hat
    nachOben.classList.toggle("is-shown", window.scrollY > window.innerHeight * 1.5);
    scrollGeplant = false;
}

window.addEventListener("scroll", function () {
    if (!scrollGeplant) {
        scrollGeplant = true;
        requestAnimationFrame(aktualisiereScroll);
    }
}, { passive: true });
aktualisiereScroll();

// Menüpunkt des Abschnitts markieren, der gerade in der Bildmitte liegt
const menuLinks = document.querySelectorAll(".nav-list a");
const abschnittBeobachter = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (eintrag) {
        if (!eintrag.isIntersecting) return;
        menuLinks.forEach(function (link) {
            if (link.getAttribute("href") === "#" + eintrag.target.id) {
                link.setAttribute("aria-current", "true");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    });
}, { rootMargin: "-45% 0px -50% 0px" }); // nur ein schmaler Streifen in der Bildmitte zählt

document.querySelectorAll("#profile, #projects, #skills, #contact").forEach(function (abschnitt) {
    abschnittBeobachter.observe(abschnitt);
});

// Ganz oben (im Hero) ist kein Abschnitt aktiv
window.addEventListener("scroll", function () {
    if (window.scrollY < 200) {
        menuLinks.forEach(function (link) { link.removeAttribute("aria-current"); });
    }
}, { passive: true });


/* ---------- 9. Inhalte beim Scrollen einblenden ---------- */
// Nur wenn keine reduzierte Bewegung eingestellt ist und der Browser es kann
const wenigBewegung = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!wenigBewegung && "IntersectionObserver" in window) {
    const einblendBeobachter = new IntersectionObserver(function (eintraege, beobachter) {
        eintraege.forEach(function (eintrag) {
            if (!eintrag.isIntersecting) return;
            const el = eintrag.target;
            el.classList.add("is-visible");
            beobachter.unobserve(el);
            // Nach dem Einblenden die Klassen entfernen, damit Hover-Effekte wieder ihr eigenes Tempo haben
            el.addEventListener("transitionend", function () {
                el.classList.remove("reveal", "is-visible");
            }, { once: true });
        });
    }, { rootMargin: "0px 0px -8% 0px" });

    const kandidaten = document.querySelectorAll(
        "main > section > h2, #profile p, .about-subtitle, .project-card, .section-label, .work-item, .vault, .timeline, .section-intro, .skill-card, .code-chart, .sidebar, .contact-form"
    );
    kandidaten.forEach(function (el) {
        // Was schon sichtbar ist, bleibt sichtbar (kein Aufblitzen beim Laden)
        if (el.getBoundingClientRect().top > window.innerHeight) {
            el.classList.add("reveal");
            einblendBeobachter.observe(el);
        }
    });

    // Karten in derselben Reihe leicht versetzt einblenden
    document.querySelectorAll(".project-card.reveal").forEach(function (karte, i) {
        karte.style.transitionDelay = (i % 2) * 80 + "ms";
        karte.addEventListener("transitionend", function () {
            karte.style.transitionDelay = "";
        }, { once: true });
    });
}


/* ---------- 10. Werdegang als Zeitachse ---------- */
// Jede Zeile trägt Beginn und Ende als Dezimaljahr (data-von / data-bis, 2016.583 = August 2016).
// Hier entstehen daraus die Achse (ganze Jahre, Striche alle zwei Jahre), die Linie «heute»
// und bei laufenden Stationen der Anteil bis heute. Position und Breite rechnet das CSS.
const zeitachse = document.querySelector("#werdegang");

function alsDezimaljahr(datum) {
    const jahresbeginn = new Date(datum.getFullYear(), 0, 1);
    const naechstesJahr = new Date(datum.getFullYear() + 1, 0, 1);
    return datum.getFullYear() + (datum - jahresbeginn) / (naechstesJahr - jahresbeginn);
}

if (zeitachse) {
    const zeilen = zeitachse.querySelectorAll(".tl-row");
    const heute = alsDezimaljahr(new Date());

    // Achse: vom ersten geraden Jahr vor dem frühesten Beginn bis zum Jahr nach dem spätesten Ende
    let fruehester = Infinity;
    let spaetester = -Infinity;
    zeilen.forEach(function (zeile) {
        fruehester = Math.min(fruehester, parseFloat(zeile.dataset.von));
        spaetester = Math.max(spaetester, parseFloat(zeile.dataset.bis));
    });
    const achseVon = Math.floor(fruehester / 2) * 2;
    const achseBis = Math.ceil(spaetester);

    zeitachse.style.setProperty("--tl-start", achseVon);
    zeitachse.style.setProperty("--tl-span", achseBis - achseVon);
    zeitachse.style.setProperty("--heute", heute.toFixed(3));

    zeilen.forEach(function (zeile, i) {
        const von = parseFloat(zeile.dataset.von);
        const bis = parseFloat(zeile.dataset.bis);
        zeile.style.setProperty("--von", von);
        zeile.style.setProperty("--bis", bis);
        zeile.style.setProperty("--i", i); // für das versetzte Wachsen der Balken

        // Läuft noch: bis heute voll, danach schraffiert
        if (bis > heute) {
            const anteil = Math.min(100, Math.max(0, (heute - von) / (bis - von) * 100));
            zeile.classList.add("is-laufend");
            zeile.style.setProperty("--ist", anteil.toFixed(1) + "%");
        }
    });

    // Jahreszahlen alle zwei Jahre
    const striche = zeitachse.querySelector(".tl-ticks");
    for (let jahr = achseVon; jahr < achseBis; jahr += 2) {
        const marke = document.createElement("span");
        marke.textContent = jahr;
        marke.style.setProperty("--jahr", jahr);
        striche.append(marke);
    }

    zeitachse.classList.add("is-ready");

    // Balken wachsen lassen, sobald die Zeitachse zu sehen ist
    if (wenigBewegung || !("IntersectionObserver" in window)) {
        zeitachse.classList.add("is-drawn");
    } else {
        const zeichner = new IntersectionObserver(function (eintraege, beobachter) {
            if (eintraege[0].isIntersecting) {
                zeitachse.classList.add("is-drawn");
                beobachter.disconnect();
            }
        }, { threshold: 0.3 });
        zeichner.observe(zeitachse);
    }
}


/* ---------- 11. Projekt Transparenz: der Tresor ---------- */
// Ein Projekt über Transparenz, das noch nicht fertig ist: Der Text erscheint als Zeichensalat
// und wird per Knopf «entschlüsselt». Das ist Inszenierung, keine echte Verschlüsselung: Der
// Klartext steht im HTML (übersetzbar per data-i18n), Screenreader lesen ihn immer vor, und
// ohne JavaScript ist alles offen. Die Zeichen liegen in einer zweiten Zeile mit derselben
// Monospace-Schrift darüber, deshalb springt beim Umschalten nichts.
const tresor = document.querySelector("#vault");
const CHIFFRE_ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=/<>";
const tresorChiffre = document.createElement("p");
let tresorOffen = false;
let tresorZiel = [];      // Zeichen des Klartexts
let tresorJetzt = [];     // aktuell angezeigte Zeichen
let tresorZeit = [];      // ab welchem Anteil (0–1) ein Zeichen entschlüsselt ist
let tresorSpans = [];     // [{ span, von, bis }], geschwärzte Stellen bekommen eigene spans
let tresorAnimation = 0;
let tresorAnimiert = false;
let tresorSichtbar = false;

function zufallsZeichen() {
    return CHIFFRE_ZEICHEN[Math.floor(Math.random() * CHIFFRE_ZEICHEN.length)];
}

// Klartext in Abschnitte zerlegen (normaler Text und geschwärzte Stellen) und die Chiffre-Zeile aufbauen
function baueChiffre() {
    const klartext = tresor.querySelector(".vault-text:not(.vault-cipher)");
    const teile = [];
    klartext.childNodes.forEach(function (knoten) {
        const geschwaerzt = knoten.nodeType === 1 && knoten.classList.contains("redacted");
        teile.push({ text: knoten.textContent.replace(/\s+/g, " "), geschwaerzt: geschwaerzt });
    });
    if (teile.length) {
        teile[0].text = teile[0].text.trimStart();
        teile[teile.length - 1].text = teile[teile.length - 1].text.trimEnd();
    }

    tresorChiffre.replaceChildren();
    tresorZiel = [];
    tresorSpans = [];
    teile.forEach(function (teil) {
        const span = document.createElement("span");
        if (teil.geschwaerzt) span.className = "redacted";
        tresorChiffre.append(span);
        tresorSpans.push({ span: span, von: tresorZiel.length, bis: tresorZiel.length + teil.text.length });
        tresorZiel.push.apply(tresorZiel, Array.from(teil.text));
    });

    // Von links nach rechts entschlüsseln, mit etwas Zufall, damit es nicht wie eine Schreibmaschine wirkt
    const n = tresorZiel.length;
    tresorZeit = tresorZiel.map(function (zeichen, i) {
        return 0.05 + 0.72 * (i / n) + 0.22 * Math.random();
    });
    tresorJetzt = tresorZiel.map(function (zeichen) {
        return zeichen === " " ? " " : zufallsZeichen();
    });
}

// anteil: 0 = alles verschlüsselt, 1 = alles Klartext. neuWuerfeln: wie viele Zeichen sich ändern
function zeichneChiffre(anteil, neuWuerfeln) {
    tresorZiel.forEach(function (zeichen, i) {
        if (zeichen === " " || anteil >= tresorZeit[i]) {
            tresorJetzt[i] = zeichen;
        } else if (tresorJetzt[i] === zeichen || Math.random() < neuWuerfeln) {
            tresorJetzt[i] = zufallsZeichen();
        }
    });
    tresorSpans.forEach(function (teil) {
        teil.span.textContent = tresorJetzt.slice(teil.von, teil.bis).join("");
    });
}

function beschrifteTresor() {
    tresor.querySelector(".vault-toggle-text").textContent = tresorOffen ? t("vault.lock") : t("vault.unlock");
    tresor.querySelector(".vault-stamp").textContent = tresorOffen ? t("vault.stampOpen") : t("vault.stampLocked");
}

function setzeTresor(offen, animiert) {
    const klartext = tresor.querySelector(".vault-text:not(.vault-cipher)");
    const knopf = tresor.querySelector(".vault-toggle");
    tresorOffen = offen;
    tresor.classList.toggle("is-open", offen);
    knopf.setAttribute("aria-expanded", offen);
    document.getElementById(knopf.getAttribute("aria-controls")).hidden = !offen;
    beschrifteTresor();

    // Während der Animation die Chiffre zeigen, danach je nach Zustand Klartext oder Chiffre
    cancelAnimationFrame(tresorAnimation);
    klartext.classList.add("visually-hidden");
    tresorChiffre.hidden = false;
    const dauer = animiert && !wenigBewegung ? (offen ? 1300 : 450) : 0;
    const start = performance.now();
    tresorAnimiert = true;

    function schritt(jetzt) {
        const p = dauer ? Math.min(1, (jetzt - start) / dauer) : 1;
        zeichneChiffre(offen ? p : 1 - p, 0.6);
        if (p < 1) {
            tresorAnimation = requestAnimationFrame(schritt);
            return;
        }
        tresorAnimiert = false;
        if (offen) {
            klartext.classList.remove("visually-hidden");
            tresorChiffre.hidden = true;
        }
    }
    schritt(start);
}

// Zeitangabe wie «vor 3 Stunden» in der aktuellen Sprache
function relativeZeit(iso) {
    const sekunden = (new Date(iso) - Date.now()) / 1000;
    const stufen = [["hour", 3600], ["day", 86400], ["week", 604800], ["month", 2629800], ["year", 31557600]];
    let einheit = "minute";
    let wert = sekunden / 60;
    stufen.forEach(function (stufe) {
        if (Math.abs(sekunden) >= stufe[1]) {
            einheit = stufe[0];
            wert = sekunden / stufe[1];
        }
    });
    return new Intl.RelativeTimeFormat(sprachformat[aktuelleSprache], { numeric: "auto" })
        .format(Math.round(wert), einheit);
}

// Bei Sprachwechsel und sobald GitHub geantwortet hat: Texte, Chiffre und «Zuletzt daran gearbeitet»
function aktualisiereTresor() {
    if (!tresor) return;
    beschrifteTresor();
    if (!tresorAnimiert) {
        baueChiffre();
        zeichneChiffre(tresorOffen ? 1 : 0, 1);
    }

    const puls = tresor.querySelector(".vault-heartbeat");
    const stand = transparenzStand();
    if (stand) {
        puls.textContent = t("vault.heartbeat").replace("{zeit}", relativeZeit(stand));
        puls.hidden = false;
        // Pulsierender Punkt nur, wenn in den letzten zwei Wochen wirklich daran gearbeitet wurde
        tresor.classList.toggle("is-active", Date.now() - new Date(stand) < 14 * 86400000);
    }
}

if (tresor) {
    tresorChiffre.className = "vault-text vault-cipher";
    tresorChiffre.setAttribute("aria-hidden", "true");
    tresor.querySelector(".vault-text").after(tresorChiffre);

    const knopf = tresor.querySelector(".vault-toggle");
    knopf.hidden = false;
    knopf.addEventListener("click", function () {
        setzeTresor(!tresorOffen, true);
    });

    baueChiffre();
    setzeTresor(false, false);
    tresor.classList.add("is-ready");

    // Solange verschlossen und sichtbar, flimmern einzelne Zeichen leicht
    if (!wenigBewegung && "IntersectionObserver" in window) {
        new IntersectionObserver(function (eintraege) {
            tresorSichtbar = eintraege[0].isIntersecting;
        }).observe(tresor);
        setInterval(function () {
            if (tresorSichtbar && !tresorOffen && !tresorAnimiert && !document.hidden) {
                zeichneChiffre(0, 0.07);
            }
        }, 120);
    }
}


/* ---------- 12. Bilder vergrössern ---------- */
// Screenshots von Karten sind auf dem Handy klein. Ein Tippen öffnet sie gross in einem <dialog>:
// showModal() hält den Fokus im Dialog, Escape schliesst ihn, danach springt der Fokus zurück.
// Ein Tippen irgendwo (Bild, Hintergrund, ×) schliesst ihn wieder.
const lightbox = document.createElement("dialog");
lightbox.className = "lightbox";
lightbox.innerHTML =
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button type="button" class="lightbox-close"><span aria-hidden="true">×</span></button>';
const lightboxBild = lightbox.querySelector("img");
const lightboxText = lightbox.querySelector("figcaption");
const lightboxZu = lightbox.querySelector(".lightbox-close");

function aktualisiereZoomTexte() {
    document.querySelectorAll(".zoom-hint").forEach(function (el) {
        el.textContent = t("zoom.open");
    });
    lightboxZu.setAttribute("aria-label", t("zoom.close"));
}

if (typeof lightbox.showModal === "function") {
    document.body.append(lightbox);
    lightbox.addEventListener("click", function () {
        lightbox.close();
    });

    document.querySelectorAll(".project-image img, .project-details figure img").forEach(function (bild) {
        // Bild in einen Knopf legen, damit es auch per Tastatur erreichbar ist
        const knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "zoom";
        knopf.setAttribute("aria-haspopup", "dialog");
        const hinweis = document.createElement("span");
        hinweis.className = "zoom-hint visually-hidden";
        bild.replaceWith(knopf);
        knopf.append(bild, hinweis);

        knopf.addEventListener("click", function () {
            const legende = bild.closest("figure").querySelector("figcaption");
            lightboxBild.src = bild.currentSrc || bild.src;
            lightboxBild.alt = bild.alt;
            lightboxText.textContent = legende ? legende.textContent.replace(/\s+/g, " ").trim() : "";
            lightboxText.hidden = !legende;
            lightbox.showModal();
        });
    });
}


/* ---------- 13. Diagramm «Woraus meine Projekte bestehen» (D3.js) ---------- */
// Pro Repository ein Balken für 100 % des Codes, aufgeteilt nach Sprache (Bytes laut GitHub, Teil 5).
// D3.js rechnet die Anteile (d3.stack), die Positionen (Skalen) und bindet die Daten an die
// SVG-Elemente (Data-Join): Ändern sich Daten, Sprache oder Breite, passt D3 dieselben Elemente an.
// D3 ist gross (280 KB) und wird deshalb erst geladen, wenn das Diagramm fast im Bild ist.
// Die Tabelle darunter kommt ohne D3 aus: Sie bleibt, falls die Bibliothek nicht lädt.
const diagramm = document.querySelector("#code-chart");

const D3_URL = "https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js";
// Subresource Integrity: Der Browser führt die Datei nur aus, wenn ihr Hash stimmt. Ein
// manipuliertes CDN könnte so keinen fremden Code einschleusen (OWASP A08, Integrität).
const D3_SRI = "sha256-kSERCY6plQOm9JZzYdK73J2/WM+cZ4yOJ+WwLRoH8ME=";

// Feste Reihenfolge und feste Farbe pro Sprache: Die Farbe gehört zur Sprache, nie zum Rang.
// Die Reihenfolge ist so gewählt, dass nebeneinanderliegende Farben auch bei Rot-Grün-Schwäche
// klar verschieden bleiben (mit einem Farbprüfer gemessen, hell und dunkel). Die Farben selbst
// stehen als --lang-… im CSS. Alle übrigen Sprachen (z. B. PowerShell, Jinja) zählen als «Andere».
const SPRACHEN = ["Python", "HTML", "JavaScript", "TypeScript", "Vue", "CSS", "R"];
const ANDERE = "Andere";
const HELLE_FARBEN = ["CSS"]; // auf Gelb ist dunkle Schrift besser lesbar als weisse

let d3Status = "wartet";      // "wartet" | "laedt" | "bereit" | "fehler"
let diagrammAnimiert = false; // nur das erste Zeichnen wird animiert
let angeheftet = null;        // per Klick auf die Legende hervorgehobene Sprache
let letzteBreite = 0;

function ladeD3() {
    return new Promise(function (aufgeloest, abgelehnt) {
        const skript = document.createElement("script");
        skript.src = D3_URL;
        skript.integrity = D3_SRI;
        skript.crossOrigin = "anonymous";
        skript.onload = function () { aufgeloest(window.d3); };
        skript.onerror = function () { abgelehnt(new Error("D3 nicht ladbar")); };
        document.head.append(skript);
    });
}

function starteD3() {
    if (d3Status !== "wartet") return;
    d3Status = "laedt";
    ladeD3()
        .then(function () { d3Status = "bereit"; })
        .catch(function () { d3Status = "fehler"; })
        .finally(zeichneSprachDiagramm);
}

function sprachName(schluessel) {
    return schluessel === ANDERE ? t("chart.other") : schluessel;
}

function sprachFarbe(schluessel) {
    return "var(--lang-" + schluessel.toLowerCase() + ")";
}

function formatiereAnteil(anteil) {
    const format = new Intl.NumberFormat(dezimalformat[aktuelleSprache], { style: "percent", maximumFractionDigits: 0 });
    return anteil < 0.01 ? "< " + format.format(0.01) : format.format(anteil);
}

function formatiereGroesse(bytes) {
    const mb = bytes >= 1e6;
    return new Intl.NumberFormat(dezimalformat[aktuelleSprache], {
        style: "unit",
        unit: mb ? "megabyte" : "kilobyte",
        unitDisplay: "short",
        maximumFractionDigits: mb ? 1 : 0
    }).format(mb ? bytes / 1e6 : bytes / 1e3);
}

// Aus den GitHub-Daten (Teil 5) eine Zeile pro Repository machen: Bytes pro Sprache,
// kleine Sprachen unter «Andere» zusammengefasst, nur Repos mit Code, grösstes zuerst
function bereiteDiagrammDaten() {
    return githubDaten.repos
        .map(function (repo) {
            const zeile = { name: repo.name, url: repo.html_url, total: 0, andere: [], details: [] };
            SPRACHEN.concat(ANDERE).forEach(function (sprache) { zeile[sprache] = 0; });
            Object.entries(repo.sprachen || {}).forEach(function (eintrag) {
                const sprache = eintrag[0];
                const bytes = eintrag[1];
                const gruppe = SPRACHEN.includes(sprache) ? sprache : ANDERE;
                zeile[gruppe] += bytes;
                zeile.total += bytes;
                if (gruppe === ANDERE) zeile.andere.push(sprache);
                zeile.details.push({ sprache: sprache, bytes: bytes });
            });
            zeile.details.sort(function (a, b) { return b.bytes - a.bytes; });
            return zeile;
        })
        .filter(function (zeile) { return zeile.total > 0; })
        .sort(function (a, b) { return b.total - a.total; });
}

// Tabellenansicht: alle Sprachen einzeln, auch die unter «Andere». Reines DOM, ohne D3.
function zeichneTabelle(zeilen) {
    const tabelle = diagramm.querySelector(".chart-table table");
    tabelle.querySelectorAll("tbody").forEach(function (alt) { alt.remove(); });
    zeilen.forEach(function (zeile) {
        const gruppe = document.createElement("tbody"); // eine Gruppe pro Repository
        zeile.details.forEach(function (teil, i) {
            const tr = document.createElement("tr");
            if (i === 0) {
                const kopf = document.createElement("th");
                kopf.scope = "rowgroup";
                kopf.rowSpan = zeile.details.length;
                kopf.textContent = zeile.name; // textContent: Namen von aussen nie als HTML
                tr.append(kopf);
            }
            [teil.sprache, formatiereGroesse(teil.bytes), formatiereAnteil(teil.bytes / zeile.total)]
                .forEach(function (wert, j) {
                    const zelle = document.createElement("td");
                    zelle.textContent = wert;
                    if (j > 0) zelle.className = "num";
                    tr.append(zelle);
                });
            gruppe.append(tr);
        });
        tabelle.append(gruppe);
    });
}

// Eine Sprache in allen Balken hervorheben (null = alle normal)
function hebeHervor(sprache) {
    const auswahl = d3.select(diagramm);
    auswahl.selectAll(".chart-seg, .chart-label").classed("is-dim", function (teil) {
        return sprache !== null && teil.sprache !== sprache;
    });
    auswahl.selectAll(".chart-legend button").attr("aria-pressed", function (s) { return s === angeheftet; });
}

function zeichneLegende(schluessel) {
    d3.select(diagramm).select(".chart-legend")
        .selectAll("li")
        .data(schluessel, function (s) { return s; })
        .join(function (neu) {
            const li = neu.append("li");
            const knopf = li.append("button").attr("type", "button");
            knopf.append("span").attr("class", "chart-swatch").attr("aria-hidden", "true");
            knopf.append("span").attr("class", "chart-legend-name");
            knopf
                .on("pointerenter focus", function (event, s) { hebeHervor(s); })
                .on("pointerleave blur", function () { hebeHervor(angeheftet); })
                .on("click", function (event, s) {
                    angeheftet = angeheftet === s ? null : s; // zweiter Klick löst wieder
                    hebeHervor(angeheftet);
                });
            return li;
        })
        .order()
        .call(function (li) {
            li.select(".chart-swatch").style("background", sprachFarbe);
            li.select(".chart-legend-name").text(sprachName);
            li.select("button").attr("aria-pressed", function (s) { return s === angeheftet; });
        });
}

// Tooltip: ein HTML-Kästchen über dem Diagramm mit allen Teilen eines Balkens
function holeTooltip() {
    let kaestchen = diagramm.querySelector(".chart-tooltip");
    if (!kaestchen) {
        kaestchen = document.createElement("div");
        kaestchen.className = "chart-tooltip";
        kaestchen.hidden = true;
        kaestchen.setAttribute("aria-hidden", "true"); // Screenreader bekommen dasselbe über aria-label
        diagramm.querySelector(".chart-plot").append(kaestchen);
    }
    return kaestchen;
}

function zeigeTooltip(zeile, aktiv, px, py) {
    const kaestchen = holeTooltip();
    const titel = document.createElement("p");
    const name = document.createElement("strong");
    name.textContent = zeile.name;
    titel.append(name, " · " + formatiereGroesse(zeile.total));

    const liste = document.createElement("ul");
    zeile.teile.forEach(function (teil) {
        const li = document.createElement("li");
        li.classList.toggle("is-active", teil.sprache === aktiv);
        const farbe = document.createElement("span");
        farbe.className = "chart-swatch";
        farbe.style.background = sprachFarbe(teil.sprache);
        const sprache = document.createElement("span");
        sprache.textContent = teil.sprache === ANDERE
            ? sprachName(ANDERE) + " (" + zeile.andere.join(", ") + ")"
            : teil.sprache;
        const groesse = document.createElement("span");
        groesse.className = "num";
        groesse.textContent = formatiereGroesse(teil.bytes);
        const anteil = document.createElement("span");
        anteil.className = "num";
        anteil.textContent = formatiereAnteil(teil.bis - teil.von);
        li.append(farbe, sprache, groesse, anteil);
        liste.append(li);
    });
    kaestchen.replaceChildren(titel, liste);
    kaestchen.hidden = false;

    // Über dem Zeiger anzeigen, seitlich nie über den Rand des Diagramms hinaus
    const flaeche = kaestchen.parentElement;
    const links = Math.max(0, Math.min(px - kaestchen.offsetWidth / 2, flaeche.clientWidth - kaestchen.offsetWidth));
    let oben = py - kaestchen.offsetHeight - 14;
    if (oben + flaeche.getBoundingClientRect().top < 70) {
        oben = py + 22; // zu nah an der Kopfzeile: darunter anzeigen
    }
    kaestchen.style.left = links + "px";
    kaestchen.style.top = oben + "px";
}

function versteckeTooltip() {
    const kaestchen = diagramm && diagramm.querySelector(".chart-tooltip");
    if (kaestchen) kaestchen.hidden = true;
}

// Zu lange Repo-Namen mit «…» kürzen, damit sie nicht in den Balken ragen
function kuerzeText(textElement, maxBreite) {
    let text = textElement.textContent;
    while (text.length > 4 && textElement.getComputedTextLength() > maxBreite) {
        text = text.slice(0, -1);
        textElement.textContent = text + "…";
    }
}

function zeichneBalken(zeilen, schluessel) {
    const flaeche = diagramm.querySelector(".chart-plot");
    const breite = flaeche.clientWidth;
    if (!breite) return;
    letzteBreite = breite;

    // Ab 560 px: Name links, Balken in der Mitte, Grösse rechts. Schmaler: Name und Grösse über dem Balken.
    const schmal = breite < 560;
    const BALKEN = 28;
    const kopf = schmal ? 24 : 0;
    const abstand = schmal ? 20 : 14;
    const zeilenHoehe = kopf + BALKEN + abstand;
    const links = schmal ? 0 : Math.min(200, Math.round(breite * 0.27));
    const rechts = schmal ? breite : breite - 80;
    const x = d3.scaleLinear().domain([0, 1]).range([links, rechts]);

    // d3.stack rechnet pro Sprache und Repo Anfang und Ende; stackOffsetExpand macht jeden Balken 100 %
    const stapel = d3.stack().keys(schluessel).offset(d3.stackOffsetExpand)(zeilen);
    zeilen.forEach(function (zeile, i) {
        zeile.teile = [];
        stapel.forEach(function (serie) {
            const von = serie[i][0];
            const bis = serie[i][1];
            if (bis - von > 0) {
                zeile.teile.push({ sprache: serie.key, von: von, bis: bis, bytes: zeile[serie.key], zeile: zeile });
            }
        });
    });

    // 2 px Lücke zwischen den Teilen, aussen bündig
    function teilX(teil) {
        return x(teil.von) + (teil.von > 0 ? 1 : 0);
    }
    function teilBreite(teil) {
        const luecke = (teil.von > 0 ? 1 : 0) + (teil.bis < 1 - 1e-9 ? 1 : 0);
        return Math.max(0, x(teil.bis) - x(teil.von) - luecke);
    }

    const skelett = flaeche.querySelector(".chart-skeleton");
    if (skelett) skelett.remove();
    diagramm.classList.add("is-drawn");

    // viewBox: Wird die Fläche schmaler, skaliert das SVG sofort mit (nie breiter als der Platz),
    // bis der ResizeObserver unten es für die neue Breite neu zeichnet
    const hoehe = zeilen.length * zeilenHoehe - abstand;
    const svg = d3.select(flaeche).selectAll("svg")
        .data([null])
        .join("svg")
        .attr("viewBox", "0 0 " + breite + " " + hoehe)
        .attr("width", breite)
        .attr("height", hoehe)
        .attr("aria-labelledby", "code-chart-title");

    const animiert = !diagrammAnimiert && !wenigBewegung;
    diagrammAnimiert = true;
    versteckeTooltip();

    // Data-Join: eine Gruppe pro Repository (Schlüssel = Name)
    const reihen = svg.selectAll("g.chart-row")
        .data(zeilen, function (zeile) { return zeile.name; })
        .join(function (neu) {
            const g = neu.append("g").attr("class", "chart-row");
            g.append("a").attr("class", "chart-name").append("text");
            g.append("text").attr("class", "chart-size");
            g.append("g").attr("class", "chart-bar").attr("tabindex", 0).attr("role", "img");
            return g;
        })
        .attr("transform", function (zeile, i) { return "translate(0," + i * zeilenHoehe + ")"; });

    const textY = schmal ? 16 : BALKEN / 2;
    reihen.select(".chart-size")
        .attr("x", breite)
        .attr("y", textY)
        .attr("dy", schmal ? null : "0.35em")
        .text(function (zeile) { return formatiereGroesse(zeile.total); });

    reihen.select(".chart-name")
        .attr("href", function (zeile) { return zeile.url; })
        .attr("aria-label", function (zeile) { return zeile.name; })
        .select("text")
        .attr("x", 0)
        .attr("y", textY)
        .attr("dy", schmal ? null : "0.35em")
        .text(function (zeile) { return zeile.name; })
        .each(function () { kuerzeText(this, schmal ? breite - 90 : links - 14); });

    const balken = reihen.select(".chart-bar")
        .attr("transform", "translate(0," + kopf + ")")
        .attr("aria-label", function (zeile) {
            return zeile.name + ": " + zeile.teile.map(function (teil) {
                return sprachName(teil.sprache) + " " + formatiereAnteil(teil.bis - teil.von);
            }).join(", ");
        });

    // Data-Join: ein Rechteck pro Sprache und Repository (Schlüssel = Sprache)
    const teile = balken.selectAll("rect.chart-seg")
        .data(function (zeile) { return zeile.teile; }, function (teil) { return teil.sprache; })
        .join("rect")
        .attr("class", "chart-seg")
        .attr("y", 0)
        .attr("height", BALKEN)
        .attr("rx", 4)
        .style("fill", function (teil) { return sprachFarbe(teil.sprache); });

    if (animiert) {
        // Balken wachsen von links, Zeile für Zeile leicht versetzt
        teile.attr("x", x(0)).attr("width", 0)
            .transition()
            .duration(700)
            .delay(function (teil) { return zeilen.indexOf(teil.zeile) * 90; })
            .ease(d3.easeCubicOut)
            .attr("x", teilX)
            .attr("width", teilBreite);
    } else {
        teile.interrupt().attr("x", teilX).attr("width", teilBreite);
    }

    // Anteil im Balken nur, wenn er mit Luft hineinpasst; sonst steht er im Tooltip und in der Tabelle
    const beschriftungen = balken.selectAll("text.chart-label")
        .data(function (zeile) { return zeile.teile; }, function (teil) { return teil.sprache; })
        .join("text")
        .attr("class", function (teil) { return "chart-label" + (HELLE_FARBEN.includes(teil.sprache) ? " is-hell" : ""); })
        .attr("x", function (teil) { return teilX(teil) + 8; })
        .attr("y", BALKEN / 2)
        .attr("dy", "0.35em")
        .text(function (teil) { return formatiereAnteil(teil.bis - teil.von); })
        .attr("display", null)
        .attr("display", function (teil) {
            return this.getComputedTextLength() + 16 <= teilBreite(teil) ? null : "none";
        });

    if (animiert) {
        beschriftungen.style("opacity", 0)
            .transition()
            .duration(300)
            .delay(function (teil) { return zeilen.indexOf(teil.zeile) * 90 + 550; })
            .style("opacity", 1)
            .on("end interrupt", function () { this.style.opacity = ""; }); // danach gilt wieder das CSS (Hervorheben)
    }

    // Tooltip: Maus über einem Teil, Tippen auf dem Handy oder Tastaturfokus auf dem Balken
    balken
        .on("pointermove pointerdown", function (event, zeile) {
            const ziel = event.target.classList.contains("chart-seg") ? d3.select(event.target).datum().sprache : null;
            const punkt = d3.pointer(event, flaeche);
            zeigeTooltip(zeile, ziel, punkt[0], punkt[1]);
        })
        .on("pointerleave", function (event) {
            if (event.pointerType !== "touch") versteckeTooltip();
        })
        .on("focus", function (event, zeile) {
            zeigeTooltip(zeile, null, x(0.5), zeilen.indexOf(zeile) * zeilenHoehe + kopf);
        })
        .on("blur", versteckeTooltip);

    hebeHervor(angeheftet);
}

// Einstieg: wird aufgerufen, wenn GitHub-Daten oder D3 da sind, bei Sprachwechsel und neuer Breite
function zeichneSprachDiagramm() {
    if (!diagramm) return;
    const meta = diagramm.querySelector(".chart-meta");

    if (githubFehler) {
        meta.textContent = t("chart.error");
        diagramm.classList.add("is-error");
        return;
    }
    if (githubDaten === null) {
        meta.textContent = t("chart.loading");
        return;
    }

    const zeilen = bereiteDiagrammDaten();
    const alleSprachen = new Set();
    let summe = 0;
    zeilen.forEach(function (zeile) {
        summe += zeile.total;
        zeile.details.forEach(function (teil) { alleSprachen.add(teil.sprache); });
    });
    meta.textContent = t("chart.meta")
        .replace("{repos}", zeilen.length)
        .replace("{sprachen}", alleSprachen.size)
        .replace("{groesse}", formatiereGroesse(summe))
        .replace("{zeit}", relativeZeit(githubDaten.zeit));

    zeichneTabelle(zeilen);

    if (d3Status === "fehler") {
        // Ohne D3 kein Diagramm, aber die Zahlen bleiben lesbar
        diagramm.classList.add("is-fallback");
        diagramm.querySelector(".chart-fallback").textContent = t("chart.libError");
        diagramm.querySelector(".chart-table").open = true;
        return;
    }
    if (d3Status !== "bereit") return;

    const schluessel = SPRACHEN.concat(ANDERE).filter(function (sprache) {
        return zeilen.some(function (zeile) { return zeile[sprache] > 0; });
    });
    zeichneLegende(schluessel);
    zeichneBalken(zeilen, schluessel);
}

if (diagramm) {
    // Tippen ausserhalb eines Balkens schliesst den Tooltip (Handy)
    document.addEventListener("pointerdown", function (event) {
        if (!event.target.closest || !event.target.closest(".chart-bar")) versteckeTooltip();
    });

    // D3 erst laden, wenn das Diagramm weniger als 400 px vom Sichtfeld entfernt ist
    if ("IntersectionObserver" in window) {
        const d3Beobachter = new IntersectionObserver(function (eintraege) {
            if (eintraege.some(function (eintrag) { return eintrag.isIntersecting; })) {
                d3Beobachter.disconnect();
                starteD3();
            }
        }, { rootMargin: "400px 0px" });
        d3Beobachter.observe(diagramm);
    } else {
        starteD3();
    }

    // Neue Breite (Fenster drehen, vergrössern): neu zeichnen, ohne Animation.
    // Der ResizeObserver meldet höchstens einmal pro Bild; neu gezeichnet wird nur bei neuer Breite.
    if ("ResizeObserver" in window) {
        new ResizeObserver(function () {
            const breite = diagramm.querySelector(".chart-plot").clientWidth;
            if (d3Status === "bereit" && breite !== letzteBreite) zeichneSprachDiagramm();
        }).observe(diagramm.querySelector(".chart-plot"));
    }
}


/* ---------- Start ---------- */
ladeGithub();
setzeSprache(startSprache());
