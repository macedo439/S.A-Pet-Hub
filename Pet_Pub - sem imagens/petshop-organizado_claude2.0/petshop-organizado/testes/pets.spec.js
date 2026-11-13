// Cadastro, edição, remoção/arquivamento e validação de peso dos pets.
const { test, expect, abrir, entrarCliente, dados, criarAgendamento } = require("./apoio");

const preencherPet = async (page, { nome, tipo, raca, manual, idade, peso }) => {
  await page.fill("#nome", nome);
  await page.selectOption("#tipo", tipo);
  await page.selectOption("#raca", raca);
  if (manual !== undefined) await page.fill("#racaManual", manual);
  if (idade !== undefined) await page.fill("#idade", idade);
  await page.fill("#peso", "");
  await page.locator("#peso").pressSequentially(peso);
};

test.describe("Pets", () => {
  test.beforeEach(async ({ page }) => entrarCliente(page));

  test("cadastro de cachorro com raça da lista, idade e peso decimal", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    const total = await page.locator("#raca option").count();
    expect(total).toBeGreaterThan(150);
    await preencherPet(page, { nome: "Bolinha", tipo: "Cachorro", raca: "Beagle", idade: "3", peso: "12,5" });
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/agendar\.html/);
    const p = (await dados(page)).pets.find((x) => x.nome === "Bolinha");
    expect(p).toMatchObject({ tipo: "Cachorro", raca: "Beagle", idade: 3, pesoKg: 12.5, ativo: true });
  });

  test("cadastro de gato com raça digitada manualmente", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.selectOption("#tipo", "Gato");
    await expect(page.locator("#raca-manual-campo")).toBeHidden();
    await page.selectOption("#raca", "Raça não informada");
    await expect(page.locator("#racaManual")).toBeVisible();
    await preencherPet(page, { nome: "Mingau", tipo: "Gato", raca: "Raça não informada", manual: "Angorá mestiço", peso: "4.5" });
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/agendar\.html/);
    const p = (await dados(page)).pets.find((x) => x.nome === "Mingau");
    expect(p).toMatchObject({ tipo: "Gato", raca: "Angorá mestiço", pesoKg: 4.5, idade: null });
  });

  test("validação de peso: negativo, zero, letras e acima do limite são recusados", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.fill("#nome", "Teste");
    await page.selectOption("#tipo", "Gato");
    await page.selectOption("#raca", "Persa");
    const casos = [
      ["-5", "negativo"],
      ["0", "maior que zero"],
      ["30", "máximo aceito é 25 kg"],
    ];
    for (const [valor, mensagem] of casos) {
      await page.fill("#peso", "");
      await page.locator("#peso").pressSequentially(valor);
      await page.click('#pet-form button[type="submit"]');
      await expect(page.locator("#peso-erro")).toContainText(mensagem);
    }
    await page.fill("#peso", "");
    await page.locator("#peso").pressSequentially("abc");
    await expect(page.locator("#peso")).toHaveValue("");
    await expect(page).toHaveURL(/cadastro-pet\.html/);
    expect((await dados(page)).pets.some((p) => p.nome === "Teste")).toBe(false);
  });

  test("edição de pet carrega os dados, valida e salva como número", async ({ page }) => {
    await abrir(page, "meus-pets.html");
    await page.click('.pet-card:has-text("Max") a:has-text("Editar")');
    await expect(page.locator("#pet-titulo")).toHaveText("Editar Max");
    await expect(page.locator("#peso")).toHaveValue("8,5");
    await expect(page.locator("#raca")).toHaveValue("Poodle Toy");
    await page.fill("#nome", "Max Junior");
    await page.fill("#peso", "9,25");
    await page.fill("#idade", "5");
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/meus-pets\.html/);
    await expect(page.locator(".toast")).toContainText("atualizados");
    const p = (await dados(page)).pets.find((x) => x.id === "p1");
    expect(p).toMatchObject({ nome: "Max Junior", pesoKg: 9.25, idade: 5 });
    await expect(page.locator(".pet-card", { hasText: "Max Junior" })).toContainText("9,25 kg");
  });

  test("remoção: sem histórico apaga; com histórico arquiva e some do agendamento", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await preencherPet(page, { nome: "Novo", tipo: "Cachorro", raca: "Pug", peso: "7" });
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/agendar\.html/);

    await abrir(page, "meus-pets.html");
    await page.click('.pet-card:has-text("Novo") [data-acao="remover-pet"]');
    await expect(page.locator(".modal")).toContainText("não pode ser desfeita");
    await page.click('.modal button:has-text("Remover")');
    await expect(page.locator(".toast.sucesso")).toContainText("removido");
    expect((await dados(page)).pets.some((p) => p.nome === "Novo")).toBe(false);

    // Max (p1) tem histórico: é arquivado, não apagado.
    await page.click('.pet-card:has-text("Max") [data-acao="remover-pet"]');
    await expect(page.locator(".modal")).toContainText("arquivado");
    await page.click('.modal button:has-text("Arquivar")');
    const max = (await dados(page)).pets.find((p) => p.id === "p1");
    expect(max.ativo).toBe(false);
    await expect(page.locator(".arquivados")).toContainText("Max");

    await abrir(page, "agendar.html");
    await page.click('[data-acao="servico"]:has-text("Banho")');
    await page.click('[data-acao="avancar"]');
    await expect(page.locator('[data-acao="pet"]')).toHaveCount(1); // só a Luna
    await abrir(page, "meus-pets.html");
    await page.click(".arquivados summary");
    await page.click('[data-acao="reativar-pet"]');
    expect((await dados(page)).pets.find((p) => p.id === "p1").ativo).toBe(true);
  });

  test("pet com agendamento marcado não pode ser removido", async ({ page }) => {
    await abrir(page, "meus-pets.html");
    await page.click('.pet-card:has-text("Luna") [data-acao="remover-pet"]');
    await expect(page.locator(".toast.erro")).toContainText("agendamentos marcados");
    await expect(page.locator(".modal")).toHaveCount(0);
  });
});
