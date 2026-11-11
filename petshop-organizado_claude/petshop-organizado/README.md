# Pet Pub — agendamento para pet shop

Rua das Patinhas, nº 245 · Bairro América · Joinville/SC

## Como abrir
Extraia a pasta do ZIP e dê dois cliques em `index.html`. Não precisa instalar nada nem iniciar servidor. Os dados ficam no `localStorage` deste navegador. O botão no rodapé restaura os dados de exemplo.

## Contas de teste
- Cliente: `lucas@email.com` / `lucas1234`
- Funcionária: `camila@petshop.exemplo` / `camila123`
- Código para cadastrar funcionário: `PETPUB2026`

Há também exemplos de Ana Paula/Luna, Carlos Mendes/Thor, Fernanda Lima/Mel, Roberto Alves/Bidu e Juliana Costa/Nina.

## Páginas
Área pública
- `index.html`: apresentação, serviços, benefícios e contato.
- `cadastro.html`, `login.html`: cadastro e acesso do cliente.

Área do cliente (exige login; tem menu próprio)
- `painel.html`: saudação, próximo atendimento e resumo (pets, próximos agendamentos, concluídos).
- `meus-pets.html`: pets da conta com tipo, raça, peso e próximo atendimento.
- `minha-conta.html`: dados cadastrados e resumo da conta.
- `meus-agendamentos.html`: próximos horários (com detalhes e cancelamento) e histórico.
- `cadastro-pet.html`: cadastro de pet, raça por lista, foto opcional e prévia.
- `agendar.html`: serviço, pet, data, horários e resumo.

Área da equipe
- `equipe/login.html`, `equipe/cadastro.html`: acesso separado da equipe.
- `equipe/agenda.html`: agenda diária, filtros e indicadores.
- `equipe/atendimento.html`: detalhes, início, conclusão e não realizado com motivo.
- `equipe/historico.html`: atendimentos finalizados, não realizados e cancelados.

## Onde ajustar regras
- Raças: `js/racas.js` (uma lista por tipo de animal; a ordem alfabética é automática).
- Horários de funcionamento: constante `FUNCIONAMENTO` em `js/app.js` (segunda a sexta 8h–17h, sábado até 11h30, domingo fechado).
- Limites de peso: constante `LIMITES_PESO` em `js/app.js` (cachorro 0,1–120 kg; gato 0,1–25 kg).
- Validação de telefone: objeto `Telefone` em `js/app.js` (DDDs válidos, celular com 9, fixo iniciando com 2–5).

## Observações e limitações
HTML, CSS e JavaScript puros, sem frameworks/build. Dados demonstrativos compartilhados entre páginas por `localStorage`. As validações rodam na tela e de novo antes de gravar, mas, como não há servidor, tudo acontece no navegador: alguém com acesso às ferramentas de desenvolvedor pode alterar os dados locais. Para uso real, as mesmas regras (telefone, peso, raça, horários e dono de cada registro) precisam ser repetidas em um backend.

As imagens locais incluídas são ilustrações SVG, não fotografias. Os arquivos em `img/` estão nomeados por uso e podem ser substituídos por fotos licenciadas. Recuperação de senha é orientada por telefone, sem envio de e-mail (não há backend). Senhas e sessão são locais e demonstrativas; não use dados reais em produção.
