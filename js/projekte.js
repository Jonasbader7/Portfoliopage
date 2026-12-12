/* Projektkarten: Details auf- und zuklappen, GreenRoute-Live-Vorschau erst auf Klick laden,
   Balkenbreite im GreenRoute-Vergleich aus den Minuten berechnen. */
import { t, beiSprachwechsel } from "./sprache.js";

const detailKnoepfe = document.querySelectorAll(".details-toggle");
// Die GreenRoute-App ist gross. Sie wird deshalb erst geladen, wenn jemand darauf klickt.
const liveButton = document.querySelector("#bors-live-button");

// Knopftext passend zum Zustand und zur Sprache setzen
function aktualisiereToggleTexte() {
    detailKnoepfe.forEach(function (knopf) {
        const offen = knopf.getAttribute("aria-expanded") === "true";
        knopf.textContent = offen ? t("toggle.less") : t("toggle.more");
    });
}

function starteDetails() {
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
}

function starteLiveVorschau() {
    liveButton.addEventListener("click", function () {
        const iframe = document.createElement("iframe");
        iframe.src = "https://jonasbader7.github.io/GreenRoute/";
        iframe.title = t("bors.liveTitle");
        iframe.loading = "lazy";

        // Knopf durch die eingebettete App ersetzen
        liveButton.replaceWith(iframe);
    });
}

// Balken im Vergleich «Vier Beispiele»: Die Breite steht nicht im HTML, sondern entsteht aus der
// Fahrzeit selbst (data-zahl) und der gemeinsamen Skala in Minuten (data-skala an der Liste).
// So gibt es jede Zahl nur an einer Stelle, und das HTML braucht kein style-Attribut.
// Das CSS liest den Wert als --w; ohne JavaScript gilt dort ein Ersatzwert.
function setzeBalkenbreiten() {
    document.querySelectorAll(".example-list[data-skala]").forEach(function (liste) {
        const skala = Number(liste.dataset.skala);
        liste.querySelectorAll(".bars > div").forEach(function (zeile) {
            const minuten = Number(zeile.querySelector("[data-zahl]").dataset.zahl);
            const anteil = Math.min(100, minuten / skala * 100);
            zeile.style.setProperty("--w", anteil.toFixed(1) + "%");
        });
    });
}

export function starteProjekte() {
    starteDetails();
    starteLiveVorschau();
    setzeBalkenbreiten();
    beiSprachwechsel(aktualisiereToggleTexte);
}
