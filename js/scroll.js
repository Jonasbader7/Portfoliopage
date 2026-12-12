/* Was sich beim Scrollen ändert: Linie unter der Kopfzeile, Lesefortschritt oben,
   Knopf «Nach oben» und der aktive Menüpunkt. */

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

export function starteScroll() {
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
}
