// Configuração dos testes do Pet Pub.
// As páginas são abertas direto do arquivo (file://), como quem dá dois cliques no index.html.
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.js/,
  timeout: 30000,
  fullyParallel: true,
  reporter: [["list"], ["html", { open: "never", outputFolder: "relatorio" }]],
  use: {
    browserName: "chromium",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    viewport: { width: 1280, height: 860 },
    trace: "retain-on-failure",
  },
});
