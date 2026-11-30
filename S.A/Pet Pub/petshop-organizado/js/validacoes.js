/* =========================================================================
 * validacoes.js — regras de validação (telefone, nome, senha, peso, idade,
 * raça) e a ligação dessas regras com os campos dos formulários.
 * Cada validador devolve { ok: true, valor } ou { ok: false, msg }.
 * As mesmas regras são usadas na tela e de novo antes de gravar.
 * Depende de: util.js, animais.js.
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

/* ---------- Nome de pessoa ---------- */
const Nome = {
  validar(v) {
    const t = String(v || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!t) return invalido("Informe seu nome.");
    if (t.length < 2) return invalido("O nome precisa ter pelo menos 2 letras.");
    if (t.length > 80) return invalido("O nome pode ter no máximo 80 caracteres.");
    if (!/^\p{L}[\p{L}\s'.-]*$/u.test(t)) return invalido("Use apenas letras no nome.");
    return valido(t);
  },
};

/* ---------- Senha ---------- */
const Senha = {
  MIN: 8,
  validarNova(nova, confirmacao) {
    if (!nova) return invalido("Informe a nova senha.");
    if (nova.length < this.MIN)
      return invalido(`A senha precisa ter pelo menos ${this.MIN} caracteres.`);
    if (nova.length > 64) return invalido("A senha pode ter no máximo 64 caracteres.");
    if (confirmacao !== undefined && nova !== confirmacao)
      return invalido("A confirmação não é igual à nova senha.");
    return valido(nova);
  },
};

/* ---------- Peso (guardado como número em kg; limites por animal em animais.js) ---------- */
const PESO_PADRAO = { min: 0.005, max: 120 };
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
  /* Para preencher o campo ao editar: 4.5 → "4,5" */
  paraCampo: (n) =>
    typeof n === "number" && isFinite(n)
      ? n.toLocaleString("pt-BR", { maximumFractionDigits: 3, useGrouping: false })
      : "",
  validar(v, tipo) {
    const t = String(v ?? "")
      .trim()
      .replace(/\s*kg$/i, "")
      .trim();
    if (!t) return invalido("Informe o peso do pet. Se não souber, coloque um valor aproximado.");
    if (t.includes("-")) return invalido("O peso não pode ser negativo.");
    if (!/^\d{1,3}([.,]\d{1,3})?$/.test(t))
      return invalido("Use apenas números, com até 3 casas decimais. Ex.: 4,5 ou 0,035");
    const n = Number(t.replace(",", "."));
    if (n <= 0) return invalido("O peso precisa ser maior que zero.");
    const cfg = tipoAnimal(tipo),
      lim = cfg?.pesoKg || PESO_PADRAO;
    if (n < lim.min) return invalido(`Peso muito baixo. O mínimo aceito é ${kgTexto(lim.min)}.`);
    if (n > lim.max)
      return invalido(
        `Peso acima do esperado para ${cfg?.umNome || "esse animal"}. O máximo aceito é ${kgTexto(lim.max)}.`,
      );
    return valido(n);
  },
};

/* ---------- Idade (opcional, em anos; máximo por animal) ---------- */
const Idade = {
  validar(v, tipo) {
    const t = String(v ?? "").trim();
    if (!t) return valido(null);
    if (!/^\d{1,3}$/.test(t)) return invalido("Informe a idade em anos completos, ex.: 3.");
    const n = Number(t),
      max = tipoAnimal(tipo)?.idadeMax || 30;
    if (n > max) return invalido(`Idade acima do esperado. O máximo aceito é ${max} anos.`);
    return valido(n);
  },
  texto: (n) =>
    n === null || n === undefined
      ? "Não informada"
      : n === 0
        ? "Menos de 1 ano"
        : `${n} ${n === 1 ? "ano" : "anos"}`,
};

/* ---------- Raça / espécie / variedade (listas em animais.js) ---------- */
const Especie = {
  ehNaoInformada: (escolha) =>
    escolha === OPCAO_NAO_INFORMADA || NAO_INFORMADAS_ANTIGAS.includes(escolha),
  /* Situação legal que se aplica a esta escolha (ou null). */
  situacaoLegal(tipo, escolha) {
    const cfg = tipoAnimal(tipo);
    if (!cfg || !escolha) return null;
    if (Especie.ehNaoInformada(escolha)) return cfg.manualLegal || null;
    return opcaoPorNome(tipo, escolha)?.legal || null;
  },
  /*
   * extras = { manual, pelagem, habitat, declarou }
   * Devolve { raca, pelagem?, habitat?, origemLegalDeclarada? } pronto para gravar.
   */
  validar(tipo, escolha, extras = {}) {
    const cfg = tipoAnimal(tipo);
    if (!cfg) return invalido("Selecione um tipo de animal válido.");
    const rotulo = cfg.campo.toLowerCase();
    if (!escolha) return invalido(`Selecione a ${rotulo} do pet.`);
    const res = {};
    let opcao = null;
    if (Especie.ehNaoInformada(escolha)) {
      const t = String(extras.manual || "")
        .trim()
        .replace(/\s+/g, " ");
      if (t.length > 60) return invalido("O texto pode ter no máximo 60 caracteres.");
      if (t && !/^\p{L}[\p{L}\s'()./-]*$/u.test(t))
        return invalido(`Use apenas letras para escrever a ${rotulo}.`);
      res.raca = t || "Não informada";
    } else {
      opcao = opcaoPorNome(tipo, escolha);
      if (!opcao)
        return invalido(`Essa opção não está na lista de ${cfg.nome.toLowerCase()}. Escolha novamente.`);
      res.raca = opcao.nome;
    }
    if (cfg.pelagem) {
      const p = opcao?.pelagem || extras.pelagem;
      if (!cfg.pelagem.includes(p)) return invalido("Informe o tipo de pelagem.");
      res.pelagem = p;
    }
    if (cfg.habitat) {
      const h = opcao?.habitat || extras.habitat;
      if (!HABITATS[h]) return invalido("Informe se o animal é aquático/semiaquático ou terrestre.");
      res.habitat = h;
    }
    if (Especie.situacaoLegal(tipo, escolha)) {
      if (!extras.declarou) return invalido("Confirme a declaração de origem legal para continuar.");
      res.origemLegalDeclarada = true;
    }
    return valido(res);
  },
};

/* =========================================================================
 * Ligação com os formulários
 * ========================================================================= */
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
  if (input.setCustomValidity) input.setCustomValidity(texto || "");
}
/*
 * Liga um validador a um campo: bloqueia o envio do formulário (setCustomValidity)
 * e mostra a mensagem abaixo do campo depois que a pessoa interage com ele.
 * "aoDigitar" pode ajustar o valor (máscara) e devolver um aviso imediato.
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
/* Atalho: campo de telefone com máscara + validação. */
function vincularTelefone(input) {
  return vincularValidacao(
    input,
    (v) => Telefone.validar(v),
    () => {
      aplicarMascaraTelefone(input);
      return "";
    },
  );
}
