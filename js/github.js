/* Daten von der GitHub-API: eine Abfrage-Runde für drei Stellen der Seite
   (Liste in der Seitenleiste, Tresor, Diagramm «Woraus meine Projekte bestehen»).
   1. Alle Repositories laden, Seite für Seite (Pagination über den Link-Header)
   2. Für jedes Repository mit Code die Sprachen abfragen, alle Anfragen parallel
   3. Beides zu einer Liste kombinieren und eine Stunde im Browser zwischenspeichern
   Dieses Modul holt nur die Daten. Wer sie anzeigt, meldet sich mit beiGithubDaten() an. */

// «export let»: Die anderen Module lesen diese zwei Variablen und sehen immer den aktuellen Wert.
// Ändern kann sie nur dieses Modul, und zwar in ladeGithub().
export let githubDaten = null;   // { zeit, repos: [...], transparenz }, null = noch am Laden
export let githubFehler = false; // true, wenn die API nicht erreichbar war und kein Zwischenspeicher da ist

const GITHUB_BENUTZER = "Jonasbader7";

// Ohne Anmeldung erlaubt die GitHub-API nur 60 Abfragen pro Stunde und IP-Adresse. Eine Runde
// braucht mehrere Abfragen. Der Cache hilft bei weiteren Besuchen im selben Browser.
// Für den ersten Besuch bei erschöpftem Limit gibt es github-stand.json.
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
        const daten = roh ? JSON.parse(roh) : null;
        return daten && Number.isFinite(daten.zeit) && Array.isArray(daten.repos) ? daten : null;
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
async function holeAlleSeiten(url, signal) {
    const eintraege = [];
    let adresse = url;
    for (let seite = 0; adresse && seite < 10; seite++) {
        const antwort = await fetch(adresse, { signal, headers: { "Accept": "application/vnd.github+json" } });
        if (!antwort.ok) {
            throw new Error("HTTP " + antwort.status);
        }
        eintraege.push.apply(eintraege, await antwort.json());
        adresse = naechsteSeite(antwort.headers.get("Link"));
    }
    return eintraege;
}

async function holeSprachen(repo, signal) {
    // Repos ohne erkannte Sprache enthalten nur Text (README): keine Anfrage nötig
    if (!repo.language) return {};
    const antwort = await fetch(repo.languages_url, { signal, headers: { "Accept": "application/vnd.github+json" } });
    if (!antwort.ok) {
        throw new Error("HTTP " + antwort.status);
    }
    return antwort.json(); // { "Python": 708162, "HTML": 278945, … } in Bytes
}

async function holeGithubDaten() {
    // Ein gemeinsames Zeitbudget für alle Seiten und Sprachabfragen.
    const signal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(8000) : undefined;
    const alle = await holeAlleSeiten(
        "https://api.github.com/users/" + GITHUB_BENUTZER + "/repos?per_page=100&sort=pushed", signal
    );
    const eigene = alle.filter(function (repo) {
        return !repo.fork && !REPOS_AUSGEBLENDET.includes(repo.name);
    });
    // Eine fehlende Sprachabfrage darf die übrigen Projekte nicht ausblenden.
    const sprachen = await Promise.allSettled(eigene.map(function (repo) {
        return holeSprachen(repo, signal);
    }));
    const fehlend = sprachen.filter(function (ergebnis) { return ergebnis.status === "rejected"; }).length;
    if (fehlend > 0 && fehlend === eigene.filter(function (repo) { return repo.language; }).length) {
        throw new Error("Keine Sprachdaten verfügbar");
    }

    const transparenz = alle.find(function (repo) { return repo.name === "Projekt-Transparenz"; });
    // Gespeichert wird nur, was die Seite braucht
    return {
        zeit: Date.now(),
        fehlend,
        transparenz: transparenz ? transparenz.pushed_at : null,
        repos: eigene.map(function (repo, i) {
            return { name: repo.name, html_url: repo.html_url, pushed_at: repo.pushed_at, sprachen: sprachen[i].value || {} };
        })
    };
}

// Nur bei einem Ausfall laden. Dieser Stand wird nie als frische API-Antwort gespeichert.
async function ladeErsatz(cache) {
    if (cache) return { ...cache, quelle: "cache" };
    const antwort = await fetch("github-stand.json");
    if (!antwort.ok) throw new Error("Kein lokaler Datenstand");
    const stand = await antwort.json();
    if (!Number.isFinite(stand.zeit) || !Array.isArray(stand.repos) || !stand.repos.length) {
        throw new Error("Ungültiger Datenstand");
    }
    return { ...stand, quelle: "datei" };
}

// Funktionen anderer Module, die aufgerufen werden, sobald die Daten da sind (oder feststeht, dass sie fehlen)
const zuhoerer = [];

export function beiGithubDaten(funktion) {
    zuhoerer.push(funktion);
}

export async function ladeGithub() {
    const cache = leseGithubCache();

    // 1. Frischer Zwischenspeicher: gar keine Anfrage an GitHub
    if (cache && Date.now() - cache.zeit < GITHUB_CACHE_MS) {
        githubDaten = cache;
    } else {
        // 2. Sonst bei GitHub nachfragen
        try {
            githubDaten = await holeGithubDaten();
            // Bei Teilausfällen beim nächsten Besuch erneut versuchen.
            if (!githubDaten.fehlend) schreibeGithubCache(githubDaten);
        } catch (fehler) {
            // 3. GitHub nicht erreichbar (offline, API-Limit): lieber ältere Daten als keine
            try {
                githubDaten = await ladeErsatz(cache);
            } catch (ersatzFehler) {
                githubFehler = true;
            }
        }
    }
    // Seitenleiste, Tresor und Diagramm zeichnen sich jetzt mit den Daten (oder dem Fehlerzustand)
    zuhoerer.forEach(function (funktion) { funktion(); });
}
