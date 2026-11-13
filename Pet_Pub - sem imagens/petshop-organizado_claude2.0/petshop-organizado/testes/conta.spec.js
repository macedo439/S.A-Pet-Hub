// Cadastro, login, edição da conta, troca de senha e recuperação demonstrativa.
const { test, expect, abrir, entrarCliente, dados } = require("./apoio");

test.describe("Cadastro e conta", () => {
  test("cadastro de cliente: telefone inválido bloqueia e válido cria a conta já logada", async ({ page }) => {
    await abrir(page, "cadastro.html");
    await page.fill("#nome", "Maria Teste");
    await page.fill("#email", "maria@teste.com");
    await page.fill("#senha", "senha1234");
    await page.locator("#telefone").pressSequentially("111");
    await page.click('button[type="submit"]');
    await expect(page.locator("#telefone-erro")).toContainText("incompleto");
    await expect(page).toHaveURL(/cadastro\.html/);

    await page.fill("#telefone", "");
    await page.locator("#telefone").pressSequentially("47991234567");
    await expect(page.locator("#telefone")).toHaveValue("(47) 99123-4567");
    await page.click('button[type="submit"]');
    await page.waitForURL(/cadastro-pet\.html/);
    await expect(page.locator(".sidebar")).toContainText("Maria Teste");
    const d = await dados(page);
    expect(d.clients.find((c) => c.email === "maria@teste.com").telefone).toBe("(47) 99123-4567");
  });

  test("login: senha errada mostra erro; correta abre o painel", async ({ page }) => {
    await abrir(page, "login.html");
    await page.fill("#email", "lucas@email.com");
    await page.fill("#senha", "errada123");
    await page.click('button[type="submit"]');
    await expect(page.locator("#feedback")).toContainText("incorretos");
    await page.fill("#senha", "lucas1234");
    await page.click('button[type="submit"]');
    await page.waitForURL(/painel\.html/);
    await expect(page.locator("h1")).toContainText("Olá, Lucas");
  });

  test("edição de dados: telefone inválido não salva; válido salva e persiste", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "minha-conta.html");
    await page.fill("#conta-nome", "Lucas Martins Souza");
    await page.fill("#conta-telefone", "");
    await page.locator("#conta-telefone").pressSequentially("4712");
    await page.click('#form-dados button[type="submit"]');
    await expect(page.locator("#conta-telefone-erro")).toContainText("incompleto");
    expect((await dados(page)).clients.find((c) => c.id === "c1").nome).toBe("Lucas Martins");

    await page.fill("#conta-telefone", "");
    await page.locator("#conta-telefone").pressSequentially("4730284410");
    await page.click('#form-dados button[type="submit"]');
    await expect(page.locator(".toast.sucesso")).toContainText("Dados atualizados");
    await page.reload();
    await expect(page.locator("#conta-nome")).toHaveValue("Lucas Martins Souza");
    await expect(page.locator("#conta-telefone")).toHaveValue("(47) 3028-4410");
  });

  test("alteração de senha valida atual, tamanho e confirmação", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "minha-conta.html");
    const enviar = () => page.click('#form-senha button[type="submit"]');

    await page.fill("#senha-atual", "errada000");
    await page.fill("#senha-nova", "novaSenha1");
    await page.fill("#senha-confirmacao", "novaSenha1");
    await enviar();
    await expect(page.locator("#senha-atual-erro")).toContainText("incorreta");

    await page.fill("#senha-atual", "lucas1234");
    await page.fill("#senha-nova", "curta");
    await page.fill("#senha-confirmacao", "curta");
    await enviar();
    await expect(page.locator("#senha-nova-erro")).toContainText("pelo menos 8");

    await page.fill("#senha-nova", "novaSenha1");
    await page.fill("#senha-confirmacao", "outraSenha1");
    await enviar();
    await expect(page.locator("#senha-confirmacao-erro")).toContainText("não é igual");

    await page.fill("#senha-confirmacao", "novaSenha1");
    await enviar();
    await expect(page.locator(".toast.sucesso")).toContainText("Senha alterada");
    expect((await dados(page)).clients.find((c) => c.id === "c1").senha).toBe("novaSenha1");

    await page.click('.sidebar [data-acao="sair"]');
    await page.waitForURL(/index\.html/);
    await entrarCliente(page, "lucas@email.com", "novaSenha1");
  });

  test("recuperação de senha é uma simulação explícita e funciona de ponta a ponta", async ({ page }) => {
    await abrir(page, "login.html");
    await page.click("text=Esqueci minha senha");
    await expect(page.locator("main")).toContainText("simulada");
    await page.fill("#rec-email-campo", "ninguem@x.com");
    await page.click('#rec-email button[type="submit"]');
    await expect(page.locator("#feedback")).toContainText("Não encontramos");

    await page.fill("#rec-email-campo", "lucas@email.com");
    await page.click('#rec-email button[type="submit"]');
    const caixa = page.locator("#rec-simulacao");
    await expect(caixa).toContainText("Simulação acadêmica");
    await expect(caixa).toContainText("não envia e-mails");
    const codigo = (await page.locator(".codigo-demo").innerText()).trim();
    expect(codigo).toMatch(/^\d{6}$/);

    await page.fill("#rec-cod", "000000");
    await page.fill("#rec-nova", "recuperada1");
    await page.fill("#rec-conf", "recuperada1");
    await page.click('#rec-codigo button[type="submit"]');
    await expect(page.locator("#rec-cod-erro")).toContainText("incorreto");

    await page.fill("#rec-cod", codigo);
    await page.click('#rec-codigo button[type="submit"]');
    await page.waitForURL(/login\.html/);
    await expect(page.locator(".toast")).toContainText("Senha redefinida");
    await page.fill("#email", "lucas@email.com");
    await page.fill("#senha", "recuperada1");
    await page.click('button[type="submit"]');
    await page.waitForURL(/painel\.html/);
  });
});
