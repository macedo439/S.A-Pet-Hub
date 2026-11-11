# 🐾 Pet Pub — Sistema de Gerenciamento para Pet Shop

**Organização, praticidade e cuidado para quem ama seus pets!**

## 📌 Sobre o projeto

O **Pet Pub** é um sistema desenvolvido para facilitar o gerenciamento de uma empresa do segmento de cuidados e atendimento de animais de estimação.

A proposta surgiu da necessidade de organizar os atendimentos de um pet shop, oferecendo mais praticidade tanto para os clientes quanto para os funcionários.

Por meio da plataforma, os clientes podem cadastrar seus animais, consultar serviços, visualizar horários disponíveis e realizar agendamentos sem precisar entrar em contato diretamente com a loja.

Além disso, os funcionários possuem uma área exclusiva para acompanhar a agenda, consultar informações dos animais e atualizar o andamento dos atendimentos.

O principal objetivo é centralizar as informações em um único ambiente, tornando a rotina da empresa mais organizada e melhorando a experiência dos clientes.

## 🎯 Objetivos do sistema

- Facilitar o agendamento de serviços para os clientes.
- Organizar os horários e atendimentos da empresa.
- Manter os dados dos clientes e seus animais organizados.
- Permitir o acompanhamento dos agendamentos.
- Registrar o histórico de serviços realizados em cada pet.
- Ajudar os clientes a lembrarem dos próximos cuidados dos seus animais.
- Facilitar o trabalho dos funcionários durante a rotina de atendimento.

## 🐶 Principais funcionalidades

### Área do cliente

- **Cadastro e login:** criação de conta e acesso individual ao sistema.
- **Cadastro de pets:** registro de informações como nome, tipo, raça e peso.
- **Consulta de serviços:** visualização dos serviços oferecidos, preços e duração estimada.
- **Agendamento online:** escolha do serviço, do animal, da data e do horário disponível.
- **Meus agendamentos:** consulta dos horários marcados e acompanhamento dos respectivos status.
- **Cancelamento:** possibilidade de cancelar agendamentos respeitando as regras da empresa.
- **Histórico do pet:** consulta dos atendimentos concluídos anteriormente.
- **Próximos cuidados:** lembretes para ajudar o cliente a manter os cuidados do animal em dia.
- **Edição de informações:** atualização dos dados pessoais e dos animais cadastrados.

### Área do funcionário

- **Login exclusivo:** acesso separado da área dos clientes.
- **Agenda diária:** visualização dos atendimentos organizados por horário.
- **Detalhes do atendimento:** consulta das informações do cliente, do pet e do serviço solicitado.
- **Atualização de status:** alteração dos atendimentos para Pendente, Em andamento, Concluído ou Não realizado.
- **Registro de ocorrências:** possibilidade de informar o motivo quando um atendimento não for realizado.
- **Filtros:** pesquisa dos agendamentos por data e situação.

## 👥 Público-alvo e personas

O sistema foi planejado considerando dois tipos principais de usuários:

**1. Cliente — Lucas Martins**

Lucas tem 26 anos, trabalha em escritório e possui um cachorro chamado Max. Como passa boa parte do dia trabalhando, encontra dificuldades para entrar em contato com o pet shop e organizar os horários de atendimento.

Sua principal necessidade é conseguir agendar serviços rapidamente pelo celular e receber lembretes sobre os próximos cuidados do seu animal.

**2. Funcionária — Camila Souza**

Camila tem 29 anos e trabalha como banhista e tosadora. Sua rotina envolve atender vários animais durante o dia, o que exige organização e controle dos horários.

Sua principal necessidade é ter acesso rápido à agenda, consultar as informações dos pets e atualizar os atendimentos sem perder tempo.

## 🔄 Como funciona o sistema?

O funcionamento do Pet Pub é dividido em duas áreas:

**Para o cliente:**

1. Acessa o site e cria sua conta.
2. Cadastra as informações do seu pet.
3. Escolhe o serviço desejado.
4. Consulta os horários disponíveis.
5. Realiza o agendamento.
6. Acompanha o atendimento e consulta o histórico do animal.
7. Recebe indicações sobre os próximos cuidados.

**Para o funcionário:**

1. Acessa a área exclusiva da equipe.
2. Visualiza os agendamentos do dia.
3. Consulta os detalhes de cada atendimento.
4. Realiza o serviço solicitado.
5. Atualiza o status do agendamento.
6. Consulta o histórico e acompanha os atendimentos registrados.

## 📋 Regras de negócio

O sistema possui regras para manter a organização dos atendimentos e evitar problemas durante os agendamentos.

Entre as principais regras estão:

- Não permitir conflitos de horários quando não houver funcionários disponíveis.
- Permitir cancelamentos online somente quando faltarem mais de 4 horas para o atendimento.
- Liberar agendamentos apenas dentro do horário de funcionamento da empresa.
- Exigir pelo menos um pet cadastrado antes de realizar um agendamento.
- Calcular o próximo lembrete de banho considerando 15 dias após o último banho concluído.
- Impedir a finalização antecipada de um atendimento.
- Registrar o motivo quando um atendimento for marcado como não realizado.
- Não incluir atendimentos não realizados no histórico de cuidados do pet.

## 🛠️ Tecnologias utilizadas

O projeto foi desenvolvido utilizando tecnologias fundamentais para o desenvolvimento web:

- **HTML5:** estruturação das páginas e dos conteúdos.
- **CSS3:** estilização, identidade visual e organização dos elementos.
- **JavaScript:** implementação das funcionalidades, validações, agendamentos e regras de negócio.
- **LocalStorage:** armazenamento local dos dados utilizados pelo sistema.

O projeto utiliza HTML, CSS e JavaScript puros, sem a necessidade de frameworks ou ferramentas de compilação.

## ▶️ Como executar o projeto

Para visualizar o sistema:

1. Faça o download ou clone este repositório.
2. Extraia os arquivos, caso tenha baixado em formato ZIP.
3. Abra a pasta do projeto.
4. Execute o arquivo `index.html` no navegador.
5. Navegue pelas páginas e teste as funcionalidades disponíveis.

**Não é necessário instalar dependências ou iniciar um servidor para executar a versão demonstrativa.**

## 🔐 Contas para demonstração

O projeto possui contas de exemplo para facilitar a apresentação e os testes.

**Cliente:**
- E-mail: `lucas@email.com`
- Senha: `lucas1234`

**Funcionária:**
- E-mail: `camila@petshop.exemplo`
- Senha: `camila123`

**Código para cadastro de funcionário:** `PETPUB2026`

Os dados são demonstrativos e ficam armazenados no navegador por meio do LocalStorage.

## ⚠️ Observações técnicas

Esta versão do Pet Pub é um protótipo funcional desenvolvido para demonstrar as principais funcionalidades e regras de negócio da plataforma.

Atualmente, o armazenamento é realizado no próprio navegador, sem integração com um banco de dados ou servidor backend.

Por esse motivo, os dados e as senhas utilizados são apenas demonstrativos. Para uma utilização comercial real, será necessária a implementação de um backend, autenticação segura e banco de dados adequado.

## 🚀 Considerações finais

O Pet Pub busca demonstrar como a tecnologia pode ajudar a resolver problemas comuns na organização de uma empresa de cuidados para animais.

Com a centralização dos agendamentos, das informações dos pets e dos registros de atendimento, o sistema pretende tornar o trabalho dos funcionários mais organizado e oferecer aos clientes uma experiência mais simples e prática.

Mais do que facilitar marcações de horários, a proposta é contribuir para uma rotina de cuidados mais organizada, aproximando a empresa dos clientes e proporcionando uma melhor experiência para todos.

---

**Pet Pub — Cuidado de verdade, pertinho de casa.** 🐾
