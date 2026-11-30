// Catálogo por animal: serviços adequados, banho excepcional, separação dos
// quelônios, profissionais habilitados, disponibilidade e área da equipe.
const { test, expect, abrir, entrarCliente, entrarEquipe, dados, agendarPelaTela } = require("./apoio");

const idsPara = (page, pet) => page.evaluate((p) => servicosParaPet(db(), p).map((s) => s.id).sort(), pet);
const validar = (page, x) => page.evaluate((x) => validarAgendamento(db(), x), x);

test.describe("Serviços por animal", () => {
  test("cada animal recebe só o catálogo adequado", async ({ page }) => {
    await abrir(page, "index.html");
    const caoGato = ["s0", "s1", "s2", "s3", "s4", "s5"];
    expect(await idsPara(page, { tipo: "Cachorro" })).toEqual(caoGato);
    expect(await idsPara(page, { tipo: "Gato" })).toEqual(caoGato);
    expect(await idsPara(page, { tipo: "Ave" })).toEqual(["av-banho", "av-orientacao", "av-penas", "av-unhas"]);
    expect(await idsPara(page, { tipo: "Coelho", pelagem: "curta" })).toEqual(["co-escovacao", "co-localizada", "co-pelagem", "co-unhas"]);
    expect(await idsPara(page, { tipo: "Coelho", pelagem: "longa" })).toContain("co-pelo-longo");
    expect(await idsPara(page, { tipo: "Porquinho-da-índia", pelagem: "longa" })).toEqual(["pq-banho-excepcional", "pq-escovacao", "pq-localizada", "pq-pelo-longo", "pq-unhas"]);
    expect(await idsPara(page, { tipo: "Porquinho-da-índia", pelagem: "sem-pelo" })).toEqual(["pq-banho-excepcional", "pq-localizada", "pq-unhas"]);
    expect(await idsPara(page, { tipo: "Quelônio", habitat: "aquatico" })).toEqual(["qa-ambiente", "qa-orientacao", "qu-avaliacao"]);
    expect(await idsPara(page, { tipo: "Quelônio", habitat: "terrestre" })).toEqual(["qt-carapaca", "qt-higiene", "qt-recinto", "qu-avaliacao"]);
    expect(await idsPara(page, { tipo: "Hamster", pelagem: "curta" })).toEqual(["hm-areia", "hm-escovacao", "hm-localizada", "hm-orientacao"]);
  });

  test("coelhos e hamsters não têm banho com água; termos corretos para quelônios", async ({ page }) => {
    await abrir(page, "index.html");
    const nomes = await page.evaluate(() => ({
      coelho: servicosParaPet(db(), { tipo: "Coelho", pelagem: "longa" }).map((s) => s.nome),
      hamster: servicosParaPet(db(), { tipo: "Hamster", pelagem: "longa" }).map((s) => s.nome),
      todos: db().services.map((s) => `${s.nome} ${s.descricao || ""} ${(s.regras || []).join(" ")}`).join(" "),
    }));
    expect(nomes.coelho.filter((n) => /banho/i.test(n))).toEqual([]);
    expect(nomes.hamster.filter((n) => /banho/i.test(n))).toEqual(["Banho de areia"]);
    expect(nomes.todos).not.toMatch(/casco/i);
    expect(nomes.todos).toMatch(/carapaça/);
    const r = await validar(page, { clientId: "c3", petId: "p9", serviceId: "s0", staffId: "f1", date: "2026-11-16", time: "09:00" });
    expect(r.ok).toBe(false);
    expect(r.msg).toContain("não é oferecido para um coelho");
  });

  test("todo serviço ativo tem ao menos um profissional habilitado", async ({ page }) => {
    await abrir(page, "index.html");
    const semEquipe = await page.evaluate(() =>
      db().services.filter((s) => s.ativo !== false && !funcionariosCompativeis(db(), s.id).length).map((s) => s.id),
    );
    expect(semEquipe).toEqual([]);
    const aves = await page.evaluate(() => funcionariosCompativeis(db(), "av-banho").map((f) => f.nome));
    expect(aves).toEqual(["Igor", "Vitor"]);
    const pequenos = await page.evaluate(() => funcionariosCompativeis(db(), "hm-areia").map((f) => f.nome));
    expect(pequenos).toEqual(["Gabriel", "Pedro"]);
  });

  test("coelho de pelo longo: tela mostra só serviços de coelho e as orientações", async ({ page }) => {
    await entrarCliente(page, "carlos@email.com", "carlos123");
    await abrir(page, "agendar.html");
    await page.click('[data-acao="pet"]:has-text("Pipoca")');
    await page.click('[data-acao="avancar"]');
    await expect(page.locator('[data-acao="servico"]')).toHaveCount(5);
    await expect(page.locator("#etapa")).toContainText("Escovação especializada para pelos longos");
    await expect(page.locator("#etapa")).not.toContainText("Banho completo");
    await expect(page.locator(".aviso-animal")).toContainText("não recebem banho por imersão");
    // Trocar para o cachorro limpa a escolha incompatível.
    await page.click('[data-acao="servico"]:has-text("Corte de unhas")');
    await page.click('[data-acao="voltar"]');
    await page.click('[data-acao="pet"]:has-text("Thor")');
    await page.click('[data-acao="avancar"]');
    await expect(page.locator('[data-acao="servico"].selected')).toHaveCount(0);
  });

  test("banho excepcional do porquinho-da-índia exige indicação e motivo", async ({ page }) => {
    await entrarCliente(page, "fernanda@email.com", "fernanda123");
    const semMotivo = await validar(page, { clientId: "c4", petId: "p10", serviceId: "pq-banho-excepcional", staffId: "f1", date: "2026-11-16", time: "10:00" });
    expect(semMotivo.ok).toBe(false);
    await abrir(page, "agendar.html");
    await page.click('[data-acao="pet"]:has-text("Bolota")');
    await page.click('[data-acao="avancar"]');
    await page.click('[data-acao="servico"]:has-text("Banho excepcional")');
    const continuar = page.locator('[data-acao="avancar"]');
    await expect(page.locator("#servico-equipe")).toContainText("Pouca água");
    await expect(continuar).toBeDisabled();
    await page.check("#exc-confirma");
    await page.fill("#exc-motivo", "sujo");
    await expect(continuar).toBeDisabled();
    await page.fill("#exc-motivo", "Pelagem embolada e suja de urina");
    await expect(continuar).toBeEnabled();
    await continuar.click();
    await page.click('[data-acao="dia"][data-valor="2026-11-16"]');
    await page.click('[data-acao="hora"][data-valor="10:00"]');
    await page.click('[data-acao="func"][data-valor="f1"]');
    await page.click('[data-acao="confirmar"]');
    await page.waitForURL(/meus-agendamentos\.html/);
    const a = (await dados(page)).appointments.find((x) => x.serviceId === "pq-banho-excepcional");
    expect(a).toMatchObject({ staffId: "f1", duracao: 40, justificativa: "Pelagem embolada e suja de urina" });
  });

  test("aves: serviços próprios, aviso sobre bico/asas e profissionais habilitados", async ({ page }) => {
    await entrarCliente(page, "ana@email.com", "ana123456");
    await abrir(page, "agendar.html");
    await page.click('[data-acao="pet"]:has-text("Kiwi")');
    await page.click('[data-acao="avancar"]');
    await expect(page.locator('[data-acao="servico"]')).toHaveCount(4);
    await expect(page.locator(".aviso-animal")).toContainText("aparagem de bico nem corte de asas");
    await page.click('[data-acao="servico"]:has-text("Banho assistido")');
    await expect(page.locator("#servico-equipe")).toContainText("nunca é forçada");
    await page.click('[data-acao="avancar"]');
    await page.click('[data-acao="dia"][data-valor="2026-11-16"]');
    await page.click('[data-acao="hora"][data-valor="09:00"]');
    await expect(page.locator('[data-acao="func"]')).toHaveCount(2);
    await expect(page.locator(".staff-choices")).toContainText("Igor");
    await expect(page.locator(".staff-choices")).toContainText("Vitor");
  });

  test("tartaruga aquática e jabuti recebem serviços diferentes", async ({ page }) => {
    await entrarCliente(page, "roberto@email.com", "roberto123");
    await page.evaluate(() => {
      const d = db();
      d.pets.push({ id: "pAq", owner: "c5", nome: "Nadadora", tipo: "Quelônio", raca: "Cágado-de-barbicha", habitat: "aquatico", origemLegalDeclarada: true, pesoKg: 1, idade: 4, ativo: true });
      save(d);
    });
    const servicosDe = async (nome) => {
      await abrir(page, "agendar.html");
      await page.click(`[data-acao="pet"]:has-text("${nome}")`);
      await page.click('[data-acao="avancar"]');
      return page.locator('[data-acao="servico"] b').allInnerTexts();
    };
    const jabuti = await servicosDe("Lenta");
    const aquatica = await servicosDe("Nadadora");
    expect(jabuti).toContain("Higienização superficial da carapaça");
    expect(jabuti).not.toContain("Higienização do ambiente aquático (aquaterrário até 60 L)");
    expect(aquatica).toContain("Higienização do ambiente aquático (aquaterrário até 60 L)");
    expect(aquatica).not.toContain("Higienização superficial da carapaça");
    expect(jabuti).toContain("Avaliação visual da carapaça");
    expect(aquatica).toContain("Avaliação visual da carapaça");
  });

  test("duração e disponibilidade continuam valendo para os novos serviços", async ({ page }) => {
    await entrarCliente(page, "roberto@email.com", "roberto123");
    await agendarPelaTela(page, { pet: "Lenta", servico: "Orientação sobre higiene do recinto", data: "2026-11-16", hora: "09:00", func: "f3" });
    const sit = await page.evaluate(() => ({
      igor: situacaoFuncionario(db(), "f3", "2026-11-16", "09:00", 20).codigo, // Igor ocupado 09:00–09:30
      igorDepois: situacaoFuncionario(db(), "f3", "2026-11-16", "09:30", 20).codigo,
      vitor: situacaoFuncionario(db(), "f5", "2026-11-16", "09:00", 20).codigo,
    }));
    expect(sit).toEqual({ igor: "ocupado", igorDepois: "ok", vitor: "ok" });
  });
});

test.describe("Área da equipe com novos animais", () => {
  test.beforeEach(async ({ page }) => entrarEquipe(page));

  test("pets: filtro por tipo e espécie com nome científico", async ({ page }) => {
    await abrir(page, "equipe/pets.html");
    await expect(page.locator(".stats-animais .stat")).toHaveCount(7);
    await page.selectOption("#filtro-tipo-pet", "Quelônio");
    await expect(page.locator("#pets-tabela tbody tr")).toHaveCount(1);
    await expect(page.locator("#pets-tabela")).toContainText("Jabuti-piranga");
    await expect(page.locator("#pets-tabela")).toContainText("Chelonoidis carbonarius");
    await expect(page.locator("#pets-tabela")).toContainText("Origem legal declarada");
    await page.selectOption("#filtro-tipo-pet", "Todos");
    await page.fill("#busca-pet", "fernanda");
    await expect(page.locator("#pets-tabela")).toContainText("Bolota");
  });

  test("catálogo por animal, especializações e edição de preço/ativação", async ({ page }) => {
    await abrir(page, "equipe/servicos.html");
    await expect(page.locator(".equipe-card:has-text('Igor') .tag")).toHaveText(["Higiene de aves", "Higiene de quelônios"]);
    const hamster = page.locator(".catalogo-grupo", { hasText: "Hamster" });
    await expect(hamster).toContainText("Banho de areia");
    await hamster.locator('[data-acao="editar-servico"][data-valor="hm-areia"]').click();
    await page.fill("#sv-preco", "0");
    await page.click('.modal button:has-text("Salvar")');
    await expect(page.locator("#sv-erro")).toContainText("preço");
    await page.fill("#sv-preco", "32,50");
    await page.click('.modal button:has-text("Salvar")');
    await expect(page.locator(".toast.sucesso")).toContainText("atualizado");
    expect((await dados(page)).services.find((s) => s.id === "hm-areia").preco).toBe(32.5);

    await page.locator('[data-acao="editar-servico"][data-valor="hm-orientacao"]').click();
    await page.uncheck("#sv-ativo");
    await page.click('.modal button:has-text("Salvar")');
    const ids = await page.evaluate(() => servicosParaPet(db(), { tipo: "Hamster", pelagem: "curta" }).map((s) => s.id));
    expect(ids).not.toContain("hm-orientacao");
  });

  test("agenda e histórico filtram por animal e mostram a espécie", async ({ page }) => {
    await page.click('[data-acao="dia"][data-valor="1"]'); // quinta 12/11
    await expect(page.locator("tbody")).toContainText("Cachorro");
    await page.selectOption("#filtro-animal", "Gato");
    await expect(page.locator("tbody tr")).toHaveCount(1); // Luna da Ana
    await abrir(page, "equipe/historico.html");
    await page.selectOption("#filtro-animal-hist", "Ave");
    await expect(page.locator(".empty")).toContainText("Nenhum atendimento");
  });

  test("cadastro de funcionário com especialização", async ({ page }) => {
    await page.click('.sidebar [data-acao="sair"]');
    await abrir(page, "equipe/cadastro.html");
    await page.fill("#nome", "Lia Prado");
    await page.fill("#email", "lia@petpub.exemplo");
    await page.selectOption("#funcao", "banhista");
    await page.check('input[name="especializacoes"][value="aves"]');
    await page.fill("#senha", "lia12345");
    await page.fill("#codigo", "PETPUB2026");
    await page.click('button[type="submit"]');
    await page.waitForURL(/equipe\/login\.html/);
    const f = (await dados(page)).staff.find((x) => x.email === "lia@petpub.exemplo");
    expect(f).toMatchObject({ funcao: "banhista", especializacoes: ["aves"] });
    expect(await page.evaluate(() => funcionariosCompativeis(db(), "av-penas").map((f) => f.nome))).toContain("Lia Prado");
  });
});
