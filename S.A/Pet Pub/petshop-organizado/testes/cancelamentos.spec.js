// Exclusão de contas e cancelamento com motivo obrigatório, avisos persistentes
// e liberação de horários. Datas: relógio fixo em qua 11/11/2026 10h (apoio.js).
const { test, expect, abrir, entrarCliente, entrarEquipe, dados, criarAgendamento, irParaHorarios } = require("./apoio");

const sair = (page) => page.click('.sidebar [data-acao="sair"]');
const modal = (page) => page.locator(".modal[role=dialog]");
const confirmarBtn = (page) => page.locator('.modal button:has-text("Confirmar cancelamento")');
const irParaDia = async (page, avancos) => {
  for (let i = 0; i < avancos; i++) await page.click('[data-acao="dia"][data-valor="1"]');
};

test.describe("Exclusão de conta", () => {
  test("1 e 9 — cliente exclui a conta 30 min antes do banho das 17h: cancela futuros, avisa e preserva histórico", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-11-11T16:30:00-03:00"));
    await entrarCliente(page);
    await criarAgendamento(page, { id: "b17", clientId: "c1", petId: "p1", serviceId: "s0", staffId: "f1", date: "2026-11-11", time: "17:00" });
    await abrir(page, "minha-conta.html");
    await expect(page.locator(".zona-perigo")).toContainText("Zona de perigo");
    await page.click('[data-acao="excluir-conta"]');
    await expect(modal(page)).toContainText("2 agendamento(s) futuro(s)");
    await page.click('.modal button:has-text("Voltar")');
    expect((await dados(page)).clients.find((c) => c.id === "c1").ativo).not.toBe(false);

    await page.click('[data-acao="excluir-conta"]');
    await page.click('.modal button:has-text("Confirmar exclusão")');
    await page.waitForURL(/index\.html/);
    await expect(page.locator(".toast")).toContainText("Sua conta foi excluída");

    const d = await dados(page);
    expect(d.clients.find((c) => c.id === "c1")).toMatchObject({ ativo: false });
    const b17 = d.appointments.find((a) => a.id === "b17");
    expect(b17.status).toBe("Cancelado");
    expect(b17.cancelamento).toMatchObject({ origem: "exclusao-cliente", por: "sistema", usuarioId: "c1" });
    expect(b17.cancelamento.motivo).toContain("foi excluída");
    expect(d.appointments.find((a) => a.id === "a6").status).toBe("Cancelado");
    expect(d.appointments.find((a) => a.id === "a5").status).toBe("Não realizado"); // histórico intacto
    expect(d.pets.filter((p) => p.owner === "c1").every((p) => p.ativo === false)).toBe(true);
    expect(d.notificacoes.filter((n) => n.para.tipo === "equipe").map((n) => n.para.id).sort()).toEqual(["f1", "f5"]);

    // Conta excluída não entra mais.
    await abrir(page, "login.html");
    await page.fill("#email", "lucas@email.com");
    await page.fill("#senha", "lucas1234");
    await page.click('button[type="submit"]');
    await expect(page.locator("#feedback")).toContainText("foi excluída");

    // Pedro vê o aviso, o selo e o histórico.
    await entrarEquipe(page);
    await expect(page.locator("[data-badge-avisos]").first()).toHaveText("1");
    await expect(page.locator(".avisos")).toContainText("exclusão da conta do cliente");
    await expect(page.locator("tbody")).toContainText("Cancelado automaticamente — exclusão da conta do cliente");
    await abrir(page, "equipe/historico.html");
    await expect(page.locator("tbody tr", { hasText: "Max" })).toHaveCount(2); // vencido antigo + cancelado
  });

  test("2 — funcionário exclui a conta: 3 atendimentos cancelados, clientes avisados, some da lista", async ({ page }) => {
    await entrarCliente(page); // só para carregar os dados
    await criarAgendamento(page, { clientId: "c2", petId: "p3", serviceId: "s0", staffId: "f5", date: "2026-11-16", time: "09:00" });
    await criarAgendamento(page, { clientId: "c3", petId: "p4", serviceId: "s1", staffId: "f5", date: "2026-11-17", time: "10:00" });
    await sair(page);
    await entrarEquipe(page, "vitor@petpub.exemplo", "vitor1234");
    await abrir(page, "equipe/conta.html");
    await page.click('[data-acao="excluir-conta"]');
    await expect(modal(page)).toContainText("3 agendamento(s) futuro(s)");
    await expect(modal(page)).toContainText("não são transferidos");
    await page.click('.modal button:has-text("Confirmar exclusão")');
    await page.waitForURL(/equipe\/login\.html/);

    const d = await dados(page);
    const doVitor = d.appointments.filter((a) => a.staffId === "f5");
    expect(doVitor.filter((a) => a.status === "Cancelado" && a.cancelamento.origem === "exclusao-funcionario")).toHaveLength(3);
    expect(doVitor.find((a) => a.id === "a3").status).toBe("Concluído"); // passado preservado
    expect(d.notificacoes.filter((n) => n.para.tipo === "cliente").map((n) => n.para.id).sort()).toEqual(["c1", "c2", "c3"]);
    expect(await page.evaluate(() => funcionariosCompativeis(db(), "s0").map((f) => f.nome))).toEqual(["Gabriel", "Pedro"]);

    // Cliente avisado.
    await entrarCliente(page, "ana@email.com", "ana123456");
    await abrir(page, "meus-agendamentos.html");
    await expect(page.locator(".avisos")).toContainText("o profissional responsável deixou a equipe");

    // A equipe pode marcar de novo com outro profissional.
    await sair(page);
    await entrarEquipe(page);
    const cancelado = d.appointments.find((a) => a.clientId === "c2" && a.staffId === "f5");
    await abrir(page, `equipe/atendimento.html?id=${cancelado.id}`);
    await page.click('[data-acao="reagendar"]');
    await page.fill("#rg-data", "2026-11-16");
    await page.dispatchEvent("#rg-data", "change");
    await page.selectOption("#rg-hora", "09:00");
    await page.dispatchEvent("#rg-hora", "change");
    await page.selectOption("#rg-prof", "f2");
    await page.click('.modal button:has-text("Confirmar novo agendamento")');
    await expect(page.locator(".toast.sucesso")).toContainText("Novo agendamento criado");
    const d2 = await dados(page);
    const novo = d2.appointments.find((a) => a.reagendadoDe === cancelado.id);
    expect(novo).toMatchObject({ staffId: "f2", date: "2026-11-16", time: "09:00", status: "Pendente" });
    expect(d2.notificacoes.some((n) => n.para.id === "c2" && n.tipo === "reagendamento")).toBe(true);
  });
});

test.describe("Cancelamento pelo cliente", () => {
  test("3, 4 e 8 — motivo obrigatório, funcionário vê 'Cancelado pelo cliente' e o motivo, e tudo persiste", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "meus-agendamentos.html");
    await page.click('.appointment:has-text("Tosa") [data-acao="cancelar"]');
    await expect(modal(page).locator("h2")).toHaveText("Cancelar agendamento");
    await expect(modal(page)).toContainText("Luna");
    await expect(page.locator("#motivo-cancelamento")).toHaveAttribute("placeholder", "Informe o motivo do cancelamento...");
    await expect(confirmarBtn(page)).toBeDisabled();
    await page.fill("#motivo-cancelamento", "      ");
    await expect(confirmarBtn(page)).toBeDisabled();
    await page.fill("#motivo-cancelamento", "Vou viajar no fim de semana");
    await expect(confirmarBtn(page)).toBeEnabled();
    await confirmarBtn(page).click();
    await expect(page.locator(".toast.sucesso")).toContainText("profissional responsável foi avisado");
    const a6 = (await dados(page)).appointments.find((a) => a.id === "a6");
    expect(a6.status).toBe("Cancelado");
    expect(a6.cancelamento).toMatchObject({ origem: "cliente", por: "cliente", motivo: "Vou viajar no fim de semana", usuarioId: "c1", usuarioNome: "Lucas Martins" });
    expect(a6.cancelamento.em).toBeTruthy();
    await expect(page.locator(".appointment", { hasText: "Tosa" })).toContainText("Cancelado por você");

    // Persistência: recarrega e entra de novo nas duas contas.
    await page.reload();
    await expect(page.locator(".appointment", { hasText: "Tosa" })).toContainText("Cancelado por você");
    await sair(page);
    await entrarEquipe(page, "vitor@petpub.exemplo", "vitor1234");
    await expect(page.locator(".avisos")).toContainText("Cancelado pelo cliente");
    await irParaDia(page, 2); // sex 13/11
    const linha = page.locator("tbody tr", { hasText: "Luna" });
    await expect(linha).toContainText("Cancelado pelo cliente");
    await expect(linha).not.toContainText("Vou viajar"); // o motivo não polui a listagem
    await linha.locator('[data-acao="detalhes-cancelamento"]').click();
    for (const t of ["Lucas Martins", "Luna", "Tosa", "Vitor", "Vou viajar no fim de semana", "Cliente"]) await expect(modal(page)).toContainText(t);
    await page.click('.modal button:has-text("Fechar")');
    await page.click('.avisos [data-acao="marcar-aviso-lido"]');
    await expect(page.locator("[data-badge-avisos]").first()).toBeHidden();
    await page.reload();
    await expect(page.locator(".avisos-anteriores")).toContainText("Avisos anteriores (1)");
  });
});

test.describe("Cancelamento pela equipe", () => {
  test("5, 6 e 7 — motivo obrigatório, cliente avisado e lê o motivo, horário liberado", async ({ page }) => {
    await entrarEquipe(page);
    await irParaDia(page, 1); // qui 12/11: Ana (Luna) 09:00 com Pedro
    const linha = page.locator("tbody tr", { hasText: "Ana Paula" });
    await linha.locator('[data-acao="cancelar-atendimento"]').click();
    await expect(modal(page).locator("h2")).toHaveText("Cancelar atendimento");
    await expect(modal(page)).toContainText("Ana Paula");
    await expect(confirmarBtn(page)).toBeDisabled();
    await page.fill("#motivo-cancelamento", "   ");
    await expect(confirmarBtn(page)).toBeDisabled();
    await page.fill("#motivo-cancelamento", "Falta de energia na loja");
    await confirmarBtn(page).click();
    await expect(page.locator(".toast.sucesso")).toContainText("cliente foi avisado");
    await expect(linha).toContainText("Cancelado pela equipe");
    await expect(linha.locator('[data-acao="cancelar-atendimento"]')).toHaveCount(0);
    const a0 = (await dados(page)).appointments.find((a) => a.id === "a0");
    expect(a0.cancelamento).toMatchObject({ origem: "equipe", por: "equipe", motivo: "Falta de energia na loja", usuarioId: "f1" });

    await sair(page);
    await entrarCliente(page, "ana@email.com", "ana123456");
    await expect(page.locator("[data-badge-avisos]").first()).toHaveText("1");
    await abrir(page, "meus-agendamentos.html");
    await expect(page.locator(".avisos")).toContainText("Seu atendimento foi cancelado pela equipe da Pet Pub.");
    const card = page.locator(".appointment", { hasText: "Banho completo" }).first();
    await expect(card).toContainText("Seu atendimento foi cancelado pela equipe da Pet Pub.");
    await card.locator('[data-acao="detalhes-cancelamento"]').click();
    for (const t of ["Luna", "Banho completo", "Pedro", "Falta de energia na loja", "12 de novembro"]) await expect(modal(page)).toContainText(t);
    await page.click('.modal button:has-text("Fechar")');

    // 7 — o horário das 09:00 com Pedro voltou a ficar livre para outro cliente.
    await sair(page);
    await entrarCliente(page);
    await irParaHorarios(page, { pet: "Max", servico: "Banho completo" });
    await page.click('[data-acao="dia"][data-valor="2026-11-12"]');
    await page.click('[data-acao="hora"][data-valor="09:00"]');
    await expect(page.locator('[data-acao="func"][data-valor="f1"]')).toBeEnabled();
  });

  test("a primeira ação vence: cancelamento concorrente é recusado sem trocar o motivo", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "meus-agendamentos.html");
    await page.click('.appointment:has-text("Tosa") [data-acao="cancelar"]');
    await page.fill("#motivo-cancelamento", "Motivo do cliente");
    // Enquanto o modal está aberto, a equipe cancela o mesmo atendimento.
    await page.evaluate(() => {
      const d = db();
      cancelarAgendamento(d, "a6", { origem: "equipe", motivo: "Motivo da equipe", usuario: { tipo: "equipe", id: "f2", nome: "Gabriel" } });
      save(d);
    });
    await confirmarBtn(page).click();
    await expect(page.locator(".toast.erro")).toContainText("já foi cancelado");
    const a6 = (await dados(page)).appointments.find((a) => a.id === "a6");
    expect(a6.cancelamento).toMatchObject({ origem: "equipe", motivo: "Motivo da equipe" });
    const segunda = await page.evaluate(() => cancelarAgendamento(db(), "a6", { origem: "cliente", motivo: "Outra vez", usuario: {} }));
    expect(segunda.ok).toBe(false);
  });
});

test.describe("Compatibilidade", () => {
  test("cancelamentos antigos ganham registro e nenhum aviso é criado na migração", async ({ page }) => {
    await abrir(page, "index.html");
    await page.evaluate(() => {
      const d = db();
      d.versao = 3;
      delete d.notificacoes;
      d.appointments.find((a) => a.id === "a2").status = "Cancelado";
      localStorage.setItem(DB, JSON.stringify(d));
    });
    await page.reload();
    await page.reload();
    const d = await dados(page);
    expect(d.versao).toBe(4);
    expect(d.notificacoes).toEqual([]);
    expect(d.appointments.find((a) => a.id === "a2").cancelamento).toMatchObject({ origem: "legado" });
  });

  test("e-mail de conta excluída pode ser usado num novo cadastro", async ({ page }) => {
    await entrarCliente(page);
    await page.evaluate(() => {
      const d = db();
      excluirContaCliente(d, "c1");
      save(d);
      localStorage.removeItem(SESSION);
    });
    await abrir(page, "cadastro.html");
    await page.fill("#nome", "Lucas Martins");
    await page.fill("#email", "lucas@email.com");
    await page.locator("#telefone").pressSequentially("47991234567");
    await page.fill("#senha", "novaConta1");
    await page.click('button[type="submit"]');
    await page.waitForURL(/cadastro-pet\.html/);
    const contas = (await dados(page)).clients.filter((c) => c.email === "lucas@email.com");
    expect(contas.map((c) => c.ativo !== false)).toEqual([false, true]);
  });
});
