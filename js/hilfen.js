/* Kleine Hilfen, die mehrere Module brauchen. */
import { aktuelleSprache, sprachformat } from "./sprache.js";

// Wer im Betriebssystem «weniger Bewegung» eingestellt hat, bekommt keine Animationen
export const wenigBewegung = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Zeitangabe wie «vor 3 Stunden» in der aktuellen Sprache
export function relativeZeit(iso) {
    const sekunden = (new Date(iso) - Date.now()) / 1000;
    const stufen = [["hour", 3600], ["day", 86400], ["week", 604800], ["month", 2629800], ["year", 31557600]];
    let einheit = "minute";
    let wert = sekunden / 60;
    stufen.forEach(function (stufe) {
        if (Math.abs(sekunden) >= stufe[1]) {
            einheit = stufe[0];
            wert = sekunden / stufe[1];
        }
    });
    return new Intl.RelativeTimeFormat(sprachformat[aktuelleSprache], { numeric: "auto" })
        .format(Math.round(wert), einheit);
}
