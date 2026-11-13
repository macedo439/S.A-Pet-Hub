/* =========================================================================
 * calendario.js — expediente da loja e feriados. Tudo que define QUANDO a
 * Pet Pub abre fica aqui. Depende de: util.js.
 *
 * Fechamentos excepcionais e folgas individuais NÃO ficam aqui: a equipe
 * cadastra pela tela "Folgas e feriados" (equipe/calendario.html) e eles são
 * gravados no armazenamento local.
 * ========================================================================= */

/*
 * Expediente: "abre" é o primeiro horário de início; "fecha" é o horário de
 * FECHAMENTO — todo atendimento precisa terminar até ele.
 * Dias da semana: 0 = domingo ... 6 = sábado. null = loja fechada.
 * De segunda a sexta o último atendimento de 60 min começa às 17h, como antes.
 */
const FUNCIONAMENTO = {
  intervaloMin: 30, // de quanto em quanto tempo são oferecidos horários de início
  padrao: { abre: "08:00", fecha: "18:00" },
  porDiaDaSemana: {
    0: null,
    6: { abre: "08:00", fecha: "11:30" },
  },
};

/*
 * Feriados em que a loja fecha.
 * - Datas fixas: "MM-DD".
 * - Datas móveis: dias de diferença em relação ao Domingo de Páscoa.
 * Pontos facultativos (Carnaval, Corpus Christi, vésperas de Natal e Ano-Novo)
 * não estão aqui de propósito: a loja abre, a menos que a equipe cadastre um
 * fechamento excepcional. O PL estadual 23/2026 (25 de novembro) ainda não está
 * incluído; se virar lei, basta acrescentar uma linha em FERIADOS_FIXOS.
 */
const FERIADOS_FIXOS = [
  { md: "01-01", nome: "Confraternização Universal", tipo: "Nacional" },
  { md: "03-09", nome: "Aniversário de Joinville", tipo: "Municipal" },
  { md: "04-21", nome: "Tiradentes", tipo: "Nacional" },
  { md: "05-01", nome: "Dia do Trabalho", tipo: "Nacional" },
  { md: "09-07", nome: "Independência do Brasil", tipo: "Nacional" },
  { md: "10-12", nome: "Nossa Senhora Aparecida", tipo: "Nacional" },
  { md: "11-02", nome: "Finados", tipo: "Nacional" },
  { md: "11-15", nome: "Proclamação da República", tipo: "Nacional" },
  { md: "11-20", nome: "Dia da Consciência Negra", tipo: "Nacional" },
  { md: "12-25", nome: "Natal", tipo: "Nacional" },
];
const FERIADOS_MOVEIS = [{ aPartirDaPascoa: -2, nome: "Sexta-feira Santa", tipo: "Nacional" }];
/* Data Magna de SC (11/08): por lei estadual, é transferida para o domingo seguinte
 * quando não cai num domingo. Como a loja já fecha aos domingos, na prática não
 * fecha um dia útil, mas fica registrada para aparecer na lista da equipe. */
const FERIADOS_TRANSFERIDOS_PARA_DOMINGO = [
  { md: "08-11", nome: "Data Magna de Santa Catarina", tipo: "Estadual" },
];

/* Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
function pascoa(ano) {
  const a = ano % 19,
    b = Math.floor(ano / 100),
    c = ano % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31),
    dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

const _feriadosCache = {};
/* Lista de feriados do ano: [{ data: "2026-11-20", nome, tipo }] em ordem. */
function feriadosDoAno(ano) {
  if (_feriadosCache[ano]) return _feriadosCache[ano];
  const lista = FERIADOS_FIXOS.map((f) => ({ data: `${ano}-${f.md}`, nome: f.nome, tipo: f.tipo }));
  const p = pascoa(ano);
  FERIADOS_MOVEIS.forEach((f) =>
    lista.push({ data: iso(add(p, f.aPartirDaPascoa)), nome: f.nome, tipo: f.tipo }),
  );
  FERIADOS_TRANSFERIDOS_PARA_DOMINGO.forEach((f) => {
    let dt = dataDe(`${ano}-${f.md}`);
    while (dt.getDay() !== 0) dt = add(dt, 1);
    lista.push({ data: iso(dt), nome: `${f.nome} (transferida)`, tipo: f.tipo });
  });
  lista.sort((x, y) => x.data.localeCompare(y.data));
  return (_feriadosCache[ano] = lista);
}
function feriadoEm(dataIso) {
  return feriadosDoAno(Number(dataIso.slice(0, 4))).find((f) => f.data === dataIso) || null;
}
/* Expediente pelo dia da semana (sem considerar feriados): { abre, fecha } ou null. */
function expedienteDoDia(dataIso) {
  const dia = diaDaSemana(dataIso);
  return dia in FUNCIONAMENTO.porDiaDaSemana
    ? FUNCIONAMENTO.porDiaDaSemana[dia]
    : FUNCIONAMENTO.padrao;
}
