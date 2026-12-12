/* Projekt Transparenz: der Tresor. */
import { t, beiSprachwechsel } from "./sprache.js";
import { githubDaten, beiGithubDaten } from "./github.js";
import { wenigBewegung, relativeZeit } from "./hilfen.js";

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

// Bei Sprachwechsel und sobald GitHub geantwortet hat: Texte, Chiffre und «Zuletzt daran gearbeitet»
function aktualisiereTresor() {
    if (!tresor) return;
    beschrifteTresor();
    if (!tresorAnimiert) {
        baueChiffre();
        zeichneChiffre(tresorOffen ? 1 : 0, 1);
    }

    const puls = tresor.querySelector(".vault-heartbeat");
    const stand = githubDaten ? githubDaten.transparenz : null; // letzter Push im Repo Projekt-Transparenz
    if (stand) {
        puls.textContent = t("vault.heartbeat").replace("{zeit}", relativeZeit(stand));
        puls.hidden = false;
        // Pulsierender Punkt nur, wenn in den letzten zwei Wochen wirklich daran gearbeitet wurde
        tresor.classList.toggle("is-active", Date.now() - new Date(stand) < 14 * 86400000);
    }
}

export function starteTresor() {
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

    beiSprachwechsel(aktualisiereTresor);
    beiGithubDaten(aktualisiereTresor);
}
