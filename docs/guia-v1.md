# Módulo 2 — Eventos · Entrega v1 (15/12/2026)

Três pacotes, um para cada repositório da equipe:

| Zip                       | O que é                                                                                    | Porta       |
| ------------------------- | ------------------------------------------------------------------------------------------ | ----------- |
| `backend-eventos-v1.zip`  | API completa (bazar, apadrinhamento, Pix Asaas, e-mails, admin), contrato Swagger e testes | 3002        |
| `frontend-eventos-v1.zip` | frontend de **teste** com todas as telas do Figma (cliente + admin)                        | 3003        |
| `database-eventos-v1.zip` | modelagem, DDL, DML, consultas e diagrama ER                                               | 5432 / 5433 |

O que foi conferido antes de empacotar: 50 testes automáticos passando, lint e tipos sem erro, contrato OpenAPI
válido, build de produção do frontend, um teste de navegador que percorre o fluxo inteiro sem erro no console, e os
3 e-mails de uma compra chegando por SMTP de verdade.

---

## 1. Colocar o backend na `cardev` (branch nova)

O zip **não** tem a pasta `.git`. Use o clone da `cardev` que você já tem:

**Windows (PowerShell), dentro da pasta do clone:**

```powershell
git checkout cardev
git pull
git checkout -b feat/modulo-eventos-v1
git rm -r -q .                       # tira os arquivos antigos (a pasta .git e o seu .env ficam)
# agora extraia o backend-eventos-v1.zip DENTRO desta pasta (por cima)
git add -A
git status                           # confira: muitos arquivos novos/alterados, nenhum node_modules
git commit -m "feat: modulo de eventos v1 (bazar, apadrinhamento, pix, e-mail)"
git push -u origin feat/modulo-eventos-v1
```

Depois abra o Pull Request `feat/modulo-eventos-v1 → cardev` no GitHub. (Linux/Mac: os mesmos comandos.)

> Por que apagar antes? Vários arquivos da MR Construção (clientes, orçamentos, produtos, login próprio) saíram.
> Se só copiar por cima, eles continuam lá e o TypeScript reclama.

## 2. Rodar tudo junto

Pré-requisitos: Node 24, Docker Desktop (ou PostgreSQL 18 instalado).

```bash
# Terminal 1 — banco + API
cd backend-eventos
npm install
cp .env.example .env              # já vem pronto para testar (Pix simulado, e-mail em arquivo, login de teste)
docker compose up -d              # PostgreSQL 18 + Mailpit
npm run db:reset                  # APAGA o banco de desenvolvimento, cria as tabelas e a carga
npm run dev                       # http://localhost:3002  ·  Swagger: http://localhost:3002/docs

# Terminal 2 — frontend de teste
cd frontend-eventos
npm install
cp .env.example .env.local
npm run dev                       # http://localhost:3003
```

Quer ver os e-mails numa caixa de entrada? No `.env` do backend troque `EMAIL_MODO=smtp` (o Mailpit já está no
`docker compose`) e abra http://localhost:8025. Com `EMAIL_MODO=arquivo`, eles ficam em `backend-eventos/storage/emails`.

## 3. Roteiro de teste (10 minutos)

1. http://localhost:3003 → **Bazar de Natal 2026** → filtre por categoria, adicione 2 itens ao carrinho.
2. Carrinho → desmarque um item e veja o total mudar → **Comprar**.
3. Preencha os dados (CPF de teste: `529.982.247-25`) → **Gerar Pix** → veja o QR Code e a contagem de 30 min.
4. **Simular pagamento** → "Pagamento confirmado!" com o local de retirada. Confira os 3 e-mails.
5. Volte → **Apadrinhamento Volta às Aulas 2027** → abas Disponíveis/Já apadrinhados, busca por `#desenho`.
6. Abra um pedido → **Apadrinhar** → pague (simulado). O pedido some da aba Disponíveis.
7. http://localhost:3003/admin → entre como **Administrador** → **+ Novo evento** → bazar → preencha → cadastre um
   produto com foto → etapa 4 → **Publicar**.
8. Entre de novo como **Professor**: tem que dar "sem permissão" (só admin e coordenação gerenciam eventos).
9. Admin → **Pedidos** → abra o pedido do bazar → **Marcar como retirado**.
10. Abra o pedido escolar apadrinhado → **Marcar como entregue** → o padrinho recebe o e-mail de agradecimento.

No Swagger (`/docs`): **Authorize** com o token de `npm run token:dev` e teste as rotas de admin.

## 4. Pix de verdade (sandbox do Asaas)

1. Crie a conta em https://sandbox.asaas.com → Integrações → Chave de API.
2. No `.env` do backend: `PAGAMENTO_MODO=asaas` e `ASAAS_API_KEY=` com a chave (**só no `.env`, nunca no Git ou no
   chat**).
3. Reinicie a API. O QR Code agora vem do Asaas; o botão "Simular pagamento" usa a rota oficial de teste do sandbox.

## 5. Quando ligar no sistema principal (core)

- `AUTH_MODO=core`, `CORE_API_URL` com o endereço do `backend-csds` e o **mesmo `JWT_SECRET`** dele.
- O frontend oficial manda o token do login do core no cabeçalho `Authorization: Bearer ...`.
- Perfis com acesso ao admin de eventos: `ADMIN` e `COORDENADOR`.

## 6. Combinar com a equipe

- **Quem faz o frontend oficial:** o contrato está em `/docs` (e em `backend-eventos/docs/openapi.yaml`). As telas de
  teste e os prints em `frontend-eventos/docs/telas/` mostram cada chamada em uso. Dinheiro vem em centavos.
- **Status do evento:** o `AGENDADO` que a `cardev` gravava virou `PUBLICADO` + a "situação" calculada pela data
  (`AGENDADO`/`ABERTO`). Detalhes em `backend-eventos/CHANGELOG.md`.
- **Banco:** a migration antiga foi trocada por uma nova. Quem já tinha o banco da `cardev` roda `npm run db:reset`.

## 7. O que não deu para testar aqui (confira na sua máquina)

- **Docker:** não tinha Docker no meu ambiente. Simulei os passos do `Dockerfile` da API (instalar sem `.env`,
  compilar, aplicar migrations e subir) e funcionou, mas o `docker compose` em si não rodou. O banco foi testado com
  PostgreSQL 16 instalado direto — os scripts não usam nada específico da versão 18.
- **Asaas real:** a integração foi testada contra um servidor falso que imita a API do Asaas (seguindo a documentação
  oficial), não com uma chave real do sandbox.
- **Node:** testei com Node 22; o projeto pede Node 24 (igual ao modelo dos professores).

## 8. Achou erro? (v2)

Mande: o que fez, o que esperava e o que aconteceu, a mensagem de erro (terminal da API ou do navegador) e, se puder,
um print. As correções voltam como `*-v2.zip`, com o que mudou no `CHANGELOG.md`.
