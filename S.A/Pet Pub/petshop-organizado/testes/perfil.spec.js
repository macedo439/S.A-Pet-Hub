// Seção "Senha" da Minha conta: mascarada, mostrar/ocultar, conta certa e alteração.
const { test, expect, abrir, entrarCliente, dados } = require("./apoio");

test.describe("Perfil — senha", () => {
  test("senha cadastrada aparece mascarada e o olho mostra/oculta", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "minha-conta.html");
    const campo = page.locator("#senha-cadastrada"),
      olho = page.locator('[data-acao="mostrar-senha"]');
    await expect(page.locator("#cartao-senha h2")).toHaveText("Senha");
    await expect(campo).toHaveAttribute("type", "password");
    await expect(campo).toHaveValue("lucas1234");
    await expect(olho).toHaveAttribute("aria-label", "Mostrar senha");
    await olho.click();
    await expect(campo).toHaveAttribute("type", "text");
    await expect(olho).toHaveAttribute("aria-pressed", "true");
    await expect(olho).toHaveAttribute("aria-label", "Ocultar senha");
    await olho.click();
    await expect(campo).toHaveAttribute("type", "password");
    // O valor não fica escrito no HTML da página.
    expect(await page.content()).not.toContain('value="lucas1234"');
  });

  test("a senha exibida é a da conta autenticada", async ({ page }) => {
    await entrarCliente(page, "ana@email.com", "ana123456");
    await abrir(page, "minha-conta.html");
    await expect(page.locator("#senha-cadastrada")).toHaveValue("ana123456");
  });

  test("alterar a senha continua funcionando e atualiza o campo", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "minha-conta.html");
    await page.fill("#senha-atual", "lucas1234");
    await page.fill("#senha-nova", "outraSenha9");
    await page.fill("#senha-confirmacao", "outraSenha9");
    await page.click('#form-senha button[type="submit"]');
    await expect(page.locator(".toast.sucesso")).toContainText("Senha alterada");
    await expect(page.locator("#senha-cadastrada")).toHaveValue("outraSenha9");
    await expect(page.locator("#senha-cadastrada")).toHaveAttribute("type", "password");
    expect((await dados(page)).clients.find((c) => c.id === "c1").senha).toBe("outraSenha9");
  });

  test("conta sem senha mostra aviso e permite cadastrar uma", async ({ page }) => {
    await entrarCliente(page);
    await page.evaluate(() => {
      const d = db();
      d.clients.find((c) => c.id === "c1").senha = "";
      save(d);
    });
    await abrir(page, "minha-conta.html");
    await expect(page.locator("#senha-atual-area")).toContainText("ainda não tem senha cadastrada");
    await expect(page.locator("#campo-senha-atual")).toBeHidden();
    await page.fill("#senha-nova", "novaSenha1");
    await page.fill("#senha-confirmacao", "novaSenha1");
    await page.click('#form-senha button[type="submit"]');
    await expect(page.locator(".toast.sucesso")).toContainText("Senha cadastrada");
    await expect(page.locator("#senha-cadastrada")).toHaveValue("novaSenha1");
  });
});
