# Pet Pub — agendamento para pet shop (projeto acadêmico)

Rua das Patinhas, nº 245 · Bairro América · Joinville/SC

## Como abrir
Extraia a pasta do ZIP e dê dois cliques em `index.html`. Não precisa instalar nada nem iniciar servidor. Os dados ficam no `localStorage` deste navegador. O botão no rodapé restaura os dados de exemplo.

## Contas de teste
- Cliente: `lucas@email.com` / `lucas1234`
- Funcionários (senha = nome + `1234`): `pedro@petpub.exemplo` / `pedro1234`, `gabriel@petpub.exemplo`, `igor@petpub.exemplo`, `bryan@petpub.exemplo`, `vitor@petpub.exemplo`
- Código para cadastrar funcionário: `PETPUB2026`

Há também clientes de exemplo: Ana Paula/Luna, Carlos Mendes/Thor, Fernanda Lima/Mel, Roberto Alves/Bidu e Juliana Costa/Nina.

## Equipe e serviços
| Funcionário | Função | Serviços que pode atender |
| --- | --- | --- |
| Pedro | Banhista | Banho completo, Corte de unhas |
| Gabriel | Tosador(a) | Tosa, Banho completo, Corte de unhas |
| Vitor | Tosador(a) | Tosa, Banho completo, Corte de unhas |
| Igor | Atendente de medicamentos | Medicamentos |
| Bryan | Médico(a)-veterinário(a) | Consultas, Medicamentos |

Cada profissional faz um atendimento por vez; cada cliente tem no máximo um atendimento por vez; profissionais diferentes atendem clientes diferentes no mesmo horário. A disponibilidade usa a duração real de cada serviço (banho 60 min, tosa 75, unhas 20, medicamentos 20, consulta 45).

## Horários
Segunda a sexta, 8h às 18h; sábado, 8h às 11h30; domingo e feriados, fechado. Todo atendimento precisa **terminar** até o fechamento (ex.: no sábado, um banho de 60 min começa no máximo às 10h30). Os horários de início são oferecidos de 30 em 30 minutos.

## Páginas
Área pública: `index.html`, `login.html`, `cadastro.html`, `recuperar-senha.html` (recuperação **simulada**: o código aparece na tela, nenhum e-mail é enviado).

Área do cliente (menu lateral no computador, barra inferior no celular): `painel.html`, `meus-pets.html` (editar, arquivar, remover, reativar), `minha-conta.html` (editar nome/telefone, trocar senha), `meus-agendamentos.html` (detalhes, remarcar, cancelar), `cadastro-pet.html` (cadastro e edição), `agendar.html` (agendamento e remarcação).

Área da equipe: `equipe/login.html`, `equipe/cadastro.html` (com "Função na empresa"), `equipe/agenda.html`, `equipe/atendimento.html`, `equipe/historico.html`, `equipe/calendario.html` (fechamentos, folgas e lista de feriados).

## Organização do código (`js/`)
Os arquivos são carregados como scripts comuns, nesta ordem, em todas as páginas. Não são módulos ES porque o navegador bloqueia módulos em páginas abertas direto do arquivo (`file://`), e o site precisa continuar abrindo com dois cliques.

| Arquivo | Responsabilidade |
| --- | --- |
| `util.js` | datas, horas, dinheiro, peso e escape de HTML |
| `calendario.js` | **expediente e feriados** (nacionais, estadual de SC e municipal de Joinville) |
| `dados.js` | estrutura dos dados, funções e funcionários padrão, exemplos, versão e migrações, vencidos, armazenamento e sessão |
| `racas.js` | listas de raças por tipo de animal |
| `validacoes.js` | telefone, nome, senha, peso, idade, raça e ligação com os campos |
| `agendamentos.js` | regras de disponibilidade, duração, conflitos, folgas e validação final |
| `layout.js` | dados da empresa, cabeçalho/rodapé, menus, avisos, janelas de confirmação |
| `autenticacao.js` | login, cadastros e recuperação de senha |
| `cliente.js` | telas da área do cliente e fluxo de agendar/remarcar |
| `equipe.js` | telas da área da equipe |
| `app.js` | inicialização e escolha da tela de cada página |

Onde ajustar: endereço e contatos em `EMPRESA` (`layout.js`); horários e feriados em `calendario.js`; funções e serviços em `FUNCOES`/`SERVICOS_PADRAO` (`dados.js`); limites de peso em `LIMITES_PESO` (`validacoes.js`); antecedência para cancelar/remarcar em `ANTECEDENCIA_ALTERACAO_H` (`agendamentos.js`).

## Dados e versões
O armazenamento tem número de versão (`versao: 2`). Ao abrir o site, dados de versões anteriores são migrados automaticamente, sem apagar cadastros: o peso em texto ("8,5 kg") vira número (`pesoKg: 8.5`), os cinco funcionários são acrescentados uma única vez, e agendamentos antigos recebem duração e profissional. Pendentes cujo horário já terminou passam a "Não realizado" (marcados como "Vencido" na agenda da equipe).

As fotos dos pets são reduzidas antes de serem guardadas. Se o armazenamento do navegador encher, o site avisa e não dá a alteração como salva.

## Testes
Veja `testes/README.md` (Playwright, sem servidor nem serviços externos).

## Limitações
Projeto de demonstração, sem backend: senhas, sessão e regras ficam no navegador e podem ser alteradas por quem usar as ferramentas de desenvolvedor. Não use dados reais. As imagens em `img/` são ilustrações SVG e podem ser trocadas por fotos licenciadas.
