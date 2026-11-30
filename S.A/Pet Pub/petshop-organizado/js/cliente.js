/* =========================================================================
 * cliente.js — telas da área do cliente: painel, pets (cadastro, edição,
 * arquivamento), conta (dados e senha), agendamentos (lista, cancelamento) e
 * o fluxo de agendar/remarcar. Também a página inicial pública.
 * Depende de: util, calendario, dados, validacoes, agendamentos, layout.
 * ========================================================================= */

/* Tudo o que pertence ao cliente logado — sempre filtrado pelo id da sessão. */
function dadosDoCliente(d, clientId) {
  const pets = d.pets.filter((p) => p.owner === clientId);
  const ags = d.appointments
    .filter((a) => a.clientId === clientId)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const proximos = ags.filter((a) => STATUS_ATIVOS.includes(a.status));
  const historico = ags.filter((a) => !proximos.includes(a)).reverse();
  return {
    pets,
    petsAtivos: pets.filter((p) => p.ativo !== false),
    petsArquivados: pets.filter((p) => p.ativo === false),
    ags,
    proximos,
    historico,
  };
}
const faixaHorario = (a) => `${a.time} às ${paraHora(paraMin(a.time) + (a.duracao || 60))}`;
/* Pelagem, ambiente e ressalva legal (só quando se aplicam), como itens de <dl>. */
function detalhesPetHTML(p) {
  let h = "";
  if (p.pelagem) h += `<div><dt>Pelagem</dt><dd>${esc(PELAGENS[p.pelagem] || p.pelagem)}</dd></div>`;
  if (p.habitat) h += `<div><dt>Ambiente</dt><dd>${esc(p.habitat === "aquatico" ? "Aquático/semiaquático" : "Terrestre")}</dd></div>`;
  const sit = Especie.situacaoLegal(p.tipo, opcaoPorNome(p.tipo, p.raca) ? p.raca : OPCAO_NAO_INFORMADA);
  if (sit && (p.tipo === "Quelônio" || opcaoPorNome(p.tipo, p.raca)?.legal || p.origemLegalDeclarada))
    h += `<div><dt>Origem legal</dt><dd>${p.origemLegalDeclarada ? "Declarada pelo tutor" : "Não declarada"}</dd></div>`;
  return h;
}
const descricaoPet = (p) => `${nomeTipo(p.tipo)} · ${p.raca} · ${kgTexto(p.pesoKg)}`;

function cartaoAgendamento(d, a, s) {
  const p = d.pets.find((x) => x.id === a.petId && x.owner === s.id),
    v = servicoPorId(d, a.serviceId),
    f = funcionarioPorId(d, a.staffId),
    pode = podeAlterar(a, s.id);
  let acoes = "";
  if (pode.ok)
    acoes = `<div class="actions"><a class="btn secondary" href="agendar.html?remarcar=${encodeURIComponent(a.id)}">Remarcar</a><button type="button" class="secondary" data-acao="cancelar" data-valor="${esc(a.id)}">Cancelar agendamento</button></div>`;
  else if (a.status === "Pendente") acoes = `<p>${esc(pode.motivo)}</p>`;
  else if (a.status === "Cancelado") {
    const o = origemDe(a);
    acoes = `<div class="cancelamento-info cancel-${o.classe}">${o === ORIGENS_CANCELAMENTO.cliente ? `<p>${esc(o.rotuloCliente)} em ${dataHoraBR(a.cancelamento?.em)}.</p>` : `<p><b>${esc(o.rotuloCliente)}</b></p>`}${botaoDetalhesCancelamento(a)}</div>`;
  }
  else if (a.status === "Concluído")
    acoes = `<p>Concluído há ${Math.max(0, Math.floor((hoje() - dataDe(a.date)) / 86400000))} dias.</p>`;
  const detalhes = `<details class="app-details"><summary>Ver detalhes</summary><dl class="info-list"><div><dt>Pet</dt><dd>${esc(p?.nome || "—")}${p ? ` (${esc(descricaoPet(p))})` : ""}</dd></div><div><dt>Serviço</dt><dd>${esc(v?.nome || "—")}${v ? ` · ${a.duracao} min · ${money(v.preco)}` : ""}</dd></div><div><dt>Profissional</dt><dd>${f ? `${esc(f.nome)} (${esc(nomeFuncao(f.funcao))})` : "—"}</dd></div><div><dt>Data</dt><dd>${dataExtenso(a.date)}, das ${faixaHorario(a)}</dd></div><div><dt>Status</dt><dd>${esc(a.status)}</dd></div><div><dt>Observações</dt><dd>${esc(a.observacoes || "Nenhuma observação.")}</dd></div></dl></details>`;
  return `<article class="appointment"><div class="app-head"><div><h3>${esc(p?.nome || "Pet")} · ${esc(v?.nome || "Serviço")}</h3><p>${dataBR(a.date)}, ${faixaHorario(a)} · ${esc(f?.nome || "—")} · ${money(v?.preco || 0)}</p></div><span class="status ${statusClass(a.status)}">${esc(a.status)}</span></div>${a.status === "Cancelado" ? `<p class="selo-linha">${seloCancelamento(a, true)}</p>` : ""}${detalhes}${acoes}</article>`;
}

/* =========================================================================
 * Painel
 * ========================================================================= */
function initPainel() {
  const c = clientShell("inicio");
  if (!c) return;
  const { d, u, s } = c,
    { petsAtivos, proximos, ags } = dadosDoCliente(d, s.id),
    concluidos = ags.filter((a) => a.status === "Concluído").length;
  const prox = proximos.find((a) => new Date(a.date + "T" + a.time) >= new Date()),
    proxPet = prox && d.pets.find((p) => p.id === prox.petId),
    proxServ = prox && servicoPorId(d, prox.serviceId),
    proxFunc = prox && funcionarioPorId(d, prox.staffId);
  document.querySelector("#painel").innerHTML = `<div data-avisos></div><div class="team-head"><div><span class="eyebrow">Sua conta</span><h1>Olá, ${esc(u.nome.split(" ")[0])}!</h1><p>Aqui está um resumo dos cuidados com seus pets.</p></div><a class="btn" href="${petsAtivos.length ? "agendar.html" : "cadastro-pet.html"}">${petsAtivos.length ? "Novo agendamento" : "Cadastrar pet"}</a></div>${
    prox
      ? `<section class="next-highlight"><span class="eyebrow">Próximo atendimento</span><h2>${esc(proxPet?.nome || "Pet")} · ${esc(proxServ?.nome || "Serviço")}</h2><p>${dataExtenso(prox.date)}, das ${faixaHorario(prox)}${proxFunc ? ` com ${esc(proxFunc.nome)}` : ""}</p></section>`
      : ""
  }<div class="stats"><a class="stat" href="meus-pets.html">Pets cadastrados<b>${petsAtivos.length}</b></a><a class="stat" href="meus-agendamentos.html">Próximos agendamentos<b>${proximos.length}</b></a><a class="stat" href="meus-agendamentos.html">Atendimentos concluídos<b>${concluidos}</b></a></div><div class="dash-grid"><section><div class="row-between"><h2>Próximos agendamentos</h2><a href="meus-agendamentos.html">Ver todos</a></div>${
    proximos.length
      ? proximos
          .slice(0, 3)
          .map((a) => cartaoAgendamento(d, a, s))
          .join("")
      : `<div class="empty">Nenhum horário marcado.${petsAtivos.length ? ' <a href="agendar.html">Agendar agora</a>' : ""}</div>`
  }</section><section><div class="row-between"><h2>Seus pets</h2><a href="meus-pets.html">Ver todos</a></div>${
    petsAtivos.length
      ? `<ul class="pet-mini">${petsAtivos.map((p) => `<li>${avatarPet(p, "pet-avatar small")}<div><b>${esc(p.nome)}</b><br><small class="muted">${esc(nomeTipo(p.tipo))} · ${esc(p.raca)}</small></div></li>`).join("")}</ul>`
      : `<div class="empty">Você ainda não cadastrou nenhum pet. <a href="cadastro-pet.html">Cadastrar pet</a></div>`
  }</section></div>`;
  renderAvisos();
  ligarCancelamento(document.querySelector("#painel"), initPainelRecarregar);
}
function initPainelRecarregar() {
  location.reload();
}

/* =========================================================================
 * Meus pets
 * ========================================================================= */
function initMeusPets() {
  const c = clientShell("pets");
  if (!c) return;
  renderMeusPets();
  document.querySelector("#pets-root").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    if (b.dataset.acao === "remover-pet") await removerPet(b.dataset.valor);
    if (b.dataset.acao === "reativar-pet") reativarPet(b.dataset.valor);
  });
}
function renderMeusPets() {
  const s = session(),
    d = db(),
    { petsAtivos, petsArquivados, proximos } = dadosDoCliente(d, s.id);
  const futuros = proximos.filter((a) => new Date(a.date + "T" + a.time) >= new Date());
  const cartao = (p) => {
    const prox = futuros.find((a) => a.petId === p.id),
      v = prox && servicoPorId(d, prox.serviceId);
    return `<article class="card pet-card">${avatarPet(p)}<div><h3>${esc(p.nome)}</h3><dl class="info-list compact"><div><dt>Animal</dt><dd>${esc(nomeTipo(p.tipo))}</dd></div><div><dt>${esc(campoEspecie(p.tipo))}</dt><dd>${esc(p.raca)}</dd></div>${detalhesPetHTML(p)}<div><dt>Idade</dt><dd>${Idade.texto(p.idade)}</dd></div><div><dt>Peso</dt><dd>${kgTexto(p.pesoKg)}</dd></div><div><dt>Próximo atendimento</dt><dd>${prox ? `${esc(v?.nome || "Serviço")}, ${dataBR(prox.date)} às ${esc(prox.time)}` : "Nenhum marcado"}</dd></div></dl><div class="actions"><a class="btn" href="agendar.html?pet=${encodeURIComponent(p.id)}">Agendar</a><a class="btn secondary" href="cadastro-pet.html?id=${encodeURIComponent(p.id)}">Editar</a><button type="button" class="ghost" data-acao="remover-pet" data-valor="${esc(p.id)}">Remover</button></div></div></article>`;
  };
  document.querySelector("#pets-root").innerHTML =
    (petsAtivos.length
      ? `<div class="pet-cards">${petsAtivos.map(cartao).join("")}</div>`
      : `<div class="empty">Você não tem pets ativos.<div class="actions" style="justify-content:center"><a class="btn" href="cadastro-pet.html">Cadastrar pet</a></div></div>`) +
    (petsArquivados.length
      ? `<details class="arquivados"><summary>Pets arquivados (${petsArquivados.length})</summary><p class="muted">Pets arquivados não aparecem em novos agendamentos, mas o histórico de atendimentos é mantido.</p><ul class="pet-mini">${petsArquivados.map((p) => `<li>${avatarPet(p, "pet-avatar small")}<div><b>${esc(p.nome)}</b><br><small class="muted">${esc(descricaoPet(p))}</small></div><button type="button" class="secondary" data-acao="reativar-pet" data-valor="${esc(p.id)}">Reativar</button></li>`).join("")}</ul></details>`
      : "");
}
async function removerPet(id) {
  const s = session(),
    d = db(),
    p = d.pets.find((x) => x.id === id && x.owner === s.id);
  if (!p) return toast("Pet não encontrado.", "erro");
  const ags = d.appointments.filter((a) => a.petId === id);
  if (ags.some((a) => STATUS_ATIVOS.includes(a.status)))
    return toast(
      `${p.nome} tem agendamentos marcados. Cancele ou aguarde esses atendimentos antes de remover.`,
      "erro",
    );
  const arquivar = ags.length > 0;
  const ok = await confirmar({
    titulo: arquivar ? `Arquivar ${p.nome}?` : `Remover ${p.nome}?`,
    texto: arquivar
      ? `${p.nome} tem histórico de atendimentos. Ele será arquivado: deixa de aparecer para novos agendamentos, mas o histórico continua guardado. Você pode reativá-lo depois.`
      : `Os dados de ${p.nome} serão apagados. Essa ação não pode ser desfeita.`,
    confirmar: arquivar ? "Arquivar" : "Remover",
    perigo: true,
  });
  if (!ok) return;
  const d2 = db(),
    alvo = d2.pets.find((x) => x.id === id && x.owner === s.id);
  if (!alvo) return;
  if (arquivar) {
    alvo.ativo = false;
    alvo.arquivadoEm = new Date().toISOString();
  } else d2.pets = d2.pets.filter((x) => x !== alvo);
  if (!persistir(d2)) return;
  toast(arquivar ? `${p.nome} foi arquivado.` : `${p.nome} foi removido.`, "sucesso");
  renderMeusPets();
}
function reativarPet(id) {
  const s = session(),
    d = db(),
    p = d.pets.find((x) => x.id === id && x.owner === s.id);
  if (!p) return;
  p.ativo = true;
  delete p.arquivadoEm;
  if (persistir(d)) {
    toast(`${p.nome} voltou para a lista de pets.`, "sucesso");
    renderMeusPets();
  }
}

/* =========================================================================
 * Cadastro e edição de pet
 * ========================================================================= */
/* Reduz a foto antes de guardar (o localStorage tem pouco espaço). */
function comprimirImagem(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) return reject(new Error("Escolha um arquivo de imagem."));
    if (arquivo.size > 15 * 1024 * 1024) return reject(new Error("A imagem é grande demais (máx. 15 MB)."));
    const r = new FileReader();
    r.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    r.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("Não foi possível abrir a imagem."));
      im.onload = () => {
        const gerar = (lado, q) => {
          const cv = document.createElement("canvas"),
            esc_ = Math.min(1, lado / Math.max(im.width, im.height));
          cv.width = Math.round(im.width * esc_);
          cv.height = Math.round(im.height * esc_);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          return cv.toDataURL("image/jpeg", q);
        };
        let url = gerar(480, 0.72);
        if (url.length > 300000) url = gerar(320, 0.6);
        resolve(url);
      };
      im.src = r.result;
    };
    r.readAsDataURL(arquivo);
  });
}

function initPet() {
  const c = clientShell("pets");
  if (!c) return;
  const { s, d } = c,
    params = new URLSearchParams(location.search),
    form = document.querySelector("#pet-form"),
    fb = document.querySelector("#feedback");
  if (!form) return;
  const idEdicao = params.get("id");
  const editado = idEdicao ? d.pets.find((p) => p.id === idEdicao && p.owner === s.id) : null;
  if (idEdicao && !editado) {
    avisoNaProximaPagina("Pet não encontrado.", "erro");
    location.href = "meus-pets.html";
    return;
  }
  if (params.get("boasvindas"))
    msg(fb, "Conta criada! Você já está conectado. Agora cadastre seu primeiro pet.", true);

  /* --- Tipo, raça/espécie e campos que dependem do animal --- */
  const tipo = form.tipo,
    raca = form.raca,
    manualWrap = document.querySelector("#raca-manual-campo"),
    manual = form.racaManual,
    pelagemWrap = document.querySelector("#pelagem-campo"),
    pelagem = form.pelagem,
    habitatWrap = document.querySelector("#habitat-campo"),
    avisoLegal = document.querySelector("#aviso-legal"),
    declaracao = form.origemLegal;
  tipo.innerHTML = Object.entries(TIPOS_ANIMAIS)
    .map(([id, cfg]) => `<option value="${esc(id)}">${esc(cfg.nome)}</option>`)
    .join("");
  document.querySelector("#origemLegal-texto").textContent = DECLARACAO_ORIGEM_LEGAL;
  document.querySelector("#habitat-opcoes").innerHTML = Object.entries(HABITATS)
    .map(
      ([id, rot]) =>
        `<label class="check"><input type="radio" name="habitat" value="${id}"> ${esc(rot)}</label>`,
    )
    .join("");
  const habitatEscolhido = () => form.querySelector('input[name="habitat"]:checked')?.value || "";

  /* Mostra/esconde os campos extras conforme o tipo e a opção escolhida. */
  const atualizarExtras = () => {
    const cfg = tipoAnimal(tipo.value),
      naoInf = raca.value === OPCAO_NAO_INFORMADA,
      opcao = opcaoPorNome(tipo.value, raca.value);
    manualWrap.hidden = !naoInf;
    if (!naoInf) {
      manual.value = "";
      mostrarErroCampo(manual, "");
    }
    // Pelagem: vem da variedade; editável quando a variedade não define.
    pelagemWrap.hidden = !cfg.pelagem;
    if (cfg.pelagem) {
      const atual = pelagem.value;
      pelagem.innerHTML =
        `<option value="">Selecione</option>` +
        cfg.pelagem.map((p) => `<option value="${p}">${PELAGENS[p]}</option>`).join("");
      pelagem.value = opcao?.pelagem || (cfg.pelagem.includes(atual) ? atual : "");
    }
    // Ambiente (quelônios): definido pela espécie; perguntado se não houver espécie.
    const precisaHabitat = cfg.habitat && !opcao?.habitat && !!raca.value;
    habitatWrap.hidden = !precisaHabitat;
    if (!precisaHabitat)
      form.querySelectorAll('input[name="habitat"]').forEach((r) => (r.checked = false));
    // Ressalva legal + declaração obrigatória.
    const sit = Especie.situacaoLegal(tipo.value, raca.value);
    avisoLegal.hidden = !sit;
    if (sit) {
      document.querySelector("#aviso-legal-titulo").textContent = SITUACOES_LEGAIS[sit].titulo;
      document.querySelector("#aviso-legal-texto").textContent = SITUACOES_LEGAIS[sit].texto;
    } else declaracao.checked = false;
  };
  /* Monta a lista de raças/espécies do tipo atual (com grupos, se houver). */
  const preencherEspecies = () => {
    const cfg = tipoAnimal(tipo.value),
      anterior = raca.value,
      lista = opcoesDe(tipo.value);
    document.querySelector("#raca-rotulo").textContent = cfg.campo;
    document.querySelector("#raca-manual-rotulo").textContent = `Qual é a ${cfg.campo.toLowerCase()}?`;
    form.peso.placeholder = `Ex.: ${cfg.exemploPeso} kg (valor aproximado caso não saiba)`;
    form.idade.placeholder = `Ex.: 3 (use 0 se tiver menos de 1 ano)`;
    let html = `<option value="">Selecione a ${esc(cfg.campo.toLowerCase())}</option>`,
      grupoAtual = null;
    lista.forEach((o) => {
      if ((o.grupo || null) !== grupoAtual) {
        if (grupoAtual) html += "</optgroup>";
        grupoAtual = o.grupo || null;
        if (grupoAtual) html += `<optgroup label="${esc(grupoAtual)}">`;
      }
      html += `<option value="${esc(o.nome)}">${esc(o.nome)}${o.ci ? ` (${esc(o.ci)})` : ""}</option>`;
    });
    if (grupoAtual) html += "</optgroup>";
    raca.innerHTML = html + `<option value="${esc(OPCAO_NAO_INFORMADA)}">${esc(OPCAO_NAO_INFORMADA)}</option>`;
    // Mantém a escolha só se ela existir também no novo tipo.
    raca.value = lista.some((o) => o.nome === anterior) ? anterior : "";
    atualizarExtras();
  };

  /* --- Foto --- */
  let foto = editado?.foto || null;
  const preview = document.querySelector("#preview");
  const mostrarFoto = () => {
    preview.innerHTML = foto
      ? `<img class="photo-preview" src="${foto}" alt="Prévia da foto do pet"><button type="button" class="ghost" data-acao="remover-foto">Remover foto</button>`
      : `<div class="photo-preview" aria-hidden="true">${esc((form.nome.value || "P")[0].toUpperCase())}</div>`;
  };

  /* --- Preenchimento na edição --- */
  if (editado) {
    document.querySelector("#pet-titulo").textContent = `Editar ${editado.nome}`;
    document.title = `Editar ${editado.nome} | ${EMPRESA.nome}`;
    document.querySelector("#pet-eyebrow").textContent = "Meus pets";
    document.querySelector("#pet-intro").textContent =
      "Corrija as informações e salve. As mudanças valem para os próximos atendimentos.";
    form.querySelector('[type="submit"]').textContent = "Salvar alterações";
    form.nome.value = editado.nome;
    if (tipoAnimal(editado.tipo)) tipo.value = editado.tipo;
  }
  preencherEspecies();
  if (editado) {
    if (opcaoPorNome(tipo.value, editado.raca)) raca.value = editado.raca;
    else {
      raca.value = OPCAO_NAO_INFORMADA;
      if (!Especie.ehNaoInformada(editado.raca)) manual.value = editado.raca;
    }
    atualizarExtras();
    if (editado.pelagem && !pelagemWrap.hidden && !pelagem.value) pelagem.value = editado.pelagem;
    if (editado.habitat) {
      const r = form.querySelector(`input[name="habitat"][value="${editado.habitat}"]`);
      if (r) r.checked = true;
    }
    declaracao.checked = !!editado.origemLegalDeclarada;
    form.idade.value = editado.idade ?? "";
    form.peso.value = Peso.paraCampo(editado.pesoKg);
  }
  mostrarFoto();

  raca.addEventListener("change", () => {
    atualizarExtras();
    mostrarErroCampo(raca, raca.value ? "" : `Selecione a ${campoEspecie(tipo.value).toLowerCase()} do pet.`);
    if (raca.value === OPCAO_NAO_INFORMADA) manual.focus();
  });
  manual.addEventListener("input", () => {
    const t = manual.value.trim();
    mostrarErroCampo(manual, t && !/^\p{L}[\p{L}\s'()./-]*$/u.test(t) ? "Use apenas letras." : "");
  });
  const validarIdade = vincularValidacao(form.idade, (v) => Idade.validar(v, tipo.value));
  const validarPeso = vincularValidacao(
    form.peso,
    (v) => Peso.validar(v, tipo.value),
    () => {
      const { texto, removeuInvalidos } = Peso.limpar(form.peso.value);
      if (texto !== form.peso.value) form.peso.value = texto;
      return removeuInvalidos ? "Use apenas números e vírgula, ex.: 4,5." : "";
    },
  );
  tipo.addEventListener("change", () => {
    pelagem.value = ""; // a pelagem vem da raça/variedade do tipo anterior
    form.querySelectorAll('input[name="habitat"]').forEach((r) => (r.checked = false));
    preencherEspecies();
    if (form.peso.value) validarPeso();
    if (form.idade.value) validarIdade();
  });
  form.foto.addEventListener("change", async () => {
    const f = form.foto.files[0];
    if (!f) return;
    try {
      foto = await comprimirImagem(f);
      mostrarFoto();
    } catch (e) {
      toast(e.message, "erro");
      form.foto.value = "";
    }
  });
  preview.addEventListener("click", (e) => {
    if (e.target.closest('[data-acao="remover-foto"]')) {
      foto = null;
      form.foto.value = "";
      mostrarFoto();
    }
  });
  fb.addEventListener("click", (e) => {
    if (e.target.closest('[data-acao="salvar-sem-foto"]')) {
      foto = null;
      mostrarFoto();
      form.requestSubmit();
    }
  });

  /* --- Envio: tudo é validado de novo antes de gravar --- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = form.nome.value.trim().replace(/\s+/g, " ");
    if (!nome || nome.length > 40) {
      const t = nome ? "O nome pode ter no máximo 40 caracteres." : "Informe o nome do pet.";
      mostrarErroCampo(form.nome, t);
      msg(fb, t);
      form.nome.focus();
      return;
    }
    mostrarErroCampo(form.nome, "");
    const rEsp = Especie.validar(tipo.value, raca.value, {
      manual: manual.value,
      pelagem: pelagem.value,
      habitat: habitatEscolhido(),
      declarou: declaracao.checked,
    });
    if (!rEsp.ok) {
      const alvo = !raca.value
        ? raca
        : rEsp.msg.includes("pelagem")
          ? pelagem
          : rEsp.msg.includes("aquático")
            ? habitatWrap.querySelector("input")
            : rEsp.msg.includes("origem legal")
              ? declaracao
              : raca.value === OPCAO_NAO_INFORMADA
                ? manual
                : raca;
      if (alvo !== declaracao && alvo.type !== "radio") mostrarErroCampo(alvo, rEsp.msg);
      msg(fb, rEsp.msg);
      alvo.focus();
      return;
    }
    const rIdade = validarIdade();
    if (!rIdade.ok) {
      msg(fb, rIdade.msg);
      form.idade.focus();
      return;
    }
    const rPeso = validarPeso();
    if (!rPeso.ok) {
      msg(fb, rPeso.msg);
      form.peso.focus();
      return;
    }
    const dAtual = db(),
      dadosPet = {
        nome,
        tipo: tipo.value,
        raca: rEsp.valor.raca,
        pelagem: rEsp.valor.pelagem,
        habitat: rEsp.valor.habitat,
        origemLegalDeclarada: rEsp.valor.origemLegalDeclarada,
        idade: rIdade.valor,
        pesoKg: rPeso.valor,
        foto,
      };
    if (editado) {
      const alvo = dAtual.pets.find((p) => p.id === editado.id && p.owner === s.id);
      if (!alvo) return toast("Pet não encontrado.", "erro");
      Object.assign(alvo, dadosPet);
    } else dAtual.pets.push({ id: gerarId("p"), owner: s.id, ativo: true, ...dadosPet });
    try {
      save(dAtual);
    } catch (err) {
      // Nada é dado como salvo: a pessoa continua no formulário.
      const texto =
        err instanceof ErroArmazenamento
          ? `O pet NÃO foi salvo: o armazenamento do navegador está cheio.${foto ? " Tente salvar sem a foto ou com uma foto menor." : ""}`
          : "O pet não foi salvo por um erro inesperado.";
      fb.innerHTML = `<div class="notice erro" role="alert">${esc(texto)}${foto ? ' <button type="button" class="secondary" data-acao="salvar-sem-foto">Salvar sem a foto</button>' : ""}</div>`;
      toast(texto, "erro");
      return;
    }
    if (editado) {
      avisoNaProximaPagina(`Dados de ${nome} atualizados.`);
      location.href = "meus-pets.html";
    } else {
      avisoNaProximaPagina(`${nome} foi cadastrado! Agora é só escolher o serviço.`);
      location.href = "agendar.html";
    }
  });
}

/* =========================================================================
 * Minha conta: dados, senha e resumo
 * ========================================================================= */
function initMinhaConta() {
  const c = clientShell("conta");
  if (!c) return;
  const { d, u, s } = c,
    { petsAtivos, ags, proximos } = dadosDoCliente(d, s.id);
  document.querySelector("#conta-root").innerHTML = `<div class="conta-grid"><section class="card"><h2>Dados cadastrais</h2><form id="form-dados" novalidate><div class="field"><label for="conta-nome">Nome completo</label><input id="conta-nome" name="nome" autocomplete="name" maxlength="80" value="${esc(u.nome)}"></div><div class="field"><label for="conta-email">E-mail</label><input id="conta-email" value="${esc(u.email)}" readonly aria-describedby="conta-email-dica"><small class="muted" id="conta-email-dica">O e-mail é usado para entrar e não pode ser alterado aqui.</small></div><div class="field"><label for="conta-telefone">Telefone</label><input id="conta-telefone" name="telefone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="15" placeholder="(47) 99999-9999" value="${esc(u.telefone || "")}"></div><button type="submit">Salvar alterações</button></form></section><section class="card" id="cartao-senha"><h2>Senha</h2><div id="senha-atual-area"></div><h3 class="subtitulo-card">Alterar senha</h3><form id="form-senha" novalidate><div class="field" id="campo-senha-atual"><label for="senha-atual">Senha atual</label><input id="senha-atual" name="atual" type="password" autocomplete="current-password"></div><div class="field"><label for="senha-nova">Nova senha</label><input id="senha-nova" name="nova" type="password" autocomplete="new-password" aria-describedby="senha-nova-dica"><small class="muted" id="senha-nova-dica">Mínimo de 8 caracteres.</small></div><div class="field"><label for="senha-confirmacao">Confirme a nova senha</label><input id="senha-confirmacao" name="confirmacao" type="password" autocomplete="new-password"></div><button type="submit">Alterar senha</button></form></section><section class="card"><h2>Resumo</h2><dl class="info-list"><div><dt>Pets ativos</dt><dd>${petsAtivos.length}</dd></div><div><dt>Agendamentos realizados</dt><dd>${ags.length}</dd></div><div><dt>Próximos agendamentos</dt><dd>${proximos.length}</dd></div></dl><div class="actions"><a class="btn secondary" href="meus-pets.html">Ver meus pets</a><a class="btn secondary" href="meus-agendamentos.html">Ver agendamentos</a><button type="button" class="ghost" data-acao="sair">Sair da conta</button></div></section></div>${zonaDePerigoHTML("Excluir a conta desativa seu acesso de forma permanente. Seus agendamentos futuros serão cancelados e o histórico continua guardado pela loja.")}`;

  const fDados = document.querySelector("#form-dados"),
    fSenha = document.querySelector("#form-senha");
  renderSenhaCadastrada();
  document.querySelector('#conta-root [data-acao="excluir-conta"]').addEventListener("click", excluirMinhaContaCliente);
  document.querySelector("#senha-atual-area").addEventListener("click", (e) => {
    const b = e.target.closest('[data-acao="mostrar-senha"]');
    if (!b) return;
    const campo = document.querySelector("#senha-cadastrada"),
      mostrar = campo.type === "password";
    campo.type = mostrar ? "text" : "password";
    b.setAttribute("aria-pressed", String(mostrar));
    b.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
    b.title = mostrar ? "Ocultar senha" : "Mostrar senha";
    b.innerHTML = icone(mostrar ? "olhoFechado" : "olho");
  });
  const validarTel = vincularTelefone(fDados.telefone);
  const validarNome = vincularValidacao(fDados.nome, (v) => Nome.validar(v));
  fDados.addEventListener("submit", (e) => {
    e.preventDefault();
    const rN = validarNome(),
      rT = validarTel();
    if (!rN.ok) return fDados.nome.focus();
    if (!rT.ok) return fDados.telefone.focus();
    const d2 = db(),
      eu = d2.clients.find((x) => x.id === s.id);
    eu.nome = rN.valor;
    eu.telefone = rT.valor;
    if (!persistir(d2)) return;
    toast("Dados atualizados.", "sucesso");
    document.querySelectorAll(".staff b").forEach((b) => (b.textContent = eu.nome));
    const chip = document.querySelector(".client-chip");
    if (chip) chip.lastChild.textContent = `Olá, ${eu.nome.split(" ")[0]}`;
  });
  fSenha.addEventListener("submit", (e) => {
    e.preventDefault();
    [fSenha.atual, fSenha.nova, fSenha.confirmacao].forEach((i) => mostrarErroCampo(i, ""));
    const d2 = db(),
      eu = d2.clients.find((x) => x.id === s.id);
    const temSenha = !!eu.senha;
    if (temSenha && !fSenha.atual.value) {
      mostrarErroCampo(fSenha.atual, "Informe a senha atual.");
      return fSenha.atual.focus();
    }
    if (temSenha && fSenha.atual.value !== eu.senha) {
      mostrarErroCampo(fSenha.atual, "A senha atual está incorreta.");
      return fSenha.atual.focus();
    }
    const r = Senha.validarNova(fSenha.nova.value, fSenha.confirmacao.value);
    if (!r.ok) {
      const campo = fSenha.nova.value && fSenha.nova.value.length >= Senha.MIN ? fSenha.confirmacao : fSenha.nova;
      mostrarErroCampo(campo, r.msg);
      return campo.focus();
    }
    if (r.valor === eu.senha) {
      mostrarErroCampo(fSenha.nova, "A nova senha precisa ser diferente da atual.");
      return fSenha.nova.focus();
    }
    eu.senha = r.valor;
    if (!persistir(d2)) return;
    fSenha.reset();
    renderSenhaCadastrada();
    toast(temSenha ? "Senha alterada." : "Senha cadastrada.", "sucesso");
  });
}

/* Exclusão lógica da conta do cliente (regras em cancelamentos.js). */
async function excluirMinhaContaCliente() {
  const s = session(),
    d = db(),
    futuros = futurosPendentes(d, (a) => a.clientId === s.id).length;
  const ok = await confirmarExclusaoConta({
    quantidadeFuturos: futuros,
    consequencias: [
      "Sua conta será desativada e você perderá o acesso.",
      "Seus agendamentos futuros serão cancelados automaticamente e os horários ficarão livres.",
      "Os profissionais responsáveis serão avisados.",
      "Seus pets serão arquivados e o histórico dos atendimentos fica guardado para consulta da loja.",
    ],
  });
  if (!ok) return;
  const d2 = db(),
    r = excluirContaCliente(d2, s.id);
  if (!r.ok) return toast(r.msg, "erro");
  if (!persistir(d2)) return;
  encerrarSessao();
  avisoNaProximaPagina(
    `Sua conta foi excluída.${r.valor.cancelados.length ? ` ${r.valor.cancelados.length} agendamento(s) futuro(s) foram cancelados.` : ""}`,
  );
  location.href = "index.html";
}

/* Senha da conta logada: mascarada por padrão, com botão para mostrar/ocultar.
 * Lê do mesmo cadastro usado no login (clients[].senha) — não há cópia separada. */
function renderSenhaCadastrada() {
  const s = session(),
    eu = db().clients.find((x) => x.id === s?.id),
    area = document.querySelector("#senha-atual-area"),
    campoAtual = document.querySelector("#campo-senha-atual");
  if (!eu || !area) return;
  if (!eu.senha) {
    area.innerHTML = `<p class="notice" role="status">Esta conta ainda não tem senha cadastrada. Defina uma abaixo para conseguir entrar novamente.</p>`;
    if (campoAtual) campoAtual.hidden = true;
    return;
  }
  if (campoAtual) campoAtual.hidden = false;
  area.innerHTML = `<div class="field"><label for="senha-cadastrada">Senha cadastrada</label><div class="campo-senha"><input id="senha-cadastrada" type="password" readonly autocomplete="off" aria-describedby="senha-cadastrada-dica"><button type="button" class="olho" data-acao="mostrar-senha" aria-controls="senha-cadastrada" aria-pressed="false" aria-label="Mostrar senha" title="Mostrar senha">${icone("olho")}</button></div><small class="muted" id="senha-cadastrada-dica">Projeto de demonstração: num sistema real a senha é guardada de forma irreversível e não pode ser exibida.</small></div>`;
  // Valor atribuído pelo DOM (não pelo HTML), para não ficar no código da página.
  area.querySelector("#senha-cadastrada").value = eu.senha;
}

/* =========================================================================
 * Agendamentos: lista e cancelamento
 * ========================================================================= */
function initAppointments() {
  const c = clientShell("agendamentos");
  if (!c) return;
  renderAppointments();
  ligarCancelamento(document.querySelector("#appointments"), renderAppointments);
}
function renderAppointments() {
  const s = session(),
    d = db(),
    { proximos, historico } = dadosDoCliente(d, s.id);
  document.querySelector("#appointments").innerHTML = `<div data-avisos></div><h2>Próximos agendamentos</h2>${proximos.length ? proximos.map((a) => cartaoAgendamento(d, a, s)).join("") : '<p class="empty">Você não tem agendamentos próximos.</p>'}<h2 style="margin-top:40px">Histórico</h2>${historico.length ? historico.map((a) => cartaoAgendamento(d, a, s)).join("") : '<p class="empty">Seu histórico aparecerá aqui.</p>'}`;
  renderAvisos();
}
/* Um único ouvinte por área para os botões "Cancelar agendamento" (delegação).
 * O cancelamento em si fica em cancelamentos.js (mesma lógica da equipe). */
function ligarCancelamento(area, aposCancelar) {
  area.addEventListener("click", async (e) => {
    const b = e.target.closest('[data-acao="cancelar"]');
    if (!b) return;
    const s = session(),
      d = db(),
      a = d.appointments.find((x) => x.id === b.dataset.valor);
    const pode = podeAlterar(a, s?.id);
    if (!pode.ok) return toast(pode.motivo, "erro");
    const motivo = await pedirMotivoCancelamento({
      titulo: "Cancelar agendamento",
      resumoHTML: resumoAgendamentoHTML(d, a),
    });
    if (motivo === null) return;
    // Relê os dados: se algo mudou enquanto o modal estava aberto, vale a primeira ação.
    const d2 = db(),
      a2 = d2.appointments.find((x) => x.id === a.id),
      ainda = podeAlterar(a2, s.id);
    if (!ainda.ok) return toast(a2?.status === "Cancelado" ? "Este agendamento já foi cancelado." : ainda.motivo, "erro");
    const eu = d2.clients.find((c) => c.id === s.id);
    const r = cancelarAgendamento(d2, a.id, { origem: "cliente", motivo, usuario: { tipo: "cliente", id: s.id, nome: eu?.nome } });
    if (!r.ok) return toast(r.msg, "erro");
    if (!persistir(d2)) return;
    toast("Agendamento cancelado. O profissional responsável foi avisado.", "sucesso");
    aposCancelar();
  });
}

/* =========================================================================
 * Agendar / remarcar
 * Estado único + renderizações parciais: cada clique atualiza só o que mudou.
 * ========================================================================= */
const reserva = {
  etapa: 1,
  servico: null,
  pet: null,
  data: null,
  hora: null,
  func: null,
  mes: null,
  remarcar: null, // agendamento sendo remarcado
  confirmouExcepcional: false, // banho excepcional (porquinho-da-índia)
  justificativa: "",
};
const $r = (sel) => document.querySelector("#booking-root " + sel);

function initBooking() {
  const c = clientShell("agendamentos");
  if (!c) return;
  const { d, s } = c,
    root = document.querySelector("#booking-root"),
    params = new URLSearchParams(location.search),
    { petsAtivos } = dadosDoCliente(d, s.id);
  reserva.mes = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
  const remId = params.get("remarcar");
  if (remId) {
    const a = d.appointments.find((x) => x.id === remId);
    const pode = podeAlterar(a, s.id);
    if (!pode.ok) {
      root.innerHTML = `<div class="panel"><h2>Não é possível remarcar</h2><p>${esc(pode.motivo)}</p><a class="btn" href="meus-agendamentos.html">Voltar aos agendamentos</a></div>`;
      return;
    }
    Object.assign(reserva, { etapa: 3, servico: a.serviceId, pet: a.petId, remarcar: a });
    document.querySelector("#reserva-eyebrow").textContent = "Remarcação";
    document.querySelector("#reserva-titulo").textContent = "Escolha o novo horário";
    document.querySelector("#reserva-intro").textContent =
      "O serviço e o pet continuam os mesmos. Escolha outra data, horário ou profissional.";
  } else {
    if (!petsAtivos.length) {
      root.innerHTML = `<div class="panel"><h2>Antes de agendar...</h2><p>Você precisa cadastrar um pet antes de agendar.</p><a class="btn" href="cadastro-pet.html">Cadastrar pet</a></div>`;
      return;
    }
    const pre = params.get("pet");
    if (pre && petsAtivos.some((p) => p.id === pre)) Object.assign(reserva, { pet: pre, etapa: 2 });
  }
  root.addEventListener("click", aoClicarReserva);
  root.addEventListener("keydown", aoTeclarCalendario);
  root.addEventListener("input", (e) => {
    if (e.target.id === "exc-confirma") reserva.confirmouExcepcional = e.target.checked;
    else if (e.target.id === "exc-motivo") reserva.justificativa = e.target.value;
    else return;
    renderAcoes();
  });
  renderReserva();
}

/* Estrutura da etapa atual (só é refeita ao trocar de etapa). */
function renderReserva() {
  const root = document.querySelector("#booking-root"),
    nomes = ["Pet", "Serviço", "Data, horário e profissional"];
  root.innerHTML = `<div class="booking"><div>${
    reserva.remarcar
      ? ""
      : `<ol class="steps" aria-label="Etapas do agendamento">${nomes.map((t, i) => `<li class="step ${reserva.etapa === i + 1 ? "active" : ""}" ${reserva.etapa === i + 1 ? 'aria-current="step"' : ""}>${i + 1}. ${t}</li>`).join("")}</ol>`
  }<div id="etapa"></div><p class="error" id="reserva-erro" role="alert"></p><div class="actions" id="reserva-acoes"></div></div><aside class="summary" id="reserva-resumo" aria-live="polite"></aside></div>`;
  const d = db(),
    s = session(),
    etapa = $r("#etapa");
  if (reserva.etapa === 1) {
    const { petsAtivos } = dadosDoCliente(d, s.id);
    etapa.innerHTML = `<h2 tabindex="-1">Qual pet vem com a gente?</h2><div class="pet-grid" role="group" aria-label="Seus pets">${petsAtivos
      .map(
        (p) =>
          `<button type="button" class="pet-choice" data-acao="pet" data-valor="${esc(p.id)}"><b>${esc(p.nome)}</b><p>${esc(descricaoPet(p))}</p></button>`,
      )
      .join("")}</div><a href="cadastro-pet.html">Cadastrar outro pet</a>`;
    marcarSelecionado("pet", reserva.pet);
  } else if (reserva.etapa === 2) {
    const pet = d.pets.find((p) => p.id === reserva.pet),
      lista = servicosParaPet(d, pet),
      avisos = AVISOS_POR_ANIMAL[pet.tipo] || [];
    etapa.innerHTML = `<h2 tabindex="-1">Qual serviço ${esc(pet.nome)} precisa?</h2><p class="muted">Serviços indicados para ${esc(tipoAnimal(pet.tipo)?.umNome || "esse animal")}${pet.pelagem ? ` de pelagem ${esc(PELAGENS[pet.pelagem].toLowerCase())}` : ""}${pet.habitat ? ` ${pet.habitat === "aquatico" ? "aquático" : "terrestre"}` : ""}.</p>${
      avisos.length ? `<div class="notice aviso-animal"><ul>${avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""
    }${
      lista.length
        ? `<div class="cards" role="group" aria-label="Serviços para ${esc(pet.nome)}">${lista
            .map(
              (v) =>
                `<button type="button" class="pet-choice servico-choice" data-acao="servico" data-valor="${esc(v.id)}"><b>${esc(v.nome)}</b><p>${money(v.preco)} · ${v.duracao} min</p>${v.descricao ? `<small>${esc(v.descricao)}</small>` : ""}</button>`,
            )
            .join("")}</div>`
        : '<div class="empty">Nenhum serviço disponível para esse pet no momento.</div>'
    }<div id="servico-equipe" aria-live="polite"></div>`;
    marcarSelecionado("servico", reserva.servico);
    renderServicoEquipe();
  } else {
    etapa.innerHTML = `<h2 tabindex="-1">Escolha o dia, o horário e o profissional</h2><div id="calendario"></div><h3>Horários disponíveis</h3><div id="horarios"></div><h3>Profissional</h3><div id="equipe-escolha"></div>`;
    renderCalendario();
    renderHorarios();
    renderEquipe();
  }
  renderAcoes();
  renderResumo();
}

/* Marca o botão escolhido de um grupo sem redesenhar nada. */
function marcarSelecionado(acao, valor) {
  document.querySelectorAll(`#booking-root [data-acao="${acao}"]`).forEach((b) => {
    const sel = b.dataset.valor === valor;
    b.classList.toggle("selected", sel);
    b.setAttribute("aria-pressed", String(sel));
  });
}

function renderServicoEquipe() {
  const alvo = $r("#servico-equipe");
  if (!alvo) return;
  const d = db(),
    sv = servicoPorId(d, reserva.servico);
  if (!sv) return (alvo.innerHTML = "");
  const lista = funcionariosCompativeis(d, sv.id);
  alvo.innerHTML = `<div class="notice">${
    sv.regras?.length
      ? `<b>Como fazemos:</b><ul>${sv.regras.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
      : ""
  }Profissionais habilitados para ${esc(sv.nome.toLowerCase())}: <b>${lista.map((f) => esc(f.nome)).join(", ") || "nenhum no momento"}</b>. Você escolhe quem vai atender junto com o horário.</div>${
    sv.excepcional
      ? `<fieldset class="excepcional"><legend>Indicação do banho excepcional</legend><label class="check"><input type="checkbox" id="exc-confirma" ${reserva.confirmouExcepcional ? "checked" : ""}> Confirmo que a pelagem está suja ou emaranhada e que o banho foi indicado (por médico-veterinário ou pela equipe da Pet Pub).</label><div class="field"><label for="exc-motivo">Descreva a situação</label><textarea id="exc-motivo" rows="3" maxlength="300" placeholder="Ex.: pelagem embolada com urina na parte de trás">${esc(reserva.justificativa)}</textarea><small class="muted">Obrigatório, mínimo de ${JUSTIFICATIVA_MIN} caracteres.</small></div></fieldset>`
      : ""
  }`;
}
/* Banho excepcional: confirmação + motivo. */
function excepcionalOk() {
  const sv = servicoPorId(db(), reserva.servico);
  return !sv?.excepcional || (reserva.confirmouExcepcional && justificativaValida(reserva.justificativa));
}

function servicoAtual(d) {
  return servicoPorId(d, reserva.servico);
}
/* Motivo para um dia inteiro ficar indisponível (ou null). */
function motivoDiaIndisponivel(d, key, sv, s) {
  if (dataDe(key) < hoje()) return "data passada";
  const fechado = motivoLojaFechada(d, key);
  if (fechado) return fechado;
  const livres = horariosDeInicio(d, key, sv.duracao).some(
    (t) =>
      avaliarHorario(d, {
        petId: reserva.pet,
        serviceId: sv.id,
        date: key,
        time: t,
        ignorarId: reserva.remarcar?.id,
      }).livre,
  );
  return livres ? null : "sem horários livres";
}

function renderCalendario() {
  const alvo = $r("#calendario");
  if (!alvo) return;
  const d = db(),
    s = session(),
    sv = servicoAtual(d),
    m = reserva.mes,
    offset = (new Date(m.getFullYear(), m.getMonth(), 1).getDay() + 6) % 7,
    dias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
    noMesAtual = m.getFullYear() === hoje().getFullYear() && m.getMonth() === hoje().getMonth();
  const botoes = Array.from({ length: dias }, (_, i) => {
    const key = iso(new Date(m.getFullYear(), m.getMonth(), i + 1)),
      motivo = motivoDiaIndisponivel(d, key, sv, s),
      fer = feriadoEm(key),
      sel = reserva.data === key;
    const rotulo = `${dataExtenso(key)}${motivo ? `, indisponível: ${motivo.replace(/\.$/, "")}` : ", disponível"}`;
    return `<button type="button" data-acao="dia" data-valor="${key}" class="${sel ? "selected" : ""}${fer ? " feriado" : ""}" aria-pressed="${sel}" aria-label="${esc(rotulo)}" ${motivo ? `disabled title="${esc(maiuscula(motivo))}"` : ""} tabindex="-1">${i + 1}</button>`;
  }).join("");
  alvo.innerHTML = `<div class="row cal-head"><button type="button" class="ghost" data-acao="mes" data-valor="-1" aria-label="Mês anterior" ${noMesAtual ? "disabled" : ""}>‹</button><b id="cal-mes" aria-live="polite">${maiuscula(m.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))}</b><button type="button" class="ghost" data-acao="mes" data-valor="1" aria-label="Próximo mês">›</button></div><p class="muted cal-dica">Use as setas do teclado para andar entre os dias.</p><div class="calendar" role="group" aria-labelledby="cal-mes">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((x) => `<b class="cal-sem" aria-hidden="true">${x}</b>`).join("")}${Array(offset).fill('<span aria-hidden="true"></span>').join("")}${botoes}</div>`;
  ajustarFocoCalendario();
}
/* "Roving tabindex": só um dia recebe o Tab; as setas movem entre os dias. */
function ajustarFocoCalendario(foco) {
  const dias = [...document.querySelectorAll('#booking-root [data-acao="dia"]')];
  const alvo = foco || dias.find((b) => b.dataset.valor === reserva.data && !b.disabled) || dias.find((b) => !b.disabled);
  dias.forEach((b) => (b.tabIndex = b === alvo ? 0 : -1));
  return alvo;
}
function aoTeclarCalendario(e) {
  const atual = e.target.closest('#booking-root [data-acao="dia"]');
  if (!atual) return;
  const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!passo) return;
  e.preventDefault();
  let dt = dataDe(atual.dataset.valor);
  for (let i = 0; i < 40; i++) {
    dt = add(dt, passo);
    const b = document.querySelector(`#booking-root [data-acao="dia"][data-valor="${iso(dt)}"]`);
    if (!b) return;
    if (!b.disabled) {
      ajustarFocoCalendario(b);
      b.focus();
      return;
    }
  }
}

function renderHorarios() {
  const alvo = $r("#horarios");
  if (!alvo) return;
  if (!reserva.data) {
    alvo.innerHTML = `<p class="muted">Escolha um dia no calendário para ver os horários.</p>`;
    return;
  }
  const d = db(),
    s = session(),
    sv = servicoAtual(d),
    e = expedienteDoDia(reserva.data);
  const grade = horariosDeInicio(d, reserva.data, sv.duracao).map((t) => ({
    t,
    r: avaliarHorario(d, {
      petId: reserva.pet,
      serviceId: sv.id,
      date: reserva.data,
      time: t,
      ignorarId: reserva.remarcar?.id,
    }),
  }));
  const aviso =
    diaDaSemana(reserva.data) === 6
      ? `<p class="notice">Aos sábados fechamos às ${horaCurta(e.fecha)}. Os horários abaixo já consideram a duração de ${esc(sv.nome.toLowerCase())} (${sv.duracao} min).</p>`
      : "";
  alvo.innerHTML = `${aviso}<div class="times" role="group" aria-label="Horários de ${esc(dataExtenso(reserva.data))}">${grade
    .map(({ t, r }) => {
      const fim = paraHora(paraMin(t) + sv.duracao),
        rot = `${t} às ${fim}, ${r.livre ? "disponível" : `indisponível: ${r.motivo.replace(/\.$/, "")}`}`;
      return `<button type="button" data-acao="hora" data-valor="${t}" aria-pressed="false" aria-label="${esc(rot)}" ${r.livre ? "" : `disabled title="${esc(r.motivo)}"`}>${t}</button>`;
    })
    .join("")}</div>${grade.some((g) => g.r.livre) ? "" : '<p class="muted">Não há horários livres nesse dia. Escolha outra data.</p>'}`;
  marcarSelecionado("hora", reserva.hora);
}

function renderEquipe() {
  const alvo = $r("#equipe-escolha");
  if (!alvo) return;
  const d = db(),
    s = session(),
    sv = servicoAtual(d);
  const avaliacao =
    reserva.data && reserva.hora
      ? avaliarHorario(d, {
          petId: reserva.pet,
          serviceId: sv.id,
          date: reserva.data,
          time: reserva.hora,
          ignorarId: reserva.remarcar?.id,
        })
      : null;
  const itens = funcionariosCompativeis(d, sv.id).map((f) => {
    let sit;
    if (avaliacao) sit = avaliacao.equipe.find((x) => x.funcionario.id === f.id)?.situacao;
    else if (reserva.data && folgaDe(d, f.id, reserva.data))
      sit = { livre: false, codigo: "folga", motivo: "De folga" };
    else sit = { livre: false, codigo: "aguardando", motivo: "Escolha um horário" };
    return { f, sit };
  });
  alvo.innerHTML = `<div class="staff-choices" role="group" aria-label="Profissionais que realizam ${esc(sv.nome.toLowerCase())}">${itens
    .map(({ f, sit }) => {
      const id = `sit-${esc(f.id)}`;
      return `<button type="button" class="staff-choice ${sit.livre ? "" : "indisponivel"} sit-${sit.codigo}" data-acao="func" data-valor="${esc(f.id)}" aria-pressed="false" aria-describedby="${id}" ${sit.livre ? "" : "disabled"}><span class="avatar" aria-hidden="true">${esc(f.nome[0])}</span><span class="staff-info"><b>${esc(f.nome)}</b><small>${esc(nomeFuncao(f.funcao))}</small></span><span class="staff-sit" id="${id}">${esc(sit.motivo)}${sit.detalhe ? `<small>${esc(sit.detalhe)}</small>` : ""}</span></button>`;
    })
    .join("")}</div>`;
  marcarSelecionado("func", reserva.func);
}

function renderResumo() {
  const alvo = $r("#reserva-resumo");
  if (!alvo) return;
  const d = db(),
    sv = servicoAtual(d),
    pet = d.pets.find((p) => p.id === reserva.pet),
    f = funcionarioPorId(d, reserva.func),
    ant = reserva.remarcar,
    fAnt = ant && funcionarioPorId(d, ant.staffId);
  alvo.innerHTML = `<h3>${ant ? "Remarcação" : "Resumo do agendamento"}</h3>${
    ant
      ? `<p class="resumo-antes"><b>Horário atual</b><br>${dataBR(ant.date)}, ${faixaHorario(ant)}${fAnt ? ` com ${esc(fAnt.nome)}` : ""}</p>`
      : ""
  }<p><b>Pet</b><br>${pet ? `${esc(pet.nome)} <small class="muted">(${esc(nomeTipo(pet.tipo))})</small>` : "A escolher"}</p><p><b>Serviço</b><br>${sv ? `${esc(sv.nome)} (${sv.duracao} min)` : "A escolher"}</p><p><b>${ant ? "Nova data" : "Data"}</b><br>${reserva.data ? dataBR(reserva.data) : "A escolher"}</p><p><b>Horário</b><br>${reserva.hora && sv ? `${reserva.hora} às ${paraHora(paraMin(reserva.hora) + sv.duracao)}` : "A escolher"}</p><p><b>Profissional</b><br>${f ? `${esc(f.nome)} (${esc(nomeFuncao(f.funcao))})` : "A escolher"}</p><hr><b>${sv ? money(sv.preco) : "—"}</b>`;
}

function renderAcoes() {
  const alvo = $r("#reserva-acoes");
  if (!alvo) return;
  const e = reserva.etapa,
    pronto = reserva.data && reserva.hora && reserva.func;
  let html = "";
  if (reserva.remarcar)
    html += `<a class="btn secondary" href="meus-agendamentos.html">Desistir da remarcação</a>`;
  else if (e > 1) html += `<button type="button" class="secondary" data-acao="voltar">Voltar</button>`;
  if (e === 1) html += `<button type="button" data-acao="avancar" ${reserva.pet ? "" : "disabled"}>Continuar</button>`;
  if (e === 2)
    html += `<button type="button" data-acao="avancar" ${reserva.servico && excepcionalOk() ? "" : "disabled"}>Continuar</button>`;
  if (e === 3)
    html += `<button type="button" data-acao="confirmar" ${pronto ? "" : "disabled"}>${reserva.remarcar ? "Confirmar remarcação" : "Confirmar agendamento"}</button>`;
  alvo.innerHTML = html;
}

function mudarEtapa(n) {
  reserva.etapa = n;
  renderReserva();
  const titulo = $r("#etapa h2");
  titulo?.focus({ preventScroll: true });
  const topo = document.querySelector("#booking-root").getBoundingClientRect().top;
  if (topo < 0) document.querySelector("#booking-root").scrollIntoView({ block: "start" });
}

function aoClicarReserva(e) {
  const b = e.target.closest("[data-acao]");
  if (!b || b.disabled || !b.closest("#booking-root")) return;
  const v = b.dataset.valor,
    erro = $r("#reserva-erro");
  if (erro) erro.textContent = "";
  switch (b.dataset.acao) {
    case "servico":
      if (reserva.servico !== v)
        Object.assign(reserva, { data: null, hora: null, func: null, confirmouExcepcional: false, justificativa: "" });
      reserva.servico = v;
      marcarSelecionado("servico", v);
      renderServicoEquipe();
      break;
    case "pet": {
      reserva.pet = v;
      const d = db(),
        pet = d.pets.find((p) => p.id === v);
      if (reserva.servico && motivoServicoIncompativel(servicoPorId(d, reserva.servico), pet))
        Object.assign(reserva, { servico: null, data: null, hora: null, func: null });
      marcarSelecionado("pet", v);
      break;
    }
    case "avancar":
      return mudarEtapa(reserva.etapa + 1);
    case "voltar":
      return mudarEtapa(reserva.etapa - 1);
    case "mes": {
      const m = reserva.mes,
        novo = new Date(m.getFullYear(), m.getMonth() + Number(v), 1);
      if (novo < new Date(hoje().getFullYear(), hoje().getMonth(), 1)) return;
      reserva.mes = novo;
      renderCalendario();
      document.querySelector(`#booking-root [data-acao="mes"][data-valor="${v}"]`)?.focus();
      return;
    }
    case "dia": {
      reserva.data = v;
      const d = db(),
        s = session(),
        sv = servicoAtual(d);
      if (
        reserva.hora &&
        !avaliarHorario(d, {
          petId: reserva.pet,
          serviceId: sv.id,
          date: v,
          time: reserva.hora,
          ignorarId: reserva.remarcar?.id,
        }).livre
      )
        reserva.hora = null;
      marcarSelecionado("dia", v);
      ajustarFocoCalendario(b);
      renderHorarios();
      atualizarProfissionalEscolhido();
      break;
    }
    case "hora":
      reserva.hora = v;
      marcarSelecionado("hora", v);
      atualizarProfissionalEscolhido();
      break;
    case "func":
      reserva.func = v;
      marcarSelecionado("func", v);
      break;
    case "confirmar":
      return confirmarReserva();
    default:
      return;
  }
  renderAcoes();
  renderResumo();
}
/* Depois de trocar dia/horário, redesenha a lista de profissionais e solta quem ficou indisponível. */
function atualizarProfissionalEscolhido() {
  const d = db(),
    s = session();
  if (reserva.func) {
    const ok =
      reserva.data &&
      reserva.hora &&
      avaliarHorario(d, {
        petId: reserva.pet,
        serviceId: reserva.servico,
        date: reserva.data,
        time: reserva.hora,
        staffId: reserva.func,
        ignorarId: reserva.remarcar?.id,
      }).livre;
    if (!ok && reserva.hora) {
      const nome = funcionarioPorId(d, reserva.func)?.nome;
      reserva.func = null;
      const erro = $r("#reserva-erro");
      if (erro && nome) erro.textContent = `${nome} não está disponível nesse horário. Escolha outro profissional.`;
    } else if (!ok) reserva.func = null;
  }
  renderEquipe();
}

function confirmarReserva() {
  const s = session();
  if (!s || s.tipo !== "cliente") {
    location.href = "login.html";
    return;
  }
  const d = db(),
    ant = reserva.remarcar && d.appointments.find((a) => a.id === reserva.remarcar.id);
  if (reserva.remarcar) {
    const pode = podeAlterar(ant, s.id);
    if (!pode.ok) return toast(pode.motivo, "erro");
  }
  const dados = {
    clientId: s.id,
    petId: reserva.pet,
    serviceId: reserva.servico,
    staffId: reserva.func,
    date: reserva.data,
    time: reserva.hora,
    ignorarId: ant?.id,
    confirmouExcepcional: reserva.confirmouExcepcional,
    justificativa: reserva.justificativa,
  };
  const r = validarAgendamento(d, dados);
  if (!r.ok) {
    toast(r.msg, "erro");
    $r("#reserva-erro").textContent = r.msg;
    renderCalendario();
    renderHorarios();
    atualizarProfissionalEscolhido();
    renderAcoes();
    renderResumo();
    return;
  }
  const sv = servicoPorId(d, dados.serviceId);
  if (ant) {
    ant.remarcacoes = [
      ...(ant.remarcacoes || []),
      { de: { date: ant.date, time: ant.time, staffId: ant.staffId }, em: new Date().toISOString() },
    ];
    Object.assign(ant, { date: dados.date, time: dados.time, staffId: dados.staffId, duracao: sv.duracao });
  } else
    d.appointments.push({
      id: gerarId("a"),
      clientId: s.id,
      petId: dados.petId,
      serviceId: dados.serviceId,
      staffId: dados.staffId,
      date: dados.date,
      time: dados.time,
      duracao: sv.duracao,
      status: "Pendente",
      observacoes: sv.excepcional ? `Indicação do banho excepcional: ${reserva.justificativa.trim()}` : "",
      ...(sv.excepcional ? { justificativa: reserva.justificativa.trim() } : {}),
    });
  if (!persistir(d)) return;
  avisoNaProximaPagina(ant ? "Agendamento remarcado!" : "Agendamento confirmado!");
  location.href = "meus-agendamentos.html";
}

/* =========================================================================
 * Página inicial pública: se o cliente já estiver logado, troca os botões.
 * ========================================================================= */
function initPublico() {
  const s = session();
  if (!s || s.tipo !== "cliente" || !db().clients.some((c) => c.id === s.id)) return;
  const acoes = document.querySelector(".nav-actions");
  if (acoes) acoes.innerHTML = `<a class="btn" href="painel.html">Meu painel</a>`;
  document
    .querySelectorAll('main a[href="cadastro.html"]')
    .forEach((a) => a.setAttribute("href", "agendar.html"));
}
