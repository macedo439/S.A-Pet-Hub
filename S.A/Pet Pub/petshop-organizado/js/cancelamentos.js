/* =========================================================================
 * cancelamentos.js — ÚNICO ponto que cancela agendamentos, exclui contas e
 * cria avisos (notificações persistentes). Cliente, equipe e exclusões usam as
 * mesmas funções, então o registro é sempre igual. Não mexe na tela.
 * Depende de: util.js, dados.js, validacoes.js (valido/invalido), agendamentos.js.
 *
 * Registro gravado em cada agendamento cancelado (a.cancelamento):
 *   origem        "cliente" | "equipe" | "exclusao-cliente" | "exclusao-funcionario" | "legado"
 *   por           "cliente" | "equipe" | "sistema"  (quem cancelou, de forma resumida)
 *   motivo        justificativa digitada ou gerada automaticamente
 *   em            data e hora do cancelamento (ISO)
 *   usuarioTipo, usuarioId, usuarioNome   conta que realizou a ação
 *
 * Avisos (d.notificacoes): { id, para: { tipo: "cliente"|"equipe", id }, tipo,
 *   agendamentoId, titulo, texto, criadaEm, lida }
 * ========================================================================= */

const MOTIVO_MIN = 5;
const motivoValido = (t) => String(t || "").trim().replace(/\s+/g, " ").length >= MOTIVO_MIN;
const dataHoraBR = (isoTexto) =>
  isoTexto
    ? new Date(isoTexto).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
    : "Não registrado";

const ORIGENS_CANCELAMENTO = {
  cliente: { por: "cliente", rotulo: "Cancelado pelo cliente", rotuloCliente: "Cancelado por você", classe: "cliente" },
  equipe: {
    por: "equipe",
    rotulo: "Cancelado pela equipe",
    rotuloCliente: "Seu atendimento foi cancelado pela equipe da Pet Pub.",
    classe: "equipe",
  },
  "exclusao-cliente": {
    por: "sistema",
    rotulo: "Cancelado automaticamente — exclusão da conta do cliente",
    rotuloCliente: "Cancelado automaticamente — exclusão da sua conta",
    classe: "sistema",
  },
  "exclusao-funcionario": {
    por: "sistema",
    rotulo: "Cancelado automaticamente — exclusão da conta do funcionário",
    rotuloCliente: "Seu atendimento foi cancelado automaticamente: o profissional responsável deixou a equipe.",
    classe: "sistema",
  },
  legado: {
    por: "cliente",
    rotulo: "Cancelado (registro anterior aos motivos)",
    rotuloCliente: "Cancelado (registro anterior aos motivos)",
    classe: "cliente",
  },
};
const origemDe = (a) => ORIGENS_CANCELAMENTO[a?.cancelamento?.origem] || ORIGENS_CANCELAMENTO.legado;

/* ---------- Avisos ---------- */
function notificar(d, para, dados) {
  d.notificacoes.push({ id: gerarId("n"), para, lida: false, criadaEm: new Date().toISOString(), ...dados });
}
const avisosPara = (d, tipo, id) =>
  d.notificacoes
    .filter((n) => n.para.tipo === tipo && n.para.id === id)
    .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
/* Marca como lido(s) — só avisos do próprio destinatário. Devolve quantos mudaram. */
function marcarAvisosLidos(d, tipo, id, avisoId) {
  let n = 0;
  d.notificacoes.forEach((x) => {
    if (x.para.tipo === tipo && x.para.id === id && !x.lida && (!avisoId || x.id === avisoId)) {
      x.lida = true;
      x.lidaEm = new Date().toISOString();
      n++;
    }
  });
  return n;
}

/* ---------- Cancelamento ---------- */
const ehCancelavel = (a) => !!a && a.status === "Pendente";

/*
 * Cancela um agendamento. Usado por cliente, equipe e exclusão de contas.
 * opcoes = { origem, motivo, usuario: { tipo, id, nome } }
 * Só a primeira operação válida é aplicada: um agendamento já cancelado (ou em
 * outro status) é recusado, então não há motivos conflitantes.
 */
function cancelarAgendamento(d, agendamentoId, { origem, motivo, usuario }) {
  const a = d.appointments.find((x) => x.id === agendamentoId);
  if (!a) return invalido("Agendamento não encontrado.");
  if (a.status === "Cancelado") return invalido("Este agendamento já foi cancelado.");
  if (!ehCancelavel(a)) return invalido(`Agendamentos com status "${a.status}" não podem ser cancelados.`);
  const cfg = ORIGENS_CANCELAMENTO[origem];
  if (!cfg || origem === "legado") return invalido("Origem de cancelamento inválida.");
  const texto = String(motivo || "").trim().replace(/\s+/g, " ");
  if (!motivoValido(texto))
    return invalido(`Informe o motivo do cancelamento (mínimo de ${MOTIVO_MIN} caracteres).`);

  a.status = "Cancelado";
  a.vencido = false;
  a.cancelamento = {
    origem,
    por: cfg.por,
    motivo: texto,
    em: new Date().toISOString(),
    usuarioTipo: usuario?.tipo || "sistema",
    usuarioId: usuario?.id || null,
    usuarioNome: usuario?.nome || "Sistema",
  };

  // Aviso para o outro lado do atendimento.
  const pet = d.pets.find((p) => p.id === a.petId),
    sv = servicoPorId(d, a.serviceId),
    resumo = `${sv?.nome || "Atendimento"} de ${pet?.nome || "pet"} em ${dataBR(a.date)}, às ${a.time}.`;
  if (origem === "cliente" || origem === "exclusao-cliente") {
    if (a.staffId)
      notificar(d, { tipo: "equipe", id: a.staffId }, {
        tipo: "cancelamento",
        agendamentoId: a.id,
        titulo: cfg.rotulo,
        texto: resumo,
      });
  } else {
    notificar(d, { tipo: "cliente", id: a.clientId }, {
      tipo: "cancelamento",
      agendamentoId: a.id,
      titulo: cfg.rotuloCliente,
      texto: resumo,
    });
  }
  return valido(a);
}

/* Pendentes que ainda não começaram, filtrados. */
const futurosPendentes = (d, filtro) =>
  d.appointments.filter(
    (a) => a.status === "Pendente" && new Date(a.date + "T" + a.time) > new Date() && filtro(a),
  );

/* ---------- Exclusão (lógica) de contas ---------- */
/*
 * Cliente: cancela os pendentes futuros (avisando os profissionais), arquiva os
 * pets e desativa a conta. Agendamentos e pets continuam guardados para consulta.
 */
function excluirContaCliente(d, clientId) {
  const c = d.clients.find((x) => x.id === clientId && x.ativo !== false);
  if (!c) return invalido("Conta não encontrada.");
  const agora = new Date(),
    motivo = `A conta do cliente ${c.nome} foi excluída em ${agora.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.`,
    usuario = { tipo: "cliente", id: c.id, nome: c.nome };
  const cancelados = futurosPendentes(d, (a) => a.clientId === clientId).map((a) => {
    cancelarAgendamento(d, a.id, { origem: "exclusao-cliente", motivo, usuario });
    return a.id;
  });
  d.pets
    .filter((p) => p.owner === clientId && p.ativo !== false)
    .forEach((p) => {
      p.ativo = false;
      p.arquivadoEm = agora.toISOString();
      p.motivoArquivamento = "Conta do tutor excluída";
    });
  c.ativo = false;
  c.excluidoEm = agora.toISOString();
  c.senha = ""; // impede qualquer novo acesso
  d.recuperacoes = d.recuperacoes.filter((r) => r.email !== c.email.toLowerCase());
  return valido({ cancelados });
}
/*
 * Funcionário: cancela os pendentes futuros atribuídos a ele (avisando os
 * clientes) e desativa a conta — ele deixa de aparecer para novos agendamentos.
 * Os atendimentos NÃO são transferidos automaticamente para outra pessoa.
 */
function excluirContaFuncionario(d, staffId) {
  const f = d.staff.find((x) => x.id === staffId && x.ativo !== false);
  if (!f) return invalido("Conta não encontrada.");
  const agora = new Date(),
    motivo = `A conta do profissional ${f.nome} foi excluída em ${agora.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}. Entre em contato com a loja para remarcar com outro profissional.`,
    usuario = { tipo: "equipe", id: f.id, nome: f.nome };
  const cancelados = futurosPendentes(d, (a) => a.staffId === staffId).map((a) => {
    cancelarAgendamento(d, a.id, { origem: "exclusao-funcionario", motivo, usuario });
    return a.id;
  });
  f.ativo = false;
  f.excluidoEm = agora.toISOString();
  f.senha = "";
  return valido({ cancelados });
}
