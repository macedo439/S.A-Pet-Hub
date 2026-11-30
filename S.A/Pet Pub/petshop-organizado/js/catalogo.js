/* =========================================================================
 * catalogo.js — funções da equipe e catálogo de serviços da Pet Pub, com os
 * animais atendidos por cada serviço e as regras de cuidado. Depende de:
 * animais.js.
 *
 * A Pet Pub oferece apenas cuidados de higiene NÃO clínicos. Procedimentos que
 * dependem de avaliação ou execução veterinária (aparagem de bico, corte de
 * asas, tratamento de carapaça, lesões etc.) não entram no catálogo: a tela
 * orienta procurar um médico-veterinário especializado (AVISOS_POR_ANIMAL).
 *
 * Campos de um serviço:
 *   animais   tipos atendidos (chaves de TIPOS_ANIMAIS)
 *   funcoes   funções/especializações que podem realizá-lo
 *   pelagens  (opcional) só para pets com essas pelagens
 *   habitats  (opcional) só para quelônios desses ambientes
 *   excepcional (opcional) exige confirmação e descrição do motivo ao agendar
 *   regras    cuidados mostrados ao cliente e à equipe
 * ========================================================================= */

/* Funções principais e especializações (um funcionário pode ter várias). */
const FUNCOES = {
  banhista: { nome: "Banhista" },
  tosador: { nome: "Tosador(a)" },
  medicamentos: { nome: "Atendente de medicamentos" },
  veterinario: { nome: "Médico(a)-veterinário(a)" },
  aves: { nome: "Higiene de aves", especializacao: true },
  pequenos: { nome: "Higiene de pequenos mamíferos", especializacao: true },
  quelonios: { nome: "Higiene de quelônios", especializacao: true },
};
const nomeFuncao = (id) => FUNCOES[id]?.nome || "Equipe";
const CAES_GATOS = ["Cachorro", "Gato"];

const SERVICOS_PADRAO = [
  /* ---------- Cães e gatos (serviços que já existiam + escovação) ---------- */
  { id: "s0", nome: "Banho completo", animais: CAES_GATOS, preco: 65, duracao: 60, funcoes: ["banhista", "tosador"],
    descricao: "Banho com produtos próprios para cães e gatos, secagem e escovação final." },
  { id: "s1", nome: "Tosa", animais: CAES_GATOS, preco: 85, duracao: 75, funcoes: ["tosador"],
    descricao: "Acabamento cuidadoso para cada pelagem." },
  { id: "s2", nome: "Corte de unhas", animais: CAES_GATOS, preco: 25, duracao: 20, funcoes: ["banhista", "tosador"],
    descricao: "Feito com calma e segurança." },
  { id: "s3", nome: "Medicamentos", animais: CAES_GATOS, preco: 30, duracao: 20, funcoes: ["medicamentos", "veterinario"],
    descricao: "Aplicação conforme receita do médico-veterinário do pet." },
  { id: "s4", nome: "Consultas", animais: CAES_GATOS, preco: 100, duracao: 45, funcoes: ["veterinario"],
    descricao: "Consulta veterinária para cães e gatos." },
  { id: "s5", nome: "Escovação e remoção de pelos soltos", animais: CAES_GATOS, preco: 40, duracao: 30, funcoes: ["banhista", "tosador"],
    descricao: "Escovação completa para retirar pelos soltos e evitar nós." },

  /* ---------- Aves ---------- */
  { id: "av-banho", nome: "Banho assistido com água limpa", animais: ["Ave"], preco: 35, duracao: 20, funcoes: ["aves"],
    descricao: "Oferecemos uma bandeja rasa com água limpa em temperatura ambiente ou borrifação suave. A ave participa só se quiser.",
    regras: ["A ave nunca é forçada a tomar banho.", "Sem sabonete, shampoo ou perfume."] },
  { id: "av-penas", nome: "Higienização leve das penas", animais: ["Ave"], preco: 35, duracao: 20, funcoes: ["aves"],
    descricao: "Cuidado superficial com água limpa, sem produtos químicos ou cosméticos.",
    regras: ["Penas danificadas ou falhas são encaminhadas ao médico-veterinário."] },
  { id: "av-unhas", nome: "Avaliação e corte básico de unhas", animais: ["Ave"], preco: 30, duracao: 20, funcoes: ["aves"],
    descricao: "Avaliamos o comprimento das unhas; o corte só é feito se for necessário, por profissional capacitado.",
    regras: ["Não inclui aparagem de bico nem corte de asas."] },
  { id: "av-orientacao", nome: "Orientação de higiene e cuidados com a ave", animais: ["Ave"], preco: 40, duracao: 30, funcoes: ["aves"],
    descricao: "Conversa sobre banho, limpeza da gaiola ou viveiro, poleiros e sinais de alerta." },

  /* ---------- Coelhos ---------- */
  { id: "co-escovacao", nome: "Escovação e remoção de pelos soltos", animais: ["Coelho"], preco: 40, duracao: 30, funcoes: ["pequenos"],
    pelagens: ["curta", "longa"],
    descricao: "Escovação delicada para retirar pelos soltos, principal cuidado de higiene do coelho.",
    regras: ["Coelhos não recebem banho por imersão nem shampoo.", "Cuidado redobrado com a pele, que é muito delicada."] },
  { id: "co-pelo-longo", nome: "Escovação especializada para pelos longos", animais: ["Coelho"], preco: 55, duracao: 45, funcoes: ["pequenos"],
    pelagens: ["longa"],
    descricao: "Escovação demorada e cuidadosa para raças de pelagem longa.",
    regras: ["Nós muito próximos da pele não são cortados com tesoura.", "Emaranhados graves são encaminhados ao médico-veterinário."] },
  { id: "co-localizada", nome: "Higiene localizada", animais: ["Coelho"], preco: 35, duracao: 20, funcoes: ["pequenos"],
    descricao: "Limpeza pontual de áreas sujas com pano úmido, quando necessária.",
    regras: ["Sem imersão e sem produtos convencionais.", "Sujeira excessiva é encaminhada ao médico-veterinário."] },
  { id: "co-unhas", nome: "Corte de unhas", animais: ["Coelho"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Feito por profissional capacitado, com contenção suave." },
  { id: "co-pelagem", nome: "Avaliação básica da pelagem", animais: ["Coelho"], preco: 25, duracao: 15, funcoes: ["pequenos"],
    descricao: "Observação da pelagem e da pele com orientação de escovação.",
    regras: ["Sinais de problema de pele são encaminhados ao médico-veterinário."] },

  /* ---------- Porquinhos-da-índia ---------- */
  { id: "pq-escovacao", nome: "Escovação e remoção de pelos soltos", animais: ["Porquinho-da-índia"], preco: 35, duracao: 30, funcoes: ["pequenos"],
    pelagens: ["curta", "longa"],
    descricao: "Escovação delicada para retirar pelos soltos." },
  { id: "pq-pelo-longo", nome: "Escovação especializada para pelos longos", animais: ["Porquinho-da-índia"], preco: 50, duracao: 45, funcoes: ["pequenos"],
    pelagens: ["longa"],
    descricao: "Para variedades de pelagem longa, como peruano, silkie, coronet e texel." },
  { id: "pq-unhas", nome: "Corte de unhas", animais: ["Porquinho-da-índia"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Feito por profissional capacitado." },
  { id: "pq-localizada", nome: "Higiene localizada", animais: ["Porquinho-da-índia"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Limpeza pontual de áreas sujas, sem banho completo." },
  { id: "pq-banho-excepcional", nome: "Banho excepcional assistido", animais: ["Porquinho-da-índia"], preco: 55, duracao: 40, funcoes: ["pequenos"],
    excepcional: true,
    descricao: "Só quando a pelagem está suja ou emaranhada e há indicação. Não é um serviço de rotina.",
    regras: [
      "Pouca água, em temperatura morna, e produto específico para pequenos animais.",
      "Sem contato da água com olhos e ouvidos.",
      "Enxágue e secagem completos, em ambiente sem correntes de ar ou frio.",
    ] },

  /* ---------- Quelônios: aquáticos/semiaquáticos ---------- */
  { id: "qa-ambiente", nome: "Higienização do ambiente aquático (aquaterrário até 60 L)", animais: ["Quelônio"], habitats: ["aquatico"],
    preco: 70, duracao: 60, funcoes: ["quelonios"],
    descricao: "Limpeza do aquaterrário, do filtro e da área seca com água, enquanto o animal fica em recipiente separado.",
    regras: ["Sem detergentes ou produtos químicos.", "A água nova é preparada com a mesma temperatura da anterior."] },
  { id: "qa-orientacao", nome: "Orientação de higiene do ambiente aquático", animais: ["Quelônio"], habitats: ["aquatico"],
    preco: 40, duracao: 30, funcoes: ["quelonios"],
    descricao: "Orientação sobre troca de água, filtragem, área seca e aquecimento." },

  /* ---------- Quelônios: terrestres (jabutis) ---------- */
  { id: "qt-carapaca", nome: "Higienização superficial da carapaça", animais: ["Quelônio"], habitats: ["terrestre"],
    preco: 35, duracao: 20, funcoes: ["quelonios"],
    descricao: "Retirada de sujeira superficial com água morna e escova macia ou pano, quando apropriado para a espécie.",
    regras: ["Nada de óleos, polidores, sabonetes ou outros produtos.", "A carapaça nunca é raspada nem lixada, e nenhuma placa é retirada."] },
  { id: "qt-higiene", nome: "Cuidados básicos de higiene", animais: ["Quelônio"], habitats: ["terrestre"],
    preco: 30, duracao: 20, funcoes: ["quelonios"],
    descricao: "Limpeza suave das patas e do plastrão (parte de baixo) com pano úmido." },
  { id: "qt-recinto", nome: "Orientação sobre higiene do recinto", animais: ["Quelônio"], habitats: ["terrestre"],
    preco: 40, duracao: 30, funcoes: ["quelonios"],
    descricao: "Orientação sobre substrato, abrigo, áreas de sol e sombra e limpeza do recinto." },

  /* ---------- Quelônios: todos ---------- */
  { id: "qu-avaliacao", nome: "Avaliação visual da carapaça", animais: ["Quelônio"], habitats: ["aquatico", "terrestre"],
    preco: 25, duracao: 15, funcoes: ["quelonios"],
    descricao: "Observação superficial da carapaça, sem procedimentos.",
    regras: ["Qualquer alteração é encaminhada ao médico-veterinário de animais silvestres e exóticos."] },

  /* ---------- Hamsters ---------- */
  { id: "hm-areia", nome: "Banho de areia", animais: ["Hamster"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Recipiente com areia própria para hamsters, com baixo teor de poeira, para o banho natural da espécie.",
    regras: ["Nunca usamos pó de banho de chinchila.", "Não fazemos banho com água."] },
  { id: "hm-localizada", nome: "Higienização localizada", animais: ["Hamster"], preco: 25, duracao: 15, funcoes: ["pequenos"],
    descricao: "Limpeza pontual de áreas sujas, sem água corrente e sem shampoo." },
  { id: "hm-escovacao", nome: "Escovação delicada", animais: ["Hamster"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Escovação suave, indicada principalmente para hamsters de pelo longo.",
    regras: ["Movimentos leves para evitar estresse e lesões."] },
  { id: "hm-orientacao", nome: "Orientação de higiene e cuidados com a pelagem", animais: ["Hamster"], preco: 30, duracao: 20, funcoes: ["pequenos"],
    descricao: "Orientação sobre banho de areia, limpeza da gaiola e sinais de alerta." },
];

/* Orientações por animal: o que a Pet Pub NÃO faz e quando procurar um veterinário. */
const PROCURE_EXOTICOS =
  "Consultas, medicamentos e qualquer procedimento clínico devem ser feitos por médico-veterinário especializado em animais silvestres e exóticos.";
const AVISOS_POR_ANIMAL = {
  Ave: [
    "Não oferecemos aparagem de bico nem corte de asas: não são serviços estéticos.",
    "Alterações no bico, nas penas, na pele ou no comportamento devem ser avaliadas por médico-veterinário.",
    PROCURE_EXOTICOS,
  ],
  Coelho: [
    "Coelhos não recebem banho por imersão nem shampoo: o cuidado principal é a escovação.",
    "Sujeira excessiva, problemas de pele ou emaranhados graves devem ser avaliados por médico-veterinário.",
    PROCURE_EXOTICOS,
  ],
  "Porquinho-da-índia": [
    "O banho não é rotina para porquinhos-da-índia: só é feito quando a pelagem está suja ou emaranhada e há indicação.",
    PROCURE_EXOTICOS,
  ],
  Quelônio: [
    "Tartarugas aquáticas, cágados e jabutis têm serviços diferentes, conforme o ambiente em que vivem.",
    "Não fazemos tratamento de carapaça, limpeza de lesões nem banho de rotina. Banhos de imersão ou hidratação seguem a necessidade da espécie e orientação veterinária.",
    "Alterações na carapaça, secreções, ferimentos ou sinais de infecção: procure um médico-veterinário de animais silvestres e exóticos.",
  ],
  Hamster: [
    "Hamsters não tomam banho com água na rotina: usamos banho de areia. Banho com água só com recomendação veterinária específica.",
    "Problemas de unhas, dentes, parasitas ou pele devem ser avaliados por médico-veterinário.",
    PROCURE_EXOTICOS,
  ],
};
