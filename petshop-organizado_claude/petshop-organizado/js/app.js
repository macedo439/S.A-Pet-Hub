/* =========================================================================
 * Pet Pub — lógica do site (HTML/CSS/JS puros, dados no localStorage)
 * ========================================================================= */

const DB = "petPubDB",
  SESSION = "petPubSessao";

/*
 * Migração única das chaves de armazenamento usadas antes da troca de marca.
 * Sem isso, quem já tinha contas, pets e agendamentos salvos neste navegador
 * perderia tudo ao atualizar o site. Pode ser removido quando não houver mais
 * dados antigos em uso.
 */
(function migrarArmazenamentoAntigo() {
  const antigas = { [DB]: "pataPeloDB", [SESSION]: "pataPeloSessao" };
  for (const [nova, antiga] of Object.entries(antigas)) {
    const valor = localStorage.getItem(antiga);
    if (valor === null) continue;
    if (localStorage.getItem(nova) === null) localStorage.setItem(nova, valor);
    localStorage.removeItem(antiga);
  }
})();

const hoje = () => {
  let d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const iso = (d) => {
  let x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const add = (d, n) => {
  let x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const money = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (dataIso, opts) => new Date(dataIso + "T12:00:00").toLocaleDateString("pt-BR", opts);
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/* Classe CSS do status sem acentos: "Concluído" → "concluido", "Não realizado" → "nao-realizado". */
const statusClass = (s = "") =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "-");

const seed = () => {
  const pets = [
    { id: "p1", owner: "c1", nome: "Max", tipo: "Cachorro", raca: "Poodle Toy", peso: "8,5 kg" },
    { id: "p2", owner: "c1", nome: "Luna", tipo: "Gato", raca: "SRD (sem raça definida)", peso: "4 kg" },
    { id: "p3", owner: "c2", nome: "Luna", tipo: "Gato", raca: "SRD (sem raça definida)", peso: "4 kg" },
    { id: "p4", owner: "c3", nome: "Thor", tipo: "Cachorro", raca: "Labrador Retriever", peso: "28 kg" },
    { id: "p5", owner: "c4", nome: "Mel", tipo: "Cachorro", raca: "Shih Tzu", peso: "6 kg" },
    { id: "p6", owner: "c5", nome: "Bidu", tipo: "Cachorro", raca: "SRD (sem raça definida)", peso: "12 kg" },
    { id: "p7", owner: "c6", nome: "Nina", tipo: "Gato", raca: "Siamês", peso: "4,5 kg" },
  ];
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
  const staff = [
    {
      id: "e1",
      nome: "Camila Souza",
      email: "camila@petshop.exemplo",
      senha: "camila123",
      cargo: "Banhista e tosadora",
    },
  ];
  const services = [
    ["Banho completo", 65, 60],
    ["Tosa", 85, 75],
    ["Corte de unhas", 25, 20],
    ["Medicamentos", 30, 20],
    ["Consultas", 100, 45],
  ].map((s, i) => ({ id: "s" + i, nome: s[0], preco: s[1], duracao: s[2] }));
  let ap = [];
  let dates = [
    add(hoje(), 0),
    add(hoje(), 1),
    add(hoje(), 2),
    add(hoje(), -1),
    add(hoje(), -4),
    add(hoje(), -8),
    add(hoje(), 0),
  ];
  let sample = [
    ["p3", "c2", 0, "09:00", "Pendente"],
    ["p4", "c3", 1, "10:00", "Pendente"],
    ["p5", "c4", 2, "11:00", "Concluído"],
    ["p6", "c5", 0, "14:00", "Concluído"],
    ["p7", "c6", 4, "15:00", "Não realizado"],
    ["p1", "c1", 0, "08:00", "Pendente"],
    ["p2", "c1", 1, "16:00", "Pendente"],
  ];
  sample.forEach((v, i) =>
    ap.push({
      id: "a" + i,
      petId: v[0],
      clientId: v[1],
      serviceId: "s" + v[2],
      date: iso(dates[i]),
      time: v[3],
      status: v[4],
      observacoes: i === 4 ? "Pet não compareceu." : "",
    }),
  );
  return { clients, pets, staff, services, appointments: ap };
};
function db() {
  let x = localStorage.getItem(DB);
  if (!x) {
    x = JSON.stringify(seed());
    localStorage.setItem(DB, x);
  }
  return JSON.parse(x);
}
function save(x) {
  localStorage.setItem(DB, JSON.stringify(x));
}
function session() {
  return JSON.parse(localStorage.getItem(SESSION) || "null");
}
function setSession(x) {
  localStorage.setItem(SESSION, JSON.stringify(x));
}
function logout() {
  localStorage.removeItem(SESSION);
  // Equipe volta para o login interno; cliente volta para a área pública.
  location.href = location.pathname.includes("/equipe/") ? "login.html" : "index.html";
}
function esc(s = "") {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}
function clientGuard() {
  let s = session();
  if (!s || s.tipo !== "cliente") {
    location.href = "login.html";
    return null;
  }
  return s;
}
function teamGuard() {
  let s = session();
  if (!s || s.tipo !== "equipe") {
    location.href = "login.html";
    return null;
  }
  return s;
}
function msg(el, t, ok = false) {
  el.innerHTML = t ? `<div class="notice ${ok ? "success" : ""}" role="status">${t}</div>` : "";
}

/* =========================================================================
 * Validações — usadas na tela (feedback imediato) e de novo antes de gravar,
 * para que a regra não dependa só da interface.
 * ========================================================================= */
const valido = (valor) => ({ ok: true, valor });
const invalido = (msg) => ({ ok: false, msg });

/* ---------- Telefone ---------- */
// DDDs em uso no Brasil (plano de numeração da Anatel).
const DDDS_VALIDOS = new Set(
  "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(
    " ",
  ),
);
const Telefone = {
  digitos: (v) => String(v || "").replace(/\D/g, ""),
  /* Máscara progressiva: (47) 3028-4410 ou (47) 99912-3456 */
  formatar(v) {
    const d = this.digitos(v).slice(0, 11);
    if (!d) return "";
    if (d.length <= 2) return `(${d}`;
    const ddd = d.slice(0, 2),
      n = d.slice(2);
    if (n.length <= 4) return `(${ddd}) ${n}`;
    const corte = d.length === 11 ? 5 : 4;
    return `(${ddd}) ${n.slice(0, corte)}-${n.slice(corte)}`;
  },
  validar(v) {
    const d = this.digitos(v);
    if (!d) return invalido("Informe seu telefone com DDD.");
    if (d.length < 10)
      return invalido("Telefone incompleto. Informe o DDD e o número, ex.: (47) 99999-9999.");
    if (d.length > 11) return invalido("Telefone com dígitos demais. Ex.: (47) 99999-9999.");
    const ddd = d.slice(0, 2),
      n = d.slice(2),
      final = n.slice(-8);
    if (/^(\d)\1+$/.test(d) || /^(\d)\1+$/.test(final))
      return invalido("Esse número não parece válido. Confira os dígitos.");
    if (!DDDS_VALIDOS.has(ddd)) return invalido(`O DDD ${ddd} não existe. Confira o código de área.`);
    if (d.length === 11 && n[0] !== "9")
      return invalido("Celular precisa ter o 9 logo depois do DDD, ex.: (47) 99999-9999.");
    if (d.length === 10 && !/[2-5]/.test(n[0]))
      return invalido(
        "Telefone fixo começa com 2, 3, 4 ou 5 depois do DDD. Se for celular, inclua o 9.",
      );
    return valido(this.formatar(d));
  },
};

/* ---------- Peso ---------- */
// Limites em kg por tipo de animal. Ajuste aqui se precisar.
const LIMITES_PESO = {
  Cachorro: { min: 0.1, max: 120 },
  Gato: { min: 0.1, max: 25 },
  padrao: { min: 0.1, max: 120 },
};
const kg = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const Peso = {
  /*
   * Limpa o que é digitado: tira "kg", espaços e letras; mantém um separador decimal.
   * O sinal "-" é mantido de propósito para a validação recusar o valor negativo
   * (removê-lo transformaria "-99" em "99" sem a pessoa perceber).
   */
  limpar(v) {
    let t = String(v || "").replace(/kg/gi, "");
    const sujo = /[^\d.,\s-]/.test(t);
    t = t.replace(/[^\d.,-]/g, "");
    const i = t.search(/[.,]/);
    if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/[.,]/g, "");
    return { texto: t, removeuInvalidos: sujo };
  },
  validar(v, tipo) {
    const t = String(v ?? "")
      .trim()
      .replace(/\s*kg$/i, "")
      .trim();
    if (!t) return invalido("Informe o peso do pet. Se não souber, coloque um valor aproximado.");
    if (t.includes("-")) return invalido("O peso não pode ser negativo.");
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t))
      return invalido("Use apenas números, com até 2 casas decimais. Ex.: 4,5");
    const n = Number(t.replace(",", "."));
    if (n <= 0) return invalido("O peso precisa ser maior que zero.");
    const lim = LIMITES_PESO[tipo] || LIMITES_PESO.padrao;
    if (n < lim.min) return invalido(`Peso muito baixo. O mínimo aceito é ${kg(lim.min)} kg.`);
    if (n > lim.max)
      return invalido(
        `Peso acima do esperado para ${tipo === "Gato" ? "um gato" : "um cachorro"}. O máximo aceito é ${kg(lim.max)} kg.`,
      );
    return valido(`${kg(n)} kg`);
  },
};

/* ---------- Raça (listas em js/racas.js) ---------- */
const Raca = {
  disponivel: () => typeof RACAS !== "undefined",
  tipos: () => (Raca.disponivel() ? Object.keys(RACAS) : []),
  /* Lista ordenada: destaques primeiro, depois ordem alfabética. "Raça não informada" vai por último. */
  lista(tipo) {
    const base = (Raca.disponivel() && RACAS[tipo]) || [];
    const topo = RACAS_DESTAQUE.filter((r) => base.includes(r));
    const resto = base
      .filter((r) => !topo.includes(r))
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    return [...topo, ...resto];
  },
  validar(tipo, escolha, manual) {
    if (!Raca.disponivel() || !RACAS[tipo]) return invalido("Selecione um tipo de animal válido.");
    if (!escolha) return invalido("Selecione a raça do pet.");
    if (escolha === RACA_NAO_INFORMADA) {
      const t = String(manual || "")
        .trim()
        .replace(/\s+/g, " ");
      if (!t) return valido("Não informada");
      if (t.length > 60) return invalido("A raça pode ter no máximo 60 caracteres.");
      if (!/^\p{L}[\p{L}\s'()./-]*$/u.test(t))
        return invalido("Use apenas letras para escrever a raça.");
      return valido(t);
    }
    if (!RACAS[tipo].includes(escolha))
      return invalido(`Essa raça não está na lista de ${tipo.toLowerCase()}. Escolha novamente.`);
    return valido(escolha);
  },
};

/* ---------- Horários de funcionamento ---------- */
/*
 * "inicio" e "fim" são o primeiro e o último horário em que um atendimento
 * pode começar. Dias da semana: 0 = domingo ... 6 = sábado; null = fechado.
 * Com intervalo de 60 min, o último horário de sábado é 11:00 (11:30 não cai
 * na grade). Para oferecer 11:30, mude intervaloMin para 30.
 */
const FUNCIONAMENTO = {
  intervaloMin: 60,
  padrao: { inicio: "08:00", fim: "17:00" },
  porDiaDaSemana: {
    0: null,
    6: { inicio: "08:00", fim: "11:30" },
  },
};
const paraMin = (h) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};
const paraHora = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const diaDaSemana = (dataIso) => new Date(dataIso + "T12:00:00").getDay();
function expedienteDoDia(dataIso) {
  const dia = diaDaSemana(dataIso);
  return dia in FUNCIONAMENTO.porDiaDaSemana
    ? FUNCIONAMENTO.porDiaDaSemana[dia]
    : FUNCIONAMENTO.padrao;
}
function horariosDoDia(dataIso) {
  const e = expedienteDoDia(dataIso);
  if (!e) return [];
  const lista = [];
  for (let m = paraMin(e.inicio); m <= paraMin(e.fim); m += FUNCIONAMENTO.intervaloMin)
    lista.push(paraHora(m));
  return lista;
}
/* Diz se um horário pode ser reservado e, se não puder, por quê. */
function situacaoHorario(d, dataIso, hora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataIso || "") || !/^\d{2}:\d{2}$/.test(hora || ""))
    return { livre: false, motivo: "Escolha uma data e um horário." };
  if (new Date(dataIso + "T00:00:00") < hoje())
    return { livre: false, motivo: "Essa data já passou." };
  const grade = horariosDoDia(dataIso);
  if (!grade.length) return { livre: false, motivo: "Não atendemos nesse dia." };
  if (!grade.includes(hora))
    return {
      livre: false,
      motivo:
        diaDaSemana(dataIso) === 6
          ? "Aos sábados, os atendimentos vão até 11h30."
          : "Horário fora do expediente.",
    };
  if (new Date(dataIso + "T" + hora) <= new Date())
    return { livre: false, motivo: "Esse horário já passou." };
  if (
    d.appointments.some((a) => a.date === dataIso && a.time === hora && a.status !== "Cancelado")
  )
    return { livre: false, motivo: "Esse horário já está reservado." };
  return { livre: true };
}

/* ---------- Mensagens de erro nos campos ---------- */
function mostrarErroCampo(input, texto) {
  const id = input.id + "-erro";
  let p = document.getElementById(id);
  if (!p) {
    p = document.createElement("p");
    p.id = id;
    p.className = "error";
    p.setAttribute("aria-live", "polite");
    input.insertAdjacentElement("afterend", p);
    input.setAttribute(
      "aria-describedby",
      [input.getAttribute("aria-describedby"), id].filter(Boolean).join(" "),
    );
  }
  p.textContent = texto || "";
  input.setAttribute("aria-invalid", texto ? "true" : "false");
  input.classList.toggle("invalid", !!texto);
}
/*
 * Liga um validador a um campo: bloqueia o envio do formulário (setCustomValidity)
 * e mostra a mensagem abaixo do campo depois que a pessoa interage com ele.
 * Devolve uma função que força a validação e retorna o resultado.
 */
function vincularValidacao(input, validar, aoDigitar) {
  let tocado = false;
  const checar = (mostrar) => {
    const r = validar(input.value);
    input.setCustomValidity(r.ok ? "" : r.msg);
    if (mostrar) mostrarErroCampo(input, r.ok ? "" : r.msg);
    return r;
  };
  input.addEventListener("input", () => {
    const aviso = aoDigitar ? aoDigitar() : "";
    if (aviso) {
      tocado = true;
      input.setCustomValidity(aviso);
      mostrarErroCampo(input, aviso);
      return;
    }
    checar(tocado);
  });
  input.addEventListener("blur", () => {
    if (input.value) tocado = true;
    checar(tocado);
  });
  input.addEventListener("invalid", () => {
    tocado = true;
    checar(true);
  });
  checar(false);
  return () => {
    tocado = true;
    return checar(true);
  };
}
function aplicarMascaraTelefone(input) {
  const pos = input.selectionStart ?? input.value.length,
    digitosAntes = input.value.slice(0, pos).replace(/\D/g, "").length,
    novo = Telefone.formatar(input.value);
  input.value = novo;
  let i = 0,
    cont = 0;
  while (i < novo.length && cont < digitosAntes) {
    if (/\d/.test(novo[i])) cont++;
    i++;
  }
  try {
    input.setSelectionRange(i, i);
  } catch (_) {}
}

/* =========================================================================
 * Login e cadastro (cliente e equipe)
 * ========================================================================= */
function initAuth() {
  let team = location.pathname.includes("/equipe/"),
    isLogin = location.pathname.endsWith("login.html");
  let current = session();
  if (current && current.tipo === (team ? "equipe" : "cliente")) {
    location.href = team ? "agenda.html" : "painel.html";
    return;
  }
  if (current && current.tipo !== (team ? "equipe" : "cliente")) {
    localStorage.removeItem(SESSION);
  }
  let form = document.querySelector("form");
  if (!form) return;
  let validarTelefone = null;
  if (!isLogin && form.telefone) {
    validarTelefone = vincularValidacao(
      form.telefone,
      (v) => Telefone.validar(v),
      () => {
        aplicarMascaraTelefone(form.telefone);
        return "";
      },
    );
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    let d = db(),
      email = form.email.value.trim().toLowerCase(),
      pass = form.senha.value,
      err = document.querySelector("#feedback");
    if (!isLogin) {
      let nome = form.nome.value.trim(),
        tel = "";
      if (!nome) {
        msg(err, "Informe seu nome.");
        form.nome.focus();
        return;
      }
      if (form.telefone) {
        // Validação repetida aqui (e não só na tela) antes de gravar.
        const r = validarTelefone ? validarTelefone() : Telefone.validar(form.telefone.value);
        if (!r.ok) {
          msg(err, r.msg);
          form.telefone.focus();
          return;
        }
        tel = r.valor;
      }
      if (pass.length < 8) {
        msg(err, "A senha precisa ter pelo menos 8 caracteres.");
        form.senha.focus();
        return;
      }
      if (team && form.codigo.value !== "PETPUB2026") {
        msg(err, "Código da loja inválido.");
        form.codigo.focus();
        return;
      }
      let list = team ? d.staff : d.clients;
      if (list.some((x) => x.email.toLowerCase() === email)) {
        msg(err, "Este e-mail já está cadastrado.");
        return;
      }
      const novo = { id: (team ? "e" : "c") + Date.now(), nome, email, senha: pass };
      if (team) novo.cargo = "Banhista e tosadora";
      else novo.telefone = tel;
      list.push(novo);
      save(d);
      if (team) {
        msg(err, "Cadastro feito. Entre com seu e-mail e senha.", true);
        setTimeout(() => (location.href = "login.html"), 900);
      } else {
        setSession({ tipo: "cliente", id: novo.id });
        location.href = "cadastro-pet.html?boasvindas=1";
      }
      return;
    }
    let list = team ? d.staff : d.clients,
      u = list.find((x) => x.email.toLowerCase() === email && x.senha === pass);
    if (!u) {
      msg(err, "E-mail ou senha incorretos.");
      form.senha.focus();
      return;
    }
    setSession({ tipo: team ? "equipe" : "cliente", id: u.id });
    location.href = team ? "agenda.html" : "painel.html";
  };
}

/* =========================================================================
 * Área do cliente (autenticada)
 * ========================================================================= */
const MENU_CLIENTE = [
  { id: "inicio", href: "painel.html", icone: "⌂", texto: "Início" },
  { id: "pets", href: "meus-pets.html", icone: "◉", texto: "Meus pets" },
  { id: "agendamentos", href: "meus-agendamentos.html", icone: "▦", texto: "Agendamentos" },
  { id: "conta", href: "minha-conta.html", icone: "☺", texto: "Minha conta" },
];
/*
 * Monta o painel do cliente (menu lateral + identificação) em volta do
 * conteúdo da página. Só segue se houver sessão de cliente válida.
 */
function clientShell(active) {
  const s = clientGuard();
  if (!s) return null;
  const d = db(),
    u = d.clients.find((x) => x.id === s.id);
  if (!u) {
    // Sessão aponta para uma conta que não existe mais (ex.: dados restaurados).
    localStorage.removeItem(SESSION);
    location.href = "login.html";
    return null;
  }
  const root = document.querySelector("#client-root");
  const primeiro = esc(u.nome.split(" ")[0]);
  const inicial = esc(u.nome.trim()[0] || "?").toUpperCase();
  document.body.classList.add("client-app");
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<aside class="sidebar client-sidebar"><a href="painel.html" class="sidebar-logo"><img src="img/logo.svg" alt="Pet Pub"></a><nav class="sidebar-nav" aria-label="Menu da sua conta">${MENU_CLIENTE.map(
      (m) =>
        `<a class="${active === m.id ? "active" : ""}" ${active === m.id ? 'aria-current="page"' : ""} href="${m.href}"><span aria-hidden="true">${m.icone}</span> ${m.texto}</a>`,
    ).join(
      "",
    )}<a href="#" onclick="logout();return false"><span aria-hidden="true">↪</span> Sair</a></nav><div class="staff"><small>Conectado como</small><br><b>${esc(u.nome)}</b><br><small>${esc(u.email)}</small></div></aside>`,
  );
  root.insertAdjacentHTML(
    "afterbegin",
    `<div class="client-top"><img src="img/logo.svg" alt="Pet Pub"><span class="client-chip" title="Conectado como ${esc(u.nome)}"><span class="avatar" aria-hidden="true">${inicial}</span>Olá, ${primeiro}</span><button type="button" class="ghost" onclick="logout()">Sair</button></div>`,
  );
  return { s, d, u, root };
}
/* Tudo o que pertence ao cliente logado — sempre filtrado pelo id da sessão. */
function dadosDoCliente(d, clientId) {
  const pets = d.pets.filter((p) => p.owner === clientId);
  const ags = d.appointments
    .filter((a) => a.clientId === clientId)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const proximos = ags.filter((a) => a.status === "Pendente" || a.status === "Em andamento");
  const historico = ags.filter((a) => !proximos.includes(a)).reverse();
  // Pendentes com data/hora ainda por vir (os atrasados continuam em "proximos").
  const futuros = proximos.filter((a) => new Date(a.date + "T" + a.time) >= new Date());
  return { pets, ags, proximos, futuros, historico };
}
function avatarPet(p, classe = "pet-avatar") {
  return p.foto
    ? `<img class="${classe}" src="${p.foto}" alt="Foto de ${esc(p.nome)}">`
    : `<span class="${classe}" aria-hidden="true">${esc((p.nome || "?")[0].toUpperCase())}</span>`;
}
function cartaoAgendamento(d, a, s) {
  let p = d.pets.find((x) => x.id === a.petId && x.owner === s.id),
    v = d.services.find((x) => x.id === a.serviceId),
    date = new Date(a.date + "T12:00:00"),
    hours = (new Date(a.date + "T" + a.time) - new Date()) / 36e5;
  const acao =
    a.status === "Pendente"
      ? hours > 4
        ? `<div class="actions"><button class="secondary" onclick="cancelClient('${a.id}')">Cancelar</button></div>`
        : `<p>Faltam 4h ou menos. Para alterar, entre em contato com a loja.</p>`
      : a.status === "Concluído"
        ? `<p>Concluído há ${Math.max(0, Math.floor((hoje() - date) / 86400000))} dias.</p>`
        : "";
  const detalhes = `<details class="app-details"><summary>Ver detalhes</summary><dl class="info-list"><div><dt>Pet</dt><dd>${esc(p?.nome || "—")}${p ? ` (${esc(p.tipo)} · ${esc(p.raca)} · ${esc(p.peso)})` : ""}</dd></div><div><dt>Serviço</dt><dd>${esc(v?.nome || "—")}${v ? ` · ${v.duracao} min · ${money(v.preco)}` : ""}</dd></div><div><dt>Data</dt><dd>${maiuscula(dataBR(a.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}, às ${esc(a.time)}</dd></div><div><dt>Status</dt><dd>${esc(a.status)}</dd></div><div><dt>Observações</dt><dd>${esc(a.observacoes || "Nenhuma observação.")}</dd></div></dl></details>`;
  return `<article class="appointment"><div class="app-head"><div><h3>${esc(p?.nome || "Pet")} · ${esc(v?.nome || "Serviço")}</h3><p>${date.toLocaleDateString("pt-BR")} às ${esc(a.time)} · ${money(v?.preco || 0)}</p></div><span class="status ${statusClass(a.status)}">${esc(a.status)}</span></div>${detalhes}${acao}</article>`;
}

function initPainel() {
  const c = clientShell("inicio");
  if (!c) return;
  const { d, u, s } = c,
    { pets, proximos, futuros, ags } = dadosDoCliente(d, s.id),
    concluidos = ags.filter((a) => a.status === "Concluído").length;
  const prox = futuros[0],
    proxPet = prox && pets.find((p) => p.id === prox.petId),
    proxServ = prox && d.services.find((x) => x.id === prox.serviceId);
  document.querySelector("#painel").innerHTML = `<div class="team-head"><div><span class="eyebrow">Sua conta</span><h1>Olá, ${esc(u.nome.split(" ")[0])}!</h1><p>Aqui está um resumo dos cuidados com seus pets.</p></div><a class="btn" href="${pets.length ? "agendar.html" : "cadastro-pet.html"}">${pets.length ? "Novo agendamento" : "Cadastrar pet"}</a></div>${
    prox
      ? `<section class="next-highlight"><span class="eyebrow">Próximo atendimento</span><h2>${esc(proxPet?.nome || "Pet")} · ${esc(proxServ?.nome || "Serviço")}</h2><p>${maiuscula(dataBR(prox.date, { weekday: "long", day: "numeric", month: "long" }))}, às ${esc(prox.time)}</p></section>`
      : ""
  }<div class="stats"><a class="stat" href="meus-pets.html">Pets cadastrados<b>${pets.length}</b></a><a class="stat" href="meus-agendamentos.html">Próximos agendamentos<b>${proximos.length}</b></a><a class="stat" href="meus-agendamentos.html">Atendimentos concluídos<b>${concluidos}</b></a></div><div class="dash-grid"><section><div class="row-between"><h2>Próximos agendamentos</h2><a href="meus-agendamentos.html">Ver todos</a></div>${
    proximos.length
      ? proximos
          .slice(0, 3)
          .map((a) => cartaoAgendamento(d, a, s))
          .join("")
      : `<div class="empty">Nenhum horário marcado.${pets.length ? ' <a href="agendar.html">Agendar agora</a>' : ""}</div>`
  }</section><section><div class="row-between"><h2>Seus pets</h2><a href="meus-pets.html">Ver todos</a></div>${
    pets.length
      ? `<ul class="pet-mini">${pets.map((p) => `<li>${avatarPet(p, "pet-avatar small")}<div><b>${esc(p.nome)}</b><br><small class="muted">${esc(p.tipo)} · ${esc(p.raca)}</small></div></li>`).join("")}</ul>`
      : `<div class="empty">Você ainda não cadastrou nenhum pet. <a href="cadastro-pet.html">Cadastrar pet</a></div>`
  }</section></div>`;
}

function initMeusPets() {
  const c = clientShell("pets");
  if (!c) return;
  const { d, s } = c,
    { pets, futuros } = dadosDoCliente(d, s.id);
  document.querySelector("#pets-root").innerHTML = pets.length
    ? `<div class="pet-cards">${pets
        .map((p) => {
          const prox = futuros.find((a) => a.petId === p.id),
            v = prox && d.services.find((x) => x.id === prox.serviceId);
          return `<article class="card pet-card">${avatarPet(p)}<div><h3>${esc(p.nome)}</h3><dl class="info-list compact"><div><dt>Tipo</dt><dd>${esc(p.tipo)}</dd></div><div><dt>Raça</dt><dd>${esc(p.raca)}</dd></div><div><dt>Peso</dt><dd>${esc(p.peso)}</dd></div><div><dt>Próximo atendimento</dt><dd>${prox ? `${esc(v?.nome || "Serviço")}, ${dataBR(prox.date)} às ${esc(prox.time)}` : "Nenhum marcado"}</dd></div></dl><a class="btn secondary" href="agendar.html?pet=${encodeURIComponent(p.id)}">Agendar para ${esc(p.nome)}</a></div></article>`;
        })
        .join("")}</div>`
    : `<div class="empty">Você ainda não cadastrou nenhum pet.<div class="actions" style="justify-content:center"><a class="btn" href="cadastro-pet.html">Cadastrar pet</a></div></div>`;
}

function initMinhaConta() {
  const c = clientShell("conta");
  if (!c) return;
  const { d, u, s } = c,
    { pets, ags, proximos } = dadosDoCliente(d, s.id);
  document.querySelector("#conta-root").innerHTML = `<div class="cards"><section class="card"><h2>Dados cadastrais</h2><dl class="info-list"><div><dt>Nome</dt><dd>${esc(u.nome)}</dd></div><div><dt>E-mail</dt><dd>${esc(u.email)}</dd></div><div><dt>Telefone</dt><dd>${esc(u.telefone || "Não informado")}</dd></div></dl></section><section class="card"><h2>Resumo</h2><dl class="info-list"><div><dt>Pets cadastrados</dt><dd>${pets.length}</dd></div><div><dt>Agendamentos realizados</dt><dd>${ags.length}</dd></div><div><dt>Próximos agendamentos</dt><dd>${proximos.length}</dd></div></dl><div class="actions"><a class="btn secondary" href="meus-pets.html">Ver meus pets</a><a class="btn secondary" href="meus-agendamentos.html">Ver agendamentos</a></div></section></div>`;
}

function initPet() {
  const c = clientShell("pets");
  if (!c) return;
  const { s } = c;
  let form = document.querySelector("#pet-form");
  if (!form) return;
  if (new URLSearchParams(location.search).get("boasvindas"))
    msg(
      document.querySelector("#feedback"),
      "Conta criada! Você já está conectado. Agora cadastre seu primeiro pet.",
      true,
    );

  /* --- Tipo e raça --- */
  const tipo = form.tipo,
    raca = form.raca,
    manualWrap = document.querySelector("#raca-manual-campo"),
    manual = form.racaManual;
  if (Raca.tipos().length) {
    const atual = tipo.value;
    tipo.innerHTML = Raca.tipos()
      .map((t) => `<option ${t === atual ? "selected" : ""}>${esc(t)}</option>`)
      .join("");
  }
  const alternarManual = () => {
    const mostrar = raca.value === RACA_NAO_INFORMADA;
    manualWrap.hidden = !mostrar;
    if (!mostrar) {
      manual.value = "";
      mostrarErroCampo(manual, "");
    }
  };
  const preencherRacas = () => {
    const anterior = raca.value,
      lista = Raca.lista(tipo.value);
    raca.innerHTML =
      `<option value="">Selecione a raça</option>` +
      lista.map((r) => `<option>${esc(r)}</option>`).join("") +
      `<option>${esc(RACA_NAO_INFORMADA)}</option>`;
    // Mantém a escolha só se ela existir também na lista do novo tipo.
    raca.value = lista.includes(anterior) ? anterior : "";
    alternarManual();
  };
  preencherRacas();
  raca.addEventListener("change", () => {
    alternarManual();
    mostrarErroCampo(raca, raca.value ? "" : "Selecione a raça do pet.");
    if (raca.value === RACA_NAO_INFORMADA) manual.focus();
  });
  manual.addEventListener("input", () => {
    const r = Raca.validar(tipo.value, RACA_NAO_INFORMADA, manual.value);
    mostrarErroCampo(manual, r.ok ? "" : r.msg);
  });

  /* --- Peso --- */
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
    preencherRacas();
    if (form.peso.value) validarPeso();
  });

  /* --- Foto (sem alterações) --- */
  let photo = null;
  form.foto.onchange = () => {
    let f = form.foto.files[0];
    if (!f) return;
    let r = new FileReader();
    r.onload = () => {
      let im = new Image();
      im.onload = () => {
        let cv = document.createElement("canvas"),
          scale = Math.min(1, 500 / Math.max(im.width, im.height));
        cv.width = im.width * scale;
        cv.height = im.height * scale;
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        photo = cv.toDataURL("image/jpeg", 0.75);
        document.querySelector("#preview").innerHTML =
          `<img class="photo-preview" src="${photo}" alt="Prévia da foto do pet">`;
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  };

  /* --- Envio: tudo é validado de novo antes de gravar --- */
  form.onsubmit = (e) => {
    e.preventDefault();
    const fb = document.querySelector("#feedback"),
      nome = form.nome.value.trim();
    if (!nome) {
      msg(fb, "Informe o nome do pet.");
      form.nome.focus();
      return;
    }
    const rRaca = Raca.validar(tipo.value, raca.value, manual.value);
    if (!rRaca.ok) {
      const alvo = raca.value === RACA_NAO_INFORMADA ? manual : raca;
      mostrarErroCampo(alvo, rRaca.msg);
      msg(fb, rRaca.msg);
      alvo.focus();
      return;
    }
    const rPeso = validarPeso();
    if (!rPeso.ok) {
      msg(fb, rPeso.msg);
      form.peso.focus();
      return;
    }
    let d = db();
    d.pets.push({
      id: "p" + Date.now(),
      owner: s.id,
      nome,
      tipo: tipo.value,
      raca: rRaca.valor,
      peso: rPeso.valor,
      foto: photo,
    });
    save(d);
    msg(fb, "Pet cadastrado com sucesso!", true);
    setTimeout(() => (location.href = "agendar.html"), 650);
  };
}

/* =========================================================================
 * Agendamento
 * ========================================================================= */
let booking = { step: 1, service: null, pet: null, date: null, time: null, month: hoje() };
function initBooking() {
  const c = clientShell("agendamentos");
  if (!c) return;
  const { d, s } = c,
    pets = d.pets.filter((p) => p.owner === s.id);
  booking.month = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
  if (!pets.length) {
    document.querySelector("#booking-root").innerHTML =
      `<div class="panel"><h2>Antes de agendar...</h2><p>Você precisa cadastrar um pet antes de agendar.</p><a class="btn" href="cadastro-pet.html">Cadastrar pet</a></div>`;
    return;
  }
  // Vindo de "Meus pets": já deixa o pet escolhido (se for mesmo deste cliente).
  const pre = new URLSearchParams(location.search).get("pet");
  if (pre && pets.some((p) => p.id === pre)) booking.pet = pre;
  renderBooking(d, s);
}
function selecionarData(key) {
  booking.date = key;
  // Mantém o horário escolhido só se ele continuar válido na nova data.
  if (booking.time && !situacaoHorario(db(), key, booking.time).livre) booking.time = null;
  renderBooking(db(), session());
  document.querySelector(".calendar button.selected")?.focus();
}
function selecionarHorario(t) {
  if (!situacaoHorario(db(), booking.date, t).livre) return;
  booking.time = t;
  renderBooking(db(), session());
  document.querySelector(".times button.selected")?.focus();
}
function mudarMes(n) {
  const m = booking.month,
    novo = new Date(m.getFullYear(), m.getMonth() + n, 1),
    inicio = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
  if (novo < inicio) return;
  booking.month = novo;
  renderBooking(db(), session());
}
function renderBooking(d, s) {
  let root = document.querySelector("#booking-root"),
    sv = d.services.find((x) => x.id === booking.service),
    pet = d.pets.find((x) => x.id === booking.pet && x.owner === s.id);
  let html = `<div class="booking"><div><div class="steps"><span class="step ${booking.step === 1 ? "active" : ""}">1. Serviço</span><span class="step ${booking.step === 2 ? "active" : ""}">2. Pet</span><span class="step ${booking.step === 3 ? "active" : ""}">3. Data e horário</span></div>`;
  if (booking.step === 1)
    html += `<h2>Qual serviço seu pet precisa?</h2><div class="cards">${d.services.map((v) => `<button class="pet-choice ${booking.service === v.id ? "selected" : ""}" style="display:block;text-align:left;color:var(--texto);background:${booking.service === v.id ? "var(--lilas2)" : "white"}" onclick="booking.service='${v.id}';booking.step=2;renderBooking(db(),session())"><b>${esc(v.nome)}</b><p>${money(v.preco)} · ${v.duracao} min</p></button>`).join("")}</div>`;
  if (booking.step === 2)
    html += `<h2>Qual pet vem com a gente?</h2><div class="pet-grid">${d.pets
      .filter((p) => p.owner === s.id)
      .map(
        (p) =>
          `<button class="pet-choice ${booking.pet === p.id ? "selected" : ""}" style="text-align:left;color:var(--texto);background:${booking.pet === p.id ? "var(--lilas2)" : "white"}" onclick="booking.pet='${p.id}';booking.step=3;renderBooking(db(),session())"><b>${esc(p.nome)}</b><p>${esc(p.tipo)} · ${esc(p.raca)} · ${esc(p.peso)}</p></button>`,
      )
      .join("")}</div><a href="cadastro-pet.html">Cadastrar outro pet</a>`;
  if (booking.step === 3) {
    let m = booking.month,
      first = new Date(m.getFullYear(), m.getMonth(), 1),
      offset = (first.getDay() + 6) % 7,
      days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      noMesAtual = m.getFullYear() === hoje().getFullYear() && m.getMonth() === hoje().getMonth();
    html += `<h2>Escolha o dia e o horário</h2><div class="row" style="justify-content:space-between"><button class="ghost" aria-label="Mês anterior" ${noMesAtual ? "disabled" : ""} onclick="mudarMes(-1)">‹</button><b>${m.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</b><button class="ghost" aria-label="Próximo mês" onclick="mudarMes(1)">›</button></div><div class="calendar">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((x) => `<b style="text-align:center">${x}</b>`).join("")}${Array(offset).fill("<span></span>").join("")}${Array.from(
      { length: days },
      (_, i) => {
        let dt = new Date(m.getFullYear(), m.getMonth(), i + 1),
          key = iso(dt),
          disabled = dt < hoje() || !horariosDoDia(key).length;
        return `<button ${disabled ? "disabled" : ""} class="${booking.date === key ? "selected" : ""}" aria-pressed="${booking.date === key}" onclick="selecionarData('${key}')">${i + 1}</button>`;
      },
    ).join("")}</div><h3>Horários disponíveis</h3>`;
    if (!booking.date) {
      html += `<p class="muted">Escolha um dia no calendário para ver os horários.</p>`;
    } else {
      const grade = horariosDoDia(booking.date).map((t) => ({
        t,
        st: situacaoHorario(d, booking.date, t),
      }));
      if (diaDaSemana(booking.date) === 6)
        html += `<p class="notice">Aos sábados, os atendimentos vão até 11h30.</p>`;
      html += `<div class="times" role="group" aria-label="Horários de ${dataBR(booking.date)}">${grade
        .map(({ t, st }) => {
          const sel = booking.time === t;
          return `<button type="button" class="${sel ? "selected" : ""}" aria-pressed="${sel}" ${st.livre ? "" : `disabled title="${esc(st.motivo)}"`} onclick="selecionarHorario('${t}')">${t}</button>`;
        })
        .join("")}</div>`;
      if (!grade.some((g) => g.st.livre))
        html += `<p class="muted">Não há horários livres nesse dia. Escolha outra data.</p>`;
    }
  }
  html += `<div class="actions">${booking.step > 1 ? `<button class="secondary" onclick="booking.step--;renderBooking(db(),session())">Voltar</button>` : ""}${booking.step === 3 ? `<button onclick="confirmBooking()" ${!booking.date || !booking.time ? "disabled" : ""}>Confirmar agendamento</button>` : ""}</div></div><aside class="summary"><h3>Resumo do agendamento</h3><p><b>Serviço</b><br>${sv ? esc(sv.nome) : "A escolher"}</p><p><b>Pet</b><br>${pet ? esc(pet.nome) : "A escolher"}</p><p><b>Data</b><br>${booking.date ? dataBR(booking.date) : "A escolher"}</p><p><b>Horário</b><br>${booking.time || "A escolher"}</p><hr><b>${sv ? money(sv.preco) : "—"}</b></aside></div>`;
  root.innerHTML = html;
}
/* Validação final: nada é gravado sem conferir dono do pet, serviço e horário. */
function confirmBooking() {
  let s = session(),
    d = db();
  if (!s || s.tipo !== "cliente") {
    location.href = "login.html";
    return;
  }
  const pet = d.pets.find((p) => p.id === booking.pet && p.owner === s.id);
  if (!pet) {
    alert("Escolha um dos seus pets.");
    booking.step = 2;
    renderBooking(d, s);
    return;
  }
  if (!d.services.some((v) => v.id === booking.service)) {
    alert("Escolha um serviço.");
    booking.step = 1;
    renderBooking(d, s);
    return;
  }
  const st = situacaoHorario(d, booking.date, booking.time);
  if (!st.livre) {
    alert(`${st.motivo} Escolha outro horário.`);
    booking.time = null;
    renderBooking(d, s);
    return;
  }
  d.appointments.push({
    id: "a" + Date.now(),
    clientId: s.id,
    petId: pet.id,
    serviceId: booking.service,
    date: booking.date,
    time: booking.time,
    status: "Pendente",
    observacoes: "",
  });
  save(d);
  alert("Agendamento confirmado! Você pode acompanhar em Agendamentos.");
  location.href = "meus-agendamentos.html";
}
function initAppointments() {
  const c = clientShell("agendamentos");
  if (!c) return;
  renderAppointments();
}
function renderAppointments() {
  const s = session(),
    d = db(),
    root = document.querySelector("#appointments"),
    { proximos, historico } = dadosDoCliente(d, s.id);
  root.innerHTML = `<h2>Próximos agendamentos</h2>${proximos.length ? proximos.map((a) => cartaoAgendamento(d, a, s)).join("") : '<p class="empty">Você não tem agendamentos próximos.</p>'}<h2 style="margin-top:40px">Histórico</h2>${historico.length ? historico.map((a) => cartaoAgendamento(d, a, s)).join("") : '<p class="empty">Seu histórico aparecerá aqui.</p>'}`;
}
function cancelClient(id) {
  const s = session();
  let d = db(),
    a = d.appointments.find((x) => x.id === id);
  // Só o dono do agendamento pode cancelá-lo.
  if (!s || s.tipo !== "cliente" || !a || a.clientId !== s.id) {
    alert("Agendamento não encontrado.");
    return;
  }
  if (!confirm("Deseja cancelar este agendamento?")) return;
  let hrs = (new Date(a.date + "T" + a.time) - new Date()) / 36e5;
  if (hrs <= 4) {
    alert("Faltam 4h ou menos. Entre em contato com a loja.");
    return;
  }
  a.status = "Cancelado";
  save(d);
  renderAppointments();
}

/* Página inicial pública: se o cliente já estiver logado, troca os botões de acesso. */
function initPublico() {
  const s = session();
  if (!s || s.tipo !== "cliente" || !db().clients.some((c) => c.id === s.id)) return;
  const acoes = document.querySelector(".nav-actions");
  if (acoes) acoes.innerHTML = `<a class="btn" href="painel.html">Meu painel</a>`;
  document
    .querySelectorAll('a[href="cadastro.html"]')
    .forEach((a) => a.setAttribute("href", "agendar.html"));
}

/* =========================================================================
 * Área da equipe
 * ========================================================================= */
function teamShell(active) {
  let s = teamGuard();
  if (!s) return null;
  let d = db(),
    u = d.staff.find((x) => x.id === s.id);
  document.body.innerHTML = `<aside class="sidebar"><a href="agenda.html"><img src="../img/logo.svg" alt="Pet Pub"></a><a class="${active === "agenda" ? "active" : ""}" href="agenda.html">▦ Agenda</a><a class="${active === "historico" ? "active" : ""}" href="historico.html">◷ Histórico</a><a href="#" onclick="logout()">↪ Sair</a><div class="staff"><b>${esc(u.nome)}</b><br><small>${esc(u.cargo || "Equipe")}</small></div></aside><main class="main-team" id="team-root"></main>`;
  return { s, d, u, root: document.querySelector("#team-root") };
}
let teamDate = iso(hoje()),
  teamFilter = "Todos";
function initAgenda() {
  let c = teamShell("agenda");
  if (!c) return;
  renderAgenda(c);
}
function renderAgenda(c) {
  let { d, root } = c;
  let list = d.appointments.filter((a) => a.date === teamDate),
    filtered = list.filter((a) => teamFilter === "Todos" || a.status === teamFilter),
    count = (st) => list.filter((a) => a.status === st).length;
  root.innerHTML = `<div class="team-head"><div><span class="eyebrow">Área da equipe</span><h1>Agenda</h1><p>Confira os horários e atualize os atendimentos.</p></div><div class="row"><button class="secondary" onclick="changeDay(-1)">‹</button><b>${new Date(teamDate + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</b><button class="secondary" onclick="changeDay(1)">›</button></div></div><div class="stats"><div class="stat">Total<b>${list.length}</b></div><div class="stat">Concluídos<b>${count("Concluído")}</b></div><div class="stat">Pendentes<b>${count("Pendente") + count("Em andamento")}</b></div><div class="stat">Não realizados<b>${count("Não realizado")}</b></div></div><div class="row" style="justify-content:space-between;margin:20px 0"><h2>Agendamentos do dia</h2><select style="width:auto" onchange="teamFilter=this.value;renderAgenda(teamCtx())">${["Todos", "Pendente", "Em andamento", "Concluído", "Não realizado", "Cancelado"].map((x) => `<option ${teamFilter === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>${
    filtered.length
      ? `<div class="table-wrap"><table><thead><tr><th>Horário</th><th>Pet</th><th>Cliente</th><th>Serviço</th><th>Status</th><th></th></tr></thead><tbody>${filtered
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((a) => {
            let p = d.pets.find((x) => x.id === a.petId),
              cl = d.clients.find((x) => x.id === a.clientId),
              v = d.services.find((x) => x.id === a.serviceId);
            return `<tr><td>${a.time}</td><td>${esc(p?.nome)}</td><td>${esc(cl?.nome)}</td><td>${esc(v?.nome)}</td><td><span class="status ${statusClass(a.status)}">${a.status}</span></td><td><a class="btn secondary" href="atendimento.html?id=${a.id}">Abrir</a></td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : '<div class="empty">Nenhum agendamento para este dia.</div>'
  }`;
}
function teamCtx() {
  return { d: db(), root: document.querySelector("#team-root") };
}
function changeDay(n) {
  teamDate = iso(add(new Date(teamDate + "T12:00:00"), n));
  let c = teamCtx();
  renderAgenda(c);
}
function initDetail() {
  let c = teamShell("agenda");
  if (!c) return;
  let id = new URLSearchParams(location.search).get("id"),
    a = c.d.appointments.find((x) => x.id === id);
  if (!a) {
    c.root.innerHTML = "<p>Agendamento não encontrado.</p>";
    return;
  }
  let p = c.d.pets.find((x) => x.id === a.petId),
    cl = c.d.clients.find((x) => x.id === a.clientId),
    v = c.d.services.find((x) => x.id === a.serviceId),
    when = new Date(a.date + "T" + a.time),
    allowed = new Date() >= when;
  c.root.innerHTML = `<a href="agenda.html">← Voltar à agenda</a><div class="team-head" style="margin-top:20px"><div><span class="eyebrow">Atendimento</span><h1>${esc(p.nome)}</h1><p>${new Date(a.date + "T12:00:00").toLocaleDateString("pt-BR")} às ${a.time} · <span class="status ${statusClass(a.status)}">${a.status}</span></p></div></div><div class="cards"><section class="card"><h3>Dados do pet</h3><p><b>${esc(p.nome)}</b><br>${esc(p.tipo)} · ${esc(p.raca)} · ${esc(p.peso)}</p></section><section class="card"><h3>Cliente</h3><p>${esc(cl.nome)}<br>${esc(cl.email)}<br>${esc(cl.telefone || "")}</p></section><section class="card"><h3>Serviço</h3><p>${esc(v.nome)}<br>${money(v.preco)} · ${v.duracao} min</p></section><section class="card"><h3>Observações</h3><p>${esc(a.observacoes || "Nenhuma observação.")}</p></section></div>${!allowed ? '<div class="notice">As ações de concluir ou marcar como não realizado só ficam disponíveis a partir do dia e horário do agendamento.</div>' : ""}<div class="actions">${a.status === "Pendente" ? `<button onclick="updateStatus('${id}','Em andamento')">Iniciar atendimento</button>` : ""}<button ${!allowed || a.status === "Cancelado" ? "disabled" : ""} onclick="updateStatus('${id}','Concluído')">Marcar como concluído</button><button class="secondary" ${!allowed || a.status === "Cancelado" ? "disabled" : ""} onclick="openReason('${id}')">Marcar como não realizado</button></div><div id="feedback"></div>`;
}
function updateStatus(id, status) {
  let d = db(),
    a = d.appointments.find((x) => x.id === id);
  if (status !== "Em andamento" && new Date() < new Date(a.date + "T" + a.time)) {
    alert("Esta ação só pode ser feita a partir do horário agendado.");
    return;
  }
  a.status = status;
  save(d);
  initDetail();
}
function openReason(id) {
  let b = document.createElement("div");
  b.className = "modal-back";
  b.id = "reason-modal";
  b.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><h2 id="modal-title">Por que não foi realizado?</h2><label for="reason">Motivo <span aria-hidden="true">*</span></label><textarea id="reason" rows="4" required></textarea><p class="error" id="reason-error"></p><div class="actions"><button class="secondary" onclick="closeReason()">Voltar</button><button onclick="saveReason('${id}')">Confirmar</button></div></div>`;
  document.body.appendChild(b);
  document.querySelector("#reason").focus();
  b.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeReason();
    if (e.key === "Tab") {
      let f = [...b.querySelectorAll("button,textarea")],
        i = f.indexOf(document.activeElement);
      if (e.shiftKey && i === 0) {
        e.preventDefault();
        f.at(-1).focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
    }
  });
}
function closeReason() {
  document.querySelector("#reason-modal")?.remove();
}
function saveReason(id) {
  let v = document.querySelector("#reason").value.trim();
  if (!v) {
    document.querySelector("#reason-error").textContent = "Informe o motivo para continuar.";
    document.querySelector("#reason").focus();
    return;
  }
  let d = db(),
    a = d.appointments.find((x) => x.id === id);
  a.status = "Não realizado";
  a.observacoes = v;
  save(d);
  closeReason();
  initDetail();
}
function initHistory() {
  let c = teamShell("historico");
  if (!c) return;
  let d = c.d;
  let list = d.appointments
    .filter((a) => ["Concluído", "Não realizado", "Cancelado"].includes(a.status))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  c.root.innerHTML = `<span class="eyebrow">Área da equipe</span><h1>Histórico</h1><p>Atendimentos finalizados, não realizados e cancelados.</p><div class="table-wrap"><table><thead><tr><th>Data</th><th>Horário</th><th>Pet</th><th>Cliente</th><th>Serviço</th><th>Status</th></tr></thead><tbody>${list
    .map((a) => {
      let p = d.pets.find((x) => x.id === a.petId),
        cl = d.clients.find((x) => x.id === a.clientId),
        v = d.services.find((x) => x.id === a.serviceId);
      return `<tr><td>${new Date(a.date + "T12:00:00").toLocaleDateString("pt-BR")}</td><td>${a.time}</td><td>${esc(p.nome)}</td><td>${esc(cl.nome)}</td><td>${esc(v.nome)}</td><td><span class="status ${statusClass(a.status)}">${a.status}</span></td></tr>`;
    })
    .join("")}</tbody></table></div>`;
}
document.addEventListener("DOMContentLoaded", () => {
  if (!localStorage.getItem(DB)) db();
  let path = location.pathname;
  if (path.endsWith("/equipe/login.html") || path.endsWith("/equipe/cadastro.html")) initAuth();
  else if (path.endsWith("/equipe/agenda.html")) initAgenda();
  else if (path.endsWith("/equipe/atendimento.html")) initDetail();
  else if (path.endsWith("/equipe/historico.html")) initHistory();
  else if (path.endsWith("/login.html") || path.endsWith("/cadastro.html")) initAuth();
  else if (path.endsWith("/painel.html")) initPainel();
  else if (path.endsWith("/meus-pets.html")) initMeusPets();
  else if (path.endsWith("/minha-conta.html")) initMinhaConta();
  else if (path.endsWith("/cadastro-pet.html")) initPet();
  else if (path.endsWith("/agendar.html")) initBooking();
  else if (path.endsWith("/meus-agendamentos.html")) initAppointments();
  else if (path.endsWith("/index.html") || path.endsWith("/")) initPublico();
});
