/* =========================================================================
 * agendamentos.js — regras de agendamento: horários de início, duração real
 * dos serviços, disponibilidade individual de cada profissional, conflitos do
 * cliente, feriados, fechamentos e folgas. Não mexe na tela: só responde
 * perguntas sobre os dados. Depende de: util.js, calendario.js, catalogo.js,
 * dados.js.
 *
 * Regras:
 * - A disponibilidade é calculada por PROFISSIONAL: cada um faz um atendimento por
 *   vez e fica ocupado só durante o intervalo real (início + duração) do serviço.
 * - Um horário só fica indisponível quando nenhum profissional habilitado está
 *   livre (ou por fechamento, feriado, expediente etc.).
 * - Cada PET tem no máximo um atendimento por vez. O mesmo cliente pode marcar
 *   pets diferentes no mesmo horário, com profissionais diferentes.
 * - Todo atendimento termina até o fechamento do dia (sábado: 11h30).
 * ========================================================================= */

/* Status que ocupam a agenda do profissional e do cliente. */
const STATUS_ATIVOS = ["Pendente", "Em andamento"];
/* Horas mínimas de antecedência para o cliente cancelar ou remarcar. */
const ANTECEDENCIA_ALTERACAO_H = 4;

const servicoPorId = (d, id) => d.services.find((s) => s.id === id);
const funcionarioPorId = (d, id) => d.staff.find((f) => f.id === id);

/* Intervalo [início, término) em minutos do dia. */
function intervaloDe(hora, duracao) {
  const ini = paraMin(hora);
  return { ini, fim: ini + duracao };
}
const sobrepoe = (a, b) => a.ini < b.fim && b.ini < a.fim;

/* Função principal + especializações de um funcionário. */
const funcoesDoFuncionario = (f) => [f.funcao, ...(f.especializacoes || [])].filter(Boolean);

function funcionariosCompativeis(d, serviceId) {
  const sv = servicoPorId(d, serviceId);
  if (!sv) return [];
  return d.staff
    .filter((f) => f.ativo !== false && funcoesDoFuncionario(f).some((x) => sv.funcoes.includes(x)))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
/* Serviços que um funcionário pode realizar. */
const servicosDoFuncionario = (d, f) =>
  d.services.filter((s) => funcoesDoFuncionario(f).some((x) => s.funcoes.includes(x)));

/* O serviço é adequado para este pet? Devolve null se sim, ou o motivo. */
function motivoServicoIncompativel(sv, pet) {
  if (!sv) return "Serviço não encontrado.";
  if (!pet) return "Escolha o pet.";
  if (!(sv.animais || []).includes(pet.tipo))
    return `${sv.nome} não é oferecido para ${tipoAnimal(pet.tipo)?.umNome || "esse animal"}.`;
  if (sv.pelagens && !sv.pelagens.includes(pet.pelagem))
    return `${sv.nome} é só para pelagem ${sv.pelagens.map((p) => PELAGENS[p].toLowerCase()).join(" ou ")}.`;
  if (sv.habitats && !sv.habitats.includes(pet.habitat))
    return `${sv.nome} é só para quelônios ${sv.habitats.map((h) => (h === "aquatico" ? "aquáticos" : "terrestres")).join(" ou ")}.`;
  return null;
}
/* Catálogo disponível para um pet (só serviços ativos e adequados). */
const servicosParaPet = (d, pet) =>
  d.services.filter((s) => s.ativo !== false && !motivoServicoIncompativel(s, pet));
/* Banho excepcional: exige confirmação e descrição do motivo (mín. 10 letras). */
const JUSTIFICATIVA_MIN = 10;
const justificativaValida = (t) => String(t || "").trim().length >= JUSTIFICATIVA_MIN;

/* Por que a loja está fechada nessa data (ou null se abre). */
function motivoLojaFechada(d, dataIso) {
  if (!expedienteDoDia(dataIso)) return "Não abrimos aos domingos.";
  const f = feriadoEm(dataIso);
  if (f) return `Feriado: ${f.nome}.`;
  const fc = d.fechamentos.find((x) => x.date === dataIso);
  if (fc) return `Loja fechada: ${fc.motivo}.`;
  return null;
}
const folgaDe = (d, staffId, dataIso) =>
  d.folgas.find((x) => x.staffId === staffId && x.date === dataIso);

/* Horários de início oferecidos para um serviço com essa duração (termina até o fechamento). */
function horariosDeInicio(d, dataIso, duracao) {
  if (motivoLojaFechada(d, dataIso)) return [];
  const e = expedienteDoDia(dataIso),
    fecha = paraMin(e.fecha),
    lista = [];
  for (let m = paraMin(e.abre); m + duracao <= fecha; m += FUNCIONAMENTO.intervaloMin)
    lista.push(paraHora(m));
  return lista;
}

/* Agendamentos que ocupam agenda nesse dia (opcionalmente ignorando um, ao remarcar). */
const ocupacoesDoDia = (d, dataIso, ignorarId) =>
  d.appointments.filter(
    (a) => a.date === dataIso && a.id !== ignorarId && STATUS_ATIVOS.includes(a.status),
  );

/* Situação de um profissional num intervalo: { livre, codigo: "ok"|"folga"|"ocupado"|"incompativel", motivo } */
function situacaoFuncionario(d, staffId, dataIso, hora, duracao, ignorarId) {
  const f = funcionarioPorId(d, staffId);
  if (!f || f.ativo === false)
    return { livre: false, codigo: "incompativel", motivo: "Profissional não encontrado." };
  if (folgaDe(d, staffId, dataIso)) return { livre: false, codigo: "folga", motivo: "De folga" };
  if (!hora) return { livre: true, codigo: "ok", motivo: "" };
  const alvo = intervaloDe(hora, duracao);
  const choque = ocupacoesDoDia(d, dataIso, ignorarId).find(
    (a) => a.staffId === staffId && sobrepoe(alvo, intervaloDe(a.time, a.duracao)),
  );
  if (choque) {
    const fim = paraHora(paraMin(choque.time) + choque.duracao);
    return {
      livre: false,
      codigo: "ocupado",
      motivo: "Ocupado neste horário",
      detalhe: `Atendendo das ${choque.time} às ${fim}`,
    };
  }
  return { livre: true, codigo: "ok", motivo: "Disponível" };
}

/* O pet já tem outro atendimento que se sobrepõe? Devolve o agendamento ou null. */
function conflitoDoPet(d, petId, dataIso, hora, duracao, ignorarId) {
  const alvo = intervaloDe(hora, duracao);
  return (
    ocupacoesDoDia(d, dataIso, ignorarId).find(
      (a) => a.petId === petId && sobrepoe(alvo, intervaloDe(a.time, a.duracao)),
    ) || null
  );
}

/*
 * Avalia um horário para um serviço.
 * pedido = { petId?, serviceId, date, time, staffId?, ignorarId? }
 * Devolve { livre, motivo, equipe: [{ funcionario, situacao }] }.
 * Sem staffId: o horário é livre se AO MENOS UM profissional habilitado estiver livre.
 * Com staffId: o horário só é livre se ESSE profissional estiver livre.
 */
function avaliarHorario(d, pedido) {
  const { petId, serviceId, date, time, staffId, ignorarId } = pedido;
  const sv = servicoPorId(d, serviceId);
  const res = (livre, motivo, equipe = []) => ({ livre, motivo, equipe });
  if (!sv) return res(false, "Escolha um serviço.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return res(false, "Escolha uma data.");
  if (!/^\d{2}:\d{2}$/.test(time || "")) return res(false, "Escolha um horário.");
  if (dataDe(date) < hoje() && date !== iso(hoje())) return res(false, "Essa data já passou.");
  const fechado = motivoLojaFechada(d, date);
  if (fechado) return res(false, fechado);
  if (!horariosDeInicio(d, date, sv.duracao).includes(time)) {
    const e = expedienteDoDia(date);
    const termina = paraMin(time) + sv.duracao > paraMin(e.fecha);
    return res(
      false,
      termina
        ? diaDaSemana(date) === 6
          ? `Aos sábados fechamos às ${horaCurta(e.fecha)}. Esse serviço (${sv.duracao} min) não terminaria a tempo.`
          : `Esse serviço (${sv.duracao} min) terminaria depois do fechamento, às ${horaCurta(e.fecha)}.`
        : "Horário fora da grade de atendimento.",
    );
  }
  if (new Date(date + "T" + time) <= new Date()) return res(false, "Esse horário já passou.");
  if (petId) {
    const c = conflitoDoPet(d, petId, date, time, sv.duracao, ignorarId);
    if (c) {
      const nome = d.pets.find((p) => p.id === petId)?.nome || "Esse pet";
      return res(
        false,
        `${nome} já tem um atendimento das ${c.time} às ${paraHora(paraMin(c.time) + c.duracao)} nesse dia.`,
      );
    }
  }
  const equipe = funcionariosCompativeis(d, serviceId).map((f) => ({
    funcionario: f,
    situacao: situacaoFuncionario(d, f.id, date, time, sv.duracao, ignorarId),
  }));
  if (!equipe.length) return res(false, "Nenhum profissional realiza esse serviço.", equipe);
  if (staffId) {
    const item = equipe.find((x) => x.funcionario.id === staffId);
    if (!item) return res(false, "Esse profissional não realiza o serviço escolhido.", equipe);
    if (!item.situacao.livre)
      return res(
        false,
        `${item.funcionario.nome} não está disponível nesse horário (${item.situacao.motivo.toLowerCase()}). Escolha outro profissional.`,
        equipe,
      );
    return res(true, "", equipe);
  }
  if (!equipe.some((x) => x.situacao.livre))
    return res(false, "Nenhum profissional disponível nesse horário.", equipe);
  return res(true, "", equipe);
}

/* Pode o cliente alterar (cancelar/remarcar) este agendamento? */
function podeAlterar(a, clientId) {
  if (!a || a.clientId !== clientId) return { ok: false, motivo: "Agendamento não encontrado." };
  if (a.status !== "Pendente")
    return { ok: false, motivo: `Agendamentos com status "${a.status}" não podem ser alterados.` };
  const horas = (new Date(a.date + "T" + a.time) - new Date()) / 36e5;
  if (horas <= ANTECEDENCIA_ALTERACAO_H)
    return {
      ok: false,
      motivo: `Faltam ${ANTECEDENCIA_ALTERACAO_H}h ou menos. Para alterar, entre em contato com a loja.`,
    };
  return { ok: true };
}

/*
 * Validação final, usada no momento de gravar (novo agendamento ou remarcação).
 * dados = { clientId, petId, serviceId, staffId, date, time, ignorarId? }
 */
function validarAgendamento(d, dados) {
  const pet = d.pets.find((p) => p.id === dados.petId && p.owner === dados.clientId);
  if (!pet || pet.ativo === false) return invalido("Escolha um dos seus pets.");
  const sv = servicoPorId(d, dados.serviceId);
  if (!sv) return invalido("Escolha um serviço.");
  // Serviço desativado: só vale para remarcar um agendamento que já existia.
  if (sv.ativo === false && !dados.ignorarId) return invalido("Esse serviço não está disponível no momento.");
  const incompat = motivoServicoIncompativel(sv, pet);
  if (incompat) return invalido(incompat);
  if (sv.excepcional && !dados.ignorarId && !(dados.confirmouExcepcional && justificativaValida(dados.justificativa)))
    return invalido("Para o banho excepcional, confirme a indicação e descreva o motivo (mínimo de 10 caracteres).");
  if (!dados.staffId) return invalido("Escolha o profissional que vai atender.");
  const r = avaliarHorario(d, dados);
  return r.livre ? valido(dados) : invalido(r.motivo);
}
