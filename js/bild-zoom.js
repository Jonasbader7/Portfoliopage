/* Bilder vergrössern. */
import { t, beiSprachwechsel } from "./sprache.js";

// Screenshots von Karten sind auf dem Handy klein. Ein Tippen öffnet sie gross in einem <dialog>:
// showModal() hält den Fokus im Dialog, Escape schliesst ihn, danach springt der Fokus zurück.
// Ein Tippen irgendwo (Bild, Hintergrund, ×) schliesst ihn wieder.
const lightbox = document.createElement("dialog");
lightbox.className = "lightbox";
lightbox.innerHTML =
    '<figure><img alt=""><figcaption id="lightbox-text"></figcaption></figure>' +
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

export function starteBildZoom() {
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
                // Name des Dialogs für Screenreader: die Bildlegende, sonst der Alternativtext des Bilds
                if (legende) {
                    lightbox.removeAttribute("aria-label");
                    lightbox.setAttribute("aria-labelledby", "lightbox-text");
                } else {
                    lightbox.removeAttribute("aria-labelledby");
                    lightbox.setAttribute("aria-label", bild.alt);
                }
                lightbox.showModal();
            });
        });
    }

    beiSprachwechsel(aktualisiereZoomTexte);
}
