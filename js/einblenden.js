/* Weiches Einblenden: Bilder, sobald sie geladen sind, und Inhalte, sobald sie ins Bild scrollen. */
import { wenigBewegung } from "./hilfen.js";

// Bilder, die erst beim Scrollen laden, weich einblenden statt plötzlich erscheinen zu lassen
function blendeBilderEin() {
    document.querySelectorAll('img[loading="lazy"]').forEach(function (bild) {
        if (bild.complete) return;
        bild.classList.add("is-loading");
        function fertig() { bild.classList.remove("is-loading"); }
        bild.addEventListener("load", fertig, { once: true });
        bild.addEventListener("error", fertig, { once: true });
    });
}

// Inhalte unterhalb des Bildschirms blenden ein, sobald man zu ihnen scrollt.
// Nur wenn keine reduzierte Bewegung eingestellt ist und der Browser es kann.
function blendeInhalteEin() {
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

        // «#profile > p»: nur die Absätze von «Über mich», nicht die Beschriftungen in der Zeitachse,
        // die schon mit der ganzen Zeitachse einblenden (sonst rutschten sie getrennt von ihren Balken)
        const kandidaten = document.querySelectorAll(
            "main > section > h2, #profile > p, .about-subtitle, .project-card, .section-label, .work-item, .vault, .timeline, .section-intro, .skill-card, .code-chart, .sidebar, .contact-form"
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
}

export function starteEinblenden() {
    blendeBilderEin();
    blendeInhalteEin();
}
