/* Kontaktformular: Eingaben prüfen und über den Dienst Web3Forms senden. */
import { t, beiSprachwechsel } from "./sprache.js";

// Web3Forms leitet das Formular per E-Mail weiter. Der Zugangsschlüssel steht als verstecktes Feld
// im HTML, damit das Formular auch ohne JavaScript funktioniert. Er darf öffentlich sein:
// er erlaubt nur, Nachrichten an die hinterlegte Adresse zu schicken.
const formular = document.querySelector("#kontaktformular");
const WEB3FORMS_KEY = formular.elements.access_key.value;
const statusText = document.querySelector("#formular-status");
const sendenKnopf = formular.querySelector("button[type=submit]");
const felder = formular.querySelectorAll("input:not(.honeypot):not([type=hidden]), textarea");

// Kurz genug für «Bitte um Rückruf», lang genug gegen versehentliches Absenden
const MIN_NACHRICHT = 10;

// Prüfregeln: pro Feld eine Funktion, die eine Fehlermeldung oder "" zurückgibt
const regeln = {
    name: function (wert) {
        return wert.length < 2 ? t("err.name") : "";
    },
    email: function (wert) {
        // einfaches Muster: etwas@etwas.etwas
        const muster = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        return muster.test(wert) ? "" : t("err.email");
    },
    nachricht: function (wert) {
        return wert.length < MIN_NACHRICHT ? t("err.message").replace("{n}", wert.length) : "";
    }
};

// Ein Feld prüfen und die Meldung darunter anzeigen
function pruefeFeld(feld) {
    const meldung = regeln[feld.name](feld.value.trim());
    document.querySelector("#" + feld.id + "-fehler").textContent = meldung;
    feld.classList.toggle("is-invalid", meldung !== "");
    feld.setAttribute("aria-invalid", meldung !== "");
    return meldung === "";
}

// Welcher Status gerade steht (Schlüssel), damit er beim Sprachwechsel mitübersetzt wird
let statusSchluessel = "";

function zeigeStatus(schluessel, istFehler) {
    statusSchluessel = schluessel;
    statusText.textContent = t(schluessel);
    statusText.classList.toggle("is-error", istFehler);
    statusText.hidden = false;
}

export function starteFormular() {
    // Ohne JavaScript prüft der Browser selbst (required, type=email). Mit JavaScript übernimmt dieses
    // Modul, damit die Meldungen einheitlich aussehen und übersetzt sind.
    formular.noValidate = true;

    // Sprachwechsel: angezeigte Fehlermeldungen und den Status in der neuen Sprache neu schreiben
    beiSprachwechsel(function () {
        felder.forEach(function (feld) {
            if (feld.classList.contains("is-invalid")) pruefeFeld(feld);
        });
        if (!statusText.hidden && statusSchluessel) {
            statusText.textContent = t(statusSchluessel);
        }
    });

    felder.forEach(function (feld) {
        // Prüfen, sobald man das Feld verlässt
        feld.addEventListener("blur", function () {
            pruefeFeld(feld);
        });
        // Ein angezeigter Fehler verschwindet, sobald die Eingabe stimmt
        feld.addEventListener("input", function () {
            if (feld.classList.contains("is-invalid")) {
                pruefeFeld(feld);
            }
        });
    });

    formular.addEventListener("submit", async function (event) {
        event.preventDefault(); // Seite nicht neu laden

        // 1. Alle Felder prüfen, beim ersten Fehler dorthin springen
        let erstesFehlerfeld = null;
        felder.forEach(function (feld) {
            if (!pruefeFeld(feld) && erstesFehlerfeld === null) {
                erstesFehlerfeld = feld;
            }
        });
        if (erstesFehlerfeld !== null) {
            statusText.hidden = true;
            erstesFehlerfeld.focus();
            return;
        }

        // 2. An Web3Forms senden
        sendenKnopf.disabled = true;
        zeigeStatus("form.sending", false);

        try {
            const antwort = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                // Hängt der Dienst, nach 15 Sekunden abbrechen statt ewig «Wird gesendet …» zu zeigen
                signal: "timeout" in AbortSignal ? AbortSignal.timeout(15000) : undefined,
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify({
                    access_key: WEB3FORMS_KEY,
                    subject: "Neue Nachricht über das Portfolio",
                    from_name: "Portfolio Jonas Bader",
                    // formular.elements.name statt formular.name: formular.name wäre das name-Attribut des Formulars
                    name: formular.elements.name.value.trim(),
                    email: formular.elements.email.value.trim(),
                    message: formular.elements.nachricht.value.trim(),
                    botcheck: formular.elements.botcheck.checked
                })
            });
            const resultat = await antwort.json();
            if (!resultat.success) {
                throw new Error(resultat.message);
            }

            zeigeStatus("form.success", false);
            formular.reset();
        } catch (fehler) {
            zeigeStatus("form.fail", true);
        } finally {
            sendenKnopf.disabled = false; // Knopf in jedem Fall wieder freigeben
        }
    });
}
