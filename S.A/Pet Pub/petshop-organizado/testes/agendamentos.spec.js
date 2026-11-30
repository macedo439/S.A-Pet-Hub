// Regras de agendamento: duração, capacidade por funcionário, cliente, sábado,
// feriados, folgas, vencidos e remarcação.
const { test, expect, abrir, entrarCliente, entrarEquipe, dados, criarAgendamento, agendarPelaTela, irParaHorarios } = require("./apoio");

const validar = (page, dadosAg) => page.evaluate((x) => validarAgendamento(db(), x), dadosAg);
const LUCAS = { clientId: "c1", petId: "p1" };

test.describe("Agendamentos", () => {
  test.beforeEach(async ({ page }) => entrarCliente(page));

  test("agendamento normal grava profissional e duração real", async ({ page }) => {
    await agendarPelaTela(page, { servico: "Banho completo", pet: "Max", data: "2026-11-16", hora: "10:00", func: "f1" });
    await expect(page.locator(".toast.sucesso")).toContainText("confirmado");
    const a = (await dados(page)).appointments.find((x) => x.date === "2026-11-16" && x.clientId === "c1");
    expect(a).toMatchObject({ time: "10:00", staffId: "f1", duracao: 60, status: "Pendente", serviceId: "s0" });
    await expect(page.locator(".appointment", { hasText: "16/11/2026" })).toContainText("10:00 às 11:00");
  });

  test("o mesmo funcionário não aceita horários que se sobrepõem", async ({ page }) => {
    // Pedro já tem banho 09:00–10:00 na quinta (dados de exemplo).
    const r = await validar(page, { ...LUCAS, serviceId: "s2", staffId: "f1", date: "2026-11-12", time: "09:30" });
    expect(r.ok).toBe(false);
    expect(r.msg).toContain("Pedro");
    const ok = await validar(page, { ...LUCAS, serviceId: "s2", staffId: "f1", date: "2026-11-12", time: "10:00" });
    expect(ok.ok).toBe(true); // começa exatamente quando o anterior termina
  });

  test("dois funcionários atendem clientes diferentes no mesmo horário", async ({ page }) => {
    // Ana tem banho com Pedro às 09:00 de quinta; Lucas marca banho às 09:00 com Gabriel.
    await agendarPelaTela(page, { servico: "Banho completo", pet: "Max", data: "2026-11-12", hora: "09:00", func: "f2" });
    const ags = (await dados(page)).appointments.filter((a) => a.date === "2026-11-12" && a.time === "09:00");
    expect(ags.map((a) => [a.clientId, a.staffId]).sort()).toEqual([["c1", "f2"], ["c2", "f1"]]);
  });

  test("o mesmo pet não tem dois atendimentos ao mesmo tempo; outro pet do cliente pode", async ({ page }) => {
    await criarAgendamento(page, { ...LUCAS, serviceId: "s0", staffId: "f5", date: "2026-11-16", time: "09:00" });
    // Mesmo pet (Max), outro profissional: bloqueado.
    const mesmoPet = await validar(page, { ...LUCAS, serviceId: "s2", staffId: "f1", date: "2026-11-16", time: "09:30" });
    expect(mesmoPet.ok).toBe(false);
    expect(mesmoPet.msg).toContain("Max já tem um atendimento");
    // Outro pet do mesmo cliente (Luna), outro profissional: permitido.
    const outroPet = await validar(page, { clientId: "c1", petId: "p2", serviceId: "s2", staffId: "f1", date: "2026-11-16", time: "09:30" });
    expect(outroPet.ok).toBe(true);

    await irParaHorarios(page, { servico: "Corte de unhas", pet: "Max" });
    await page.click('[data-acao="dia"][data-valor="2026-11-16"]');
    const b = page.locator('[data-acao="hora"][data-valor="09:30"]');
    await expect(b).toBeDisabled();
    await expect(b).toHaveAttribute("aria-label", /Max já tem um atendimento/);
    await expect(page.locator('[data-acao="hora"][data-valor="10:00"]')).toBeEnabled();
  });

  test("a duração real do serviço define ocupação e último horário", async ({ page }) => {
    // Gabriel faz tosa 10:00–11:15 na quinta: às 11:00 está ocupado, às 11:30 está livre.
    const s = (hora) =>
      page.evaluate((h) => situacaoFuncionario(db(), "f2", "2026-11-12", h, 60).codigo, hora);
    expect(await s("11:00")).toBe("ocupado");
    expect(await s("11:30")).toBe("ok");
    const ultimos = await page.evaluate(() => ({
      banho: horariosDeInicio(db(), "2026-11-16", 60).at(-1),
      tosa: horariosDeInicio(db(), "2026-11-16", 75).at(-1),
      unhas: horariosDeInicio(db(), "2026-11-16", 20).at(-1),
    }));
    expect(ultimos).toEqual({ banho: "17:00", tosa: "16:30", unhas: "17:30" });
  });

  test("sábado: todo atendimento termina até 11h30", async ({ page }) => {
    const grade = await page.evaluate(() => ({
      banho: horariosDeInicio(db(), "2026-11-14", 60),
      tosa: horariosDeInicio(db(), "2026-11-14", 75),
      unhas: horariosDeInicio(db(), "2026-11-14", 20),
    }));
    expect(grade.banho.at(-1)).toBe("10:30");
    expect(grade.tosa.at(-1)).toBe("10:00");
    expect(grade.unhas.at(-1)).toBe("11:00");
    const r = await validar(page, { ...LUCAS, serviceId: "s0", staffId: "f1", date: "2026-11-14", time: "11:00" });
    expect(r.ok).toBe(false);
    expect(r.msg).toContain("11h30");

    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    await page.click('[data-acao="dia"][data-valor="2026-11-14"]');
    await expect(page.locator("#horarios .notice")).toContainText("fechamos às 11h30");
    await expect(page.locator('[data-acao="hora"][data-valor="11:00"]')).toHaveCount(0);
  });

  test("feriados, domingos e fechamentos bloqueiam a data", async ({ page }) => {
    await page.evaluate(() => {
      const d = db();
      d.fechamentos.push({ id: "t1", date: "2026-11-19", motivo: "Reforma" });
      save(d);
    });
    for (const [data, trecho] of [["2026-11-20", "Consciência Negra"], ["2026-11-15", "domingos"], ["2026-11-19", "Reforma"]]) {
      const r = await validar(page, { ...LUCAS, serviceId: "s0", staffId: "f1", date: data, time: "09:00" });
      expect(r.ok).toBe(false);
      expect(r.msg).toContain(trecho);
    }
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    const feriado = page.locator('[data-valor="2026-11-20"]');
    await expect(feriado).toBeDisabled();
    await expect(feriado).toHaveAttribute("aria-label", /Sexta-feira, 20 de novembro de 2026, indisponível: Feriado: Dia da Consciência Negra/);
  });

  test("folga individual bloqueia só aquele funcionário", async ({ page }) => {
    const comPedro = await validar(page, { ...LUCAS, serviceId: "s0", staffId: "f1", date: "2026-11-13", time: "09:00" });
    expect(comPedro.ok).toBe(false);
    expect(comPedro.msg).toContain("folga");
    const comGabriel = await validar(page, { ...LUCAS, serviceId: "s0", staffId: "f2", date: "2026-11-13", time: "09:00" });
    expect(comGabriel.ok).toBe(true);
  });

  test("pendentes com horário já encerrado viram 'Não realizado'", async ({ page }) => {
    const d0 = await dados(page);
    expect(d0.appointments.find((a) => a.id === "a5")).toMatchObject({ status: "Não realizado", vencido: true });
    // Insere um pendente que terminou hoje às 09:00 e um futuro.
    await page.evaluate(() => {
      const d = db();
      d.appointments.push(
        { id: "v1", clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f5", date: "2026-11-11", time: "08:00", duracao: 60, status: "Pendente", observacoes: "" },
        { id: "v2", clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f5", date: "2026-11-11", time: "09:30", duracao: 60, status: "Pendente", observacoes: "" },
        { id: "v3", clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f5", date: "2026-11-02", time: "09:00", duracao: 60, status: "Cancelado", observacoes: "" },
      );
      localStorage.setItem(DB, JSON.stringify(d));
    });
    await page.reload();
    const d = await dados(page);
    expect(d.appointments.find((a) => a.id === "v1").status).toBe("Não realizado");
    expect(d.appointments.find((a) => a.id === "v2").status).toBe("Pendente"); // termina 10:30, ainda não passou
    expect(d.appointments.find((a) => a.id === "v3").status).toBe("Cancelado");
    expect(d.appointments.find((a) => a.id === "a2").status).toBe("Concluído");

    await page.click('.sidebar [data-acao="sair"]');
    await entrarEquipe(page); // a agenda abre no dia de hoje (11/11)
    await expect(page.locator("tr.row-vencido")).toHaveCount(1);
    await expect(page.locator("tr.row-vencido .tag-vencido")).toHaveText("Vencido");
  });

  test("remarcação respeita as regras e atualiza o mesmo agendamento", async ({ page }) => {
    // a6: Lucas, tosa de sexta 13/11 14:00 com Vitor.
    await abrir(page, "meus-agendamentos.html");
    await page.click('.appointment:has-text("Tosa") a:has-text("Remarcar")');
    await expect(page.locator("#reserva-resumo")).toContainText("Horário atual");
    // Sábado: tosa (75 min) só até 10:00.
    await page.click('[data-acao="dia"][data-valor="2026-11-14"]');
    await expect(page.locator('[data-acao="hora"][data-valor="10:30"]')).toHaveCount(0);
    // Quinta 10:30: Gabriel ocupado (tosa até 11:15), Vitor livre.
    await page.click('[data-acao="dia"][data-valor="2026-11-12"]');
    await page.click('[data-acao="hora"][data-valor="10:30"]');
    await expect(page.locator('[data-acao="func"][data-valor="f2"]')).toBeDisabled();
    await page.click('[data-acao="func"][data-valor="f5"]');
    await page.click('[data-acao="confirmar"]');
    await page.waitForURL(/meus-agendamentos\.html/);
    await expect(page.locator(".toast.sucesso")).toContainText("remarcado");
    const d = await dados(page);
    const a6 = d.appointments.find((a) => a.id === "a6");
    expect(a6).toMatchObject({ date: "2026-11-12", time: "10:30", staffId: "f5", status: "Pendente" });
    expect(a6.remarcacoes).toHaveLength(1);
    expect(d.appointments.filter((a) => a.clientId === "c1" && a.status === "Pendente")).toHaveLength(1);
  });

  test("remarcar pode sobrepor o próprio horário antigo, mas não vale para vencidos", async ({ page }) => {
    const r = await validar(page, { clientId: "c1", petId: "p2", serviceId: "s1", staffId: "f5", date: "2026-11-13", time: "14:30", ignorarId: "a6" });
    expect(r.ok).toBe(true);
    await abrir(page, "agendar.html?remarcar=a5");
    await expect(page.locator("#booking-root")).toContainText("Não é possível remarcar");
    await abrir(page, "meus-agendamentos.html");
    await expect(page.locator('.appointment:has-text("Banho completo") a:has-text("Remarcar")')).toHaveCount(0);
  });
});
