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
    // Seitenleiste, Tresor und Diagramm zeichnen sich jetzt mit den Daten (oder dem Fehlerzustand)
    zuhoerer.forEach(function (funktion) { funktion(); });
}
