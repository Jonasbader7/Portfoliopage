// Kleiner Webserver nur für die Tests. Er liefert die Seite so aus wie GitHub Pages:
// unter /Portfoliopage/, und für jede unbekannte Adresse die eigene 404.html mit Status 404.
// Nur Node, keine weiteren Pakete. Start: node tests/server.js (Playwright startet ihn selbst).
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const WURZEL = path.resolve(__dirname, "..");
const PRAEFIX = "/Portfoliopage/";
const PORT = Number(process.env.PORT) || 4173;

const TYPEN = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".woff2": "font/woff2"
};

function sende(antwort, status, datei) {
    antwort.writeHead(status, { "Content-Type": TYPEN[path.extname(datei)] || "application/octet-stream" });
    fs.createReadStream(datei).pipe(antwort);
}

// Gibt die Datei zu einer Adresse zurück oder null, wenn es sie nicht gibt.
// Ordner der Entwicklung (node_modules, tests) liegen nicht auf GitHub Pages und bleiben hier gesperrt.
function findeDatei(pfad) {
    const relativ = pfad.slice(PRAEFIX.length);
    if (/^(node_modules|tests|test-results|playwright-report|\.git)(\/|$)/.test(relativ)) return null;
    let datei = path.join(WURZEL, relativ);
    if (!datei.startsWith(WURZEL)) return null; // kein Ausbruch mit ../
    if (fs.existsSync(datei) && fs.statSync(datei).isDirectory()) datei = path.join(datei, "index.html");
    return fs.existsSync(datei) && fs.statSync(datei).isFile() ? datei : null;
}

http.createServer(function (anfrage, antwort) {
    let pfad;
    try {
        pfad = decodeURIComponent(new URL(anfrage.url, "http://localhost").pathname);
    } catch (fehler) {
        pfad = "/";
    }
    // Wie GitHub Pages: /Portfoliopage ohne Schrägstrich leitet weiter
    if (pfad === "/" || pfad === "/Portfoliopage") {
        antwort.writeHead(301, { Location: PRAEFIX });
        antwort.end();
        return;
    }
    const datei = pfad.startsWith(PRAEFIX) ? findeDatei(pfad) : null;
    if (datei) {
        sende(antwort, 200, datei);
    } else {
        sende(antwort, 404, path.join(WURZEL, "404.html"));
    }
}).listen(PORT, function () {
    console.log("Testserver läuft: http://localhost:" + PORT + PRAEFIX);
});
