// Navegação (desktop e celular), notificações próprias, calendário,
// atualização parcial da tela, acessibilidade, armazenamento e dados antigos.
const { test, expect, abrir, entrarCliente, dados, irParaHorarios } = require("./apoio");

test.describe("Navegação desktop", () => {
  test("menu lateral com as quatro áreas e Sair; barra inferior escondida", async ({ page }) => {
    await entrarCliente(page);
    const menu = page.locator(".sidebar-nav");
    await expect(menu).toBeVisible();
    for (const item of ["Início", "Meus pets", "Agendamentos", "Minha conta", "Sair"]) await expect(menu).toContainText(item);
    await expect(page.locator(".bottom-nav")).toBeHidden();
    await menu.locator("text=Meus pets").click();
    await page.waitForURL(/meus-pets\.html/);
    await expect(page.locator('.sidebar-nav a[aria-current="page"]')).toContainText("Meus pets");
    await page.click('.sidebar [data-acao="sair"]');
    await page.waitForURL(/index\.html/);
    await expect(page.locator(".hero")).toBeVisible();
  });
});

test.describe("Navegação no celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("barra inferior fixa, item atual destacado, Sair acessível e conteúdo não coberto", async ({ page }) => {
    await entrarCliente(page);
    await abrir(page, "meus-agendamentos.html");
    const barra = page.locator(".bottom-nav");
    await expect(barra).toBeVisible();
    await expect(page.locator(".client-sidebar")).toBeHidden();
    await expect(barra.locator(".bottom-item")).toHaveCount(4);
    await expect(barra.locator('[aria-current="page"]')).toContainText("Agendamentos");
    await expect(barra.locator(".bottom-item.active")).toHaveCSS("color", "rgb(118, 83, 155)");
    await expect(page.locator('.client-top [data-acao="sair"]')).toBeVisible();

    const caixa = await barra.boundingBox();
    expect(Math.round(caixa.y + caixa.height)).toBe(844); // presa no rodapé da tela
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const ultimo = await page.locator("#appointments > *").last().boundingBox();
    expect(ultimo.y + ultimo.height).toBeLessThanOrEqual(caixa.y + 1);

    await barra.locator("text=Minha conta").click();
    await page.waitForURL(/minha-conta\.html/);
    await page.click('.client-top [data-acao="sair"]');
    await page.waitForURL(/index\.html/);
  });
});

test.describe("Interface", () => {
  test.beforeEach(async ({ page }) => entrarCliente(page));

  test("notificações e confirmações próprias substituem alert/confirm", async ({ page }) => {
    await abrir(page, "meus-agendamentos.html");
    await page.click('.appointment:has-text("Tosa") [data-acao="cancelar"]');
    const modal = page.locator(".modal[role=dialog]");
    await expect(modal).toBeVisible();
    await expect(modal.locator("h2")).toHaveText("Cancelar agendamento");
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    expect((await dados(page)).appointments.find((a) => a.id === "a6").status).toBe("Pendente");

    await page.click('.appointment:has-text("Tosa") [data-acao="cancelar"]');
    await page.fill("#motivo-cancelamento", "Imprevisto no trabalho");
    await page.click('.modal button:has-text("Confirmar cancelamento")');
    await expect(page.locator(".toast.sucesso")).toContainText("Agendamento cancelado");
    expect((await dados(page)).appointments.find((a) => a.id === "a6").status).toBe("Cancelado");
  });

  test("calendário: rótulos completos, seleção anunciada e navegação por setas", async ({ page }) => {
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    const dia16 = page.locator('[data-valor="2026-11-16"]');
    await expect(dia16).toHaveAttribute("aria-label", "Segunda-feira, 16 de novembro de 2026, disponível");
    await expect(page.locator('[data-valor="2026-11-15"]')).toHaveAttribute("aria-label", /indisponível: Não abrimos aos domingos/);
    await dia16.click();
    await expect(dia16).toHaveAttribute("aria-pressed", "true");
    await expect(dia16).toHaveClass(/selected/);
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[data-valor="2026-11-17"]')).toBeFocused();
    await page.keyboard.press("ArrowUp"); // 10/11 já passou e não há dia válido antes: o foco não sai do 17
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('[data-valor="2026-11-24"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-valor="2026-11-24"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-acao="hora"]').first()).toHaveAttribute("aria-label", "08:00 às 09:00, disponível");
  });

  test("escolher dia e horário atualiza só o necessário e não mexe na rolagem", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.evaluate(() => (window.__cal = document.querySelector(".calendar")));
    const antes = await page.evaluate(() => window.scrollY);
    expect(antes).toBeGreaterThan(0);
    // dispatchEvent clica sem rolar a página (o page.click rolaria até o elemento).
    await page.locator('[data-valor="2026-11-16"]').dispatchEvent("click");
    await page.locator('[data-acao="hora"][data-valor="10:00"]').dispatchEvent("click");
    await page.locator('[data-acao="func"][data-valor="f1"]').dispatchEvent("click");
    expect(await page.evaluate(() => window.scrollY)).toBe(antes);
    expect(await page.evaluate(() => window.__cal === document.querySelector(".calendar"))).toBe(true);
    await expect(page.locator('[data-acao="hora"][data-valor="10:00"]')).toHaveCSS("background-color", "rgb(118, 83, 155)");
    await expect(page.locator("#reserva-resumo")).toContainText("Pedro (Banhista)");
    await expect(page.locator('[data-acao="confirmar"]')).toBeEnabled();
  });

  test("acessibilidade: campos com rótulo, profissionais com situação descrita", async ({ page }) => {
    for (const pagina of ["minha-conta.html", "cadastro-pet.html"]) {
      await abrir(page, pagina);
      const semRotulo = await page.evaluate(() =>
        [...document.querySelectorAll("main input, main select, main textarea")]
          .filter((el) => el.type !== "hidden" && !el.closest("[hidden]"))
          .filter((el) => !(el.id && document.querySelector(`label[for="${el.id}"]`)) && !el.closest("label") && !el.getAttribute("aria-label"))
          .map((el) => el.name || el.id),
      );
      expect(semRotulo, pagina).toEqual([]);
    }
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await irParaHorarios(page, { servico: "Banho completo", pet: "Max" });
    await page.click('[data-valor="2026-11-12"]');
    await page.click('[data-acao="hora"][data-valor="09:00"]');
    const pedro = page.locator('[data-acao="func"][data-valor="f1"]');
    const descr = await pedro.getAttribute("aria-describedby");
    await expect(page.locator(`#${descr}`)).toContainText("Ocupado neste horário");
  });

  test("armazenamento cheio: avisa claramente e não finge que salvou", async ({ page }) => {
    await abrir(page, "cadastro-pet.html");
    await page.fill("#nome", "Pesado");
    await page.selectOption("#raca", "Pug");
    await page.fill("#peso", "8");
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException("cheio", "QuotaExceededError");
      };
    });
    await page.click('#pet-form button[type="submit"]');
    await expect(page.locator("#feedback")).toContainText("NÃO foi salvo");
    await expect(page.locator(".toast.erro")).toContainText("armazenamento do navegador está cheio");
    await expect(page).toHaveURL(/cadastro-pet\.html/);
    expect((await dados(page)).pets.some((p) => p.nome === "Pesado")).toBe(false);
  });
});

test.describe("Dados antigos", () => {
  test("dados da versão anterior são migrados sem perder nada", async ({ page }) => {
    await abrir(page, "index.html");
    await page.evaluate(() => {
      localStorage.clear();
      const antigo = {
        clients: [{ id: "c1", nome: "Lucas Martins", email: "lucas@email.com", senha: "lucas1234" }],
        pets: [
          { id: "p1", owner: "c1", nome: "Max", tipo: "Cachorro", raca: "Poodle", peso: "8,5 kg" },
          { id: "p2", owner: "c1", nome: "Rex", tipo: "Cachorro", raca: "SRD", peso: "Não informado" },
        ],
        staff: [{ id: "e1", nome: "Camila Souza", email: "camila@petshop.exemplo", senha: "camila123", cargo: "Banhista e tosadora" }],
        services: [{ id: "s0", nome: "Banho completo", preco: 65, duracao: 60 }, { id: "s1", nome: "Tosa", preco: 85, duracao: 75 }],
        appointments: [{ id: "a1", petId: "p1", clientId: "c1", serviceId: "s1", date: "2026-11-16", time: "10:00", status: "Pendente", observacoes: "" }],
      };
      localStorage.setItem("pataPeloDB", JSON.stringify(antigo)); // chave da marca anterior
    });
    await page.reload();
    const d = await dados(page);
    expect(d.versao).toBe(4);
    expect(await page.evaluate(() => localStorage.getItem("pataPeloDB"))).toBeNull();
    expect(d.pets.map((p) => p.pesoKg)).toEqual([8.5, null]);
    expect(d.staff).toHaveLength(6);
    expect(d.services.find((s) => s.id === "s1")).toMatchObject({ funcoes: ["tosador"], animais: ["Cachorro", "Gato"] });
    expect(d.services.some((s) => s.id === "hm-areia")).toBe(true);
    expect(d.staff.find((f) => f.id === "f3").especializacoes).toEqual(["aves", "quelonios"]);
    expect(d.appointments[0]).toMatchObject({ duracao: 75, staffId: "e1" });
    await entrarCliente(page);
    await abrir(page, "meus-pets.html");
    await expect(page.locator(".pet-card", { hasText: "Max" })).toContainText("8,5 kg");
  });
});

test.describe("Responsividade", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test("nenhuma página fica mais larga que a tela de um celular pequeno", async ({ page }) => {
    const largura = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const problemas = [];
    const medir = async (pagina) => {
      await abrir(page, pagina);
      await page.waitForTimeout(100);
      const extra = await largura();
      if (extra > 0) problemas.push(`${pagina}: +${extra}px`);
    };
    for (const p of ["index.html", "login.html", "cadastro.html", "recuperar-senha.html"]) await medir(p);
    await entrarCliente(page);
    for (const p of ["painel.html", "meus-pets.html", "minha-conta.html", "meus-agendamentos.html", "cadastro-pet.html", "agendar.html"]) await medir(p);
    await page.evaluate(() => localStorage.removeItem(SESSION));
    await abrir(page, "equipe/login.html");
    await page.fill("#email", "pedro@petpub.exemplo");
    await page.fill("#senha", "pedro1234");
    await page.click('button[type="submit"]');
    await page.waitForURL(/agenda\.html/);
    for (const p of ["agenda.html", "historico.html", "pets.html", "servicos.html", "calendario.html", "atendimento.html?id=a0"]) await medir("equipe/" + p);
    expect(problemas).toEqual([]);
  });
});
