# Pet Pub — agendamento para pet shop (projeto acadêmico)

Rua das Patinhas, nº 245 · Bairro América · Joinville/SC

## Como abrir
Extraia a pasta do ZIP e dê dois cliques em `index.html`. Não precisa instalar nada nem iniciar servidor. Os dados ficam no `localStorage` deste navegador. O botão no rodapé restaura os dados de exemplo.

## Contas de teste
- Cliente: `lucas@email.com` / `lucas1234`
- Funcionários (senha = nome + `1234`): `pedro@petpub.exemplo` / `pedro1234`, `gabriel@petpub.exemplo`, `igor@petpub.exemplo`, `bryan@petpub.exemplo`, `vitor@petpub.exemplo`
- Código para cadastrar funcionário: `PETPUB2026`

Há também clientes de exemplo (senha = nome + `123`, exceto Ana: `ana123456`): Ana Paula (Luna, gata; Kiwi, calopsita), Carlos Mendes (Thor, cachorro; Pipoca, coelho), Fernanda Lima (Mel, cachorra; Bolota, porquinho-da-índia), Roberto Alves (Bidu, cachorro; Lenta, jabuti) e Juliana Costa (Nina, gata; Amendoim, hamster).

## Animais atendidos
Cachorro, gato, ave (pássaro), coelho, porquinho-da-índia, quelônio (tartaruga aquática, cágado ou jabuti) e hamster. Cada tipo tem sua lista de raças, espécies ou variedades em `js/animais.js`, além de limites próprios de peso e idade. Aves e quelônios trazem ressalvas legais: espécies nativas ou com restrição em SC (tigres-d'água, Portaria IMA 19/2020) exigem declaração de origem legal no cadastro.

## Serviços e equipe
O catálogo (`js/catalogo.js`) define, para cada serviço, os animais atendidos, a duração, o preço e as funções habilitadas. Ao agendar, o cliente escolhe primeiro o pet e vê só os serviços adequados a ele. A Pet Pub oferece apenas cuidados de higiene não clínicos; para procedimentos veterinários, a tela orienta procurar um médico-veterinário especializado.

| Funcionário | Função | Especializações |
| --- | --- | --- |
| Pedro | Banhista | Higiene de pequenos mamíferos |
| Gabriel | Tosador(a) | Higiene de pequenos mamíferos |
| Vitor | Tosador(a) | Higiene de aves; Higiene de quelônios |
| Igor | Atendente de medicamentos | Higiene de aves; Higiene de quelônios |
| Bryan | Médico(a)-veterinário(a) | — |

A disponibilidade é calculada por profissional: cada um faz um atendimento por vez e fica ocupado só durante a duração real do serviço. Um horário só fica indisponível quando nenhum profissional habilitado está livre. Cada pet tem no máximo um atendimento por vez; o mesmo cliente pode marcar pets diferentes no mesmo horário, com profissionais diferentes.

## Cancelamentos, avisos e exclusão de conta
Toda alteração passa por `js/cancelamentos.js`, a mesma lógica para cliente, equipe e sistema. Cada agendamento cancelado guarda em `cancelamento` a origem (cliente, equipe, exclusão de conta do cliente ou do funcionário), quem cancelou, o motivo e a data e hora.

- **Cliente** ("Cancelar agendamento" em Agendamentos) e **equipe** ("Cancelar atendimento" na agenda ou no atendimento): motivo obrigatório num modal próprio; o outro lado recebe um aviso e pode abrir "Ver detalhes do cancelamento".
- **Avisos** ficam gravados (`notificacoes`) e aparecem no painel e em Agendamentos (cliente) e na Agenda (equipe), com contador no menu; podem ser marcados como lidos e continuam em "Avisos anteriores".
- **Excluir minha conta** (Zona de perigo em Minha conta, para cliente e funcionário): exclusão lógica. A conta é desativada e não entra mais; os pendentes futuros são cancelados automaticamente e o outro lado é avisado; o histórico é preservado. Pets de cliente excluído são arquivados. Atendimentos de funcionário excluído não são transferidos; a equipe pode marcar de novo com outro profissional a partir do atendimento cancelado.
- Um agendamento só pode ser cancelado uma vez: a primeira operação válida vence. Cancelados não ocupam mais a agenda.

## Horários
Segunda a sexta, 8h às 18h; sábado, 8h às 11h30; domingo e feriados, fechado. Todo atendimento precisa **terminar** até o fechamento (ex.: no sábado, um banho de 60 min começa no máximo às 10h30). Os horários de início são oferecidos de 30 em 30 minutos.

## Páginas
Área pública: `index.html`, `login.html`, `cadastro.html`, `recuperar-senha.html` (recuperação **simulada**: o código aparece na tela, nenhum e-mail é enviado).

Área do cliente (menu lateral no computador, barra inferior no celular): `painel.html`, `meus-pets.html` (editar, arquivar, remover, reativar), `minha-conta.html` (editar nome/telefone; seção Senha com mostrar/ocultar e troca de senha), `meus-agendamentos.html` (detalhes, remarcar, cancelar), `cadastro-pet.html` (cadastro e edição), `agendar.html` (agendamento e remarcação).

Área da equipe: `equipe/conta.html` (Minha conta e exclusão), `equipe/login.html`, `equipe/cadastro.html` (função e especializações), `equipe/agenda.html` e `equipe/historico.html` (com filtro por animal), `equipe/atendimento.html`, `equipe/pets.html` (todos os pets, por tipo), `equipe/servicos.html` (catálogo por animal, edição de preço/duração/ativação e especializações da equipe), `equipe/calendario.html` (fechamentos, folgas e feriados).

## Organização do código (`js/`)
Os arquivos são carregados como scripts comuns, na ordem da tabela, em todas as páginas. Não são módulos ES porque o navegador bloqueia módulos em páginas abertas direto do arquivo (`file://`), e o site precisa continuar abrindo com dois cliques.

| Arquivo | Responsabilidade |
| --- | --- |
| `util.js` | datas, horas, dinheiro, peso e escape de HTML |
| `calendario.js` | **expediente e feriados** (nacionais, estadual de SC e municipal de Joinville) |
| `animais.js` | **tipos de animal, raças/espécies/variedades, limites e ressalvas legais** |
| `catalogo.js` | **funções da equipe e catálogo de serviços por animal, com regras de cuidado** |
| `dados.js` | estrutura dos dados, funcionários padrão, exemplos, versão e migrações, vencidos, armazenamento e sessão |
| `validacoes.js` | telefone, nome, senha, peso, idade, raça/espécie e ligação com os campos |
| `agendamentos.js` | regras de disponibilidade, duração, conflitos, folgas e validação final |
| `cancelamentos.js` | **cancelamento (cliente, equipe, sistema), exclusão de contas e avisos persistentes** |
| `layout.js` | dados da empresa, cabeçalho/rodapé, menus, avisos, janelas de confirmação |
| `autenticacao.js` | login, cadastros e recuperação de senha |
| `cliente.js` | telas da área do cliente e fluxo de agendar/remarcar |
| `equipe.js` | telas da área da equipe |
| `app.js` | inicialização e escolha da tela de cada página |

Onde ajustar: endereço e contatos em `EMPRESA` (`layout.js`); horários e feriados em `calendario.js`; animais, espécies e limites de peso/idade em `TIPOS_ANIMAIS` (`animais.js`); funções e serviços em `FUNCOES`/`SERVICOS_PADRAO` (`catalogo.js`); antecedência para cancelar/remarcar em `ANTECEDENCIA_ALTERACAO_H` (`agendamentos.js`).

## Dados e versões
O armazenamento tem número de versão (`versao: 4`). A versão 4 acrescentou avisos e o registro de cancelamento; cancelamentos antigos recebem um registro "anterior aos motivos", sem perder nada. A versão 3 acrescentou o catálogo por animal e as especializações, sem alterar preço e duração dos serviços que já existiam. Ao abrir o site, dados de versões anteriores são migrados automaticamente, sem apagar cadastros: o peso em texto ("8,5 kg") vira número (`pesoKg: 8.5`), os cinco funcionários são acrescentados uma única vez, e agendamentos antigos recebem duração e profissional. Pendentes cujo horário já terminou passam a "Não realizado" (marcados como "Vencido" na agenda da equipe).

As fotos dos pets são reduzidas antes de serem guardadas. Se o armazenamento do navegador encher, o site avisa e não dá a alteração como salva.

## Testes
Veja `testes/README.md` (Playwright, sem servidor nem serviços externos).

## Limitações
Projeto de demonstração, sem backend: senhas, sessão e regras ficam no navegador e podem ser alteradas por quem usar as ferramentas de desenvolvedor. Não use dados reais. A logo oficial fica em `img/logo/pet-pub-logo.png` e aparece com o nome "Pet Pub" ao lado, montados juntos por `marcaHTML()` em `js/layout.js` (um único lugar para todas as páginas). O nome usa a fonte Fredoka, parecida com as letras da logo, incluída em `fonts/` (licença SIL Open Font License, em `fonts/Fredoka-OFL.txt`) para funcionar sem internet. As demais imagens em `img/` são ilustrações SVG e podem ser trocadas por fotos licenciadas.
