/* =========================================================================
 * equipe.js — área da equipe: agenda do dia, detalhe do atendimento,
 * histórico e cadastro de fechamentos/folgas.
 * Depende de: util, calendario, dados, agendamentos, layout.
 * ========================================================================= */

let teamDate = null,
  teamFilter = "Todos",
  teamProfissional = "Todos",
  teamAnimal = "Todos";

/* Filtro por tipo de animal, reaproveitado na agenda, no histórico e em Pets. */
const selectAnimais = (id, atual) =>
  `<label class="sr-only" for="${id}">Animal</label><select id="${id}" style="width:auto"><option value="Todos">Todos os animais</option>${Object.entries(TIPOS_ANIMAIS).map(([k, c]) => `<option value="${esc(k)}" ${atual === k ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</select>`;
const celulaAnimal = (p) =>
  p ? `${esc(nomeTipo(p.tipo))}<br><small class="muted">${esc(p.raca)}</small>` : "—";

const marcaVencido = (a) =>
  a.vencido ? ' <span class="tag-vencido" title="O horário passou sem registro de atendimento">Vencido</span>' : "";
const faixaAg = (a) => `${a.time}–${paraHora(paraMin(a.time) + (a.duracao || 60))}`;

/* ---------- Agenda ---------- */
function initAgenda() {
  const c = teamShell("agenda");
  if (!c) return;
  teamDate = teamDate || iso(hoje());
  renderAgenda();
  c.root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (b?.dataset.acao === "dia") {
      teamDate = iso(add(dataDe(teamDate), Number(b.dataset.valor)));
      renderAgenda();
    }
    if (b?.dataset.acao === "hoje") {
      teamDate = iso(hoje());
      renderAgenda();
    }
    if (b?.dataset.acao === "cancelar-atendimento") cancelarPelaEquipe(b.dataset.valor, renderAgenda);
  });
  c.root.addEventListener("change", (e) => {
    if (e.target.id === "filtro-status") teamFilter = e.target.value;
    if (e.target.id === "filtro-prof") teamProfissional = e.target.value;
    if (e.target.id === "filtro-animal") teamAnimal = e.target.value;
    if (["filtro-status", "filtro-prof", "filtro-animal"].includes(e.target.id)) renderAgenda();
  });
}
function renderAgenda() {
  const d = db(),
    root = document.querySelector("#team-root");
  const list = d.appointments.filter((a) => a.date === teamDate),
    filtered = list
      .filter((a) => teamFilter === "Todos" || a.status === teamFilter)
      .filter((a) => teamProfissional === "Todos" || a.staffId === teamProfissional)
      .filter((a) => teamAnimal === "Todos" || d.pets.find((p) => p.id === a.petId)?.tipo === teamAnimal),
    count = (st) => list.filter((a) => a.status === st).length,
    vencidos = list.filter((a) => a.vencido).length;
  const fechado = motivoLojaFechada(d, teamDate),
    folgas = d.folgas
      .filter((f) => f.date === teamDate)
      .map((f) => funcionarioPorId(d, f.staffId)?.nome)
      .filter(Boolean);
  root.innerHTML = `<div data-avisos></div><div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Agenda</h1><p>Confira os horários e atualize os atendimentos.</p></div><div class="row"><button type="button" class="secondary" data-acao="dia" data-valor="-1" aria-label="Dia anterior">‹</button><b aria-live="polite">${dataExtenso(teamDate)}</b><button type="button" class="secondary" data-acao="dia" data-valor="1" aria-label="Próximo dia">›</button>${teamDate !== iso(hoje()) ? '<button type="button" class="ghost" data-acao="hoje">Hoje</button>' : ""}</div></div>${
    fechado ? `<div class="notice">${esc(fechado)}</div>` : ""
  }${folgas.length ? `<div class="notice">De folga neste dia: <b>${folgas.map(esc).join(", ")}</b>.</div>` : ""}<div class="stats"><div class="stat">Total<b>${list.length}</b></div><div class="stat">Concluídos<b>${count("Concluído")}</b></div><div class="stat">Pendentes<b>${count("Pendente") + count("Em andamento")}</b></div><div class="stat">Não realizados<b>${count("Não realizado")}</b>${vencidos ? `<small class="stat-extra">${vencidos} vencido(s) automaticamente</small>` : ""}</div></div><div class="row filtros" style="justify-content:space-between;margin:20px 0"><h2>Agendamentos do dia</h2><div class="row filtros-linha">${selectAnimais("filtro-animal", teamAnimal)}<label class="sr-only" for="filtro-prof">Profissional</label><select id="filtro-prof" style="width:auto"><option value="Todos">Todos os profissionais</option>${d.staff.map((f) => `<option value="${esc(f.id)}" ${teamProfissional === f.id ? "selected" : ""}>${esc(f.nome)}${f.ativo === false ? " (conta excluída)" : ""}</option>`).join("")}</select><label class="sr-only" for="filtro-status">Status</label><select id="filtro-status" style="width:auto">${["Todos", "Pendente", "Em andamento", "Concluído", "Não realizado", "Cancelado"].map((x) => `<option ${teamFilter === x ? "selected" : ""}>${x}</option>`).join("")}</select></div></div>${
    filtered.length
      ? `<div class="table-wrap"><table><thead><tr><th>Horário</th><th>Pet</th><th>Animal</th><th>Cliente</th><th>Serviço</th><th>Profissional</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${filtered
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((a) => {
            const p = d.pets.find((x) => x.id === a.petId),
              cl = d.clients.find((x) => x.id === a.clientId),
              v = servicoPorId(d, a.serviceId),
              f = funcionarioPorId(d, a.staffId);
            return `<tr class="${a.vencido ? "row-vencido" : ""}"><td>${faixaAg(a)}</td><td>${esc(p?.nome)}</td><td>${celulaAnimal(p)}</td><td>${esc(cl?.nome)}</td><td>${esc(v?.nome)}</td><td>${esc(f?.nome || "—")}</td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span>${marcaVencido(a)}${a.status === "Cancelado" ? `<br>${seloCancelamento(a)}<br>${botaoDetalhesCancelamento(a)}` : ""}</td><td class="acoes-linha"><a class="btn secondary" href="atendimento.html?id=${encodeURIComponent(a.id)}">Abrir</a>${ehCancelavel(a) ? `<button type="button" class="ghost" data-acao="cancelar-atendimento" data-valor="${esc(a.id)}">Cancelar atendimento</button>` : ""}</td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : '<div class="empty">Nenhum agendamento para este dia.</div>'
  }`;
  renderAvisos();
}

/* ---------- Detalhe do atendimento ---------- */
function initDetail() {
  const c = teamShell("agenda");
  if (!c) return;
  renderDetalhe();
  c.root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b || b.disabled) return;
    const id = new URLSearchParams(location.search).get("id");
    if (b.dataset.acao === "iniciar") updateStatus(id, "Em andamento");
    if (b.dataset.acao === "concluir") updateStatus(id, "Concluído");
    if (b.dataset.acao === "nao-realizado") openReason(id);
    if (b.dataset.acao === "cancelar-atendimento") cancelarPelaEquipe(id, renderDetalhe);
    if (b.dataset.acao === "reagendar") reagendarComOutroProfissional(id);
  });
}
function renderDetalhe() {
  const d = db(),
    root = document.querySelector("#team-root"),
    id = new URLSearchParams(location.search).get("id"),
    a = d.appointments.find((x) => x.id === id);
  if (!a) {
    root.innerHTML = '<a href="agenda.html">← Voltar à agenda</a><p>Agendamento não encontrado.</p>';
    return;
  }
  const p = d.pets.find((x) => x.id === a.petId),
    cl = d.clients.find((x) => x.id === a.clientId),
    v = servicoPorId(d, a.serviceId),
    f = funcionarioPorId(d, a.staffId),
    allowed = new Date() >= new Date(a.date + "T" + a.time),
    bloqueado = !allowed || a.status === "Cancelado";
  root.innerHTML = `<a href="agenda.html">← Voltar à agenda</a><div class="team-head" style="margin-top:20px"><div><span class="eyebrow">Atendimento</span><h1>${esc(p?.nome || "Pet")}</h1><p>${dataBR(a.date)}, ${faixaAg(a)} · <span class="status ${statusClass(a.status)}">${esc(a.status)}</span>${marcaVencido(a)}</p></div></div>${
    a.vencido
      ? '<div class="notice">Este atendimento foi marcado como "Não realizado" automaticamente porque o horário passou sem registro. Se ele aconteceu, marque como concluído.</div>'
      : ""
  }<div class="cards"><section class="card"><h3>Dados do pet</h3><p><b>${esc(p?.nome)}</b></p>${p ? `<dl class="info-list compact"><div><dt>Animal</dt><dd>${esc(nomeTipo(p.tipo))}</dd></div><div><dt>${esc(campoEspecie(p.tipo))}</dt><dd>${esc(p.raca)}${opcaoPorNome(p.tipo, p.raca)?.ci ? ` <i>(${esc(opcaoPorNome(p.tipo, p.raca).ci)})</i>` : ""}</dd></div>${detalhesPetHTML(p)}<div><dt>Peso · Idade</dt><dd>${kgTexto(p.pesoKg)} · ${Idade.texto(p.idade)}</dd></div></dl>` : ""}${avisoLegalPet(p)}</section><section class="card"><h3>Cliente</h3><p>${esc(cl?.nome)}<br>${esc(cl?.email)}<br>${esc(cl?.telefone || "")}</p></section><section class="card"><h3>Serviço</h3><p>${esc(v?.nome)}<br>${money(v?.preco || 0)} · ${a.duracao} min<br>Profissional: ${f ? `${esc(f.nome)} (${esc(nomeFuncao(f.funcao))})` : "—"}</p>${v?.descricao ? `<p class="muted">${esc(v.descricao)}</p>` : ""}${v?.regras?.length ? `<ul class="regras">${v.regras.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}${a.justificativa ? `<p><b>Indicação informada pelo tutor:</b> ${esc(a.justificativa)}</p>` : ""}</section><section class="card"><h3>Observações</h3><p>${esc(a.observacoes || "Nenhuma observação.")}</p></section></div>${!allowed ? '<div class="notice">As ações de concluir ou marcar como não realizado só ficam disponíveis a partir do dia e horário do agendamento.</div>' : ""}${a.status === "Cancelado" ? blocoCancelamentoEquipe(d, a) : ""}<div class="actions">${a.status === "Pendente" ? '<button type="button" data-acao="iniciar">Iniciar atendimento</button>' : ""}<button type="button" data-acao="concluir" ${bloqueado ? "disabled" : ""}>Marcar como concluído</button><button type="button" class="secondary" data-acao="nao-realizado" ${bloqueado ? "disabled" : ""}>Marcar como não realizado</button>${ehCancelavel(a) ? '<button type="button" class="perigo" data-acao="cancelar-atendimento">Cancelar atendimento</button>' : ""}</div>`;
}
function updateStatus(id, status) {
  const d = db(),
    a = d.appointments.find((x) => x.id === id);
  if (!a) return;
  if (status !== "Em andamento" && new Date() < new Date(a.date + "T" + a.time)) {
    toast("Esta ação só pode ser feita a partir do horário agendado.", "erro");
    return;
  }
  a.status = status;
  a.vencido = false;
  if (!persistir(d)) return;
  toast(`Atendimento atualizado: ${status}.`, "sucesso");
  renderDetalhe();
}
async function openReason(id) {
  let texto = "";
  const motivo = await abrirModal({
    titulo: "Por que não foi realizado?",
    corpo:
      '<label for="reason">Motivo <span aria-hidden="true">*</span></label><textarea id="reason" rows="4" required></textarea><p class="error" id="reason-error"></p>',
    botoes: [
      { texto: "Voltar", valor: null, classe: "secondary" },
      { texto: "Confirmar", valor: "ok" },
    ],
    antesDeFechar: (valor, modal) => {
      if (valor !== "ok") return true;
      const t = modal.querySelector("#reason").value.trim();
      if (!t) {
        modal.querySelector("#reason-error").textContent = "Informe o motivo para continuar.";
        modal.querySelector("#reason").focus();
        return false;
      }
      texto = t;
      return true;
    },
  });
  if (motivo !== "ok") return;
  const d = db(),
    a = d.appointments.find((x) => x.id === id);
  a.status = "Não realizado";
  a.vencido = false;
  a.observacoes = texto;
  if (!persistir(d)) return;
  toast("Atendimento marcado como não realizado.", "sucesso");
  renderDetalhe();
}

/* ---------- Cancelamento pela equipe (mesma lógica central do cliente) ---------- */
async function cancelarPelaEquipe(id, aposCancelar) {
  const s = session(),
    d = db(),
    a = d.appointments.find((x) => x.id === id);
  if (!ehCancelavel(a))
    return toast(a?.status === "Cancelado" ? "Este agendamento já foi cancelado." : "Este atendimento não pode ser cancelado.", "erro");
  const motivo = await pedirMotivoCancelamento({
    titulo: "Cancelar atendimento",
    resumoHTML: resumoAgendamentoHTML(d, a, { comCliente: true }),
  });
  if (motivo === null) return;
  const d2 = db(),
    eu = funcionarioPorId(d2, s.id),
    r = cancelarAgendamento(d2, id, { origem: "equipe", motivo, usuario: { tipo: "equipe", id: s.id, nome: eu?.nome } });
  if (!r.ok) return toast(r.msg, "erro"); // ex.: alguém cancelou antes
  if (!persistir(d2)) return;
  toast("Atendimento cancelado. O cliente foi avisado.", "sucesso");
  aposCancelar();
}

/* Bloco de cancelamento no detalhe do atendimento. */
function blocoCancelamentoEquipe(d, a) {
  const cx = a.cancelamento || {},
    novo = a.reagendadoPara && d.appointments.find((x) => x.id === a.reagendadoPara);
  return `<section class="card cancelamento-card cancel-${origemDe(a).classe}"><h3>Cancelamento</h3><p>${seloCancelamento(a)}</p><dl class="info-list"><div><dt>Motivo</dt><dd class="motivo-texto">${esc(cx.motivo || "—")}</dd></div><div><dt>Cancelado em</dt><dd>${dataHoraBR(cx.em)}</dd></div><div><dt>Por</dt><dd>${esc(cx.usuarioNome || (cx.por === "sistema" ? "Sistema" : "—"))}</dd></div></dl>${
    novo
      ? `<p class="notice">Novo agendamento criado pela equipe: ${dataBR(novo.date)} às ${novo.time} com ${esc(funcionarioPorId(d, novo.staffId)?.nome || "—")}. <a href="atendimento.html?id=${encodeURIComponent(novo.id)}">Abrir</a></p>`
      : podeReagendar(d, a)
        ? '<button type="button" data-acao="reagendar">Agendar com outro profissional</button>'
        : ""
  }</section>`;
}
/* A equipe pode marcar de novo, com outro profissional, atendimentos cancelados pela
 * equipe ou pela saída de um funcionário — se cliente e pet continuam ativos. */
function podeReagendar(d, a) {
  if (a.status !== "Cancelado" || a.reagendadoPara) return false;
  if (!["equipe", "exclusao-funcionario"].includes(a.cancelamento?.origem)) return false;
  const c = d.clients.find((x) => x.id === a.clientId),
    p = d.pets.find((x) => x.id === a.petId);
  return c?.ativo !== false && p?.ativo !== false && !!servicoPorId(d, a.serviceId);
}
async function reagendarComOutroProfissional(id) {
  const d = db(),
    a = d.appointments.find((x) => x.id === id);
  if (!podeReagendar(d, a)) return toast("Este atendimento não pode ser reagendado pela equipe.", "erro");
  const sv = servicoPorId(d, a.serviceId);
  let escolha = null;
  const preencher = (m) => {
    const dd = db(),
      data = m.querySelector("#rg-data").value,
      selHora = m.querySelector("#rg-hora"),
      selProf = m.querySelector("#rg-prof");
    const livres = data
      ? horariosDeInicio(dd, data, sv.duracao).filter((t) => avaliarHorario(dd, { petId: a.petId, serviceId: sv.id, date: data, time: t }).livre)
      : [];
    const horaAtual = livres.includes(selHora.value) ? selHora.value : livres[0] || "";
    selHora.innerHTML = livres.length
      ? livres.map((t) => `<option ${t === horaAtual ? "selected" : ""}>${t}</option>`).join("")
      : `<option value="">${data ? "Sem horários livres" : "Escolha a data"}</option>`;
    const equipe = horaAtual
      ? avaliarHorario(dd, { petId: a.petId, serviceId: sv.id, date: data, time: horaAtual }).equipe.filter((x) => x.situacao.livre)
      : [];
    selProf.innerHTML = equipe.length
      ? equipe.map((x) => `<option value="${esc(x.funcionario.id)}">${esc(x.funcionario.nome)}</option>`).join("")
      : '<option value="">Nenhum profissional livre</option>';
  };
  const v = await abrirModal({
    titulo: "Agendar com outro profissional",
    corpo: `${resumoAgendamentoHTML(d, a, { comCliente: true })}<div class="field"><label for="rg-data">Nova data</label><input type="date" id="rg-data" min="${iso(hoje())}"></div><div class="field"><label for="rg-hora">Horário</label><select id="rg-hora"></select></div><div class="field"><label for="rg-prof">Profissional</label><select id="rg-prof"></select></div><p class="error" id="rg-erro"></p>`,
    botoes: [
      { texto: "Voltar", valor: null, classe: "secondary" },
      { texto: "Confirmar novo agendamento", valor: "ok" },
    ],
    aoAbrir: (m) => {
      preencher(m);
      m.querySelector("#rg-data").addEventListener("change", () => preencher(m));
      m.querySelector("#rg-hora").addEventListener("change", () => preencher(m));
    },
    antesDeFechar: (valor, m) => {
      if (valor !== "ok") return true;
      const dados = {
        clientId: a.clientId,
        petId: a.petId,
        serviceId: sv.id,
        date: m.querySelector("#rg-data").value,
        time: m.querySelector("#rg-hora").value,
        staffId: m.querySelector("#rg-prof").value,
        confirmouExcepcional: true,
        justificativa: a.justificativa || "Reagendamento pela equipe",
      };
      const r = validarAgendamento(db(), dados);
      if (!r.ok) {
        m.querySelector("#rg-erro").textContent = r.msg;
        return false;
      }
      escolha = dados;
      return true;
    },
  });
  if (v !== "ok" || !escolha) return;
  const s = session(),
    d2 = db(),
    orig = d2.appointments.find((x) => x.id === id),
    r = validarAgendamento(d2, escolha);
  if (!r.ok || !podeReagendar(d2, orig)) return toast(r.ok ? "Este atendimento já foi reagendado." : r.msg, "erro");
  const novo = {
    id: gerarId("a"),
    clientId: escolha.clientId,
    petId: escolha.petId,
    serviceId: escolha.serviceId,
    staffId: escolha.staffId,
    date: escolha.date,
    time: escolha.time,
    duracao: sv.duracao,
    status: "Pendente",
    observacoes: `Agendado pela equipe para substituir o atendimento cancelado de ${dataBR(orig.date)}.`,
    reagendadoDe: orig.id,
    criadoPor: { tipo: "equipe", id: s.id },
    ...(orig.justificativa ? { justificativa: orig.justificativa } : {}),
  };
  d2.appointments.push(novo);
  orig.reagendadoPara = novo.id;
  const prof = funcionarioPorId(d2, novo.staffId),
    pet = d2.pets.find((p) => p.id === novo.petId);
  notificar(d2, { tipo: "cliente", id: novo.clientId }, {
    tipo: "reagendamento",
    agendamentoId: novo.id,
    titulo: "A equipe da Pet Pub marcou um novo horário para você",
    texto: `${sv.nome} de ${pet?.nome || "seu pet"} em ${dataBR(novo.date)}, às ${novo.time}, com ${prof?.nome || "a equipe"}.`,
  });
  if (!persistir(d2)) return;
  toast("Novo agendamento criado. O cliente foi avisado.", "sucesso");
  renderDetalhe();
}

/* ---------- Minha conta (funcionário) ---------- */
function initContaEquipe() {
  const c = teamShell("conta");
  if (!c) return;
  const { d, u } = c,
    servs = servicosDoFuncionario(d, u),
    futuros = futurosPendentes(d, (a) => a.staffId === u.id);
  c.root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Minha conta</h1><p>Seus dados na Pet Pub.</p></div></div><div class="cards"><section class="card"><h2>Dados</h2><dl class="info-list"><div><dt>Nome</dt><dd>${esc(u.nome)}</dd></div><div><dt>E-mail</dt><dd>${esc(u.email)}</dd></div><div><dt>Função</dt><dd>${esc(nomeFuncao(u.funcao))}</dd></div><div><dt>Especializações</dt><dd>${(u.especializacoes || []).map((e) => esc(nomeFuncao(e))).join(", ") || "Nenhuma"}</dd></div></dl></section><section class="card"><h2>Resumo</h2><dl class="info-list"><div><dt>Serviços que realiza</dt><dd>${servs.length}</dd></div><div><dt>Atendimentos futuros</dt><dd>${futuros.length}</dd></div></dl><div class="actions"><button type="button" class="ghost" data-acao="sair">Sair</button></div></section></div>${zonaDePerigoHTML("Excluir a conta desativa seu acesso e tira você da lista de profissionais. Seus atendimentos futuros serão cancelados (sem transferência automática) e os clientes serão avisados.")}`;
  c.root.querySelector('[data-acao="excluir-conta"]').addEventListener("click", excluirMinhaContaEquipe);
}
async function excluirMinhaContaEquipe() {
  const s = session(),
    d = db(),
    futuros = futurosPendentes(d, (a) => a.staffId === s.id).length;
  const ok = await confirmarExclusaoConta({
    quantidadeFuturos: futuros,
    consequencias: [
      "Sua conta será desativada e você perderá o acesso.",
      "Você deixará de aparecer como profissional para novos agendamentos.",
      "Seus atendimentos futuros serão cancelados automaticamente e os horários ficarão livres; eles não são transferidos para outra pessoa.",
      "Os clientes envolvidos serão avisados.",
      "O histórico dos atendimentos fica guardado para consulta da equipe.",
    ],
  });
  if (!ok) return;
  const d2 = db(),
    r = excluirContaFuncionario(d2, s.id);
  if (!r.ok) return toast(r.msg, "erro");
  if (!persistir(d2)) return;
  encerrarSessao();
  avisoNaProximaPagina(
    `Sua conta foi excluída.${r.valor.cancelados.length ? ` ${r.valor.cancelados.length} atendimento(s) futuro(s) foram cancelados e os clientes, avisados.` : ""}`,
  );
  location.href = "login.html";
}

/* ---------- Histórico ---------- */
let historicoAnimal = "Todos";
function initHistory() {
  const c = teamShell("historico");
  if (!c) return;
  renderHistorico();
  c.root.addEventListener("change", (e) => {
    if (e.target.id !== "filtro-animal-hist") return;
    historicoAnimal = e.target.value;
    renderHistorico();
    document.querySelector("#filtro-animal-hist")?.focus();
  });
}
function renderHistorico() {
  const d = db(),
    list = d.appointments
      .filter((a) => ["Concluído", "Não realizado", "Cancelado"].includes(a.status))
      .filter((a) => historicoAnimal === "Todos" || d.pets.find((p) => p.id === a.petId)?.tipo === historicoAnimal)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  document.querySelector("#team-root").innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Histórico</h1><p>Atendimentos finalizados, não realizados e cancelados.</p></div><div class="row">${selectAnimais("filtro-animal-hist", historicoAnimal)}</div></div>${
    list.length
      ? `<div class="table-wrap"><table><thead><tr><th>Data</th><th>Horário</th><th>Pet</th><th>Animal</th><th>Cliente</th><th>Serviço</th><th>Profissional</th><th>Status</th></tr></thead><tbody>${list
          .map((a) => {
            const p = d.pets.find((x) => x.id === a.petId),
              cl = d.clients.find((x) => x.id === a.clientId),
              v = servicoPorId(d, a.serviceId),
              f = funcionarioPorId(d, a.staffId);
            return `<tr class="${a.vencido ? "row-vencido" : ""}"><td>${dataBR(a.date)}</td><td>${faixaAg(a)}</td><td>${esc(p?.nome)}</td><td>${celulaAnimal(p)}</td><td>${esc(cl?.nome)}</td><td>${esc(v?.nome)}</td><td>${esc(f?.nome || "—")}</td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span>${marcaVencido(a)}${a.status === "Cancelado" ? `<br>${seloCancelamento(a)}<br>${botaoDetalhesCancelamento(a)}` : ""}</td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : '<div class="empty">Nenhum atendimento finalizado para esse filtro.</div>'
  }`;
}

/* Ressalva legal do pet (para a equipe conferir a documentação). */
function avisoLegalPet(p) {
  if (!p) return "";
  const sit = Especie.situacaoLegal(p.tipo, opcaoPorNome(p.tipo, p.raca) ? p.raca : OPCAO_NAO_INFORMADA);
  if (!sit || (!opcaoPorNome(p.tipo, p.raca)?.legal && !p.origemLegalDeclarada && p.tipo !== "Quelônio")) return "";
  return `<div class="aviso-legal"><strong>${esc(SITUACOES_LEGAIS[sit].titulo)}</strong><p>${esc(SITUACOES_LEGAIS[sit].texto)}</p></div>`;
}

/* ---------- Pets cadastrados ---------- */
let petsTipo = "Todos",
  petsBusca = "";
function initPetsEquipe() {
  const c = teamShell("pets");
  if (!c) return;
  c.root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Pets cadastrados</h1><p>Todos os animais atendidos pela Pet Pub, com raça, espécie ou variedade.</p></div></div><div id="pets-resumo"></div><div class="row filtros-linha" style="margin:18px 0">${selectAnimais("filtro-tipo-pet", petsTipo)}<label class="sr-only" for="busca-pet">Buscar por pet ou tutor</label><input id="busca-pet" type="search" placeholder="Buscar por pet ou tutor" style="max-width:280px"></div><div id="pets-tabela"></div>`;
  renderPetsEquipe();
  c.root.addEventListener("change", (e) => {
    if (e.target.id === "filtro-tipo-pet") {
      petsTipo = e.target.value;
      renderPetsEquipe();
    }
  });
  c.root.addEventListener("input", (e) => {
    if (e.target.id === "busca-pet") {
      petsBusca = e.target.value;
      renderPetsEquipe();
    }
  });
}
function renderPetsEquipe() {
  const d = db(),
    norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
    busca = norm(petsBusca.trim());
  const contagem = Object.keys(TIPOS_ANIMAIS).map((k) => [k, d.pets.filter((p) => p.tipo === k && p.ativo !== false).length]);
  document.querySelector("#pets-resumo").innerHTML = `<div class="stats stats-animais">${contagem.map(([k, n]) => `<div class="stat">${esc(TIPOS_ANIMAIS[k].nome)}<b>${n}</b></div>`).join("")}</div>`;
  const lista = d.pets
    .filter((p) => petsTipo === "Todos" || p.tipo === petsTipo)
    .filter((p) => {
      if (!busca) return true;
      const dono = d.clients.find((c) => c.id === p.owner);
      return norm(p.nome).includes(busca) || norm(dono?.nome).includes(busca);
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  document.querySelector("#pets-tabela").innerHTML = lista.length
    ? `<div class="table-wrap"><table><thead><tr><th>Pet</th><th>Animal</th><th>Raça / espécie</th><th>Detalhes</th><th>Peso</th><th>Idade</th><th>Tutor</th><th>Situação</th></tr></thead><tbody>${lista
        .map((p) => {
          const dono = d.clients.find((c) => c.id === p.owner),
            op = opcaoPorNome(p.tipo, p.raca),
            det = [
              p.pelagem && `Pelagem ${PELAGENS[p.pelagem]?.toLowerCase()}`,
              p.habitat && (p.habitat === "aquatico" ? "Aquático" : "Terrestre"),
              (op?.legal || p.origemLegalDeclarada) && (p.origemLegalDeclarada ? "Origem legal declarada" : "Origem legal pendente"),
            ].filter(Boolean);
          return `<tr><td>${esc(p.nome)}</td><td>${esc(nomeTipo(p.tipo))}</td><td>${esc(p.raca)}${op?.ci ? `<br><small class="muted"><i>${esc(op.ci)}</i></small>` : ""}</td><td>${det.map(esc).join("<br>") || "—"}</td><td>${kgTexto(p.pesoKg)}</td><td>${Idade.texto(p.idade)}</td><td>${esc(dono?.nome || "—")}</td><td>${p.ativo === false ? "Arquivado" : "Ativo"}</td></tr>`;
        })
        .join("")}</tbody></table></div>`
    : '<div class="empty">Nenhum pet encontrado.</div>';
}

/* ---------- Catálogo de serviços e especializações da equipe ---------- */
function initServicosEquipe() {
  const c = teamShell("servicos");
  if (!c) return;
  renderServicosEquipe();
  c.root.addEventListener("click", async (e) => {
    const b = e.target.closest('[data-acao="editar-servico"]');
    if (b) await editarServico(b.dataset.valor);
  });
}
function renderServicosEquipe() {
  const d = db(),
    root = document.querySelector("#team-root");
  const porAnimal = Object.entries(TIPOS_ANIMAIS).map(([tipo, cfg]) => {
    const lista = d.services.filter((s) => (s.animais || []).includes(tipo));
    return `<section class="catalogo-grupo"><h2>${esc(cfg.nome)}</h2>${(AVISOS_POR_ANIMAL[tipo] || []).length ? `<p class="muted">${esc(AVISOS_POR_ANIMAL[tipo][0])}</p>` : ""}<div class="table-wrap"><table><thead><tr><th>Serviço</th><th>Atende</th><th>Duração</th><th>Preço</th><th>Profissionais habilitados</th><th>Situação</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${lista
      .map((s) => {
        const restr = [
          s.pelagens && `Pelagem ${s.pelagens.map((p) => PELAGENS[p].toLowerCase()).join("/")}`,
          s.habitats && s.habitats.length === 1 && (s.habitats[0] === "aquatico" ? "Aquáticos e cágados" : "Terrestres (jabutis)"),
          s.excepcional && "Só com indicação",
        ].filter(Boolean);
        return `<tr class="${s.ativo === false ? "row-inativo" : ""}"><td><b>${esc(s.nome)}</b>${s.descricao ? `<br><small class="muted">${esc(s.descricao)}</small>` : ""}</td><td>${restr.map(esc).join("<br>") || "Todos"}</td><td>${s.duracao} min</td><td>${money(s.preco)}</td><td>${funcionariosCompativeis(d, s.id).map((f) => esc(f.nome)).join(", ") || '<span class="erro-texto">Nenhum</span>'}</td><td>${s.ativo === false ? "Desativado" : "Ativo"}</td><td><button type="button" class="secondary" data-acao="editar-servico" data-valor="${esc(s.id)}" aria-label="Editar ${esc(s.nome)} (${esc(cfg.nome)})">Editar</button></td></tr>`;
      })
      .join("")}</tbody></table></div></section>`;
  });
  const equipe = d.staff
    .map((f) => {
      const servs = servicosDoFuncionario(d, f),
        tipos = [...new Set(servs.flatMap((s) => s.animais))];
      return `<article class="card equipe-card"><h3>${esc(f.nome)}</h3><p class="muted">${esc(nomeFuncao(f.funcao))}</p><div class="tags">${(f.especializacoes || []).map((e) => `<span class="tag">${esc(nomeFuncao(e))}</span>`).join("") || '<span class="muted">Sem especializações</span>'}</div><p><b>${servs.length}</b> serviço(s) · atende ${tipos.map((t) => esc(nomeTipo(t).toLowerCase())).join(", ")}</p></article>`;
    })
    .join("");
  root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Serviços e equipe</h1><p>Catálogo por tipo de animal. Somente cuidados de higiene não clínicos; procedimentos veterinários não fazem parte do catálogo.</p></div></div><h2>Equipe e especializações</h2><div class="equipe-grid">${equipe}</div>${porAnimal.join("")}`;
}
async function editarServico(id) {
  const d = db(),
    s = servicoPorId(d, id);
  if (!s) return;
  let novos = null;
  const ok = await abrirModal({
    titulo: `Editar: ${s.nome}`,
    corpo: `<p class="muted">Atende: ${s.animais.map((t) => esc(nomeTipo(t))).join(", ")}. Mudanças valem para novos agendamentos; os já marcados mantêm a duração original.</p><div class="field"><label for="sv-preco">Preço (R$)</label><input id="sv-preco" inputmode="decimal" value="${String(s.preco).replace(".", ",")}"></div><div class="field"><label for="sv-duracao">Duração (minutos)</label><input id="sv-duracao" inputmode="numeric" value="${s.duracao}"></div><label class="check"><input type="checkbox" id="sv-ativo" ${s.ativo === false ? "" : "checked"}> Serviço ativo (aparece para os clientes)</label><p class="error" id="sv-erro"></p>`,
    botoes: [
      { texto: "Voltar", valor: null, classe: "secondary" },
      { texto: "Salvar", valor: "ok" },
    ],
    antesDeFechar: (v, modal) => {
      if (v !== "ok") return true;
      const preco = Number(modal.querySelector("#sv-preco").value.replace(",", ".")),
        dur = Number(modal.querySelector("#sv-duracao").value),
        erro = modal.querySelector("#sv-erro");
      if (!isFinite(preco) || preco <= 0 || preco > 5000) return (erro.textContent = "Informe um preço entre R$ 0,01 e R$ 5.000."), false;
      if (!Number.isInteger(dur) || dur < 5 || dur > 240 || dur % 5)
        return (erro.textContent = "A duração deve ser de 5 a 240 minutos, em múltiplos de 5."), false;
      novos = { preco: Math.round(preco * 100) / 100, duracao: dur, ativo: modal.querySelector("#sv-ativo").checked };
      return true;
    },
  });
  if (ok !== "ok" || !novos) return;
  const d2 = db(),
    alvo = servicoPorId(d2, id);
  Object.assign(alvo, novos);
  if (!persistir(d2)) return;
  toast(`${alvo.nome} atualizado.`, "sucesso");
  renderServicosEquipe();
}

/* ---------- Folgas, fechamentos e feriados ---------- */
function initCalendarioEquipe() {
  const c = teamShell("calendario");
  if (!c) return;
  const min = iso(hoje());
  c.root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Folgas e feriados</h1><p>Datas em que a loja fecha e folgas individuais. Um funcionário de folga não bloqueia os demais.</p></div></div><div class="cards"><section class="card"><h2>Fechar a loja</h2><form id="form-fechamento" novalidate><div class="field"><label for="fc-data">Data</label><input type="date" id="fc-data" name="data" min="${min}" required></div><div class="field"><label for="fc-motivo">Motivo</label><input id="fc-motivo" name="motivo" maxlength="80" placeholder="Ex.: inventário, reforma" required></div><button type="submit">Adicionar fechamento</button></form><h3>Fechamentos cadastrados</h3><ul class="lista-datas" id="lista-fechamentos"></ul></section><section class="card"><h2>Folga de funcionário</h2><form id="form-folga" novalidate><div class="field"><label for="fg-func">Funcionário</label><select id="fg-func" name="func" required><option value="">Selecione</option>${c.d.staff.map((f) => `<option value="${esc(f.id)}">${esc(f.nome)} (${esc(nomeFuncao(f.funcao))})</option>`).join("")}</select></div><div class="field"><label for="fg-data">Data</label><input type="date" id="fg-data" name="data" min="${min}" required></div><div class="field"><label for="fg-motivo">Motivo (opcional)</label><input id="fg-motivo" name="motivo" maxlength="80" placeholder="Ex.: consulta médica"></div><button type="submit">Adicionar folga</button></form><h3>Folgas cadastradas</h3><ul class="lista-datas" id="lista-folgas"></ul></section></div><section class="card" style="margin-top:16px"><h2>Feriados dos próximos 12 meses</h2><p class="muted">Definidos em js/calendario.js (nacionais, estadual de SC e municipal de Joinville). Nesses dias a loja não abre.</p><ul class="lista-datas" id="lista-feriados"></ul></section>`;
  renderListasCalendario();

  const fFc = document.querySelector("#form-fechamento"),
    fFg = document.querySelector("#form-folga");
  fFc.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = db(),
      data = fFc.data.value,
      motivo = fFc.motivo.value.trim();
    [fFc.data, fFc.motivo].forEach((i) => mostrarErroCampo(i, ""));
    if (!data || data < iso(hoje()))
      return mostrarErroCampo(fFc.data, "Escolha uma data de hoje em diante.");
    const jaFechado = motivoLojaFechada(d, data);
    if (jaFechado) return mostrarErroCampo(fFc.data, `A loja já está fechada nesse dia. ${jaFechado}`);
    if (!motivo) return mostrarErroCampo(fFc.motivo, "Informe o motivo do fechamento.");
    const afetados = ocupacoesDoDia(d, data).length;
    if (
      afetados &&
      !(await confirmar({
        titulo: "Há agendamentos nesse dia",
        texto: `${afetados} agendamento(s) pendente(s) em ${dataBR(data)}. Eles não serão cancelados automaticamente: avise os clientes para remarcarem.`,
        confirmar: "Fechar mesmo assim",
      }))
    )
      return;
    d.fechamentos.push({ id: gerarId("fc"), date: data, motivo });
    if (!persistir(d)) return;
    fFc.reset();
    toast(`Loja fechada em ${dataBR(data)}.`, "sucesso");
    renderListasCalendario();
  });
  fFg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = db(),
      staffId = fFg.func.value,
      data = fFg.data.value,
      motivo = fFg.motivo.value.trim() || "Folga";
    [fFg.func, fFg.data].forEach((i) => mostrarErroCampo(i, ""));
    const f = funcionarioPorId(d, staffId);
    if (!f) return mostrarErroCampo(fFg.func, "Selecione o funcionário.");
    if (!data || data < iso(hoje()))
      return mostrarErroCampo(fFg.data, "Escolha uma data de hoje em diante.");
    const fechado = motivoLojaFechada(d, data);
    if (fechado) return mostrarErroCampo(fFg.data, `A loja não abre nesse dia. ${fechado}`);
    if (folgaDe(d, staffId, data))
      return mostrarErroCampo(fFg.data, `${f.nome} já está de folga nesse dia.`);
    const afetados = ocupacoesDoDia(d, data).filter((a) => a.staffId === staffId).length;
    if (
      afetados &&
      !(await confirmar({
        titulo: `${f.nome} tem atendimentos nesse dia`,
        texto: `${afetados} agendamento(s) pendente(s) com ${f.nome} em ${dataBR(data)}. Eles não serão alterados automaticamente: combine a troca de profissional com os clientes.`,
        confirmar: "Adicionar folga mesmo assim",
      }))
    )
      return;
    d.folgas.push({ id: gerarId("fg"), staffId, date: data, motivo });
    if (!persistir(d)) return;
    fFg.reset();
    toast(`Folga de ${f.nome} em ${dataBR(data)} registrada.`, "sucesso");
    renderListasCalendario();
  });
  c.root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    const d = db(),
      tipo = b.dataset.acao;
    if (tipo !== "remover-fechamento" && tipo !== "remover-folga") return;
    const lista = tipo === "remover-fechamento" ? "fechamentos" : "folgas",
      item = d[lista].find((x) => x.id === b.dataset.valor);
    if (!item) return;
    const ok = await confirmar({
      titulo: tipo === "remover-fechamento" ? "Remover fechamento?" : "Remover folga?",
      texto: `${dataExtenso(item.date)} voltará a aceitar agendamentos${tipo === "remover-folga" ? ` com ${funcionarioPorId(d, item.staffId)?.nome || "esse funcionário"}` : ""}.`,
      confirmar: "Remover",
      perigo: true,
    });
    if (!ok) return;
    const d2 = db();
    d2[lista] = d2[lista].filter((x) => x.id !== item.id);
    if (!persistir(d2)) return;
    toast("Removido.", "sucesso");
    renderListasCalendario();
  });
}
function renderListasCalendario() {
  const d = db(),
    hojeIso = iso(hoje()),
    porData = (a, b) => a.date.localeCompare(b.date);
  const fcs = d.fechamentos.filter((x) => x.date >= hojeIso).sort(porData),
    fgs = d.folgas.filter((x) => x.date >= hojeIso).sort(porData);
  document.querySelector("#lista-fechamentos").innerHTML = fcs.length
    ? fcs
        .map(
          (x) =>
            `<li><span><b>${dataExtenso(x.date)}</b><small>${esc(x.motivo)}</small></span><button type="button" class="ghost" data-acao="remover-fechamento" data-valor="${esc(x.id)}" aria-label="Remover fechamento de ${esc(dataBR(x.date))}">Remover</button></li>`,
        )
        .join("")
    : '<li class="muted">Nenhum fechamento futuro.</li>';
  document.querySelector("#lista-folgas").innerHTML = fgs.length
    ? fgs
        .map((x) => {
          const f = funcionarioPorId(d, x.staffId);
          return `<li><span><b>${esc(f?.nome || "—")} · ${dataExtenso(x.date)}</b><small>${esc(x.motivo)}</small></span><button type="button" class="ghost" data-acao="remover-folga" data-valor="${esc(x.id)}" aria-label="Remover folga de ${esc(f?.nome || "")} em ${esc(dataBR(x.date))}">Remover</button></li>`;
        })
        .join("")
    : '<li class="muted">Nenhuma folga futura.</li>';
  const ano = hoje().getFullYear(),
    limite = iso(add(hoje(), 365));
  const fers = [...feriadosDoAno(ano), ...feriadosDoAno(ano + 1)].filter(
    (f) => f.data >= hojeIso && f.data <= limite,
  );
  document.querySelector("#lista-feriados").innerHTML = fers
    .map((f) => `<li><span><b>${dataExtenso(f.data)}</b><small>${esc(f.nome)} · ${esc(f.tipo)}</small></span></li>`)
    .join("");
}
