/* =========================================================================
 * layout.js — componentes de interface compartilhados: dados institucionais,
 * cabeçalho/rodapé públicos, menus das áreas do cliente e da equipe,
 * notificações (toasts), janelas de confirmação e gravação com aviso.
 * Depende de: util.js, calendario.js, dados.js, agendamentos.js, cancelamentos.js.
 * ========================================================================= */

/* Informações institucionais — altere aqui e todas as páginas são atualizadas. */
const EMPRESA = {
  nome: "Pet Pub",
  slogan: "Cuidado de verdade, pertinho de casa.",
  rua: "Rua das Patinhas",
  numero: "245",
  bairro: "Bairro América",
  cidade: "Joinville",
  uf: "SC",
  telefones: ["(47) 3028-4410", "(47) 99123-4567"],
  email: "oi@petpub.com.br",
};
const enderecoLinha = () =>
  `${EMPRESA.rua}, nº ${EMPRESA.numero} · ${EMPRESA.bairro} · ${EMPRESA.cidade}/${EMPRESA.uf}`;
const enderecoFrase = () =>
  `${EMPRESA.rua}, nº ${EMPRESA.numero}, no ${EMPRESA.bairro}, em ${EMPRESA.cidade}/${EMPRESA.uf}`;

/* Texto de horários gerado a partir de FUNCIONAMENTO (calendario.js). */
function textoHorarios() {
  const faixa = (e) => (e ? `${horaCurta(e.abre)} às ${horaCurta(e.fecha)}` : "fechado");
  const p = FUNCIONAMENTO.porDiaDaSemana;
  return [
    `Segunda a sexta: ${faixa(FUNCIONAMENTO.padrao)}`,
    `Sábado: ${faixa(6 in p ? p[6] : FUNCIONAMENTO.padrao)}`,
    `Domingo: ${faixa(0 in p ? p[0] : FUNCIONAMENTO.padrao)}`,
    "Fechado em feriados",
  ].join("<br>");
}

/* Prefixo de caminho para páginas dentro de /equipe/. */
const naEquipe = () => location.pathname.includes("/equipe/");
const raiz = () => (naEquipe() ? "../" : "");
/* Logo oficial: um único arquivo, usado em todos os lugares. */
const caminhoLogo = () => `${raiz()}img/logo/pet-pub-logo.png`;
/* Logo + nome "Pet Pub" (fonte Fredoka, parecida com as letras da logo).
 * Variantes: "cabecalho", "rodape", "menu" (barra lateral) e "topo" (celular).
 * A imagem é decorativa (alt vazio) porque o nome já está escrito ao lado. */
const marcaHTML = (variante) =>
  `<span class="marca marca-${variante}"><img class="marca-img" src="${caminhoLogo()}" alt=""><span class="marca-nome">${EMPRESA.nome}</span></span>`;

/* ---------- Ícones (SVG em linha, herdam a cor do texto) ---------- */
const ICONES = {
  inicio: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
  pets: '<ellipse cx="12" cy="16" rx="4.5" ry="3.6"/><circle cx="6" cy="10.5" r="1.9"/><circle cx="9.5" cy="6.5" r="1.9"/><circle cx="14.5" cy="6.5" r="1.9"/><circle cx="18" cy="10.5" r="1.9"/>',
  agenda:
    '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  conta: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.4 7.5-5.4s6.2 1.8 7.5 5.4"/>',
  sair: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  historico: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  olhoFechado:
    '<path d="M3 3l18 18"/><path d="M10.6 6.1c.5-.1.9-.1 1.4-.1 6 0 9.5 6 9.5 6a17 17 0 0 1-2.7 3.4M6.6 6.7C4 8.5 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.3-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  pata: '<ellipse cx="12" cy="16" rx="4.5" ry="3.6"/><circle cx="6" cy="10.5" r="1.9"/><circle cx="9.5" cy="6.5" r="1.9"/><circle cx="14.5" cy="6.5" r="1.9"/><circle cx="18" cy="10.5" r="1.9"/>',
  servicos: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="1.6"/>',
  aviso: '<path d="M12 4 2.8 19.5h18.4Z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  sino: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  folgas: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 14.5l6 0"/>',
};
const icone = (nome) =>
  `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ""}</svg>`;

/* ---------- Cabeçalho e rodapé públicos ---------- */
function cabecalhoPublico() {
  return `<header class="header"><div class="container nav"><a href="index.html">${marcaHTML("cabecalho")}</a><button type="button" class="hamb" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-publico">☰</button><nav class="links" id="menu-publico" aria-label="Navegação principal"><a href="index.html#servicos">Serviços</a><a href="index.html#beneficios">Benefícios</a><a href="equipe/login.html">Área da equipe</a></nav><div class="nav-actions"><a class="btn secondary" href="login.html">Acessar sistema</a><a class="btn" href="cadastro.html">Criar conta</a></div></div></header>`;
}
function rodapePublico() {
  return `<footer class="footer client-footer"><div class="container footer-grid"><div>${marcaHTML("rodape")}<p>${EMPRESA.slogan}</p></div><div><h3>Contato</h3><p>${EMPRESA.telefones.join("<br>")}<br>${EMPRESA.email}</p></div><div><h3>Navegação</h3><a href="index.html">Início</a><a href="index.html#servicos">Serviços</a><a href="index.html#sobre">Sobre nós</a><a href="login.html">Acessar sistema</a></div><div><h3>Horários</h3><p>${textoHorarios()}</p></div></div><div class="container"><small>${enderecoLinha()} · <button type="button" class="ghost btn-restaurar" data-acao="restaurar-dados">Restaurar dados de exemplo</button></small></div></footer>`;
}
/* Preenche os marcadores [data-layout] e [data-empresa] das páginas públicas. */
function montarLayoutPublico() {
  document.querySelectorAll('[data-layout="cabecalho"]').forEach((el) => {
    el.outerHTML = cabecalhoPublico();
  });
  document.querySelectorAll('[data-layout="rodape"]').forEach((el) => {
    el.outerHTML = rodapePublico();
  });
  document.querySelectorAll('[data-empresa="endereco"]').forEach((el) => {
    el.textContent = enderecoFrase();
  });
  document.querySelectorAll('[data-empresa="nome"]').forEach((el) => {
    el.textContent = EMPRESA.nome;
  });
  document.querySelectorAll('[data-empresa="telefone"]').forEach((el) => {
    el.textContent = EMPRESA.telefones[0];
  });
}

/* ---------- Notificações ---------- */
function toast(texto, tipo = "info") {
  let area = document.querySelector(".toasts");
  if (!area) {
    area = document.createElement("div");
    area.className = "toasts";
    document.body.appendChild(area);
  }
  const el = document.createElement("div");
  el.className = `toast ${tipo}`;
  el.setAttribute("role", tipo === "erro" ? "alert" : "status");
  el.innerHTML = `<span>${esc(texto)}</span><button type="button" class="toast-fechar" aria-label="Fechar aviso">×</button>`;
  const fechar = () => {
    el.classList.add("saindo");
    setTimeout(() => el.remove(), 200);
  };
  el.querySelector("button").addEventListener("click", fechar);
  area.appendChild(el);
  setTimeout(fechar, tipo === "erro" ? 8000 : 4500);
  return el;
}
/* Aviso para mostrar na próxima página (ex.: depois de salvar e redirecionar). */
function avisoNaProximaPagina(texto, tipo = "sucesso") {
  sessionStorage.setItem("petPubAviso", JSON.stringify({ texto, tipo }));
}
function mostrarAvisoPendente() {
  const raw = sessionStorage.getItem("petPubAviso");
  if (raw) {
    sessionStorage.removeItem("petPubAviso");
    try {
      const a = JSON.parse(raw);
      toast(a.texto, a.tipo);
    } catch (_) {}
  }
  if (avisoArmazenamentoPendente) toast(avisoArmazenamentoPendente, "erro");
}

/* Grava e avisa se o navegador estiver sem espaço. Devolve true/false. */
function persistir(d) {
  try {
    return save(d);
  } catch (e) {
    toast(e instanceof ErroArmazenamento ? e.message : "Não foi possível salvar as alterações.", "erro");
    console.error(e);
    return false;
  }
}

/* ---------- Janelas (modal) ---------- */
/*
 * abrirModal({ titulo, corpo (HTML), botoes: [{ texto, valor, classe }], aoAbrir, antesDeFechar })
 * Devolve uma Promise com o "valor" do botão escolhido (null ao fechar com Esc).
 * antesDeFechar(valor, modal) pode devolver false para manter a janela aberta.
 */
function abrirModal({ titulo, corpo = "", botoes = [], aoAbrir, antesDeFechar }) {
  return new Promise((resolve) => {
    const anterior = document.activeElement;
    const fundo = document.createElement("div");
    fundo.className = "modal-back";
    fundo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo"><h2 id="modal-titulo">${esc(titulo)}</h2><div class="modal-corpo">${corpo}</div><div class="actions">${botoes
      .map(
        (b, i) =>
          `<button type="button" class="${b.classe || ""}" data-indice="${i}">${esc(b.texto)}</button>`,
      )
      .join("")}</div></div>`;
    const modal = fundo.querySelector(".modal");
    const fechar = (valor) => {
      if (antesDeFechar && valor !== null && antesDeFechar(valor, modal) === false) return;
      fundo.remove();
      document.removeEventListener("keydown", teclado, true);
      anterior?.focus?.();
      resolve(valor);
    };
    const teclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fechar(null);
      }
      if (e.key === "Tab") {
        const f = [...modal.querySelectorAll("button,textarea,input,select,a[href]")].filter(
          (x) => !x.disabled,
        );
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f.at(-1).focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    modal.addEventListener("click", (e) => {
      const b = e.target.closest("[data-indice]");
      if (b) fechar(botoes[Number(b.dataset.indice)].valor);
    });
    document.addEventListener("keydown", teclado, true);
    document.body.appendChild(fundo);
    aoAbrir?.(modal);
    (modal.querySelector("textarea,input") || modal.querySelector(".actions button:last-child"))?.focus();
  });
}
/* Confirmação simples. Devolve Promise<boolean>. */
async function confirmar({ titulo, texto, confirmar = "Confirmar", cancelar = "Voltar", perigo = false }) {
  const v = await abrirModal({
    titulo,
    corpo: `<p>${esc(texto)}</p>`,
    botoes: [
      { texto: cancelar, valor: false, classe: "secondary" },
      { texto: confirmar, valor: true, classe: perigo ? "perigo" : "" },
    ],
  });
  return v === true;
}

/* ---------- Ações globais (delegação) ---------- */
function sair() {
  encerrarSessao();
  location.href = naEquipe() ? "login.html" : "index.html";
}
function ligarAcoesGlobais() {
  document.addEventListener("click", async (e) => {
    const alvo = e.target.closest("[data-acao]");
    if (!alvo) return;
    const acao = alvo.dataset.acao;
    if (acao === "sair") {
      e.preventDefault();
      sair();
    } else if (acao === "detalhes-cancelamento") {
      abrirDetalhesCancelamento(alvo.dataset.valor);
    } else if (acao === "marcar-aviso-lido" || acao === "marcar-avisos-lidos") {
      const s = session();
      if (!s) return;
      const d = db();
      if (marcarAvisosLidos(d, s.tipo, s.id, acao === "marcar-aviso-lido" ? alvo.dataset.valor : null) && persistir(d))
        renderAvisos();
    } else if (acao === "restaurar-dados") {
      const ok = await confirmar({
        titulo: "Restaurar dados de exemplo?",
        texto:
          "Todos os cadastros, pets e agendamentos deste navegador serão substituídos pelos dados de exemplo.",
        confirmar: "Restaurar",
        perigo: true,
      });
      if (ok) {
        localStorage.removeItem(DB);
        location.reload();
      }
    }
  });
  const hamb = document.querySelector(".hamb");
  hamb?.addEventListener("click", () => {
    const aberto = document.querySelector(".links").classList.toggle("open");
    hamb.setAttribute("aria-expanded", String(aberto));
  });
}

/* ---------- Área do cliente: menu lateral (desktop) e barra inferior (celular) ---------- */
const MENU_CLIENTE = [
  { id: "inicio", href: "painel.html", icone: "inicio", texto: "Início" },
  { id: "pets", href: "meus-pets.html", icone: "pets", texto: "Meus pets" },
  { id: "agendamentos", href: "meus-agendamentos.html", icone: "agenda", texto: "Agendamentos" },
  { id: "conta", href: "minha-conta.html", icone: "conta", texto: "Minha conta" },
];
function clientGuard() {
  const s = session();
  if (!s || s.tipo !== "cliente") {
    location.href = "login.html";
    return null;
  }
  return s;
}
/* Monta o ambiente autenticado do cliente em volta de #client-root. */
function clientShell(active) {
  const s = clientGuard();
  if (!s) return null;
  const d = db(),
    u = d.clients.find((x) => x.id === s.id);
  if (!u || u.ativo === false) {
    encerrarSessao();
    location.href = "login.html";
    return null;
  }
  const root = document.querySelector("#client-root");
  const link = (m, cls) =>
    `<a class="${cls}${active === m.id ? " active" : ""}" ${active === m.id ? 'aria-current="page"' : ""} href="${m.href}">${icone(m.icone)}<span>${m.texto}</span>${m.id === "agendamentos" ? '<span class="badge-avisos" data-badge-avisos hidden></span>' : ""}</a>`;
  document.body.classList.add("client-app");
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<aside class="sidebar client-sidebar"><a href="painel.html" class="sidebar-logo">${marcaHTML("menu")}</a><nav class="sidebar-nav" aria-label="Menu da sua conta">${MENU_CLIENTE.map((m) => link(m, "")).join("")}<a href="#" data-acao="sair">${icone("sair")}<span>Sair</span></a></nav><div class="staff"><small>Conectado como</small><br><b>${esc(u.nome)}</b><br><small>${esc(u.email)}</small></div></aside>`,
  );
  document.body.insertAdjacentHTML(
    "beforeend",
    `<nav class="bottom-nav" aria-label="Menu da sua conta (celular)">${MENU_CLIENTE.map((m) => link(m, "bottom-item")).join("")}</nav>`,
  );
  root.insertAdjacentHTML(
    "afterbegin",
    `<div class="client-top">${marcaHTML("topo")}<span class="client-chip" title="Conectado como ${esc(u.nome)}"><span class="avatar" aria-hidden="true">${esc((u.nome.trim()[0] || "?").toUpperCase())}</span>Olá, ${esc(u.nome.split(" ")[0])}</span><button type="button" class="ghost" data-acao="sair">Sair</button></div>`,
  );
  renderAvisos();
  return { s, d, u, root };
}

/* ---------- Área da equipe ---------- */
function teamGuard() {
  const s = session();
  if (!s || s.tipo !== "equipe") {
    location.href = "login.html";
    return null;
  }
  return s;
}
function teamShell(active) {
  const s = teamGuard();
  if (!s) return null;
  const d = db(),
    u = d.staff.find((x) => x.id === s.id);
  if (!u || u.ativo === false) {
    encerrarSessao();
    location.href = "login.html";
    return null;
  }
  const item = (id, href, ic, texto) =>
    `<a class="${active === id ? "active" : ""}" ${active === id ? 'aria-current="page"' : ""} href="${href}">${icone(ic)}<span>${texto}</span>${id === "agenda" ? '<span class="badge-avisos" data-badge-avisos hidden></span>' : ""}</a>`;
  document.body.innerHTML = `<aside class="sidebar"><a href="agenda.html" class="sidebar-logo">${marcaHTML("menu")}</a><nav class="sidebar-nav" aria-label="Menu da equipe">${item("agenda", "agenda.html", "agenda", "Agenda")}${item("historico", "historico.html", "historico", "Histórico")}${item("pets", "pets.html", "pata", "Pets")}${item("servicos", "servicos.html", "servicos", "Serviços e equipe")}${item("calendario", "calendario.html", "folgas", "Folgas e feriados")}${item("conta", "conta.html", "conta", "Minha conta")}<a href="#" data-acao="sair">${icone("sair")}<span>Sair</span></a></nav><div class="staff"><b>${esc(u.nome)}</b><br><small>${esc(nomeFuncao(u.funcao))}</small>${(u.especializacoes || []).length ? `<br><small>+ ${esc(u.especializacoes.map(nomeFuncao).join(", "))}</small>` : ""}</div></aside><main class="main-team" id="team-root"></main>`;
  renderAvisos();
  return { s, d, u, root: document.querySelector("#team-root") };
}

/* Avatar do pet: foto ou inicial. */
function avatarPet(p, classe = "pet-avatar") {
  return p.foto
    ? `<img class="${classe}" src="${p.foto}" alt="Foto de ${esc(p.nome)}">`
    : `<span class="${classe}" aria-hidden="true">${esc((p.nome || "?")[0].toUpperCase())}</span>`;
}

/* =========================================================================
 * Cancelamentos e avisos — componentes de tela usados pelas duas áreas
 * ========================================================================= */
const tipoDaSessao = () => session()?.tipo; // "cliente" | "equipe"

/* Resumo de um agendamento (para modais). */
function resumoAgendamentoHTML(d, a, { comCliente = false } = {}) {
  const p = d.pets.find((x) => x.id === a.petId),
    v = servicoPorId(d, a.serviceId),
    f = funcionarioPorId(d, a.staffId),
    c = d.clients.find((x) => x.id === a.clientId);
  return `<dl class="info-list">${comCliente ? `<div><dt>Cliente</dt><dd>${esc(c?.nome || "—")}${c?.ativo === false ? " (conta excluída)" : ""}</dd></div>` : ""}<div><dt>Pet</dt><dd>${esc(p?.nome || "—")}${p ? ` (${esc(nomeTipo(p.tipo))})` : ""}</dd></div><div><dt>Serviço</dt><dd>${esc(v?.nome || "—")}</dd></div><div><dt>Data e horário</dt><dd>${dataExtenso(a.date)}, das ${a.time} às ${paraHora(paraMin(a.time) + (a.duracao || 60))}</dd></div><div><dt>Profissional</dt><dd>${esc(f?.nome || "—")}${f?.ativo === false ? " (conta excluída)" : ""}</dd></div></dl>`;
}

/* Selo com a origem do cancelamento (cor diferente para cliente, equipe e sistema). */
function seloCancelamento(a, paraCliente = false) {
  if (a.status !== "Cancelado") return "";
  const o = origemDe(a),
    texto = paraCliente && o === ORIGENS_CANCELAMENTO.cliente ? o.rotuloCliente : o.rotulo;
  return `<span class="selo-cancel selo-${o.classe}">${esc(texto)}</span>`;
}
const botaoDetalhesCancelamento = (a) =>
  a.status === "Cancelado"
    ? `<button type="button" class="link-btn" data-acao="detalhes-cancelamento" data-valor="${esc(a.id)}">Ver detalhes do cancelamento</button>`
    : "";

/* Modal com todos os dados do cancelamento. Cliente só abre os próprios agendamentos. */
async function abrirDetalhesCancelamento(agendamentoId) {
  const s = session(),
    d = db(),
    a = d.appointments.find((x) => x.id === agendamentoId);
  if (!s || !a || a.status !== "Cancelado" || (s.tipo === "cliente" && a.clientId !== s.id)) {
    toast("Cancelamento não encontrado.", "erro");
    return;
  }
  const cx = a.cancelamento || {},
    o = origemDe(a),
    quem =
      cx.por === "sistema"
        ? `Sistema (automático)${cx.usuarioNome ? ` — ação de ${esc(cx.usuarioNome)}` : ""}`
        : `${cx.por === "cliente" ? "Cliente" : "Equipe"}${cx.usuarioNome ? `: ${esc(cx.usuarioNome)}` : ""}`;
  await abrirModal({
    titulo: "Detalhes do cancelamento",
    corpo: `<p class="selo-linha">${seloCancelamento(a, s.tipo === "cliente")}</p>${resumoAgendamentoHTML(d, a, { comCliente: s.tipo === "equipe" })}<dl class="info-list"><div><dt>Cancelado por</dt><dd>${quem}</dd></div><div><dt>Motivo</dt><dd class="motivo-texto">${esc(cx.motivo || "—")}</dd></div><div><dt>Cancelado em</dt><dd>${dataHoraBR(cx.em)}</dd></div></dl>`,
    botoes: [{ texto: "Fechar", valor: true, classe: "secondary" }],
  });
}

/*
 * Pede o motivo obrigatório. "Confirmar cancelamento" fica desabilitado até
 * existir uma justificativa válida (não vazia, não só espaços).
 * Devolve o texto ou null se a pessoa voltar.
 */
async function pedirMotivoCancelamento({ titulo, resumoHTML }) {
  let motivo = null;
  const v = await abrirModal({
    titulo,
    corpo: `<div class="resumo-cancelamento">${resumoHTML}</div><div class="field"><label for="motivo-cancelamento">Motivo do cancelamento <span aria-hidden="true">*</span></label><textarea id="motivo-cancelamento" rows="4" maxlength="500" required placeholder="Informe o motivo do cancelamento..." aria-describedby="motivo-dica"></textarea><small class="muted" id="motivo-dica">Obrigatório, com pelo menos ${MOTIVO_MIN} caracteres.</small></div>`,
    botoes: [
      { texto: "Voltar", valor: null, classe: "secondary" },
      { texto: "Confirmar cancelamento", valor: "ok", classe: "perigo" },
    ],
    aoAbrir: (m) => {
      const campo = m.querySelector("#motivo-cancelamento"),
        botao = m.querySelector('[data-indice="1"]'),
        atualizar = () => (botao.disabled = !motivoValido(campo.value));
      campo.addEventListener("input", atualizar);
      atualizar();
    },
    antesDeFechar: (valor, m) => {
      if (valor !== "ok") return true;
      const t = m.querySelector("#motivo-cancelamento").value;
      if (!motivoValido(t)) return false;
      motivo = t;
      return true;
    },
  });
  return v === "ok" ? motivo : null;
}

/* Confirmação de exclusão de conta (cliente ou equipe). Devolve true/false. */
async function confirmarExclusaoConta({ quantidadeFuturos, consequencias }) {
  const v = await abrirModal({
    titulo: "Excluir minha conta?",
    corpo: `<p>Esta ação é permanente. Ao confirmar:</p><ul class="lista-consequencias">${consequencias.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>${quantidadeFuturos ? `<p class="notice erro">${quantidadeFuturos} agendamento(s) futuro(s) será(ão) cancelado(s) agora.</p>` : '<p class="notice">Não há agendamentos futuros pendentes nesta conta.</p>'}`,
    botoes: [
      { texto: "Voltar", valor: false, classe: "secondary" },
      { texto: "Confirmar exclusão", valor: true, classe: "perigo" },
    ],
  });
  return v === true;
}
const zonaDePerigoHTML = (texto) =>
  `<section class="card zona-perigo" aria-labelledby="zona-perigo-titulo"><h2 id="zona-perigo-titulo">${icone("aviso")} Zona de perigo</h2><p>${esc(texto)}</p><button type="button" class="perigo" data-acao="excluir-conta">Excluir minha conta</button></section>`;

/* ---------- Avisos persistentes ---------- */
/* Preenche todos os [data-avisos] da página e os contadores do menu. */
function renderAvisos() {
  const s = session();
  if (!s) return;
  const d = db(),
    lista = avisosPara(d, s.tipo, s.id),
    novos = lista.filter((n) => !n.lida),
    lidos = lista.filter((n) => n.lida);
  document.querySelectorAll("[data-badge-avisos]").forEach((b) => {
    b.hidden = !novos.length;
    b.textContent = novos.length;
    b.setAttribute("aria-label", `${novos.length} aviso(s) novo(s)`);
  });
  const item = (n) => {
    const a = d.appointments.find((x) => x.id === n.agendamentoId);
    return `<li class="aviso ${n.lida ? "lido" : ""} aviso-${a ? origemDe(a).classe : "sistema"}"><div><b>${esc(n.titulo)}</b><p>${esc(n.texto)}</p><small class="muted">${dataHoraBR(n.criadaEm)}</small></div><div class="aviso-acoes">${a && a.status === "Cancelado" ? botaoDetalhesCancelamento(a) : ""}${n.lida ? "" : `<button type="button" class="ghost" data-acao="marcar-aviso-lido" data-valor="${esc(n.id)}">Marcar como lido</button>`}</div></li>`;
  };
  document.querySelectorAll("[data-avisos]").forEach((el) => {
    if (!lista.length) {
      el.innerHTML = "";
      return;
    }
    el.innerHTML = `<section class="avisos" aria-labelledby="avisos-titulo"><div class="row-between"><h2 id="avisos-titulo">${icone("sino")} Avisos${novos.length ? ` <span class="badge-avisos">${novos.length}</span>` : ""}</h2>${novos.length > 1 ? '<button type="button" class="ghost" data-acao="marcar-avisos-lidos">Marcar todos como lidos</button>' : ""}</div>${novos.length ? `<ul class="lista-avisos">${novos.map(item).join("")}</ul>` : '<p class="muted">Nenhum aviso novo.</p>'}${lidos.length ? `<details class="avisos-anteriores"><summary>Avisos anteriores (${lidos.length})</summary><ul class="lista-avisos">${lidos.map(item).join("")}</ul></details>` : ""}</section>`;
  });
}
