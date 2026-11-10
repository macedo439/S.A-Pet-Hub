# Pata & Pelo — agendamento para pet shop

## Como abrir
Extraia a pasta `petshop` do ZIP e dê dois cliques em `index.html`. Não precisa instalar nada nem iniciar servidor. Os dados ficam no `localStorage` deste navegador. O botão no rodapé restaura os dados de exemplo.

## Contas de teste
- Cliente: `lucas@email.com` / `lucas1234`
- Funcionária: `camila@petshop.exemplo` / `camila123`
- Código para cadastrar funcionário: `PATA2026`

Há também exemplos de Ana Paula/Luna, Carlos Mendes/Thor, Fernanda Lima/Mel, Roberto Alves/Bidu e Juliana Costa/Nina.

## Páginas
- `index.html`: apresentação, serviços, benefícios e contato.
- `cadastro.html`, `login.html`: cadastro e acesso do cliente.
- `cadastro-pet.html`: cadastro de pet, foto opcional e prévia.
- `agendar.html`: serviço, pet, data, horários e resumo.
- `meus-agendamentos.html`: próximos horários, cancelamento e histórico.
- `equipe/login.html`, `equipe/cadastro.html`: acesso separado da equipe.
- `equipe/agenda.html`: agenda diária, filtros e indicadores.
- `equipe/atendimento.html`: detalhes, início, conclusão e não realizado com motivo.
- `equipe/historico.html`: atendimentos finalizados, não realizados e cancelados.

## Observações e limitações
HTML, CSS e JavaScript puros, sem frameworks/build. Dados demonstrativos compartilhados entre páginas por `localStorage`. As imagens locais incluídas são ilustrações SVG, não fotografias: não consegui baixar fotografias licenciadas neste ambiente. Os arquivos em `img/` estão nomeados por uso e podem ser substituídos por fotos licenciadas. Recuperação de senha é orientada por telefone, sem envio de e-mail (não há backend). Senhas e sessão são locais e demonstrativas; não use dados reais em produção.
