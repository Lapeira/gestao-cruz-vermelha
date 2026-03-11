# 🏥 Plataforma de Gestão Interna - Cruz Vermelha Portuguesa

## 📝 Sobre o Projeto
Projeto desenvolvido de raiz durante o meu estágio profissional na Cruz Vermelha Portuguesa (Delegação de Gandarela de Basto). Trata-se de uma plataforma web de gestão interna desenhada para otimizar os processos diários da instituição, centralizando a gestão de utentes/clientes, os agendamentos de serviços e o registo de horas da equipa.

## 🚀 Funcionalidades Principais
* **Sistema de Autenticação e Autorização:** Login seguro com encriptação de passwords (bcrypt) e tokens JWT. Separação rígida de permissões através de *middlewares* (Admin vs. Staff).
* **Gestão de Clientes:** Criação, leitura, atualização e remoção (CRUD) de fichas de clientes com validação de NIF.
* **Agendamentos Dinâmicos:** Integração de um calendário interativo (FullCalendar) para visualizar, marcar e editar agendamentos diários.
* **Registo de Horas:** Módulo para os colaboradores registarem as suas horas de entrada, saída, pausas e cálculo automático de horas extra.
* **Dashboard Interativo:** Resumo em tempo real do número de clientes ativos e funcionários no sistema.

## 🛠️ Tecnologias Utilizadas
* **Back-end:** Node.js, Express.js.
* **Base de Dados:** MySQL (Consultas com `mysql2/promise`).
* **Segurança:** JSON Web Tokens (JWT) e Bcrypt.js.
* **Front-end:** HTML5, CSS3, JavaScript (Vanilla) com Fetch API.
* **Bibliotecas Extra:** FullCalendar.js para a interface de agendamentos.

## ⚙️ Como executar o projeto localmente
1. Clona este repositório.
2. Corre o comando `npm install` para instalar as dependências.
3. Cria um ficheiro `.env` na raiz do projeto e configura as credenciais da tua base de dados MySQL (HOST, PORT, USER, PASSWORD, DATABASE) e a chave JWT.
4. Corre o script SQL fornecido (base de dados.mwb) no teu servidor MySQL para criar as tabelas.
5. Inicia o servidor com o comando `npm start` ou `node app.js`.
