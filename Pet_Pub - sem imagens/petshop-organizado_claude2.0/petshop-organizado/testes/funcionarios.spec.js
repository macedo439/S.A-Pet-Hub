// Cinco funcionários padrão, funções, filtro por serviço, ocupados e folgas.
const { test, expect, abrir, entrarCliente, entrarEquipe, dados, irParaHorarios } = require("./apoio");

const nomesDe = (lista) => lista.map((f) => f.nome).sort();

test.describe("Funcionários", () => {
  test("os cinco funcionários padrão existem com suas funções", async ({ page }) => {
    await abrir(page, "index.html");
    const { staff } = await dados(page);
    expect(staff.map((f) => [f.nome, f.funcao])).toEqual([
      ["Pedro", "banhista"],
      ["Gabriel", "tosador"],
      ["Igor", "medicamentos"],
      ["Bryan", "veterinario"],
      ["Vitor", "tosador"],
    ]);
  });

  test("não duplica os funcionários ao reabrir e preserva quem já existia", async ({ page }) => {
    await abrir(page, "index.html");
    for (let i = 0; i < 3; i++) await page.reload();
    expect((await dados(page)).staff).toHaveLength(5);

    // Dados antigos (sem versão) com uma funcionária cadastrada: mantém e acrescenta os cinco uma vez.
    await page.evaluate(() => {
      const d = db();
      d.versao = undefined;
      d.staff = [{ id: "e1", nome: "Camila Souza", email: "camila@petshop.exemplo", senha: "camila123", cargo: "Banhista e tosadora" }];
      localStorage.setItem(DB, JSON.stringify(d));
    });
    await page.reload();
    await page.reload();
    const { staff } = await dados(page);
    expect(staff).toHaveLength(6);
    expect(staff.find((f) => f.id === "e1")).toMatchObject({ nome: "Camila Souza", funcao: "tosador" });
  });

  test("cadastro de funcionário exige a função e grava a escolhida", async ({ page }) => {
    await abrir(page, "equipe/cadastro.html");
    const opcoes = await page.locator("#funcao option").allInnerTexts();
    expect(opcoes).toEqual(expect.arrayContaining(["Banhista", "Tosador(a)", "Atendente de medicamentos", "Médico(a)-veterinário(a)"]));
    await page.fill("#nome", "Joana Lima");
    await page.fill("#email", "joana@petpub.exemplo");
    await page.fill("#senha", "joana1234");
    await page.fill("#codigo", "PETPUB2026");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/equipe\/cadastro\.html/); // bloqueado sem função
    await page.selectOption("#funcao", "banhista");
    await page.click('button[type="submit"]');
    await page.waitForURL(/equipe\/login\.html/);
    expect((await dados(page)).staff.find((f) => f.email === "joana@petpub.exemplo").funcao).toBe("banhista");
    // O cadastro de cliente não tem esse campo.
    await abrir(page, "cadastro.html");
    await expect(page.locator("#funcao")).toHaveCount(0);
  });

  test("cada serviço mostra só os funcionários compatíveis", async ({ page }) => {
    await entrarCliente(page);
    const compat = (id) => page.evaluate((id) => funcionariosCompativeis(db(), id).map((f) => f.nome).sort(), id);
    expect(await compat("s0")).toEqual(["Gabriel", "Pedro", "Vitor"]); // banho
    expect(await compat("s1")).toEqual(["Gabriel", "Vitor"]); // tosa
    expect(await compat("s3")).toEqual(["Bryan", "Igor"]); // medicamentos
    expect(await compat("s4")).toEqual(["Bryan"]); // consultas

    await irParaHorarios(page, { servico: "Tosa", pet: "Max" });
    await page.click('[data-acao="dia"][data-valor="2026-11-16"]');
    await expect(page.locator('[data-acao="func"]')).toHaveCount(2);
    await expect(page.locator(".staff-choices")).toContainText("Gabriel");
    await expect(page.locator(".staff-choices")).toContainText("Vitor");
    await expect(page.locator(".staff-choices")).not.toContainText("Pedro");
  });

  test("funcionário ocupado aparece cinza, desabilitado e com aviso", async ({ page }) => {
    await entrarCliente(page);
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    await page.click('[data-acao="dia"][data-valor="2026-11-12"]');
    await page.click('[data-acao="hora"][data-valor="09:30"]');
    const pedro = page.locator('[data-acao="func"][data-valor="f1"]');
    await expect(pedro).toBeDisabled();
    await expect(pedro).toContainText("Ocupado neste horário");
    await expect(pedro).toHaveClass(/indisponivel/);
    await expect(page.locator('[data-acao="func"][data-valor="f5"]')).toBeEnabled();
  });

  test("funcionário de folga aparece desabilitado e os demais continuam livres", async ({ page }) => {
    await entrarCliente(page);
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    await page.click('[data-acao="dia"][data-valor="2026-11-13"]');
    await expect(page.locator('[data-acao="func"][data-valor="f1"]')).toContainText("De folga");
    await page.click('[data-acao="hora"][data-valor="09:00"]');
    await expect(page.locator('[data-acao="func"][data-valor="f1"]')).toBeDisabled();
    await expect(page.locator('[data-acao="func"][data-valor="f2"]')).toBeEnabled();
  });

  test("a equipe cadastra folga e fechamento pela tela e eles valem no agendamento", async ({ page }) => {
    await entrarEquipe(page);
    await abrir(page, "equipe/calendario.html");
    await expect(page.locator("#lista-feriados")).toContainText("Dia da Consciência Negra");
    await page.selectOption("#fg-func", "f2");
    await page.fill("#fg-data", "2026-11-17");
    await page.fill("#fg-motivo", "Curso");
    await page.click('#form-folga button[type="submit"]');
    await expect(page.locator("#lista-folgas")).toContainText("Gabriel");
    await page.fill("#fc-data", "2026-11-18");
    await page.fill("#fc-motivo", "Inventário");
    await page.click('#form-fechamento button[type="submit"]');
    await expect(page.locator("#lista-fechamentos")).toContainText("Inventário");
    // Feriado não pode ser cadastrado de novo como fechamento.
    await page.fill("#fc-data", "2026-11-20");
    await page.fill("#fc-motivo", "Teste");
    await page.click('#form-fechamento button[type="submit"]');
    await expect(page.locator("#fc-data-erro")).toContainText("já está fechada");

    await page.click('[data-acao="sair"]');
    await entrarCliente(page);
    await irParaHorarios(page, { servico: "Tosa", pet: "Max" });
    await expect(page.locator('[data-valor="2026-11-18"]')).toBeDisabled();
    await page.click('[data-acao="dia"][data-valor="2026-11-17"]');
    await page.click('[data-acao="hora"][data-valor="09:00"]');
    await expect(page.locator('[data-acao="func"][data-valor="f2"]')).toContainText("De folga");
    await expect(page.locator('[data-acao="func"][data-valor="f5"]')).toBeEnabled();
  });
});
