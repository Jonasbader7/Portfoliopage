/* =========================================================
   Portfolio Jonas Bader – JavaScript, Einstieg
   Jeder Teil der Seite hat ein eigenes Modul im Ordner js/. Ein Modul sucht beim Laden nur
   seine Elemente: Es stellt eine Start-Funktion bereit, und diese Datei ruft sie in fester Reihenfolge auf.

   Zwei Module liefern Daten und kennen die anderen nicht:
     sprache.js   aktuelle Sprache und Übersetzungen   -> beiSprachwechsel(funktion)
     github.js    Repositories und Sprachen von GitHub -> beiGithubDaten(funktion)
   Alle anderen melden dort die Funktion an, die ihre Anzeige neu schreibt.
   So gibt es keine Abhängigkeiten im Kreis.
   ========================================================= */
import { starteSprache, setzeSprache, startSprache } from "./sprache.js";
import { ladeGithub } from "./github.js";
import { starteMenu } from "./menu.js";
import { starteProjekte } from "./projekte.js";
import { starteRepoListe } from "./repo-liste.js";
import { starteFormular } from "./formular.js";
import { starteFooter } from "./footer.js";
import { starteScroll } from "./scroll.js";
import { starteEinblenden } from "./einblenden.js";
import { starteZeitachse } from "./zeitachse.js";
import { starteTresor } from "./tresor.js";
import { starteBildZoom } from "./bild-zoom.js";
import { starteDiagramm } from "./diagramm.js";

starteSprache();     // zuerst: sichert die deutschen Texte, bevor ein anderes Modul das DOM ändert
starteMenu();
starteProjekte();
starteRepoListe();
starteFormular();
starteFooter();
starteScroll();
starteEinblenden();
starteZeitachse();
starteTresor();
starteBildZoom();
starteDiagramm();

// Daten holen und die Startsprache setzen. Beides ruft danach die angemeldeten Funktionen auf.
ladeGithub();
setzeSprache(startSprache());
