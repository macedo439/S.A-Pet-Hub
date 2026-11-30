/* =========================================================================
 * dados.js — estrutura dos dados, dados de exemplo, armazenamento local,
 * versões/migrações e sessão. Depende de: util.js, calendario.js,
 * animais.js, catalogo.js.
 * ========================================================================= */

const DB = "petPubDB",
  SESSION = "petPubSessao";
/* Versão da estrutura gravada no localStorage. Ao mudar a estrutura, aumente o
 * número e acrescente a migração correspondente em MIGRACOES. */
const VERSAO_DADOS = 4;

/*
 * Migração única das chaves de armazenamento usadas antes da troca de marca.
 * Sem isso, quem já tinha dados neste navegador os perderia.
 */
(function migrarChavesAntigas() {
  const antigas = { [DB]: "pataPeloDB", [SESSION]: "pataPeloSessao" };
  for (const [nova, antiga] of Object.entries(antigas)) {
    const valor = localStorage.getItem(antiga);
    if (valor === null) continue;
    try {
      if (localStorage.getItem(nova) === null) localStorage.setItem(nova, valor);
      localStorage.removeItem(antiga);
    } catch (e) {
      console.warn("Não foi possível migrar a chave antiga", antiga, e);
    }
  }
})();

/* Os cinco funcionários padrão. Entram uma única vez (ids fixos evitam duplicação).
 * "especializacoes" são cuidados de higiene não clínicos para outros animais. */
const FUNCIONARIOS_PADRAO = [
  { id: "f1", nome: "Pedro", email: "pedro@petpub.exemplo", senha: "pedro1234", funcao: "banhista", especializacoes: ["pequenos"] },
  { id: "f2", nome: "Gabriel", email: "gabriel@petpub.exemplo", senha: "gabriel1234", funcao: "tosador", especializacoes: ["pequenos"] },
  { id: "f3", nome: "Igor", email: "igor@petpub.exemplo", senha: "igor1234", funcao: "medicamentos", especializacoes: ["aves", "quelonios"] },
  { id: "f4", nome: "Bryan", email: "bryan@petpub.exemplo", senha: "bryan1234", funcao: "veterinario", especializacoes: [] },
  { id: "f5", nome: "Vitor", email: "vitor@petpub.exemplo", senha: "vitor1234", funcao: "tosador", especializacoes: ["aves", "quelonios"] },
];

/* Término de um agendamento em milissegundos (início + duração real do serviço). */
function fimAgendamentoMs(a) {
  return new Date(a.date + "T" + a.time).getTime() + (a.duracao || 60) * 60000;
}

/* Próximo dia útil (segunda a sexta, sem feriado) a partir de "n" dias depois de hoje. */
function proximoDiaUtil(aPartirDe) {
  let dt = add(hoje(), aPartirDe);
  while (!expedienteDoDia(iso(dt)) || diaDaSemana(iso(dt)) === 6 || feriadoEm(iso(dt)))
    dt = add(dt, 1);
  return iso(dt);
}

/* ---------- Dados de exemplo (primeira abertura) ---------- */
const seed = () => {
  const pets = [
    { id: "p1", owner: "c1", nome: "Max", tipo: "Cachorro", raca: "Poodle Toy", pesoKg: 8.5 },
    { id: "p2", owner: "c1", nome: "Luna", tipo: "Gato", raca: "SRD (sem raça definida)", pesoKg: 4 },
    { id: "p3", owner: "c2", nome: "Luna", tipo: "Gato", raca: "SRD (sem raça definida)", pesoKg: 4 },
    { id: "p4", owner: "c3", nome: "Thor", tipo: "Cachorro", raca: "Labrador Retriever", pesoKg: 28 },
    { id: "p5", owner: "c4", nome: "Mel", tipo: "Cachorro", raca: "Shih Tzu", pesoKg: 6 },
    { id: "p6", owner: "c5", nome: "Bidu", tipo: "Cachorro", raca: "SRD (sem raça definida)", pesoKg: 12 },
    { id: "p7", owner: "c6", nome: "Nina", tipo: "Gato", raca: "Siamês", pesoKg: 4.5 },
    { id: "p8", owner: "c2", nome: "Kiwi", tipo: "Ave", raca: "Calopsita", pesoKg: 0.09, idade: 2 },
    { id: "p9", owner: "c3", nome: "Pipoca", tipo: "Coelho", raca: "Lionhead (cabeça-de-leão)", pelagem: "longa", pesoKg: 1.6 },
    { id: "p10", owner: "c4", nome: "Bolota", tipo: "Porquinho-da-índia", raca: "Peruano", pelagem: "longa", pesoKg: 1.1 },
    { id: "p11", owner: "c5", nome: "Lenta", tipo: "Quelônio", raca: "Jabuti-piranga", habitat: "terrestre", origemLegalDeclarada: true, pesoKg: 3.2, idade: 12 },
    { id: "p12", owner: "c6", nome: "Amendoim", tipo: "Hamster", raca: "Sírio de pelo curto", pelagem: "curta", pesoKg: 0.13, idade: 1 },
  ].map((p) => ({ idade: null, foto: null, ativo: true, ...p }));
  const clients = [
    {
      id: "c1",
      nome: "Lucas Martins",
      email: "lucas@email.com",
      senha: "lucas1234",
      telefone: "(47) 99912-3456",
    },
    { id: "c2", nome: "Ana Paula", email: "ana@email.com", senha: "ana123456" },
    { id: "c3", nome: "Carlos Mendes", email: "carlos@email.com", senha: "carlos123" },
    { id: "c4", nome: "Fernanda Lima", email: "fernanda@email.com", senha: "fernanda123" },
    { id: "c5", nome: "Roberto Alves", email: "roberto@email.com", senha: "roberto123" },
    { id: "c6", nome: "Juliana Costa", email: "juliana@email.com", senha: "juliana123" },
  ];
  const services = SERVICOS_PADRAO.map(copiarServico);
  const staff = FUNCIONARIOS_PADRAO.map((f) => ({ ...f, especializacoes: [...f.especializacoes] }));
  const d1 = proximoDiaUtil(1),
    d2 = proximoDiaUtil(2);
  // [pet, cliente, serviço, data, hora, status, funcionário]
  const amostra = [
    ["p3", "c2", "s0", d1, "09:00", "Pendente", "f1"],
    ["p4", "c3", "s1", d1, "10:00", "Pendente", "f2"],
    ["p5", "c4", "s2", iso(add(hoje(), -2)), "11:00", "Concluído", "f1"],
    ["p6", "c5", "s0", iso(add(hoje(), -1)), "14:00", "Concluído", "f5"],
    ["p7", "c6", "s4", iso(add(hoje(), -4)), "15:00", "Não realizado", "f4"],
    ["p1", "c1", "s0", iso(add(hoje(), -8)), "08:00", "Pendente", "f1"], // vencido de propósito
    ["p2", "c1", "s1", d2, "14:00", "Pendente", "f5"],
  ];
  const appointments = amostra.map((v, i) => ({
    id: "a" + i,
    petId: v[0],
    clientId: v[1],
    serviceId: v[2],
    date: v[3],
    time: v[4],
    status: v[5],
    staffId: v[6],
    duracao: services.find((s) => s.id === v[2]).duracao,
    observacoes: i === 4 ? "Pet não compareceu." : "",
  }));
  return {
    versao: VERSAO_DADOS,
    clients,
    pets,
    staff,
    services,
    appointments,
    folgas: [{ id: "fg1", staffId: "f1", date: d2, motivo: "Folga programada" }],
    fechamentos: [
      { id: "fc1", date: `${hoje().getFullYear()}-12-24`, motivo: "Véspera de Natal (exemplo)" },
    ],
    recuperacoes: [],
    notificacoes: [],
  };
};

/* ---------- Migrações ---------- */
function inferirFuncao(cargo = "") {
  const c = cargo.toLowerCase();
  if (c.includes("tos")) return "tosador";
  if (c.includes("banh")) return "banhista";
  if (c.includes("vet")) return "veterinario";
  if (c.includes("medic")) return "medicamentos";
  return "tosador";
}
function inferirFuncoesDoServico(s) {
  const padrao = SERVICOS_PADRAO.find((p) => p.id === s.id || p.nome === s.nome);
  if (padrao) return [...padrao.funcoes];
  const n = s.nome.toLowerCase();
  if (n.includes("banho") || n.includes("unha")) return ["banhista", "tosador"];
  if (n.includes("tosa")) return ["tosador"];
  if (n.includes("medic")) return ["medicamentos", "veterinario"];
  if (n.includes("consult")) return ["veterinario"];
  return Object.keys(FUNCOES); // serviço desconhecido: qualquer função pode atender
}
/* "8,5 kg" → 8.5 ; "Não informado" → null */
function pesoTextoParaNumero(t) {
  if (typeof t === "number") return t;
  const m = String(t || "").match(/(\d+(?:[.,]\d+)?)/);
  return m ? Number(m[1].replace(",", ".")) : null;
}

/* v1 (sem número de versão) → v2: funções, cinco funcionários, duração e profissional
 * nos agendamentos, peso numérico, folgas e fechamentos. Não apaga nada. */
function migrarParaV2(d) {
  d.clients = d.clients || [];
  d.pets = d.pets || [];
  d.staff = d.staff || [];
  d.services = d.services && d.services.length ? d.services : SERVICOS_PADRAO.filter((s) => /^s[0-4]$/.test(s.id)).map(copiarServico);
  d.appointments = d.appointments || [];

  d.services.forEach((s) => {
    if (!Array.isArray(s.funcoes)) s.funcoes = inferirFuncoesDoServico(s);
  });
  d.staff.forEach((f) => {
    if (!FUNCOES[f.funcao]) f.funcao = inferirFuncao(f.cargo);
    delete f.cargo;
  });
  FUNCIONARIOS_PADRAO.forEach((f) => {
    const existe = d.staff.some(
      (x) => x.id === f.id || x.email.toLowerCase() === f.email.toLowerCase(),
    );
    if (!existe) d.staff.push({ ...f });
  });
  d.pets.forEach((p) => {
    if (p.pesoKg === undefined) p.pesoKg = pesoTextoParaNumero(p.peso);
    delete p.peso;
    if (p.idade === undefined) p.idade = null;
    if (p.ativo === undefined) p.ativo = true;
  });
  // Agendamentos antigos: duração do serviço e um profissional compatível, evitando sobreposição.
  const ordenados = [...d.appointments].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  ordenados.forEach((a) => {
    const sv = d.services.find((s) => s.id === a.serviceId);
    if (!a.duracao) a.duracao = sv?.duracao || 60;
    if (a.staffId && d.staff.some((f) => f.id === a.staffId)) return;
    const compat = d.staff.filter((f) => sv?.funcoes.includes(f.funcao));
    const ini = new Date(a.date + "T" + a.time).getTime(),
      fim = fimAgendamentoMs(a);
    const livre = compat.find(
      (f) =>
        !d.appointments.some(
          (o) =>
            o !== a &&
            o.staffId === f.id &&
            o.status !== "Cancelado" &&
            new Date(o.date + "T" + o.time).getTime() < fim &&
            ini < fimAgendamentoMs(o),
        ),
    );
    a.staffId = (livre || compat[0] || d.staff[0])?.id || null;
  });
  d.folgas = d.folgas || [];
  d.fechamentos = d.fechamentos || [];
  d.recuperacoes = d.recuperacoes || [];
}
const copiarServico = (s) => ({
  ...s,
  animais: [...s.animais],
  funcoes: [...s.funcoes],
  ...(s.pelagens ? { pelagens: [...s.pelagens] } : {}),
  ...(s.habitats ? { habitats: [...s.habitats] } : {}),
  ...(s.regras ? { regras: [...s.regras] } : {}),
  ativo: true,
});

/* v2 → v3: catálogo por tipo de animal, novos serviços e especializações.
 * Serviços já existentes mantêm preço e duração; só ganham os campos que faltam. */
function migrarParaV3(d) {
  d.services.forEach((s) => {
    const padrao = SERVICOS_PADRAO.find((p) => p.id === s.id);
    if (!Array.isArray(s.animais)) s.animais = padrao ? [...padrao.animais] : [...CAES_GATOS];
    if (padrao && !s.descricao) s.descricao = padrao.descricao;
    if (s.ativo === undefined) s.ativo = true;
  });
  SERVICOS_PADRAO.forEach((p) => {
    if (!d.services.some((s) => s.id === p.id)) d.services.push(copiarServico(p));
  });
  d.staff.forEach((f) => {
    if (!Array.isArray(f.especializacoes)) {
      const padrao = FUNCIONARIOS_PADRAO.find((p) => p.id === f.id);
      f.especializacoes = padrao ? [...padrao.especializacoes] : [];
    }
  });
}
/* v3 → v4: avisos persistentes e registro de cancelamento. Cancelamentos antigos
 * (feitos só pelo cliente, sem motivo) ganham um registro "legado"; nada é apagado. */
function migrarParaV4(d) {
  d.notificacoes = d.notificacoes || [];
  d.appointments.forEach((a) => {
    if (a.status === "Cancelado" && !a.cancelamento)
      a.cancelamento = {
        origem: "legado",
        por: "cliente",
        motivo: "Cancelamento feito antes de o sistema registrar motivos.",
        em: null,
        usuarioTipo: "cliente",
        usuarioId: a.clientId,
        usuarioNome: null,
      };
  });
}
const MIGRACOES = { 2: migrarParaV2, 3: migrarParaV3, 4: migrarParaV4 };

function migrar(d) {
  let v = d.versao || 1;
  while (v < VERSAO_DADOS) {
    MIGRACOES[v + 1](d);
    v++;
    d.versao = v;
  }
}

/* Pendentes cujo término já passou viram "Não realizado". Retorna true se mudou algo. */
function atualizarVencidos(d) {
  const agora = Date.now();
  let mudou = false;
  d.appointments.forEach((a) => {
    if (a.status === "Pendente" && fimAgendamentoMs(a) <= agora) {
      a.status = "Não realizado";
      a.vencido = true;
      if (!a.observacoes)
        a.observacoes = "Encerrado automaticamente: o horário passou sem registro de atendimento.";
      mudou = true;
    }
  });
  return mudou;
}

/* ---------- Armazenamento ---------- */
class ErroArmazenamento extends Error {}
const ehErroDeCota = (e) =>
  e &&
  (e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    e.code === 22 ||
    e.code === 1014);
/* Aviso pendente quando uma gravação automática (migração/vencidos) falhou;
 * a interface mostra ao carregar a página. */
let avisoArmazenamentoPendente = null;

/* Grava tudo. Se o navegador estiver sem espaço, lança ErroArmazenamento
 * (nunca falha em silêncio). Use persistir() na interface para mostrar o aviso. */
function save(d) {
  try {
    localStorage.setItem(DB, JSON.stringify(d));
    return true;
  } catch (e) {
    if (ehErroDeCota(e))
      throw new ErroArmazenamento(
        "O armazenamento do navegador está cheio e a alteração não foi salva. Remova fotos de pets que não usa mais ou tente uma foto menor.",
      );
    throw e;
  }
}

/* Lê os dados, aplicando migrações e a atualização de vencidos sempre que consultados. */
function db() {
  const raw = localStorage.getItem(DB);
  let d = null,
    mudou = false;
  if (raw) {
    try {
      d = JSON.parse(raw);
    } catch (e) {
      console.warn("Dados locais ilegíveis; guardando cópia e recomeçando com os exemplos.", e);
      try {
        localStorage.setItem(DB + "_ilegivel", raw);
      } catch (_) {}
    }
  }
  if (!d || typeof d !== "object") {
    d = seed();
    mudou = true;
  }
  if ((d.versao || 1) < VERSAO_DADOS) {
    migrar(d);
    mudou = true;
  }
  if (atualizarVencidos(d)) mudou = true;
  if (mudou) {
    try {
      save(d);
    } catch (e) {
      avisoArmazenamentoPendente = e.message;
      console.warn(e);
    }
  }
  return d;
}

/* ---------- Sessão ---------- */
function session() {
  try {
    return JSON.parse(localStorage.getItem(SESSION) || "null");
  } catch (_) {
    return null;
  }
}
function setSession(x) {
  localStorage.setItem(SESSION, JSON.stringify(x));
}
function encerrarSessao() {
  localStorage.removeItem(SESSION);
}
