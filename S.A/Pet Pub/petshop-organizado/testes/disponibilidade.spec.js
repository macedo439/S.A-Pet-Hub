// Disponibilidade por profissional (terça, 17/11/2026). Habilitados para banho no
// projeto: Pedro (banhista), Gabriel e Vitor (tosadores). Bryan é veterinário e
// não faz banho, por isso não entra nestes cenários.
const { test, expect, entrarCliente, dados, criarAgendamento, agendarPelaTela, irParaHorarios } = require("./apoio");

const DIA = "2026-11-17";
const hora = (page, h) => page.locator(`[data-acao="hora"][data-valor="${h}"]`);
const prof = (page, id) => page.locator(`[data-acao="func"][data-valor="${id}"]`);
const validar = (page, x) => page.evaluate((x) => validarAgendamento(db(), x), x);

test.describe("Disponibilidade por profissional", () => {
  test.beforeEach(async ({ page }) => {
    await entrarCliente(page);
    // Tobbie: segundo cachorro do Lucas (mesmo cliente do Max).
    await page.evaluate(() => {
      const d = db();
      d.pets.push({ id: "pT", owner: "c1", nome: "Tobbie", tipo: "Cachorro", raca: "Beagle", pesoKg: 10, idade: null, foto: null, ativo: true });
      save(d);
    });
  });

  test("1 e 5 — Pedro ocupado não bloqueia o horário; mesmo cliente marca outro pet com Vitor", async ({ page }) => {
    await agendarPelaTela(page, { pet: "Max", servico: "Banho completo", data: DIA, hora: "09:00", func: "f1" });
    await irParaHorarios(page, { pet: "Tobbie", servico: "Banho completo" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await expect(hora(page, "09:00")).toBeEnabled();
    await hora(page, "09:00").click();
    await expect(prof(page, "f1")).toBeDisabled();
    await expect(prof(page, "f1")).toContainText("Ocupado neste horário");
    await expect(prof(page, "f1")).toHaveClass(/indisponivel/);
    await expect(prof(page, "f5")).toBeEnabled();
    await expect(prof(page, "f2")).toBeEnabled();
    await prof(page, "f5").click();
    await page.click('[data-acao="confirmar"]');
    await page.waitForURL(/meus-agendamentos\.html/);
    const ags = (await dados(page)).appointments.filter((a) => a.date === DIA && a.time === "09:00");
    expect(ags.map((a) => [a.petId, a.staffId]).sort()).toEqual([["p1", "f1"], ["pT", "f5"]]);
  });

  test("2 — dois ocupados: horário continua selecionável com o terceiro", async ({ page }) => {
    await criarAgendamento(page, { clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f1", date: DIA, time: "09:00" });
    await criarAgendamento(page, { clientId: "c3", petId: "p4", serviceId: "s0", staffId: "f5", date: DIA, time: "09:00" });
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await hora(page, "09:00").click();
    await expect(prof(page, "f1")).toBeDisabled();
    await expect(prof(page, "f5")).toBeDisabled();
    await expect(prof(page, "f2")).toBeEnabled();
    await prof(page, "f2").click();
    await expect(page.locator('[data-acao="confirmar"]')).toBeEnabled();
  });

  test("3 — todos ocupados (ou de folga): só então o horário fica indisponível", async ({ page }) => {
    for (const [c, p, f] of [["c2", "p3", "f1"], ["c3", "p4", "f5"], ["c4", "p5", "f2"]])
      await criarAgendamento(page, { clientId: c, petId: p, serviceId: "s0", staffId: f, date: DIA, time: "09:00" });
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await expect(hora(page, "09:00")).toBeDisabled();
    await expect(hora(page, "09:00")).toHaveAttribute("aria-label", /Nenhum profissional disponível/);
    await expect(hora(page, "09:30")).toBeDisabled(); // banhos de 60 min ainda em andamento
    await expect(hora(page, "10:00")).toBeEnabled();

    // Folga de todos os habilitados em outro dia: dia sem horários livres.
    await page.evaluate(() => {
      const d = db();
      ["f1", "f2", "f5"].forEach((id, i) => d.folgas.push({ id: "t" + i, staffId: id, date: "2026-11-18", motivo: "Teste" }));
      save(d);
    });
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await expect(page.locator('[data-acao="dia"][data-valor="2026-11-18"]')).toBeDisabled();
    const r = await validar(page, { clientId: "c1", petId: "p1", serviceId: "s0", staffId: "f1", date: "2026-11-18", time: "09:00" });
    expect(r.msg).toContain("de folga");
  });

  test("4 — duração real: tosa de 75 min deixa só o profissional dela ocupado às 10h", async ({ page }) => {
    // Gabriel faz tosa 09:00–10:15 (Pedro é banhista e não faz tosa).
    await criarAgendamento(page, { clientId: "c3", petId: "p4", serviceId: "s1", staffId: "f2", date: DIA, time: "09:00" });
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await hora(page, "10:00").click();
    await expect(prof(page, "f2")).toBeDisabled();
    await expect(prof(page, "f2")).toContainText("Atendendo das 09:00 às 10:15");
    await expect(prof(page, "f1")).toBeEnabled();
    await expect(prof(page, "f5")).toBeEnabled();
    await hora(page, "10:30").click();
    await expect(prof(page, "f2")).toBeEnabled(); // às 10:30 a tosa já terminou
  });

  test("6 — o mesmo pet não tem dois atendimentos simultâneos, nem com outro profissional", async ({ page }) => {
    await agendarPelaTela(page, { pet: "Max", servico: "Banho completo", data: DIA, hora: "09:00", func: "f1" });
    const r = await validar(page, { clientId: "c1", petId: "p1", serviceId: "s2", staffId: "f5", date: DIA, time: "09:00" });
    expect(r.ok).toBe(false);
    expect(r.msg).toContain("Max já tem um atendimento das 09:00 às 10:00");
    await irParaHorarios(page, { pet: "Max", servico: "Corte de unhas" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await expect(hora(page, "09:00")).toBeDisabled();
    await expect(hora(page, "09:30")).toBeDisabled();
    await expect(hora(page, "10:00")).toBeEnabled();
  });

  test("7 — confirmação confere de novo: profissional ocupado no meio do caminho é recusado", async ({ page }) => {
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await page.click(`[data-acao="dia"][data-valor="${DIA}"]`);
    await hora(page, "09:00").click();
    await prof(page, "f5").click();
    // Outra pessoa marca o Vitor no mesmo período antes da confirmação.
    await criarAgendamento(page, { clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f5", date: DIA, time: "08:30" });
    await page.click('[data-acao="confirmar"]');
    await expect(page.locator(".toast.erro")).toContainText("Vitor não está disponível nesse horário");
    await expect(page.locator(".toast.erro")).toContainText("Escolha outro profissional");
    await expect(page).toHaveURL(/agendar\.html/);
    await expect(prof(page, "f5")).toBeDisabled();
    await expect(page.locator('[data-acao="confirmar"]')).toBeDisabled(); // a escolha foi desfeita
    await expect(hora(page, "09:00")).toBeEnabled(); // Pedro e Gabriel seguem livres
    expect((await dados(page)).appointments.some((a) => a.petId === "p1" && a.date === DIA)).toBe(false);
  });

  test("confirmação também recusa profissional sem a função e serviço fora do expediente", async ({ page }) => {
    const bryan = await validar(page, { clientId: "c1", petId: "p1", serviceId: "s0", staffId: "f4", date: DIA, time: "09:00" });
    expect(bryan.msg).toContain("não realiza o serviço");
    const tarde = await validar(page, { clientId: "c1", petId: "p1", serviceId: "s1", staffId: "f2", date: DIA, time: "17:00" });
    expect(tarde.msg).toContain("terminaria depois do fechamento");
  });
});
