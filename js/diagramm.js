/* Diagramm «Woraus meine Projekte bestehen» (D3.js). */
/* global d3 -- D3 kommt als klassisches Skript vom CDN und steht danach als globale Variable bereit (ladeD3) */
import { t, datenstand, aktuelleSprache, dezimalformat, beiSprachwechsel } from "./sprache.js";
import { githubDaten, githubFehler, beiGithubDaten } from "./github.js";
import { wenigBewegung, relativeZeit } from "./hilfen.js";

// Pro Repository ein Balken für 100 % des Codes, aufgeteilt nach Sprache (Bytes laut GitHub, siehe github.js).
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

// Schrift im Balken: weiss oder fast schwarz, je nachdem, was auf der Farbe des Teils mehr Kontrast hat.
// WCAG 1.4.3 verlangt 4,5 : 1; mit der jeweils besseren Schrift schafft das jede Farbe, hell und dunkel.
// (axe prüft Text in SVG nicht, deshalb rechnet das Diagramm selbst.)
function relativeHelligkeit(hex) {
    const wert = hex.replace("#", "");
    const voll = wert.length === 3 ? wert.replace(/./g, "$&$&") : wert;
    const kanaele = [0, 2, 4].map(function (i) {
        const c = parseInt(voll.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * kanaele[0] + 0.7152 * kanaele[1] + 0.0722 * kanaele[2];
}

function kontrast(farbeA, farbeB) {
    const a = relativeHelligkeit(farbeA);
    const b = relativeHelligkeit(farbeB);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function brauchtDunkleSchrift(schluessel) {
    const stil = getComputedStyle(diagramm);
    const farbe = stil.getPropertyValue("--lang-" + schluessel.toLowerCase()).trim();
    const tinte = stil.getPropertyValue("--chart-label-hell").trim();
    return kontrast(farbe, tinte) > kontrast(farbe, "#ffffff");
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

// Aus den GitHub-Daten (github.js) eine Zeile pro Repository machen: Bytes pro Sprache,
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

    // Pro Sprache einmal entscheiden, ob weisse oder dunkle Schrift besser lesbar ist
    const dunkleSchrift = {};
    schluessel.forEach(function (sprache) { dunkleSchrift[sprache] = brauchtDunkleSchrift(sprache); });

    // Anteil im Balken nur, wenn er mit Luft hineinpasst; sonst steht er im Tooltip und in der Tabelle
    const beschriftungen = balken.selectAll("text.chart-label")
        .data(function (zeile) { return zeile.teile; }, function (teil) { return teil.sprache; })
        .join("text")
        .attr("class", function (teil) { return "chart-label" + (dunkleSchrift[teil.sprache] ? " is-hell" : ""); })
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
    if (!zeilen.length) {
        diagramm.classList.add("is-error");
        meta.textContent = t("chart.empty");
        return;
    }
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

    if (githubDaten.quelle) {
        meta.textContent = datenstand(githubDaten);
        if (githubDaten.quelle === "datei") meta.textContent += " · " + t("chart.files");
    } else if (githubDaten.fehlend) {
        meta.textContent += " · " + t("chart.partial");
    }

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

export function starteDiagramm() {
    if (diagramm) {
        // Tippen ausserhalb eines Balkens schliesst den Tooltip (Handy)
        document.addEventListener("pointerdown", function (event) {
            if (!event.target.closest || !event.target.closest(".chart-bar")) versteckeTooltip();
        });

        // Escape schliesst den Tooltip, ohne den Fokus zu verschieben (WCAG 1.4.13: zusätzliche Inhalte
        // müssen sich wegklicken lassen, sonst verdecken sie Legende und Nachbarbalken)
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") versteckeTooltip();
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

    // Drucken: Statt der Balken steht die Tabelle auf dem Papier (styles.css, @media print).
    // Sie wird dafür aufgeklappt und danach wieder in den vorherigen Zustand gebracht.
    if (diagramm) {
        const tabelle = diagramm.querySelector(".chart-table");
        let warOffen = tabelle.open;
        window.addEventListener("beforeprint", function () {
            warOffen = tabelle.open;
            tabelle.open = true;
        });
        window.addEventListener("afterprint", function () {
            tabelle.open = warOffen;
        });
    }

    // Wechselt das Gerät zwischen hell und dunkel, ändern sich die Farben: Schrift im Balken neu wählen
    const dunklerModus = window.matchMedia("(prefers-color-scheme: dark)");
    if (diagramm && dunklerModus.addEventListener) {
        dunklerModus.addEventListener("change", function () {
            if (d3Status === "bereit") zeichneSprachDiagramm();
        });
    }

    beiGithubDaten(zeichneSprachDiagramm);
    beiSprachwechsel(zeichneSprachDiagramm);
}
