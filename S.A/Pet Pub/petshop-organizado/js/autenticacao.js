/* =========================================================================
 * autenticacao.js — login e cadastro (cliente e equipe) e recuperação de
 * senha demonstrativa. Depende de: dados.js, validacoes.js, layout.js.
 * ========================================================================= */

/* Código exigido para cadastrar funcionário (demonstração; fica visível no código). */
const CODIGO_LOJA = "PETPUB2026";

function msg(el, t, ok = false) {
  if (!el) return;
  el.innerHTML = t ? `<div class="notice ${ok ? "success" : "erro"}" role="status">${esc(t)}</div>` : "";
}

function initAuth() {
  const team = naEquipe(),
    isLogin = location.pathname.endsWith("login.html");
  const atual = session();
  if (atual && atual.tipo === (team ? "equipe" : "cliente")) {
    location.href = team ? "agenda.html" : "painel.html";
    return;
  }
  if (atual) encerrarSessao();
  const form = document.querySelector("form");
  if (!form) return;
  const fb = document.querySelector("#feedback");

  // Cadastro da equipe: lista de funções vem de FUNCOES (dados.js).
  if (team && !isLogin && form.funcao) {
    form.funcao.innerHTML =
      `<option value="">Selecione a função</option>` +
      Object.entries(FUNCOES)
        .filter(([, f]) => !f.especializacao)
        .map(([id, f]) => `<option value="${id}">${esc(f.nome)}</option>`)
        .join("");
    const esp = document.querySelector("#especializacoes");
    if (esp)
      esp.innerHTML = Object.entries(FUNCOES)
        .filter(([, f]) => f.especializacao)
        .map(
          ([id, f]) =>
            `<label class="check"><input type="checkbox" name="especializacoes" value="${id}"> ${esc(f.nome)}</label>`,
        )
        .join("");
  }
  const validarTelefone = !isLogin && form.telefone ? vincularTelefone(form.telefone) : null;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = db(),
      email = form.email.value.trim().toLowerCase(),
      pass = form.senha.value;
    if (isLogin) {
      const lista = team ? d.staff : d.clients,
        mesmaConta = lista.filter((x) => x.email.toLowerCase() === email),
        u = mesmaConta.find((x) => x.ativo !== false && x.senha && x.senha === pass);
      if (!u && mesmaConta.length && mesmaConta.every((x) => x.ativo === false)) {
        msg(fb, "Esta conta foi excluída e não pode mais ser acessada.");
        return;
      }
      if (!u) {
        msg(fb, "E-mail ou senha incorretos.");
        form.senha.focus();
        return;
      }
      setSession({ tipo: team ? "equipe" : "cliente", id: u.id });
      location.href = team ? "agenda.html" : "painel.html";
      return;
    }
    // Cadastro: as regras são conferidas de novo aqui, antes de gravar.
    const rNome = Nome.validar(form.nome.value);
    if (!rNome.ok) {
      msg(fb, rNome.msg);
      form.nome.focus();
      return;
    }
    let tel = "";
    if (form.telefone) {
      const r = validarTelefone ? validarTelefone() : Telefone.validar(form.telefone.value);
      if (!r.ok) {
        msg(fb, r.msg);
        form.telefone.focus();
        return;
      }
      tel = r.valor;
    }
    const rSenha = Senha.validarNova(pass);
    if (!rSenha.ok) {
      msg(fb, rSenha.msg);
      form.senha.focus();
      return;
    }
    if (team) {
      if (!FUNCOES[form.funcao?.value]) {
        msg(fb, "Selecione sua função na empresa.");
        mostrarErroCampo(form.funcao, "Selecione sua função na empresa.");
        form.funcao.focus();
        return;
      }
      if (form.codigo.value.trim() !== CODIGO_LOJA) {
        msg(fb, "Código da loja inválido.");
        form.codigo.focus();
        return;
      }
    }
    const lista = team ? d.staff : d.clients;
    // Contas excluídas não impedem um novo cadastro com o mesmo e-mail.
    if (lista.some((x) => x.ativo !== false && x.email.toLowerCase() === email)) {
      msg(fb, "Este e-mail já está cadastrado.");
      return;
    }
    const novo = { id: gerarId(team ? "f" : "c"), nome: rNome.valor, email, senha: pass };
    if (team) {
      novo.funcao = form.funcao.value;
      novo.especializacoes = [...form.querySelectorAll('input[name="especializacoes"]:checked')]
        .map((c) => c.value)
        .filter((v) => FUNCOES[v]?.especializacao);
    }
    else novo.telefone = tel;
    lista.push(novo);
    if (!persistir(d)) return;
    if (team) {
      avisoNaProximaPagina("Cadastro feito. Entre com seu e-mail e senha.");
      location.href = "login.html";
    } else {
      setSession({ tipo: "cliente", id: novo.id });
      location.href = "cadastro-pet.html?boasvindas=1";
    }
  });
}

/* ---------- Recuperação de senha (SIMULAÇÃO acadêmica: não envia e-mail) ---------- */
const VALIDADE_CODIGO_MIN = 15;

function initRecuperarSenha() {
  const passo1 = document.querySelector("#rec-email"),
    passo2 = document.querySelector("#rec-codigo"),
    caixa = document.querySelector("#rec-simulacao"),
    fb = document.querySelector("#feedback");
  let emailAtual = "";

  passo1.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = passo1.email.value.trim().toLowerCase(),
      d = db(),
      u = d.clients.find((c) => c.ativo !== false && c.email.toLowerCase() === email);
    if (!u) {
      msg(fb, "Não encontramos uma conta de cliente com esse e-mail.");
      return;
    }
    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    d.recuperacoes = d.recuperacoes.filter((r) => r.email !== email);
    d.recuperacoes.push({ email, codigo, expira: Date.now() + VALIDADE_CODIGO_MIN * 60000 });
    if (!persistir(d)) return;
    emailAtual = email;
    msg(fb, "");
    caixa.hidden = false;
    caixa.innerHTML = `<strong>Simulação acadêmica</strong><p>Este projeto não tem servidor e não envia e-mails. Em um sistema real, o código abaixo seria enviado para <b>${esc(email)}</b>. Aqui ele aparece na tela para que você conclua a demonstração.</p><p class="codigo-demo" aria-label="Código de demonstração">${codigo}</p><small>Válido por ${VALIDADE_CODIGO_MIN} minutos.</small>`;
    passo2.hidden = false;
    passo2.codigo.focus();
  });

  passo2.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = db(),
      rec = d.recuperacoes.find((r) => r.email === emailAtual),
      codigo = passo2.codigo.value.trim();
    if (!rec || rec.codigo !== codigo) {
      mostrarErroCampo(passo2.codigo, "Código incorreto. Confira o código exibido acima.");
      passo2.codigo.focus();
      return;
    }
    if (rec.expira < Date.now()) {
      mostrarErroCampo(passo2.codigo, "Esse código expirou. Gere um novo código.");
      return;
    }
    mostrarErroCampo(passo2.codigo, "");
    const r = Senha.validarNova(passo2.nova.value, passo2.confirmacao.value);
    if (!r.ok) {
      mostrarErroCampo(passo2.confirmacao, r.msg);
      passo2.nova.focus();
      return;
    }
    const u = d.clients.find((c) => c.ativo !== false && c.email.toLowerCase() === emailAtual);
    if (!u) return msg(fb, "Esta conta não está mais disponível.");
    u.senha = r.valor;
    d.recuperacoes = d.recuperacoes.filter((x) => x.email !== emailAtual);
    if (!persistir(d)) return;
    avisoNaProximaPagina("Senha redefinida. Entre com a nova senha.");
    location.href = "login.html";
  });
}
