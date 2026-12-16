# backend-eventos — API do Módulo 2 (Eventos)

> **Versão 1.0.0** · Casa São Domingos Sávio · Projeto PSI · equipe Jacó, Samuel e Carlos
>
> **Bazar beneficente** (vitrine, carrinho, Pix dinâmico e e-mail com local e forma de retirada) e
> **Campanhas de Apadrinhamento Escolar** (o padrinho paga o valor por Pix e a Casa compra e entrega o material).

Feito a partir da branch `cardev` (estrutura do sistema da MR Construção, do prof. Winnicius) e alinhado ao modelo dos
professores `CasaSaoDomingos/backend-csds` (erros, paginação, fuso, JWT, OpenAPI, testes).

| Item      | Versão / escolha                                                                |
| --------- | ------------------------------------------------------------------------------- |
| Node.js   | 24 (`.nvmrc`)                                                                   |
| Linguagem | TypeScript 5.9 (CommonJS, igual ao modelo)                                      |
| Web       | Express 5.3 + helmet + express-rate-limit + cors                                |
| Banco     | PostgreSQL 18                                                                   |
| ORM       | Prisma 7.10 (`prisma.config.ts` + adapter `@prisma/adapter-pg`)                 |
| Contrato  | OpenAPI 3.1 em `docs/openapi.yaml`, Swagger UI em `/docs`, validado com Redocly |
| Pix       | Asaas (Pix dinâmico) ou modo simulado para testes                               |
| E-mail    | Nodemailer (SMTP) ou "arquivo" (salva o HTML em `storage/emails`)               |
| Testes    | Vitest + Supertest (unidade e integração com banco real)                        |

---

## 1. Rodando pela primeira vez

```bash
nvm use                         # Node 24
npm install                     # também roda "prisma generate"
cp .env.example .env            # leia os comentários: tudo já vem pronto para testar

docker compose up -d            # PostgreSQL 18 (porta 5432) + Mailpit (8025)
npm run db:migrate              # cria as tabelas (migration inicial)
npm run db:seed                 # carga de desenvolvimento (prisma/sql/dml.sql)
npm run dev                     # http://localhost:3002
```

- Documentação interativa: **http://localhost:3002/docs** (o JSON fica em `/docs/openapi.json`).
- Saúde: `GET /health` responde `{"status":"Online","banco":"conectado","pagamento":"simulado","email":"arquivo"}`.
- Frontend de teste: repositório `frontend-eventos` (porta 3003).

Sem Docker? Instale o PostgreSQL 18, crie os bancos `db_eventos` e `db_eventos_teste` e ajuste `DATABASE_URL`.

> **Atenção, quem já tinha a `cardev` rodando:** a migration antiga (`20261211235725_init`) foi substituída por
> `20261215120000_init_modulo_eventos`. Rode `npm run db:reset` uma vez para recriar o banco de desenvolvimento.

### Scripts

| Script                    | O que faz                                                      |
| ------------------------- | -------------------------------------------------------------- |
| `npm run dev`             | servidor com recarga automática (tsx watch)                    |
| `npm run build` / `start` | compila para `dist/` e sobe o compilado                        |
| `npm test`                | todos os testes (precisa do banco `db_eventos_teste`)          |
| `npm run test:unit`       | só os testes de unidade (sem banco)                            |
| `npm run typecheck`       | confere os tipos (código + testes)                             |
| `npm run lint` / `format` | ESLint e Prettier (mesma configuração do backend-csds)         |
| `npm run openapi:lint`    | valida o contrato `docs/openapi.yaml`                          |
| `npm run db:migrate`      | cria/aplica migrations em desenvolvimento                      |
| `npm run db:deploy`       | aplica migrations em produção (sem criar novas)                |
| `npm run db:reset`        | apaga o banco de desenvolvimento, recria e roda a carga        |
| `npm run db:seed`         | recarrega os dados de desenvolvimento                          |
| `npm run db:studio`       | Prisma Studio                                                  |
| `npm run token:dev`       | imprime um token de teste (`npm run token:dev -- COORDENADOR`) |

---

## 2. Arquitetura (SOLID)

Mesma divisão em camadas da `cardev`, com uma responsabilidade por pasta:

```
src/
├── config/          env.ts (valida o .env), database.ts (Prisma), api-docs.ts (Swagger)
├── models/          tipos do domínio + regras puras (situação do evento, máscara de CPF, código PED-000042...)
├── dtos/            formato dos dados que entram em cada caso de uso
├── validators/      lê e valida o corpo/consulta da requisição → DTO (mensagens em português)
├── repositories/    INTERFACES dos repositórios (o service depende disto, não do Prisma)
│   └── prisma/      implementações com Prisma (transações e updates condicionais)
├── gateways/        integrações externas atrás de interfaces
│   ├── pagamento/   AsaasGateway (Pix real) | SimuladoGateway (testes) + gerador de BR Code
│   ├── email/       SmtpEnviador | ArquivoEnviador
│   └── auth/        CoreVerificador (token do backend-csds) | LocalVerificador (desenvolvimento)
├── templates/       HTML dos e-mails (cores do guia de identidade)
├── services/        REGRAS DE NEGÓCIO (cada arquivo começa com a lista das regras que garante)
├── controllers/     HTTP ↔ service (só lê, chama e responde)
├── routes/          URLs → controllers (públicas, admin, webhooks, auth)
├── middlewares/     autenticação/perfil, upload, limite de requisições, tratamento de erros
├── utils/           AppError e subclasses, validação, datas, dinheiro, paginação
├── container.ts     monta tudo (composition root): troca Asaas/simulado, SMTP/arquivo, core/local pelo .env
├── app.ts           Express (segurança, CORS, /uploads, /docs, rotas, 404, erros)
└── server.ts        sobe a API e roda as tarefas de 1 em 1 minuto
```

Como os princípios aparecem no código:

- **S** — validator valida, service decide, repository grava, controller responde, gateway fala com o mundo.
- **O** — trocar o Asaas por outro banco é escrever outra classe que implementa `IGatewayPagamento`.
- **L** — `AsaasGateway` e `SimuladoGateway` são intercambiáveis; os testes usam repositórios falsos em memória.
- **I** — interfaces pequenas: o `EventoService` só conhece `CanceladorDePedidosDoEvento`, não o `PedidoService` inteiro.
- **D** — services recebem interfaces no construtor; só o `container.ts` sabe qual implementação usar.

---

## 3. Regras de negócio (resumo)

O detalhe de cada regra está em [`docs/regras-de-negocio.md`](docs/regras-de-negocio.md) e no topo de cada service.

**Eventos** — `RASCUNHO → PUBLICADO → ENCERRADO`; `RASCUNHO/PUBLICADO → CANCELADO`.
A API também devolve a **situação** calculada pela data: `RASCUNHO`, `AGENDADO` (publicado, ainda não começou),
`ABERTO`, `ENCERRADO`, `CANCELADO`. **Só evento `ABERTO` aceita carrinho e pedido.** Publicar exige o checklist da
etapa 4 (dados, data de término no futuro, 1 produto disponível ou 1 pedido escolar, e o local de retirada no bazar).
Eventos vencidos são encerrados sozinhos.

**Bazar** — item `DISPONIVEL`/`ESGOTADO` é automático pela quantidade; `INATIVO` esconde da vitrine. O estoque é
reservado na criação do pedido (update condicional dentro de transação: duas pessoas não compram a última peça) e
devolvido se o Pix expirar ou for cancelado. Item que já foi vendido não pode ser excluído (só inativado).

**Apadrinhamento** — `DISPONIVEL → RESERVADO (Pix gerado) → APADRINHADO (pago) → ENTREGUE (a Casa comprou e entregou)`.
O padrinho paga o valor; a Casa compra o material. **LGPD:** nada que identifique a criança é guardado ou exibido — só a
obra feita por ela (desenho, brinquedo), tags, o pedido e o bilhete. O vínculo com o aluno (`codigo_crianca_core`) é
interno e nunca sai nas rotas públicas.

**Pedido e Pix** — o comprador informa nome, e-mail, telefone e **CPF** (o Asaas exige). O valor é calculado pela API.
Por enquanto só existe **retirada na Casa** (`RETIRADA_LOCAL`); o campo já está no contrato para a entrega no futuro.
O Pix vale `PIX_EXPIRACAO_MINUTOS` (30). Pagamento: `PENDENTE → PAGO | CANCELADO | EXPIRADO`, `PAGO → ESTORNADO`.

**E-mails** (fila no banco, tabela `email_envios`, com até 3 tentativas):

| Quando                        | Para quem | Conteúdo                                                                               |
| ----------------------------- | --------- | -------------------------------------------------------------------------------------- |
| Pedido criado                 | comprador | código do pedido, Pix copia e cola, link da tela de pagamento                          |
| Pagamento confirmado (bazar)  | comprador | itens, **local de retirada, dias/horários, o que levar** (código + documento com foto) |
| Pagamento confirmado (apadr.) | padrinho  | o que a Casa vai comprar e o aviso de que avisaremos na entrega                        |
| Novo pedido pago              | equipe    | resumo para separar os itens / comprar o material                                      |
| Material entregue             | padrinho  | agradecimento                                                                          |
| Pagamento depois do prazo     | comprador | aviso de que a equipe vai entrar em contato (quando o item já foi para outra pessoa)   |

---

## 4. Pix dinâmico com o Asaas

Funciona sem conta (`PAGAMENTO_MODO=simulado`): a API gera um BR Code de teste e a tela mostra **"Simular pagamento"**.
Para o Pix de verdade no sandbox:

1. Crie a conta em https://sandbox.asaas.com e gere a chave em **Integrações → Chave de API** (começa com `$aact_hmlg_`).
2. No `.env`: `PAGAMENTO_MODO=asaas`, `ASAAS_API_KEY=...`, `ASAAS_BASE_URL=https://api-sandbox.asaas.com`.
3. Webhook (opcional em desenvolvimento): em **Integrações → Webhooks**, URL `<API_PUBLIC_URL>/webhooks/asaas`,
   eventos de cobrança, e um token qualquer que vai também em `ASAAS_WEBHOOK_TOKEN`. Em `localhost` o Asaas não
   alcança a API — sem problema: o botão **"Já paguei, verificar"** e a tarefa de 1 minuto consultam o Asaas.
4. No sandbox, a tela continua mostrando "Simular pagamento": a API usa a rota oficial de testes do Asaas
   (`POST /v3/sandbox/payment/{id}/confirm`). Em produção esse botão some.

Fluxo: `POST /pedidos` → reserva estoque → cliente no Asaas (por CPF) → cobrança `billingType: PIX` com
`externalReference` = id do pedido → QR Code (`/pixQrCode`) → webhook `PAYMENT_RECEIVED`/`PAYMENT_CONFIRMED` ou consulta
→ `PAGO` → e-mails. A chave da API **nunca** vai para o Git nem para o chat: só no `.env` de quem roda.

---

## 5. Login e permissões

O login é do sistema principal (core/`backend-csds`). Esta API só **confere** o token:

- `AUTH_MODO=core` (produção): valida o JWT com o **mesmo `JWT_SECRET`** do core (HS256, issuer `backend-csds`,
  audience `frontend-csds`) e pergunta o perfil em `GET {CORE_API_URL}/auth/me` (cache de 60 s).
- `AUTH_MODO=local` (desenvolvimento, bloqueado em produção): `POST /auth/dev-token {"perfil":"ADMIN"}` gera um token
  de 8 h. Também: `npm run token:dev -- COORDENADOR`.

Rotas `/admin/*`: só **ADMIN** e **COORDENADOR** (PROFESSOR recebe 403). Rotas do cliente são públicas; carrinho e
pedido são acessados por um token UUID que só o dono conhece.

---

## 6. Rotas principais

Contrato completo e testável em `/docs`. Respostas de erro sempre no formato do modelo: `{ "status": "error", "message": "..." }`.
Listas paginadas: `?page=1&limit=20` → `{ data, meta: { page, limit, total, totalPages } }`.

| Grupo    | Rotas                                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cliente  | `GET /eventos`, `GET /eventos/:id`, `GET /eventos/:id/itens`, `GET /eventos/:id/apadrinhamentos`, `GET /itens/:id`, `GET /apadrinhamentos/:id`                                                                           |
| Carrinho | `POST /carrinhos`, `GET /carrinhos/:token`, `POST/PATCH/DELETE /carrinhos/:token/itens[/:id]`, `PATCH /carrinhos/:token/selecao`, `DELETE /carrinhos/:token/selecionados`                                                |
| Pedido   | `POST /pedidos`, `GET /pedidos/:token`, `POST /pedidos/:token/verificar-pagamento`, `POST /pedidos/:token/simular-pagamento`                                                                                             |
| Admin    | eventos (CRUD + `revisao`, `publicar`, `encerrar`, `cancelar`), itens, pedidos escolares (+ `entregar`, `cancelar`), imagens, pedidos (+ `sincronizar`, `confirmar-pagamento`, `cancelar`, `retirada`, `reenviar-email`) |
| Outros   | `POST /webhooks/asaas`, `GET /auth/modo`, `POST /auth/dev-token`, `GET /auth/eu`, `GET /health`                                                                                                                          |

As rotas também respondem com o prefixo `/tecinfo/labs/api-eventos` (para o deploy atrás do proxy do laboratório).

Exemplo — criar pedido do bazar a partir do carrinho:

```http
POST /pedidos
{
  "tipo_pedido": "BAZAR",
  "evento_id": 1,
  "carrinho_token": "6f1c...",
  "nome_completo": "Maria da Silva",
  "email": "maria@exemplo.com",
  "telefone": "(83) 98888-7777",
  "cpf": "529.982.247-25",
  "forma_retirada": "RETIRADA_LOCAL"
}
```

---

## 7. Fotos

Ficam no próprio servidor, em `UPLOAD_PASTA` (`uploads/`), servidas em `/uploads/...`. JPG, PNG ou WEBP até 5 MB; o
conteúdo é conferido pelos primeiros bytes (não adianta renomear um `.exe` para `.png`). Os nomes são UUID. Imagem em
uso por evento, item ou pedido escolar não pode ser apagada. No Docker, a pasta é um volume (`eventos_uploads`).

---

## 8. Testes

```bash
npm test          # 50 testes: unidade + integração (banco db_eventos_teste, migrations aplicadas sozinhas)
```

Cobrem: validações, regras dos models, BR Code (CRC do exemplo do Banco Central), checklist de publicação, e-mails,
tradução de status do Asaas (contra um servidor Asaas falso), contrato (toda rota do Express está no OpenAPI e
vice-versa), fluxo completo do bazar (inclusive **5 compras simultâneas da última peça → só 1 passa**, e Pix expirado
devolvendo estoque), apadrinhamento com LGPD e e-mails, segurança (401/403, token adulterado, webhook com token
errado, idempotência).

---

## 9. Docker

```bash
docker compose up -d                          # só banco + Mailpit (para npm run dev)
docker compose --profile api up -d --build    # + API em container (porta 3002)
docker compose --profile completo up -d --build  # + frontend de teste (precisa de ../frontend-eventos)
```

A imagem da API aplica as migrations ao subir (`prisma migrate deploy`). No container, as variáveis vêm do seu `.env`;
sem ele, o padrão é o de teste (login de teste e Pix simulado). Para produção use `NODE_ENV=production`,
`AUTH_MODO=core`, `PAGAMENTO_MODO=asaas` e as chaves — a API se recusa a subir em produção com login de teste ou Pix
simulado. O PostgreSQL 18 guarda os dados em
`/var/lib/postgresql` (mudança da imagem oficial a partir da versão 18).

---

## 10. Arquivos importantes

- `prisma/schema.prisma` — modelagem (enums em vez de textos soltos, dinheiro em centavos, datas com fuso).
- `prisma/migrations/20261215120000_init_modulo_eventos/` — DDL gerado + `CHECK` escritos à mão.
- `prisma/sql/ddl.sql` e `prisma/sql/dml.sql` — scripts SQL puros (o DML é a carga de desenvolvimento e pode mudar).
- `docs/openapi.yaml` — contrato da API. `docs/regras-de-negocio.md` — regras detalhadas.
- `README2.md` — README original do professor (mantido como está).
- `CHANGELOG.md` — o que mudou em cada versão.
