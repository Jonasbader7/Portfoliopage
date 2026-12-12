/* Mobile Navigation: Menü auf- und zuklappen (auf dem Desktop ist es immer sichtbar). */
import { t, beiSprachwechsel } from "./sprache.js";

const navButton = document.querySelector(".nav-toggle");
const nav = document.querySelector("#hauptnav");

function setzeMenu(offen) {
    nav.classList.toggle("is-open", offen);
    // aria-expanded sagt Screenreadern, ob das Menü offen ist; das CSS macht daraus das X
    navButton.setAttribute("aria-expanded", offen);
    document.querySelector("#nav-toggle-text").textContent = offen ? t("menu.close") : t("menu.open");
}

export function starteMenu() {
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

    // Nach einem Sprachwechsel den (unsichtbaren) Text des Menüknopfs neu setzen
    beiSprachwechsel(function () {
        setzeMenu(nav.classList.contains("is-open"));
    });
}
