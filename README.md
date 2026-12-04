### 2. `README.md` — Repositório `backend-eventos`

```markdown
# ⚙️ Backend - Módulo de Eventos (Casa São Domingos Sávio)

API RESTful responsável pelas regras de negócio, validações e comunicação com o banco de dados do módulo de eventos do sistema **Casa São Domingos Sávio**.

## 🛠️ Tecnologias Utilizadas
* **Ambiente de Execução:** Node.js
* **Linguagem:** TypeScript
* **Framework Web:** Express (v5)
* **ORM:** Prisma
* **Banco de Dados:** PostgreSQL
* **Bibliotecas Auxiliares:** `cors`, `dotenv`, `tsx`

## 📁 Estrutura do Repositório
```text
backend-eventos/
├── src/
│   ├── controllers/    # Manipulação das requisições e respostas HTTP
│   ├── routes/         # Definição das rotas e endpoints da API
│   ├── services/       # Regras de negócio e comunicação com o banco
│   ├── middlewares/    # Interceptadores (validação, tratamento de erros)
│   └── index.ts        # Ponto de entrada da aplicação Express
├── .env.example        # Exemplo das variáveis de ambiente necessárias
├── package.json
├── tsconfig.json
└── README.md

🚀 Como Executar Localmente
Clone o repositório e instale as dependências:
git clone [https://github.com/Carlos-Ne/backend-eventos.git](https://github.com/Carlos-Ne/backend-eventos.git)
cd backend-eventos
npm install

Configure as variáveis de ambiente:

Crie um arquivo .env na raiz do projeto baseado no .env.example:
PORT=3000
DATABASE_URL="postgresql://usuario:senha@localhost:5432/eventos_db"

Inicie o servidor em modo de desenvolvimento:
npm run dev

A API estará disponível em http://localhost:3000 (rota de verificação: GET /health).

📜 Scripts Disponíveis
npm run dev — Inicia o servidor com hot-reload (tsx watch).

npm run build — Compila o código TypeScript para JavaScript em dist/.

npm start — Executa a aplicação compilada em produção.

Equipe
Carlos Neto
Jacó
Samuel