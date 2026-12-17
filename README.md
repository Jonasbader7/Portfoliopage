# Portfolio Jonas Bader

Persönliche Portfolio-Seite, entstanden im Modul Web Engineering (EWEB) an der BFH.

**Live:** https://jonasbader7.github.io/Portfoliopage/

## Aufbau

| Datei | Inhalt |
|-------|--------|
| `index.html` | Struktur und Inhalt: Header, Hero, Seitenleiste (`aside`), Über mich mit Werdegang, Projekte und weitere Arbeiten, Kompetenzen, Kontakt, Footer |
| `styles.css` | Gestaltung: Design-Tokens als CSS-Variablen (hell und dunkel), Flexbox, Grid mit `grid-template-areas`, Media Queries (Mobile First) |
| `noscript.css` | Wird nur ohne JavaScript geladen: Projektdetails offen, Menü als Zeile, Knöpfe ohne Funktion ausgeblendet |
| `js/` | Verhalten, aufgeteilt in ES-Module: ein Modul pro Teil der Seite, `main.js` als Einstieg (siehe [JavaScript-Module](#javascript-module)) |
| `analytics-config.js`, `analytics-client.js` | Eigene Besuchsstatistik ohne Cookies: zählt Seitenaufrufe und Klicks auf markierte Elemente (`data-analytics-event`) und sendet sie an den eigenen Server (siehe [Statistik mit Anmeldung](#statistik-mit-anmeldung)) |
| `analytics/` | Statistik-Backend als Cloudflare Worker mit Datenbank, Dashboard mit Anmeldung, Datenschutzseite und eigene Tests |
| `404.html` | Fehlerseite im Seitendesign für Adressen, die es nicht gibt (GitHub Pages zeigt sie automatisch) |
| `robots.txt`, `sitemap.xml` | Regeln für Crawler und Liste der Seiten für Suchmaschinen |
| `lang/en.json`, `lang/fr.json` | Übersetzungen ins Englische und Französische (Deutsch steht direkt im HTML) |
| `fonts/` | Schriften Inter, Inter Tight und JetBrains Mono als variable WOFF2-Dateien (Lizenz in `fonts/LIZENZ.md`) |
| `img/` | Bilder als WebP (Porträt, Projekt-Screenshots), Favicon; zwei JPG bleiben für Dienste, die kein WebP lesen: das GreenRoute-Bild für die Link-Vorschau und das Porträt in den strukturierten Daten. `greenroute-s1-liebewil.jpg` und `splitmate-schulden-anonym.png` braucht diese Seite nicht, andere Repositories verweisen aber darauf (Link-Vorschau von GreenRoute, README von SplitMate); deshalb bleiben sie hier |
| `tests/`, `playwright.config.js` | End-to-End-Tests mit Playwright und axe, dazu ein kleiner Testserver, der GitHub Pages nachbildet (siehe [Tests](#tests)) |
| `package.json`, `package-lock.json` | Nur für die Entwicklung: Playwright, axe, D3 (für die Tests) und der W3C-Validator mit festen Versionen. Die Seite selbst braucht kein npm |

## Gestaltung

- **Typografie trägt das Design.** Grosse, eng gesetzte Titel in Inter Tight, Fliesstext in Inter, kleine Etiketten (Rolle, Projektart, Tags, Abschnittsnummern) in JetBrains Mono. Die Abschnittsnummern «01», «02» … entstehen per CSS-Zähler.
- **Eine Akzentfarbe.** Warmer Papierton, dunkle «Tinte» und Petrol als einzige Akzentfarbe. Alle Farben stehen als Tokens in `:root`; der dunkle Modus folgt der Geräteeinstellung (`prefers-color-scheme`) und tauscht nur die Tokens.
- **Spürbare Interaktionen.** Knöpfe geben beim Klicken nach, Pfeile rücken beim Überfahren nach, das Plus beim Aufklappen dreht sich zum ×, Karten heben sich leicht an (nur mit Maus, `@media (hover: hover)`). Wer weniger Bewegung eingestellt hat (`prefers-reduced-motion`), bekommt keine Animationen.
- **Schriften selbst ausgeliefert.** Keine Anfrage an Google Fonts; das ist schneller und gibt keine Daten an Dritte weiter. Die zwei wichtigsten Schriften werden mit `<link rel="preload">` früh geladen.
- **Werdegang als Zeitachse.** Jede Station trägt Beginn und Ende als Dezimaljahr (`data-von`, `data-bis`). `js/zeitachse.js` berechnet daraus die Achse, die Linie «heute» und bei laufenden Stationen den Anteil bis heute; Position und Breite der Balken rechnet das CSS mit `calc()`. So sieht man Überschneidungen (Bank neben Studium, Nebenjob neben Passerelle und Physik). Ohne JavaScript bleibt eine normale Liste.

## Technologieentscheidungen

- **Nur HTML, CSS und JavaScript, ohne Framework.** Die Seite ist statisch und klein. Ein Framework wie React würde mehr Komplexität bringen, aber keinen Nutzen.
- **Mobile First.** Die Grundregeln gelten fürs Handy. Ab 768 px (Tablet) und 1024 px (Desktop) ergänzen Media Queries das Layout.
- **Details auf Klick.** Die Projektkarten zeigen zuerst nur das Wichtigste. Mehr Tiefe gibt es mit «Mehr erfahren», damit die Seite ruhig bleibt.
- **GreenRoute-Vorschau erst auf Klick.** Die eingebettete GreenRoute-App ist gross und wird deshalb erst geladen, wenn jemand sie öffnen will.
- **GitHub-Daten.** `js/github.js` folgt dem Link-Header der GitHub-API (100 Repos pro Seite, höchstens zehn Seiten) und fragt die Sprachen der eigenen Projekte parallel ab. Mit `Promise.allSettled` bleiben bei einem einzelnen Fehler die Liste und alle verfügbaren Balken sichtbar. Nur vollständige Antworten kommen für eine Stunde in den Browser-Cache. Das gemeinsame Zeitbudget für GitHub beträgt in Browsern mit `AbortSignal.timeout` acht Sekunden.
- **Bei einem Ausfall** erscheint der letzte erfolgreiche Abruf aus diesem Browser oder, beim ersten Besuch, eine datierte Auswahl aus `github-stand.json`. Der nächste Aufruf versucht es wieder live. Die Auswahl vom 12. Dezember 2026 enthält vier öffentliche Projekte mit dem jeweiligen Commit. Die Zahlen sind pro Dateiendung summierte Dateigrössen aus den Git-Bäumen (.html, .css, .js, .ts, .vue, .py, .R, .ps1 und .sql), ohne `types/generated` und die erzeugte `dashboard-shell.js`. Die Auswertung kann deshalb von GitHubs eigener Spracherkennung abweichen.
- **Diagramm mit D3.js.** Unter «Kompetenzen» zeigt ein gestapeltes 100-%-Balkendiagramm, aus welchen Programmiersprachen jedes Projekt besteht (Anteil am Code in Bytes, `d3.stack` mit `d3.stackOffsetExpand`). D3 wird erst geladen, wenn das Diagramm in die Nähe des Sichtfelds kommt (`IntersectionObserver`), und zwar in Version 7.9.2 mit Subresource Integrity: Ändert jemand die Datei auf dem CDN, lädt der Browser sie nicht. Bei einer neuen Breite zeichnet ein `ResizeObserver` das Diagramm neu. Die Legende hebt eine Sprache hervor (Klick heftet sie an), ein Tooltip zeigt die Bytes pro Sprache, und mit der Tastatur erreicht man jeden Balken.
- **Farben, die auch bei Farbsehschwäche funktionieren.** Jede Sprache hat eine feste Farbe, egal an welcher Stelle sie steht, und die Reihenfolge der Farben ist so gewählt, dass Nachbarn auch bei Rot-Grün-Schwäche unterscheidbar bleiben. Für den dunklen Modus gibt es eigene, abgestimmte Werte. Prozentzahlen stehen nur im Balken, wenn sie hineinpassen. Wer das Diagramm nicht sehen kann, öffnet «Daten als Tabelle anzeigen»; dieselbe Tabelle erscheint, wenn D3 nicht geladen werden kann.
- **Reihenfolge im HTML.** Der Hauptinhalt steht vor der Seitenleiste, damit Tastatur und Screenreader ihn zuerst erreichen; auf dem Desktop setzt `grid-template-areas` die Leiste nach links.
- **Bilder als WebP.** Gleiche Bildqualität, rund ein Viertel weniger Daten als JPG/PNG (Screenshots verlustfrei). Das Porträt gibt es in zwei Grössen: `srcset` und `sizes` lassen Handy und Tablet nur die kleine Datei laden (6 statt 19 KB), und `fetchpriority="high"` holt es als grösstes Element im Sichtfeld zuerst. Bilder weiter unten laden erst beim Scrollen (`loading="lazy"`).
- **Link-Vorschau.** Open-Graph-Tags liefern Titel, Text und Bild, wenn der Link auf LinkedIn, WhatsApp oder Teams geteilt wird.
- **Gefunden werden.** Titel (58 Zeichen) und Beschreibung passen in die Trefferliste von Suchmaschinen, ohne abgeschnitten zu werden. `rel="canonical"` nennt die eine gültige Adresse. Strukturierte Daten (JSON-LD, `ProfilePage` mit einer `Person` als `mainEntity`) sagen Suchmaschinen und KI-Suchen direkt, wem die Seite gehört, was die Person studiert und wo ihr Code liegt. `sitemap.xml` listet die Seiten mit Änderungsdatum; die 404-Seite trägt `noindex`.
- **Eigene 404-Seite.** Wer eine falsche Adresse eintippt, landet nicht auf der grauen Standardseite von GitHub, sondern auf einer Seite im gleichen Design mit Weg zurück zur Startseite, kurz auch auf Englisch und Französisch. Weil GitHub Pages sie für jeden falschen Pfad zeigt, auch für tiefe wie `/Portfoliopage/a/b`, beginnen alle Pfade darin mit `/Portfoliopage/`.
- **Drei Sprachen.** Elemente mit `data-i18n` erhalten beim Sprachwechsel den Text aus `lang/*.json`, die per `fetch()` geladen wird; auch Seitentitel und Beschreibung wechseln. Die gewählte Sprache wird im Browser gespeichert, aber nur, wenn es eine der drei ist. Klickt jemand schnell hintereinander, gewinnt die letzte Wahl, auch wenn eine frühere Datei später ankommt.
- **Kontaktformular über Web3Forms.** Eine statische Seite kann keine E-Mails verschicken. Das Formular sendet die Eingaben deshalb per `fetch()` an Web3Forms, das sie per E-Mail weiterleitet. Der Zugangsschlüssel darf öffentlich sein, die Mailadresse steht nicht im Code. Ohne JavaScript schickt der Browser das Formular selbst an Web3Forms (`action`, `method="post"`), so landen die Eingaben nie als `?name=…` in der Adresszeile.
- **Sicherheit.** Eine Content Security Policy (Meta-Tag im Kopf) legt fest, was der Browser laden und ausführen darf: Skripte nur von der eigenen Seite und genau die eine D3-Datei, Verbindungen nur zu GitHub, Web3Forms und dem Statistik-Server, eingebettete Seiten nur von `jonasbader7.github.io`, keine Plug-ins (`object-src 'none'`). Es gibt weder JavaScript noch CSS im HTML selbst (kein `<style>`, kein `style`-Attribut), deshalb kommt die Regel ganz ohne `'unsafe-inline'` aus; eingeschleuster Code liefe also nicht. Werte, die das CSS braucht (Balkenbreiten im GreenRoute-Vergleich, Positionen auf der Zeitachse), stehen als `data-`Attribute im HTML, und das JavaScript reicht sie als CSS-Variablen weiter. Die 404-Seite verbietet JavaScript ganz. Text aus der GitHub-API wird mit `textContent` eingefügt, nie mit `innerHTML`. Die D3-Datei ist zusätzlich per `integrity`-Hash abgesichert. Ein unsichtbares Honeypot-Feld hält einfache Spam-Bots ab.
- **Auch ohne JavaScript benutzbar.** Die Seite ist zuerst HTML und CSS, JavaScript kommt dazu (Progressive Enhancement). Fehlt JavaScript, lädt `<noscript>` die Datei `noscript.css`: Projektdetails stehen offen da, das Handy-Menü wird zur Zeile, und Knöpfe ohne Funktion (Sprachwechsel, «Mehr erfahren», Live-Vorschau) verschwinden. Werdegang und «Tresor» zeigen ihren Inhalt ohnehin auch ohne Skript.
- **Barrierefreiheit geprüft.** Überschriften in fester Reihenfolge, Landmarken, sichtbarer Fokus, `aria-expanded` an allen Klappknöpfen, Fehlermeldungen im Formular mit `aria-describedby` und `aria-live`, auch nach einem Sprachwechsel in der neuen Sprache. Pfeile und Plus sind Schmuck und haben einen leeren Alternativtext (`content: "↗" / ""`), damit Screenreader sie nicht als «Pfeil nach rechts oben» vorlesen. Die Zeitachse nennt die Art jeder Station auch als Text, nicht nur als Farbe. Die Prozentzahlen im Diagramm wählen ihre Schriftfarbe nach dem berechneten Kontrast (mindestens 4,5:1), der Tooltip schliesst mit Escape, und «Mehr erfahren» steht vor den Details, die es öffnet, damit die Tabulatortaste direkt hineinführt. Die Tests prüfen die Seite mit axe nach WCAG 2.2 AA, hell und dunkel. Dabei fiel das Etikett «Jurypreis» auf (Kontrast 4,2:1); es hat jetzt ein dunkleres Petrol.
- **Druckansicht.** Wer die Seite druckt oder als PDF speichert, etwa für eine Bewerbung, bekommt hellen Hintergrund, offene Projektdetails, den entschlüsselten Tresor und die Datentabelle statt des Diagramms. Menü, Knöpfe und Formular fallen weg.
- **Ladezeit.** Die zwei klassischen Skripte haben `defer`, `main.js` ist ein Modul und wird deshalb ohnehin erst nach dem HTML ausgeführt: Kein Skript blockiert die erste Anzeige. D3 und die GreenRoute-App laden erst bei Bedarf, Bilder weiter unten erst beim Scrollen.

## Warum kein CMS

Ein Content-Management-System trennt Inhalte vom Code, damit auch Leute ohne Programmierkenntnisse sie pflegen können. Für diese Seite habe ich drei Wege verglichen:

| | Statisch (diese Seite) | Headless-CMS, z. B. Strapi (kenne ich aus SplitMate) | Klassisches CMS, z. B. WordPress |
|---|---|---|---|
| Inhalte pflegen | im Code, mit Editor und Git | in einer Admin-Oberfläche | in einer Admin-Oberfläche |
| Betrieb | nur Dateien auf GitHub Pages, gratis | Node-Server und Datenbank, die laufen und Updates brauchen | PHP-Server, MySQL und Plug-ins, die Updates brauchen |
| Angriffsfläche | keine Anmeldung, nichts läuft auf dem Server | Admin-Login und API | Admin-Login und Plug-ins |
| Versionen | jede Änderung als Commit, geprüft durch die Tests | Inhalte in der Datenbank, nicht in Git | Inhalte in der Datenbank, nicht in Git |
| Ladezeit | nur fertige Dateien | zusätzlicher Abruf bei der API oder ein Build-Schritt | Seite wird bei jedem Aufruf erzeugt, ausser mit Cache |

**Entscheid: kein CMS.** Nur ich pflege die Inhalte, und sie ändern sich ein paar Mal pro Semester. Ein CMS lohnt sich, wenn mehrere Leute oft Inhalte ändern, etwa bei einem Blog oder einer Vereinsseite. Hier brächte es einen Server, Updates und eine Login-Seite, aber keinen Nutzen. Wo sich Daten wirklich laufend ändern, holt die Seite sie direkt an der Quelle: Repositories und Sprachen kommen live von der GitHub-API.

Ein späterer Wechsel bleibt offen. Die englischen und französischen Texte liegen schon als Daten in `lang/*.json`; ein Static-Site-Generator wie Eleventy mit Markdown-Dateien oder ein Headless-CMS könnte die Inhalte liefern, ohne dass sich am Design etwas ändert.

## JavaScript-Module

Das JavaScript liegt im Ordner `js/` als ES-Module (`<script type="module">`), ohne Bundler und ohne Build-Schritt. Jede Datei ist für einen Teil der Seite zuständig, und was sie nicht exportiert, bleibt privat. Die Module legen keine globalen Variablen an. Global sind nur `window.d3` (D3 ist ein klassisches Skript) und die eingefrorene Konfiguration der Statistik, `window.JB_ANALYTICS_CONFIG`.

| Modul | Aufgabe |
|-------|---------|
| `main.js` | Einstieg: importiert alle Module und ruft ihre Start-Funktionen in fester Reihenfolge auf |
| `sprache.js` | Übersetzungen laden, Texte tauschen, Zahlen im Format der Sprache; meldet Sprachwechsel an die anderen Module |
| `github.js` | GitHub-API: Pagination, Sprachen pro Repository, Zwischenspeicher; meldet, sobald die Daten da sind |
| `repo-liste.js` | Seitenleiste «Zuletzt auf GitHub» |
| `diagramm.js` | Diagramm «Woraus meine Projekte bestehen» mit D3.js, Legende, Tooltip und Tabelle |
| `tresor.js` | «Tresor» für Projekt Transparenz |
| `projekte.js` | Projektdetails aufklappen, GreenRoute-Live-Vorschau, Balken im GreenRoute-Vergleich |
| `bild-zoom.js` | Bilder gross im `<dialog>` zeigen |
| `zeitachse.js` | Werdegang als Zeitachse |
| `formular.js` | Kontaktformular prüfen und senden |
| `menu.js` | Menü auf dem Handy |
| `scroll.js` | Lesefortschritt, aktiver Menüpunkt, Knopf «Nach oben» |
| `einblenden.js` | Weiches Einblenden von Bildern und Inhalten |
| `footer.js` | Jahr und Ortszeit Bern |
| `hilfen.js` | Gemeinsame Hilfen (reduzierte Bewegung, Zeitangaben wie «vor 3 Stunden») |

- **Keine Abhängigkeiten im Kreis.** `sprache.js` und `github.js` liefern Daten und kennen die anderen Module nicht. Wer etwas anzeigt, meldet dort eine Funktion an (`beiSprachwechsel(…)`, `beiGithubDaten(…)`) und wird aufgerufen, sobald sich etwas ändert (Beobachter-Muster). Ein neuer Teil der Seite braucht so nur eine neue Datei und eine Zeile in `main.js`.
- **Beim Import passiert wenig.** Ein Modul sucht beim Laden nur seine Elemente im DOM und bereitet höchstens ein Element vor, das noch nicht auf der Seite steht (das `<dialog>` für den Bild-Zoom, die Zeile für den verschlüsselten Tresor). Ereignisse, Abrufe und sichtbare Änderungen beginnen erst mit der Start-Funktion (`starteMenu()`, `starteDiagramm()` …). Die Reihenfolge steht an einer Stelle, in `main.js`; `starteSprache()` läuft zuerst, weil es die deutschen Texte sichert, bevor ein anderes Modul das DOM verändert.
- **Gemeinsamer Zustand nur zum Lesen.** Die aktuelle Sprache und die GitHub-Daten sind als `export let` freigegeben: Andere Module sehen immer den aktuellen Wert, ändern kann ihn nur das Modul, dem er gehört.
- **D3 bleibt ein klassisches Skript vom CDN** und wird erst bei Bedarf geladen (siehe oben, «Diagramm mit D3.js»). Die Content Security Policy erlaubt Module nur von der eigenen Seite.

## Statistik mit Anmeldung

Die Seite zählt ihre Besuche selbst, ohne Google Analytics und ohne Cookies. Dazu gehören ein kleiner Client auf der Seite und ein eigener Server im Ordner `analytics/`.

- **Client.** `analytics-client.js` meldet vier Arten von Ereignissen: Seitenaufruf, Klick auf einen Link (nur als Kategorie, z. B. `github:GreenRoute`), Klick auf ein Element mit `data-analytics-event` (z. B. «Mehr erfahren») und die aktive Zeit beim Verlassen der Seite. Dazu kommen Gerätetyp, Browser und die Herkunft als Kategorie. Gesendet wird per `fetch()`, beim Verlassen per `navigator.sendBeacon()`. Es gibt keine Besucher-ID, und Adressen mit Parametern werden nie mitgeschickt. Wer «Do Not Track» oder Global Privacy Control eingeschaltet hat, wird nicht gezählt; mit `?analytics=off` schaltet man die Zählung im eigenen Browser ab.
- **Server.** Ein Cloudflare Worker (`analytics/backend/src/worker.js`) nimmt die Meldungen unter `/collect` entgegen. Er prüft den `Origin`-Header (nur `jonasbader7.github.io`); das hält fremde Websites ab, ist aber keine Anmeldung, denn ein Skript kann den Header frei setzen. Er lässt nur bekannte Werte zu (feste Listen und Muster, alles andere lehnt er ab) und zählt in einer D1-Datenbank (SQLite) pro Stunde zusammen. Alle Abfragen sind vorbereitete Anweisungen mit Platzhaltern, Eingaben landen nie direkt im SQL-Text. Ein täglicher Cron-Job löscht alte Einträge.
- **Authentifizierung.** Die Auswertung ist nur nach Anmeldung sichtbar. Das Passwort (Admin-Token) liegt als Secret auf dem Server und steht nirgends im Repository. Beim Anmelden vergleicht der Worker es zeitkonstant und setzt ein Sitzungs-Cookie aus Ablaufzeit, Zufallswert und einer Signatur mit HMAC-SHA-256 (`analytics/backend/src/dashboard-auth.js`). Das Cookie ist `Secure`, `HttpOnly` und `SameSite=Lax` und gilt 24 Stunden. Bei jeder Anfrage prüft der Worker Signatur und Ablauf; ein neues Token macht alle Sitzungen ungültig. An- und Abmelden gehen nur per POST von derselben Origin (Schutz vor CSRF). Skripte greifen stattdessen mit `Authorization: Bearer …` zu.
- **Dashboard.** `analytics/dashboard.html` stellt die Zahlen dar (Aufrufe, Klicks, Herkunft, Geräte, Verlauf). Auf GitHub Pages prüft die Datei nur, ob der Server erreichbar ist, und leitet dann zur geschützten Ansicht auf dem Worker weiter.
- **Tests.** `analytics/backend/tests/analytics.test.js` läuft mit dem Test-Runner von Node gegen eine echte SQLite-Datenbank: abgelehnte Meldungen und fremde Origins, signierte Sitzung (Ablauf, `HttpOnly`, Token-Wechsel), Anmeldung nur per POST von derselben Origin, und der Client hält sich an «Do Not Track».
- **Datenschutz.** Die Zähler enthalten keine IP-Adresse. Getrennt davon führt der Server ein Sicherheitsprotokoll mit der IP-Adresse pro Seitenaufruf, das nach 90 Tagen gelöscht wird und nicht mit Klicks verknüpft ist. Die Datenschutzseite nennt auch alle Dienste von Dritten (GitHub, jsDelivr, Web3Forms, GreenRoute-Vorschau) und jeden Eintrag im Local Storage. Alles dazu steht auf der Seite [Datenschutz & Analytics](https://jonasbader7.github.io/Portfoliopage/analytics/datenschutz.html), Einrichtung und Betrieb in `analytics/README.md`.

## Deployment

GitHub Pages veröffentlicht den Branch `main` automatisch. Nach einem Push dauert es ein bis zwei Minuten, bis die Änderung live ist.

Drei GitHub Actions laufen bei jedem Push und Pull Request:

| Action | Prüft |
|--------|-------|
| `html-check.yml` | `index.html`, `404.html` und `analytics/datenschutz.html` mit dem aktuellen W3C-Validator (`vnu-jar`) |
| `playwright.yml` | alle End-to-End-Tests in Chromium, als Desktop und als Handy; bei Fehlern mit Bericht als Artefakt |
| `analytics-check.yml` | Tests des Statistik-Backends (Ordner `analytics/`) |

## Tests

Die Tests in `tests/` steuern einen echten Browser mit Playwright, einmal als Desktop und einmal als Handy (Pixel 7):

| Datei | Was geprüft wird |
|-------|------------------|
| `startseite.spec.js` | Seite lädt ohne JavaScript-Fehler und ohne CSP-Verstoss; die CSP erlaubt weder Inline-JavaScript noch Inline-CSS und steht vor allen Ressourcen, im HTML steht kein `style`-Attribut; axe findet keine Verstösse gegen WCAG 2.2 AA (hell und dunkel); bei 320 px Breite kein seitlicher Bildlauf, auch mit allen Details offen; die Datentabelle unter dem Diagramm passt bei 320, 360 und 375 px ohne eigene Scrollleiste in die Karte, Grössen wie «1,1 MB» bleiben auf einer Zeile; ohne JavaScript bleibt alles erreichbar |
| `bedienung.spec.js` | Sprachwechsel (bleibt nach dem Neuladen, auch für Texte, die JavaScript setzt), Handy-Menü mit Escape und Fokus zurück, Projektdetails, Zeitachse (die Linie «heute» kreuzt bei keiner Breite von 320 bis 1440 px einen Text), Tresor, Balkenbreite im GreenRoute-Vergleich aus den Minuten, GreenRoute-Vorschau erst auf Klick, Bild-Zoom, Kontaktformular mit Fehlermeldungen und erfolgreichem Versand |
| `github.spec.js` | Pagination über den `Link`-Header, Sprachen nur für eigene Repos mit Code, Zwischenspeicher (beim zweiten Besuch keine Anfrage), Diagramm mit D3 samt Legende und Tabelle, Teilausfall, älterer Cache, lokale Auswahl, Rückkehr zu Live-Daten und Totalausfall, Tabelle statt Diagramm ohne D3 |
| `fehlerseite.spec.js` | Status 404, `noindex`, Design auch in tiefen Pfaden (keine fehlende Datei), Weg zurück zur Startseite, axe hell und dunkel |
| `qualitaet.spec.js` | Druckansicht (Details, Tresor und Tabelle sichtbar, Bedienelemente weg); Kontrast der Prozentzahlen im Diagramm hell und dunkel; Handy-Menü schliesst, wenn der Fokus es verlässt; Titel und Beschreibung in der gewählten Sprache; ungültige gespeicherte Sprache; schneller Doppelwechsel; Fehlermeldungen im Formular nach dem Sprachwechsel; Namen im Barrierefreiheitsbaum ohne Pfeilzeichen; Bild-Zoom mit Namen; nach «Mehr erfahren» führt die Tabulatortaste in die Details; Zeitachse mit einem Datum in der Zukunft |
| `datenschutz.spec.js` | Datenschutzseite im Design der Startseite: kein Inline-CSS, kein JavaScript (CSP `script-src 'none'`), Weg zurück, Links zum Abschalten der Zählung, 320 px ohne seitlichen Bildlauf, axe hell und dunkel |

GitHub, Web3Forms, jsDelivr und die GreenRoute-App sind in `tests/hilfen.js` nachgebaut (`page.route`). Die Tests laufen dadurch schnell, offline und unabhängig vom API-Limit. D3 kommt in den Tests aus `node_modules` in derselben Version; weil die Seite die Datei mit SRI lädt, prüft jeder Lauf nebenbei, dass der Hash im Code stimmt. `tests/server.js` liefert die Seite wie GitHub Pages unter `/Portfoliopage/` aus und antwortet auf unbekannte Adressen mit `404.html`.

**Core Web Vitals** (Live-Seite, 17.12.2026, Lighthouse 12.8, zwei Läufe; Labormessung, das Handy mit gedrosseltem 4G und vierfach gebremster CPU):

| Kennzahl | Handy | Desktop | «Gut» laut Google |
|----------|-------|---------|-------------------|
| LCP, grösstes Element sichtbar | 1,9–2,0 s | 0,5–0,8 s | bis 2,5 s |
| CLS, Verschieben des Layouts | 0 | 0,011 | bis 0,1 |
| TBT, blockierte Zeit (Ersatz für INP im Labor) | 0–20 ms | 0 ms | bis 200 ms |
| FCP, erster Inhalt sichtbar | 1,2–1,3 s | 0,4–0,5 s | bis 1,8 s |

- Das grösste Element ist auf dem Handy der Einleitungstext, auf dem Desktop das Porträt. Das Porträt kommt dank `fetchpriority="high"` und der kleinen Datei schnell; den Text bremsen vor allem die Schriften, deshalb sind die zwei wichtigsten vorgeladen und alle mit `font-display: swap` eingebunden.
- CLS bleibt nahe null, weil jedes Bild `width` und `height` trägt und der Browser den Platz reserviert, bevor das Bild da ist.
- INP lässt sich nur mit echten Besuchen messen. Für Felddaten aus Chrome (CrUX) hat die Seite zu wenige Besuche, darum steht hier TBT als Ersatz.

**Lighthouse** (Live-Seite, 8.12.2026):

| Gerät | Performance | Barrierefreiheit | Best Practices | SEO |
|-------|-------------|------------------|----------------|-----|
| Handy | 98 | 100 | 100 | 100 |
| Desktop | 100 | 100 | 100 | 100 |

## Lokal ansehen

Die Seite über einen lokalen Server öffnen, nicht per Doppelklick: `fetch()` und ES-Module funktionieren nicht mit `file://`. Am einfachsten mit dem Testserver, der die Seite wie GitHub Pages ausliefert (nur Node, keine Pakete nötig):

```bash
node tests/server.js
```

Danach http://localhost:4173/Portfoliopage/ im Browser öffnen. Es geht auch mit `python -m http.server 8000` (dann http://localhost:8000), solange der Server `.js`-Dateien als JavaScript ausliefert.

Tests lokal ausführen (Node 24):

```bash
npm install
npx playwright install chromium
npm test
```

Mit installiertem Microsoft Edge geht es ohne Browser-Download: `PW_CHANNEL=msedge npm test`.

## KI-Einsatz

Diese Seite ist zum grössten Teil mit Hilfe von KI entstanden, mit Claude Code (Anthropic).

- **Von der KI** stammt der grösste Teil des Codes (HTML, CSS, JavaScript, Tests, Statistik-Backend) und der grösste Teil dieser README. Commits, an denen Claude mitgeschrieben hat, tragen in der Nachricht die Zeile `Co-Authored-By: Claude …`.
- **Von mir** stammen die gezeigten Projekte, die Angaben zu meinem Werdegang, die Vorgaben, was die Seite zeigen und können soll, und der Entscheid, was übernommen und veröffentlicht wird.

## Bekannte Grenzen

- Web3Forms erlaubt in der Gratisversion 250 Nachrichten pro Monat.
- Die GitHub-API erlaubt ohne Anmeldung 60 Abfragen pro Stunde und IP-Adresse. Ein Besuch ohne Zwischenspeicher braucht eine Abfrage für die Liste und eine pro Repository mit Code (zurzeit sechs). Wer die Seite zum ersten Mal öffnet, während das Limit erreicht ist, sieht einen Hinweis statt der Liste und des Diagramms.
- Crawler lesen `robots.txt` nur im Wurzelverzeichnis einer Domain. Die Seite liegt im Unterordner `/Portfoliopage/`, deshalb wirkt die Datei erst mit einem eigenen Repository `jonasbader7.github.io` oder einer eigenen Domain. Bis dahin hält `noindex` die 404-Seite aus den Suchergebnissen, und die Sitemap kann direkt in der Google Search Console eingereicht werden.
- D3 kommt von jsDelivr. Ist das CDN nicht erreichbar, zeigt die Seite die Zahlen als Tabelle.
- GitHub Pages erlaubt keine eigenen HTTP-Header. Die CSP steht deshalb als Meta-Tag, und Regeln, die nur als Header wirken, fehlen: `frame-ancestors` (Schutz davor, dass eine fremde Seite das Portfolio einbettet) und ein Bericht über Verstösse (`report-to`).
- Die GreenRoute-Vorschau lädt die App von derselben Adresse (`jonasbader7.github.io`) und ohne `sandbox`. GreenRoute speichert Einstellungen im `localStorage` und läuft in einer Sandbox ohne `allow-same-origin` nicht; mit `allow-same-origin` und `allow-scripts` schützt eine Sandbox bei gleicher Adresse nichts mehr. Die CSP dieser Seite gilt im eingebetteten Fenster nicht, dort gelten die Regeln von GreenRoute: Seit dem 17.12.2026 hat GreenRoute eine eigene CSP und liefert die Kartenbibliothek MapLibre selbst aus, statt sie von cdnjs zu laden.
- GitHub Pages veröffentlicht `main` unabhängig davon, ob die Tests grün sind. Schutz bietet nur der Ablauf: Änderungen über Pull Requests und erst mit grünen Checks mergen.
- Die Tests ersetzen GitHub und Web3Forms durch Attrappen. Ändert ein Dienst sein Antwortformat, merken das die Tests nicht; die Seite zeigt dann ihren Fehlerzustand.
