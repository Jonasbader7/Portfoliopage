/* Footer: aktuelles Jahr und die Ortszeit in Bern, jede Minute aktualisiert. */

const bernZeit = document.querySelector("#bern-zeit");
const bernFormat = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich",
    hour: "2-digit",
    minute: "2-digit"
});

function zeigeBernZeit() {
    const jetzt = new Date();
    bernZeit.textContent = bernFormat.format(jetzt);
    bernZeit.dateTime = jetzt.toISOString();
    // Genau zum nächsten Minutenwechsel wieder aktualisieren
    setTimeout(zeigeBernZeit, 60000 - (jetzt.getTime() % 60000) + 50);
}

export function starteFooter() {
    document.querySelector("#year").textContent = new Date().getFullYear();
    zeigeBernZeit();
}
