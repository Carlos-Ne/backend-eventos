# Changelog

Formato: cada versão do zip entregue para a equipe. A versão segue o `version` do `package.json`.

## v1.0.0 — 15/12/2026 (primeira entrega completa)

Base: branch `cardev` (commit `a23884be`), reescrita no padrão em camadas da MR Construção e alinhada ao
`CasaSaoDomingos/backend-csds`.

### Adicionado

- Eventos com status `RASCUNHO → PUBLICADO → ENCERRADO | CANCELADO` e situação calculada (`AGENDADO`, `ABERTO`...),
  checklist de publicação (etapa 4 do Figma) e encerramento automático.
- Bazar: itens com enums de categoria/qualidade, fotos, vitrine com filtros/busca/ordenação/páginas, carrinho por token
  com checkbox e "Selecionar todos".
- Apadrinhamento escolar com código `AP-00N`, tags, bilhete, obras da criança e regras de LGPD.
- Pedidos com Pix dinâmico (Asaas) ou simulado, CPF obrigatório, retirada na Casa, reserva de estoque concorrente,
  expiração, webhook com token, consulta manual e reconciliação de pagamento atrasado.
- E-mails em fila (pedido criado, pagamento confirmado com local/horário de retirada, aviso à equipe, entrega do
  apadrinhamento, pagamento fora do prazo) por SMTP ou arquivo.
- Upload de fotos no próprio servidor (conferência pelos primeiros bytes).
- Login validando o token do core (`AUTH_MODO=core`) ou token de teste (`AUTH_MODO=local`); admin só ADMIN/COORDENADOR.
- Contrato OpenAPI 3.1 (`docs/openapi.yaml`, Swagger em `/docs`) com 42 caminhos e teste que compara com as rotas.
- Migration `20261215120000_init_modulo_eventos` com `CHECK`s, scripts `prisma/sql/ddl.sql` e `dml.sql`.
- 50 testes (Vitest), ESLint, Prettier, Redocly, Dockerfile e docker-compose (PostgreSQL 18 + Mailpit).

### Mudou em relação à `cardev`

- Textos livres viraram enums (tipo de evento, categoria, qualidade, status, forma de retirada, gateway).
- Dinheiro em centavos (`Int`) e datas com fuso (`Timestamptz`).
- Status do evento: o texto livre (padrão `AGENDADO`) virou o enum `RASCUNHO/PUBLICADO/ENCERRADO/CANCELADO`; "agendado"
  e "aberto" agora são a situação calculada pela data (nunca ficam desatualizados).
- Tabelas novas: `carrinhos`, `carrinho_itens`, `pedido_itens`, `email_envios`; `pedidos` ganhou token, CPF, dados do
  Pix e da retirada.
- A migration antiga `20261211235725_init` foi substituída (rode `npm run db:reset` no banco de desenvolvimento).
- Removidos os arquivos da MR Construção que não pertencem ao módulo (clientes, orçamentos, produtos, login próprio):
  o login agora é o do core.
