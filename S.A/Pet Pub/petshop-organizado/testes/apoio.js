// Funções de apoio compartilhadas pelos testes.
const base = require("@playwright/test");
const path = require("path");
const { pathToFileURL } = require("url");

const RAIZ = path.resolve(__dirname, "..");
/* Relógio fixo: quarta-feira, 11/11/2026, 10h (horário de Brasília).
 * Datas usadas nos testes:
 *   qui 12/11 — Pedro (banho 09:00–10:00) e Gabriel (tosa 10:00–11:15) já ocupados pelos dados de exemplo
 *   sex 13/11 — Pedro de folga; Lucas tem tosa 14:00–15:15 com Vitor
 *   sáb 14/11 — fecha às 11h30 · dom 15/11 — fechado · seg 16/11 — dia normal · sex 20/11 — feriado */
const AGORA = new Date("2026-11-11T10:00:00-03:00");

const url = (pagina) => {
  const [arquivo, query] = pagina.split("?");
  return pathToFileURL(path.join(RAIZ, arquivo)).href + (query ? "?" + query : "");
};

/* Toda página de teste: relógio fixo, sem internet e falha se houver erro de JavaScript
 * ou se aparecer um alert/confirm nativo do navegador. */
const test = base.test.extend({
  page: async ({ page }, use) => {
    const erros = [],
      dialogos = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("dialog", (d) => {
      dialogos.push(d.message());
      d.dismiss();
    });
    await page.route(/^https?:/, (r) => r.abort());
    await page.clock.setFixedTime(AGORA);
    await use(page);
    base.expect(erros, "erros de JavaScript na página").toEqual([]);
    base.expect(dialogos, "diálogos nativos (alert/confirm)").toEqual([]);
  },
});
const { expect } = base;

async function abrir(page, pagina) {
  await page.goto(url(pagina));
}
async function entrarCliente(page, email = "lucas@email.com", senha = "lucas1234") {
  await abrir(page, "login.html");
  await page.fill("#email", email);
  await page.fill("#senha", senha);
  await page.click('button[type="submit"]');
  await page.waitForURL(/painel\.html/);
}
async function entrarEquipe(page, email = "pedro@petpub.exemplo", senha = "pedro1234") {
  await abrir(page, "equipe/login.html");
  await page.fill("#email", email);
  await page.fill("#senha", senha);
  await page.click('button[type="submit"]');
  await page.waitForURL(/agenda\.html/);
}
const dados = (page) => page.evaluate(() => db());

/* Insere um agendamento direto nos dados (para montar cenários). */
async function criarAgendamento(page, ag) {
  return page.evaluate((ag) => {
    const d = db(),
      sv = d.services.find((s) => s.id === ag.serviceId);
    const novo = { id: gerarId("a"), status: "Pendente", observacoes: "", duracao: sv.duracao, ...ag };
    d.appointments.push(novo);
    save(d);
    return novo.id;
  }, ag);
}

/* Faz um agendamento completo pela interface (pet → serviço → data/horário/profissional). */
async function agendarPelaTela(page, { servico, pet, data, hora, func }) {
  await abrir(page, "agendar.html");
  await page.click(`[data-acao="pet"]:has-text("${pet}")`);
  await page.click('[data-acao="avancar"]');
  await page.click(`[data-acao="servico"]:has-text("${servico}")`);
  await page.click('[data-acao="avancar"]');
  await page.click(`[data-acao="dia"][data-valor="${data}"]`);
  await page.click(`[data-acao="hora"][data-valor="${hora}"]`);
  await page.click(`[data-acao="func"][data-valor="${func}"]`);
  await page.click('[data-acao="confirmar"]');
  await page.waitForURL(/meus-agendamentos\.html/);
}

/* Vai até a etapa de data/horário do agendamento. */
async function irParaHorarios(page, { servico, pet }) {
  await abrir(page, "agendar.html");
  await page.click(`[data-acao="pet"]:has-text("${pet}")`);
  await page.click('[data-acao="avancar"]');
  await page.click(`[data-acao="servico"]:has-text("${servico}")`);
  await page.click('[data-acao="avancar"]');
}

module.exports = {
  test,
  expect,
  AGORA,
  url,
  abrir,
  entrarCliente,
  entrarEquipe,
  dados,
  criarAgendamento,
  agendarPelaTela,
  irParaHorarios,
};
