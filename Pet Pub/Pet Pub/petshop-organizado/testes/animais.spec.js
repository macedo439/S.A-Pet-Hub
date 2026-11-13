// Cadastro dos sete tipos de animal, raças/espécies, campos que dependem do animal
// e ressalvas legais.
const { test, expect, abrir, entrarCliente, dados } = require("./apoio");

const CASOS = [
  { tipo: "Cachorro", campo: "Raça", opcao: "Beagle", peso: "12" },
  { tipo: "Gato", campo: "Raça", opcao: "Persa", peso: "4" },
  { tipo: "Ave", campo: "Espécie", opcao: "Calopsita", peso: "0,09", espera: { pesoKg: 0.09 } },
  { tipo: "Coelho", campo: "Raça", opcao: "Mini Lop", peso: "1,5", espera: { pelagem: "curta" } },
  { tipo: "Porquinho-da-índia", campo: "Variedade", opcao: "Peruano", peso: "1", espera: { pelagem: "longa" } },
  { tipo: "Quelônio", campo: "Espécie", opcao: "Jabuti-piranga", peso: "3,2", legal: true, espera: { habitat: "terrestre", origemLegalDeclarada: true } },
  { tipo: "Hamster", campo: "Espécie/variedade", opcao: "Roborovski", peso: "0,025", espera: { pelagem: "curta", pesoKg: 0.025 } },
];

test.describe("Tipos de animal", () => {
  test.beforeEach(async ({ page }) => entrarCliente(page));

  for (const c of CASOS) {
    test(`cadastro de ${c.tipo}: campo "${c.campo}", lista própria e gravação`, async ({ page }) => {
      await abrir(page, "cadastro-pet.html");
      await page.fill("#nome", `Teste ${c.tipo}`);
      await page.selectOption("#tipo", c.tipo);
      await expect(page.locator("#raca-rotulo")).toHaveText(c.campo);
      await expect(page.locator("#raca option").last()).toHaveText("Raça/espécie não informada");
      await page.selectOption("#raca", c.opcao);
      await page.fill("#peso", c.peso);
      if (c.legal) {
        await expect(page.locator("#aviso-legal")).toBeVisible();
        await page.click('#pet-form button[type="submit"]');
        await expect(page.locator("#feedback")).toContainText("origem legal");
        await page.check("#origemLegal");
      } else await expect(page.locator("#aviso-legal")).toBeHidden();
      await page.click('#pet-form button[type="submit"]');
      await page.waitForURL(/agendar\.html/);
      const p = (await dados(page)).pets.find((x) => x.nome === `Teste ${c.tipo}`);
      expect(p).toMatchObject({ tipo: c.tipo, raca: c.opcao, ...(c.espera || {}) });
    });
  }

  test("as listas mudam com o tipo e não mantêm opção incompatível", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.selectOption("#tipo", "Coelho");
    await page.selectOption("#raca", "Angorá");
    await expect(page.locator("#pelagem")).toHaveValue("longa");
    await page.selectOption("#tipo", "Hamster");
    await expect(page.locator("#raca")).toHaveValue("");
    await expect(page.locator("#raca-rotulo")).toHaveText("Espécie/variedade");
    await expect(page.locator("#pelagem")).toHaveValue("");
    await page.selectOption("#tipo", "Gato");
    await expect(page.locator("#pelagem-campo")).toBeHidden();
    // Opção que existe nos dois tipos é mantida.
    await page.selectOption("#tipo", "Cachorro");
    await page.selectOption("#raca", "SRD (sem raça definida)");
    await page.selectOption("#tipo", "Gato");
    await expect(page.locator("#raca")).toHaveValue("SRD (sem raça definida)");
  });

  test("quelônios aparecem separados em tartarugas aquáticas, cágados e jabutis", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.selectOption("#tipo", "Quelônio");
    const grupos = await page.locator("#raca optgroup").evaluateAll((g) => g.map((x) => x.label));
    expect(grupos).toEqual(["Tartarugas aquáticas", "Cágados", "Jabutis (terrestres)"]);
    const jabutis = await page.locator('#raca optgroup[label="Jabutis (terrestres)"] option').allInnerTexts();
    expect(jabutis).toEqual(["Jabuti-piranga (Chelonoidis carbonarius)", "Jabuti-tinga (Chelonoidis denticulatus)", "Jabuti (espécie não identificada)"]);
    await page.selectOption("#raca", "Tigre-d'água-brasileiro");
    await expect(page.locator("#aviso-legal")).toContainText("Portaria IMA 19/2020");
    await expect(page.locator("#habitat-campo")).toBeHidden(); // a espécie já define o ambiente
  });

  test("espécie não informada: campo manual, ambiente obrigatório e declaração legal", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.fill("#nome", "Casco");
    await page.selectOption("#tipo", "Quelônio");
    await page.selectOption("#raca", "Raça/espécie não informada");
    await expect(page.locator("#racaManual")).toBeVisible();
    await expect(page.locator("#raca-manual-rotulo")).toHaveText("Qual é a espécie?");
    await expect(page.locator("#habitat-campo")).toBeVisible();
    await expect(page.locator("#aviso-legal")).toContainText("fauna silvestre brasileira");
    await page.fill("#racaManual", "Cágado-de-pescoço-curto");
    await page.fill("#peso", "0,8");
    await page.check("#origemLegal");
    await page.click('#pet-form button[type="submit"]');
    await expect(page.locator("#feedback")).toContainText("aquático/semiaquático ou terrestre");
    await page.check('input[name="habitat"][value="aquatico"]');
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/agendar\.html/);
    const p = (await dados(page)).pets.find((x) => x.nome === "Casco");
    expect(p).toMatchObject({ raca: "Cágado-de-pescoço-curto", habitat: "aquatico", origemLegalDeclarada: true });
  });

  test("aves: só espécies domésticas na lista; agapornis e aves digitadas pedem declaração", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.selectOption("#tipo", "Ave");
    const nomes = await page.locator("#raca option").allInnerTexts();
    expect(nomes.join(" ")).not.toMatch(/papagaio|arara|trinca-ferro|canário-da-terra/i);
    await page.selectOption("#raca", "Agapornis");
    await expect(page.locator("#aviso-legal")).toContainText("Confirme a regularidade");
    await page.selectOption("#raca", "Raça/espécie não informada");
    await expect(page.locator("#aviso-legal")).toContainText("Aves silvestres");
    await page.selectOption("#raca", "Manon");
    await expect(page.locator("#aviso-legal")).toBeHidden();
  });

  test("peso e idade usam os limites de cada animal", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.fill("#nome", "Mini");
    await page.selectOption("#tipo", "Hamster");
    await page.selectOption("#raca", "Chinês");
    await page.fill("#peso", "1");
    await page.click('#pet-form button[type="submit"]');
    await expect(page.locator("#peso-erro")).toContainText("máximo aceito é 0,3 kg");
    await page.fill("#peso", "0,04");
    await page.fill("#idade", "8");
    await page.click('#pet-form button[type="submit"]');
    await expect(page.locator("#idade-erro")).toContainText("máximo aceito é 5 anos");
    await page.selectOption("#tipo", "Quelônio");
    await page.selectOption("#raca", "Jabuti-tinga");
    await page.check("#origemLegal");
    await page.fill("#idade", "45");
    await page.fill("#peso", "6");
    await page.click('#pet-form button[type="submit"]');
    await page.waitForURL(/agendar\.html/);
  });
});
