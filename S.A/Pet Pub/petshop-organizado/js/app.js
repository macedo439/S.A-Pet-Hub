/* =========================================================================
 * app.js — ponto de entrada: monta o layout público, mostra avisos pendentes
 * e chama a tela certa para cada página. Carregue por último.
 *
 * Ordem dos scripts em todas as páginas (scripts comuns, não módulos, para o
 * site continuar abrindo com dois cliques, direto do arquivo, sem servidor):
 *   util → calendario → animais → catalogo → dados → validacoes → agendamentos →
 *   cancelamentos → layout → autenticacao → cliente → equipe → app
 * ========================================================================= */

const ROTAS = {
  "index.html": initPublico,
  "login.html": initAuth,
  "cadastro.html": initAuth,
  "recuperar-senha.html": initRecuperarSenha,
  "painel.html": initPainel,
  "meus-pets.html": initMeusPets,
  "minha-conta.html": initMinhaConta,
  "cadastro-pet.html": initPet,
  "agendar.html": initBooking,
  "meus-agendamentos.html": initAppointments,
  "equipe/login.html": initAuth,
  "equipe/cadastro.html": initAuth,
  "equipe/agenda.html": initAgenda,
  "equipe/atendimento.html": initDetail,
  "equipe/historico.html": initHistory,
  "equipe/calendario.html": initCalendarioEquipe,
  "equipe/pets.html": initPetsEquipe,
  "equipe/servicos.html": initServicosEquipe,
  "equipe/conta.html": initContaEquipe,
};

function paginaAtual() {
  const partes = location.pathname.split("/").filter(Boolean),
    arquivo = partes.at(-1) || "",
    nome = arquivo.endsWith(".html") ? arquivo : "index.html";
  return partes.at(-2) === "equipe" && arquivo.endsWith(".html") ? `equipe/${nome}` : nome;
}

document.addEventListener("DOMContentLoaded", () => {
  db(); // cria/migra os dados e atualiza vencidos antes de qualquer tela
  montarLayoutPublico();
  ligarAcoesGlobais();
  ROTAS[paginaAtual()]?.();
  mostrarAvisoPendente();
});
