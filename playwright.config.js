// Einstellungen für die End-to-End-Tests mit Playwright (Ordner tests/).
// Jeder Test läuft zweimal: als Desktop-Browser und als Handy (Pixel 7, Touch, schmaler Bildschirm).
// Lokal: npm install, dann npx playwright install chromium, dann npm test.
// Mit installiertem Edge geht es ohne Download: PW_CHANNEL=msedge npm test
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "tests",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),   // ein vergessenes test.only lässt die Action scheitern
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
    use: {
        // Wie auf GitHub Pages liegt die Seite unter /Portfoliopage/ (tests/server.js)
        baseURL: "http://localhost:4173/Portfoliopage/",
        channel: process.env.PW_CHANNEL || undefined,
        locale: "de-CH",
        trace: "retain-on-failure"
    },
    projects: [
        { name: "desktop", use: { ...devices["Desktop Chrome"] } },
        { name: "handy", use: { ...devices["Pixel 7"] } }
    ],
    webServer: {
        command: "node tests/server.js",
        url: "http://localhost:4173/Portfoliopage/",
        reuseExistingServer: !process.env.CI
    }
});
