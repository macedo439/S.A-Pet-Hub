/* =========================================================================
 * equipe.js — área da equipe: agenda do dia, detalhe do atendimento,
 * histórico e cadastro de fechamentos/folgas.
 * Depende de: util, calendario, dados, agendamentos, layout.
 * ========================================================================= */

let teamDate = null,
  teamFilter = "Todos",
  teamProfissional = "Todos";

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
  });
  c.root.addEventListener("change", (e) => {
    if (e.target.id === "filtro-status") teamFilter = e.target.value;
    if (e.target.id === "filtro-prof") teamProfissional = e.target.value;
    if (e.target.id === "filtro-status" || e.target.id === "filtro-prof") renderAgenda();
  });
}
function renderAgenda() {
  const d = db(),
    root = document.querySelector("#team-root");
  const list = d.appointments.filter((a) => a.date === teamDate),
    filtered = list
      .filter((a) => teamFilter === "Todos" || a.status === teamFilter)
      .filter((a) => teamProfissional === "Todos" || a.staffId === teamProfissional),
    count = (st) => list.filter((a) => a.status === st).length,
    vencidos = list.filter((a) => a.vencido).length;
  const fechado = motivoLojaFechada(d, teamDate),
    folgas = d.folgas
      .filter((f) => f.date === teamDate)
      .map((f) => funcionarioPorId(d, f.staffId)?.nome)
      .filter(Boolean);
  root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Agenda</h1><p>Confira os horários e atualize os atendimentos.</p></div><div class="row"><button type="button" class="secondary" data-acao="dia" data-valor="-1" aria-label="Dia anterior">‹</button><b aria-live="polite">${dataExtenso(teamDate)}</b><button type="button" class="secondary" data-acao="dia" data-valor="1" aria-label="Próximo dia">›</button>${teamDate !== iso(hoje()) ? '<button type="button" class="ghost" data-acao="hoje">Hoje</button>' : ""}</div></div>${
    fechado ? `<div class="notice">${esc(fechado)}</div>` : ""
  }${folgas.length ? `<div class="notice">De folga neste dia: <b>${folgas.map(esc).join(", ")}</b>.</div>` : ""}<div class="stats"><div class="stat">Total<b>${list.length}</b></div><div class="stat">Concluídos<b>${count("Concluído")}</b></div><div class="stat">Pendentes<b>${count("Pendente") + count("Em andamento")}</b></div><div class="stat">Não realizados<b>${count("Não realizado")}</b>${vencidos ? `<small class="stat-extra">${vencidos} vencido(s) automaticamente</small>` : ""}</div></div><div class="row filtros" style="justify-content:space-between;margin:20px 0"><h2>Agendamentos do dia</h2><div class="row"><label class="sr-only" for="filtro-prof">Profissional</label><select id="filtro-prof" style="width:auto"><option value="Todos">Todos os profissionais</option>${d.staff.map((f) => `<option value="${esc(f.id)}" ${teamProfissional === f.id ? "selected" : ""}>${esc(f.nome)}</option>`).join("")}</select><label class="sr-only" for="filtro-status">Status</label><select id="filtro-status" style="width:auto">${["Todos", "Pendente", "Em andamento", "Concluído", "Não realizado", "Cancelado"].map((x) => `<option ${teamFilter === x ? "selected" : ""}>${x}</option>`).join("")}</select></div></div>${
    filtered.length
      ? `<div class="table-wrap"><table><thead><tr><th>Horário</th><th>Pet</th><th>Cliente</th><th>Serviço</th><th>Profissional</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${filtered
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((a) => {
            const p = d.pets.find((x) => x.id === a.petId),
              cl = d.clients.find((x) => x.id === a.clientId),
              v = servicoPorId(d, a.serviceId),
              f = funcionarioPorId(d, a.staffId);
            return `<tr class="${a.vencido ? "row-vencido" : ""}"><td>${faixaAg(a)}</td><td>${esc(p?.nome)}</td><td>${esc(cl?.nome)}</td><td>${esc(v?.nome)}</td><td>${esc(f?.nome || "—")}</td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span>${marcaVencido(a)}</td><td><a class="btn secondary" href="atendimento.html?id=${encodeURIComponent(a.id)}">Abrir</a></td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : '<div class="empty">Nenhum agendamento para este dia.</div>'
  }`;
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
  }<div class="cards"><section class="card"><h3>Dados do pet</h3><p><b>${esc(p?.nome)}</b><br>${esc(p?.tipo)} · ${esc(p?.raca)}<br>Peso: ${kgTexto(p?.pesoKg)} · Idade: ${Idade.texto(p?.idade)}</p></section><section class="card"><h3>Cliente</h3><p>${esc(cl?.nome)}<br>${esc(cl?.email)}<br>${esc(cl?.telefone || "")}</p></section><section class="card"><h3>Serviço</h3><p>${esc(v?.nome)}<br>${money(v?.preco || 0)} · ${a.duracao} min<br>Profissional: ${f ? `${esc(f.nome)} (${esc(nomeFuncao(f.funcao))})` : "—"}</p></section><section class="card"><h3>Observações</h3><p>${esc(a.observacoes || "Nenhuma observação.")}</p></section></div>${!allowed ? '<div class="notice">As ações de concluir ou marcar como não realizado só ficam disponíveis a partir do dia e horário do agendamento.</div>' : ""}<div class="actions">${a.status === "Pendente" ? '<button type="button" data-acao="iniciar">Iniciar atendimento</button>' : ""}<button type="button" data-acao="concluir" ${bloqueado ? "disabled" : ""}>Marcar como concluído</button><button type="button" class="secondary" data-acao="nao-realizado" ${bloqueado ? "disabled" : ""}>Marcar como não realizado</button></div>`;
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

/* ---------- Histórico ---------- */
function initHistory() {
  const c = teamShell("historico");
  if (!c) return;
  const d = c.d,
    list = d.appointments
      .filter((a) => ["Concluído", "Não realizado", "Cancelado"].includes(a.status))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  c.root.innerHTML = `<span class="eyebrow">Área da equipe</span><h1>Histórico</h1><p>Atendimentos finalizados, não realizados e cancelados.</p><div class="table-wrap"><table><thead><tr><th>Data</th><th>Horário</th><th>Pet</th><th>Cliente</th><th>Serviço</th><th>Profissional</th><th>Status</th></tr></thead><tbody>${list
    .map((a) => {
      const p = d.pets.find((x) => x.id === a.petId),
        cl = d.clients.find((x) => x.id === a.clientId),
        v = servicoPorId(d, a.serviceId),
        f = funcionarioPorId(d, a.staffId);
      return `<tr class="${a.vencido ? "row-vencido" : ""}"><td>${dataBR(a.date)}</td><td>${faixaAg(a)}</td><td>${esc(p?.nome)}</td><td>${esc(cl?.nome)}</td><td>${esc(v?.nome)}</td><td>${esc(f?.nome || "—")}</td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span>${marcaVencido(a)}</td></tr>`;
    })
    .join("")}</tbody></table></div>`;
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
