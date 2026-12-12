/* Seitenleiste «Zuletzt auf GitHub»: die drei zuletzt bearbeiteten Repositories. */
import { t, datenstand, aktuelleSprache, sprachformat, beiSprachwechsel } from "./sprache.js";
import { githubDaten, githubFehler, beiGithubDaten } from "./github.js";

// Schreibt die Liste in der aktuellen Sprache (Datum im Format der Sprache)
function zeigeRepos() {
    const liste = document.querySelector("#repo-liste");
    if (githubDaten === null && !githubFehler) {
        return; // lädt noch, Platzhalter bleibt stehen
    }
    liste.innerHTML = "";
    const stand = document.querySelector("#repo-stand");
    stand.textContent = githubDaten ? datenstand(githubDaten) : "";
    stand.hidden = !stand.textContent;

    const repos = githubFehler ? [] : githubDaten.repos
        .slice()
        .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); })
        .slice(0, 3);

    if (repos.length === 0) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = githubFehler ? t("repo.error") : t("repo.empty");
        liste.append(li);
        return;
    }

    repos.forEach(function (repo) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = repo.html_url;
        // textContent statt innerHTML: Text von aussen wird nie als HTML ausgeführt
        link.textContent = repo.name;

        const datum = document.createElement("span");
        datum.textContent = " · " + new Date(repo.pushed_at).toLocaleDateString(sprachformat[aktuelleSprache]);

        li.append(link, datum);
        liste.append(li);
    });
}

export function starteRepoListe() {
    beiGithubDaten(zeigeRepos);
    beiSprachwechsel(zeigeRepos);
}
