# Portfolio Jonas Bader

Persönliche Portfolio-Seite, entstanden im Modul Web Engineering (EWEB) an der BFH.

**Live:** https://jonasbader7.github.io/Portfoliopage/

## Aufbau

| Datei | Inhalt |
|-------|--------|
| `index.html` | Struktur und Inhalt: Header, Hero, Seitenleiste (`aside`), Über mich mit Werdegang, Projekte und weitere Arbeiten, Kompetenzen, Kontakt, Footer |
| `styles.css` | Gestaltung: Design-Tokens als CSS-Variablen (hell und dunkel), Flexbox, Grid mit `grid-template-areas`, Media Queries (Mobile First) |
| `script.js` | Verhalten: Sprachwechsel, Menü, Projektdetails aufklappen, GreenRoute-Live-Vorschau, GitHub-API, Diagramm «Woraus meine Projekte bestehen» (D3.js), Formular, Lesefortschritt, aktiver Menüpunkt, Einblenden beim Scrollen, «Tresor» für Projekt Transparenz (in Arbeit) |
| `404.html` | Fehlerseite im Seitendesign für Adressen, die es nicht gibt (GitHub Pages zeigt sie automatisch) |
| `robots.txt`, `sitemap.xml` | Regeln für Crawler und Liste der Seiten für Suchmaschinen |
| `lang/en.json`, `lang/fr.json` | Übersetzungen ins Englische und Französische (Deutsch steht direkt im HTML) |
| `fonts/` | Schriften Inter, Inter Tight und JetBrains Mono als variable WOFF2-Dateien (Lizenz in `fonts/LIZENZ.md`) |
| `img/` | Bilder als WebP (Porträt, Projekt-Screenshots), Favicon; die JPG-Originale von Porträt und GreenRoute bleiben für die Link-Vorschau |

## Gestaltung

- **Typografie trägt das Design.** Grosse, eng gesetzte Titel in Inter Tight, Fliesstext in Inter, kleine Etiketten (Rolle, Projektart, Tags, Abschnittsnummern) in JetBrains Mono. Die Abschnittsnummern «01», «02» … entstehen per CSS-Zähler.
- **Eine Akzentfarbe.** Warmer Papierton, dunkle «Tinte» und Petrol als einzige Akzentfarbe. Alle Farben stehen als Tokens in `:root`; der dunkle Modus folgt der Geräteeinstellung (`prefers-color-scheme`) und tauscht nur die Tokens.
- **Spürbare Interaktionen.** Knöpfe geben beim Klicken nach, Pfeile rücken beim Überfahren nach, das Plus beim Aufklappen dreht sich zum ×, Karten heben sich leicht an (nur mit Maus, `@media (hover: hover)`). Wer weniger Bewegung eingestellt hat (`prefers-reduced-motion`), bekommt keine Animationen.
- **Schriften selbst ausgeliefert.** Keine Anfrage an Google Fonts; das ist schneller und gibt keine Daten an Dritte weiter. Die zwei wichtigsten Schriften werden mit `<link rel="preload">` früh geladen.
- **Werdegang als Zeitachse.** Jede Station trägt Beginn und Ende als Dezimaljahr (`data-von`, `data-bis`). `script.js` berechnet daraus die Achse, die Linie «heute» und bei laufenden Stationen den Anteil bis heute; Position und Breite der Balken rechnet das CSS mit `calc()`. So sieht man Überschneidungen (Bank neben Studium, Nebenjob neben Passerelle und Physik). Ohne JavaScript bleibt eine normale Liste.

## Technologieentscheidungen

- **Nur HTML, CSS und JavaScript, ohne Framework.** Die Seite ist statisch und klein. Ein Framework wie React würde mehr Komplexität bringen, aber keinen Nutzen.
- **Mobile First.** Die Grundregeln gelten fürs Handy. Ab 768 px (Tablet) und 1024 px (Desktop) ergänzen Media Queries das Layout.
- **Details auf Klick.** Die Projektkarten zeigen zuerst nur das Wichtigste. Mehr Tiefe gibt es mit «Mehr erfahren», damit die Seite ruhig bleibt.
- **GreenRoute-Vorschau erst auf Klick.** Die eingebettete GreenRoute-App ist gross und wird deshalb erst geladen, wenn jemand sie öffnen will.
- **GitHub-Daten: alle Seiten, kombiniert, zwischengespeichert.** `script.js` holt die öffentlichen Repositories über die GitHub-API mit `per_page=100` und folgt dem `Link`-Header (`rel="next"`), bis keine Seite mehr kommt (höchstens zehn Seiten). Danach fragt es für jedes eigene Repository parallel (`Promise.all`) den Endpunkt `/languages` ab und verbindet beide Antworten zu einem Datensatz. Diesen speichert es eine Stunde im `localStorage` (`github-daten-v4`). So reicht das Limit der API (60 Abfragen pro Stunde und IP-Adresse) auch, wenn viele Personen im selben Netz die Seite öffnen. Ist GitHub nicht erreichbar, erscheinen die zuletzt gespeicherten Daten. Seitenleiste, Diagramm und «Tresor» lesen alle aus demselben Datensatz, deshalb gibt es pro Besuch nur eine Abfragerunde. Lade-, Leer- und Fehlerzustand werden angezeigt.
- **Diagramm mit D3.js.** Unter «Kompetenzen» zeigt ein gestapeltes 100-%-Balkendiagramm, aus welchen Programmiersprachen jedes Projekt besteht (Anteil am Code in Bytes, `d3.stack` mit `d3.stackOffsetExpand`). D3 wird erst geladen, wenn das Diagramm in die Nähe des Sichtfelds kommt (`IntersectionObserver`), und zwar in Version 7.9.2 mit Subresource Integrity: Ändert jemand die Datei auf dem CDN, lädt der Browser sie nicht. Bei einer neuen Breite zeichnet ein `ResizeObserver` das Diagramm neu. Die Legende hebt eine Sprache hervor (Klick heftet sie an), ein Tooltip zeigt die Bytes pro Sprache, und mit der Tastatur erreicht man jeden Balken.
- **Farben, die auch bei Farbsehschwäche funktionieren.** Jede Sprache hat eine feste Farbe, egal an welcher Stelle sie steht, und die Reihenfolge der Farben ist so gewählt, dass Nachbarn auch bei Rot-Grün-Schwäche unterscheidbar bleiben. Für den dunklen Modus gibt es eigene, abgestimmte Werte. Prozentzahlen stehen nur im Balken, wenn sie hineinpassen. Wer das Diagramm nicht sehen kann, öffnet «Daten als Tabelle anzeigen»; dieselbe Tabelle erscheint, wenn D3 nicht geladen werden kann.
- **Reihenfolge im HTML.** Der Hauptinhalt steht vor der Seitenleiste, damit Tastatur und Screenreader ihn zuerst erreichen; auf dem Desktop setzt `grid-template-areas` die Leiste nach links.
- **Bilder als WebP.** Gleiche Bildqualität, rund ein Viertel weniger Daten als JPG/PNG (Screenshots verlustfrei). Das Porträt gibt es in zwei Grössen: `srcset` und `sizes` lassen Handy und Tablet nur die kleine Datei laden (6 statt 41 KB), und `fetchpriority="high"` holt es als grösstes Element im Sichtfeld zuerst. Bilder weiter unten laden erst beim Scrollen (`loading="lazy"`).
- **Link-Vorschau.** Open-Graph-Tags liefern Titel, Text und Bild, wenn der Link auf LinkedIn, WhatsApp oder Teams geteilt wird.
- **Gefunden werden.** Titel (58 Zeichen) und Beschreibung passen in die Trefferliste von Suchmaschinen, ohne abgeschnitten zu werden. `rel="canonical"` nennt die eine gültige Adresse. Strukturierte Daten (JSON-LD, `ProfilePage` mit einer `Person` als `mainEntity`) sagen Suchmaschinen und KI-Suchen direkt, wem die Seite gehört, was die Person studiert und wo ihr Code liegt. `sitemap.xml` listet die Seiten mit Änderungsdatum; das Analytics-Dashboard und die 404-Seite tragen `noindex`.
- **Eigene 404-Seite.** Wer eine falsche Adresse eintippt, landet nicht auf der grauen Standardseite von GitHub, sondern auf einer Seite im gleichen Design mit Weg zurück zur Startseite, kurz auch auf Englisch und Französisch. Weil GitHub Pages sie für jeden falschen Pfad zeigt, auch für tiefe wie `/Portfoliopage/a/b`, beginnen alle Pfade darin mit `/Portfoliopage/`.
- **Drei Sprachen.** Elemente mit `data-i18n` erhalten beim Sprachwechsel den Text aus `lang/*.json`, die per `fetch()` geladen wird. Die gewählte Sprache wird im Browser gespeichert.
- **Kontaktformular über Web3Forms.** Eine statische Seite kann keine E-Mails verschicken. Das Formular sendet die Eingaben deshalb per `fetch()` an Web3Forms, das sie per E-Mail weiterleitet. Der Zugangsschlüssel darf öffentlich sein, die Mailadresse steht nicht im Code.
- **Sicherheit.** Text aus der GitHub-API wird mit `textContent` eingefügt, nie mit `innerHTML`. Die einzige Datei von einem fremden Server (D3 von jsDelivr) ist per `integrity`-Hash abgesichert. Ein unsichtbares Honeypot-Feld hält einfache Spam-Bots ab.

## Deployment

GitHub Pages veröffentlicht den Branch `main` automatisch. Nach einem Push dauert es ein bis zwei Minuten, bis die Änderung live ist.

Eine GitHub Action (`.github/workflows/html-check.yml`) prüft bei jedem Push mit dem aktuellen W3C-Validator (`vnu-jar`), ob `index.html` und `404.html` valides HTML sind.

## Lokal ansehen

Wegen `fetch()` die Seite über einen lokalen Server öffnen, nicht per Doppelklick:

```bash
python -m http.server 8000
```

Danach http://localhost:8000 im Browser öffnen.

## Bekannte Grenzen

- Web3Forms erlaubt in der Gratisversion 250 Nachrichten pro Monat.
- Die GitHub-API erlaubt ohne Anmeldung 60 Abfragen pro Stunde und IP-Adresse. Ein Besuch ohne Zwischenspeicher braucht eine Abfrage für die Liste und eine pro Repository mit Code (zurzeit sechs). Wer die Seite zum ersten Mal öffnet, während das Limit erreicht ist, sieht einen Hinweis statt der Liste und des Diagramms.
- Crawler lesen `robots.txt` nur im Wurzelverzeichnis einer Domain. Die Seite liegt im Unterordner `/Portfoliopage/`, deshalb wirkt die Datei erst mit einem eigenen Repository `jonasbader7.github.io` oder einer eigenen Domain. Bis dahin sorgen die `noindex`-Tags dafür, dass Dashboard und 404-Seite nicht in Suchmaschinen erscheinen, und die Sitemap kann direkt in der Google Search Console eingereicht werden.
- D3 kommt von jsDelivr. Ist das CDN nicht erreichbar, zeigt die Seite die Zahlen als Tabelle.
