# Testes automatizados — Pet Pub

Testes de ponta a ponta com [Playwright](https://playwright.dev). Eles abrem as páginas
direto do arquivo (como quem dá dois cliques no `index.html`), não usam servidor, conta
ou serviço externo e bloqueiam qualquer acesso à internet durante a execução.

O relógio do navegador é fixado em **quarta-feira, 11/11/2026, 10h (horário de Brasília)**
para que os resultados não dependam do dia em que os testes rodam. Cada teste começa com o
armazenamento local vazio, então os dados de exemplo são recriados a cada vez.

Todo teste também falha automaticamente se a página tiver erro de JavaScript ou se aparecer
um `alert()`/`confirm()` nativo do navegador.

## Como instalar

Pré-requisito: [Node.js](https://nodejs.org) 18 ou mais recente.

```bash
cd testes
npm install
npm run instalar-navegador   # baixa o Chromium usado pelo Playwright (só na primeira vez)
```

## Como executar

```bash
npm test              # roda todos os testes
npm run test:visivel  # roda mostrando o navegador
npm run relatorio     # abre o relatório HTML da última execução
```

Para rodar um arquivo só: `npx playwright test agendamentos.spec.js`.

## O que cada arquivo cobre

| Arquivo | Cenários |
| --- | --- |
| `conta.spec.js` | cadastro de cliente (telefone), login, edição da conta, troca de senha, recuperação demonstrativa |
| `pets.spec.js` | cadastro de cachorro e de gato, raça manual, validação de peso, edição, remoção e arquivamento |
| `funcionarios.spec.js` | cinco funcionários padrão, sem duplicação, cadastro com função, filtro por serviço, ocupado, folga, cadastro de folgas e fechamentos pela equipe |
| `agendamentos.spec.js` | agendamento normal, conflito do mesmo funcionário, dois funcionários ao mesmo tempo, conflito do cliente, duração real, sábado até 11h30, feriados/domingos/fechamentos, folga individual, vencidos, remarcação |
| `interface.spec.js` | navegação desktop e celular, notificações próprias, calendário acessível e por teclado, atualização parcial, rótulos, armazenamento cheio, migração de dados antigos |
| `animais.spec.js` | cadastro dos sete tipos de animal, listas por tipo, campo manual, grupos de quelônios, ressalvas legais, limites de peso/idade |
| `servicos.spec.js` | catálogo por animal, sem banho com água para coelho/hamster, banho excepcional, aves, aquáticos × terrestres, profissionais habilitados, disponibilidade, telas da equipe |
| `perfil.spec.js` | senha mascarada, mostrar/ocultar, conta certa, alteração e conta sem senha |
| `disponibilidade.spec.js` | disponibilidade por profissional, mesmo pet × outro pet, confirmação |
| `cancelamentos.spec.js` | exclusão de conta (cliente e funcionário), cancelamento com motivo pelas duas áreas, detalhes, avisos, liberação do horário, persistência, concorrência, migração |
| `apoio.js` | funções compartilhadas (abrir página, entrar, agendar pela tela) |
