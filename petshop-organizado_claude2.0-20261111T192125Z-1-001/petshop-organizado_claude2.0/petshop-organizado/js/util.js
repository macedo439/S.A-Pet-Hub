/* =========================================================================
 * util.js — utilidades gerais: datas, horas, formatação e escape de HTML.
 * Não depende de nenhum outro arquivo.
 * ========================================================================= */

const hoje = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const iso = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const add = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const dataDe = (dataIso) => new Date(dataIso + "T12:00:00");
const diaDaSemana = (dataIso) => dataDe(dataIso).getDay();
const dataBR = (dataIso, opts) => dataDe(dataIso).toLocaleDateString("pt-BR", opts);
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/* "Sábado, 14 de novembro de 2026" */
const dataExtenso = (dataIso) =>
  maiuscula(dataBR(dataIso, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));

/* Horas em minutos desde a meia-noite e de volta. */
const paraMin = (h) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};
const paraHora = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/* "08:00" → "8h", "11:30" → "11h30" */
const horaCurta = (h) => {
  const [a, b] = h.split(":");
  return `${Number(a)}h${b === "00" ? "" : b}`;
};

const money = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const kgTexto = (n) =>
  typeof n === "number" && isFinite(n)
    ? `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`
    : "Não informado";

/* Classe CSS do status sem acentos: "Concluído" → "concluido", "Não realizado" → "nao-realizado". */
const statusClass = (s = "") =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "-");

function esc(s = "") {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

function gerarId(prefixo) {
  return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
