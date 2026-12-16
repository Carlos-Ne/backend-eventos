-- =====================================================================
-- DDL — Módulo de Eventos (Casa São Domingos Sávio)
-- PostgreSQL 18 · gerado pelo Prisma 7.10 a partir de prisma/schema.prisma
-- Ao final há restrições CHECK escritas à mão: são a última barreira
-- contra dados inválidos (o Prisma não modela CHECK, mas respeita).
-- =====================================================================

-- CreateEnum
CREATE TYPE "tipo_evento" AS ENUM ('BAZAR', 'APADRINHAMENTO');

-- CreateEnum
CREATE TYPE "status_evento" AS ENUM ('RASCUNHO', 'PUBLICADO', 'ENCERRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "categoria_item" AS ENUM ('ROUPA_INFANTIL', 'ROUPA_ADULTA', 'CALCADOS', 'BRINQUEDOS_LIVROS', 'ACESSORIOS', 'OUTROS');

-- CreateEnum
CREATE TYPE "qualidade_item" AS ENUM ('NOVO', 'BOM_ESTADO', 'USADO');

-- CreateEnum
CREATE TYPE "status_item" AS ENUM ('DISPONIVEL', 'ESGOTADO', 'INATIVO');

-- CreateEnum
CREATE TYPE "status_apadrinhamento" AS ENUM ('DISPONIVEL', 'RESERVADO', 'APADRINHADO', 'ENTREGUE', 'CANCELADO');

-- CreateEnum
CREATE TYPE "forma_retirada" AS ENUM ('RETIRADA_LOCAL', 'ENTREGA');

-- CreateEnum
CREATE TYPE "status_pagamento" AS ENUM ('PENDENTE', 'PAGO', 'CANCELADO', 'EXPIRADO', 'ESTORNADO');

-- CreateEnum
CREATE TYPE "gateway_pagamento" AS ENUM ('ASAAS', 'SIMULADO');

-- CreateEnum
CREATE TYPE "tipo_email" AS ENUM ('PEDIDO_CRIADO', 'PAGAMENTO_CONFIRMADO', 'AVISO_EQUIPE', 'APADRINHAMENTO_ENTREGUE', 'PAGAMENTO_FORA_DO_PRAZO');

-- CreateEnum
CREATE TYPE "status_email" AS ENUM ('PENDENTE', 'ENVIADO', 'FALHOU');

-- CreateTable
CREATE TABLE "eventos" (
    "id" SERIAL NOT NULL,
    "tipo_evento" "tipo_evento" NOT NULL,
    "nome_evento" VARCHAR(120) NOT NULL,
    "descricao" VARCHAR(2000),
    "data_inicio" TIMESTAMPTZ(3) NOT NULL,
    "data_fim" TIMESTAMPTZ(3) NOT NULL,
    "status_evento" "status_evento" NOT NULL DEFAULT 'RASCUNHO',
    "imagem_capa_id" INTEGER,
    "local_retirada" VARCHAR(200),
    "instrucoes_retirada" VARCHAR(500),
    "criado_por_usuario_id" VARCHAR(64),
    "publicado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bazar_itens" (
    "id" SERIAL NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "descricao" VARCHAR(1000),
    "preco" INTEGER NOT NULL,
    "categoria" "categoria_item" NOT NULL,
    "qualidade" "qualidade_item" NOT NULL,
    "quantidade_disponivel" INTEGER NOT NULL,
    "status" "status_item" NOT NULL DEFAULT 'DISPONIVEL',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bazar_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bazar_item_imagens" (
    "id" SERIAL NOT NULL,
    "item_id" INTEGER NOT NULL,
    "imagem_id" INTEGER NOT NULL,
    "ordem" INTEGER NOT NULL,

    CONSTRAINT "bazar_item_imagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apadrinhamento_pedidos" (
    "id" SERIAL NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "nome_pedido" VARCHAR(120) NOT NULL,
    "produtos_solicitados" JSONB NOT NULL,
    "bilhete" VARCHAR(500),
    "valor" INTEGER NOT NULL,
    "status" "status_apadrinhamento" NOT NULL DEFAULT 'DISPONIVEL',
    "codigo_crianca_core" VARCHAR(64),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "apadrinhamento_pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apadrinhamento_tags" (
    "id" SERIAL NOT NULL,
    "apadrinhamento_pedido_id" INTEGER NOT NULL,
    "tag" VARCHAR(30) NOT NULL,

    CONSTRAINT "apadrinhamento_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apadrinhamento_pedido_imagens" (
    "id" SERIAL NOT NULL,
    "apadrinhamento_pedido_id" INTEGER NOT NULL,
    "imagem_id" INTEGER NOT NULL,
    "ordem" INTEGER NOT NULL,

    CONSTRAINT "apadrinhamento_pedido_imagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "imagens" (
    "id" SERIAL NOT NULL,
    "url_imagem" VARCHAR(500) NOT NULL,
    "nome_arquivo" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(50) NOT NULL,
    "tamanho_bytes" INTEGER NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "imagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrinhos" (
    "id" SERIAL NOT NULL,
    "token" UUID NOT NULL DEFAULT gen_random_uuid(),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "carrinhos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrinho_itens" (
    "id" SERIAL NOT NULL,
    "carrinho_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "selecionado" BOOLEAN NOT NULL DEFAULT true,
    "adicionado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carrinho_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" SERIAL NOT NULL,
    "token" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo_pedido" "tipo_evento" NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "apadrinhamento_pedido_id" INTEGER,
    "nome_completo" VARCHAR(120) NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "telefone" VARCHAR(11) NOT NULL,
    "cpf" VARCHAR(11) NOT NULL,
    "forma_retirada" "forma_retirada" NOT NULL DEFAULT 'RETIRADA_LOCAL',
    "endereco_entrega" VARCHAR(300),
    "local_retirada" VARCHAR(200),
    "valor_total" INTEGER NOT NULL,
    "status_pagamento" "status_pagamento" NOT NULL DEFAULT 'PENDENTE',
    "gateway" "gateway_pagamento" NOT NULL,
    "gateway_cobranca_id" VARCHAR(64),
    "txid" VARCHAR(64),
    "codigo_pix" TEXT,
    "qr_code" TEXT,
    "expira_em" TIMESTAMPTZ(3),
    "data_pagamento" TIMESTAMPTZ(3),
    "retirado_em" TIMESTAMPTZ(3),
    "observacao_interna" VARCHAR(500),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_itens" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "nome_item_snapshot" VARCHAR(120) NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "preco_unitario" INTEGER NOT NULL,

    CONSTRAINT "pedido_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_envios" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER,
    "tipo" "tipo_email" NOT NULL,
    "destinatario" VARCHAR(191) NOT NULL,
    "assunto" VARCHAR(200) NOT NULL,
    "corpo_html" TEXT NOT NULL,
    "corpo_texto" TEXT NOT NULL,
    "status" "status_email" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "ultimo_erro" VARCHAR(500),
    "enviado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "email_envios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "eventos_status_evento_tipo_evento_idx" ON "eventos"("status_evento", "tipo_evento");

-- CreateIndex
CREATE INDEX "bazar_itens_evento_id_status_idx" ON "bazar_itens"("evento_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "bazar_item_imagens_item_id_imagem_id_key" ON "bazar_item_imagens"("item_id", "imagem_id");

-- CreateIndex
CREATE INDEX "apadrinhamento_pedidos_evento_id_status_idx" ON "apadrinhamento_pedidos"("evento_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "apadrinhamento_pedidos_evento_id_codigo_key" ON "apadrinhamento_pedidos"("evento_id", "codigo");

-- CreateIndex
CREATE INDEX "apadrinhamento_tags_tag_idx" ON "apadrinhamento_tags"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "apadrinhamento_tags_apadrinhamento_pedido_id_tag_key" ON "apadrinhamento_tags"("apadrinhamento_pedido_id", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "apadrinhamento_pedido_imagens_apadrinhamento_pedido_id_imag_key" ON "apadrinhamento_pedido_imagens"("apadrinhamento_pedido_id", "imagem_id");

-- CreateIndex
CREATE UNIQUE INDEX "carrinhos_token_key" ON "carrinhos"("token");

-- CreateIndex
CREATE UNIQUE INDEX "carrinho_itens_carrinho_id_item_id_key" ON "carrinho_itens"("carrinho_id", "item_id");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_token_key" ON "pedidos"("token");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_gateway_cobranca_id_key" ON "pedidos"("gateway_cobranca_id");

-- CreateIndex
CREATE INDEX "pedidos_status_pagamento_expira_em_idx" ON "pedidos"("status_pagamento", "expira_em");

-- CreateIndex
CREATE INDEX "pedidos_evento_id_idx" ON "pedidos"("evento_id");

-- CreateIndex
CREATE INDEX "pedidos_email_idx" ON "pedidos"("email");

-- CreateIndex
CREATE INDEX "pedido_itens_item_id_idx" ON "pedido_itens"("item_id");

-- CreateIndex
CREATE INDEX "email_envios_status_tentativas_idx" ON "email_envios"("status", "tentativas");

-- AddForeignKey
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_imagem_capa_id_fkey" FOREIGN KEY ("imagem_capa_id") REFERENCES "imagens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_itens" ADD CONSTRAINT "bazar_itens_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_item_imagens" ADD CONSTRAINT "bazar_item_imagens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bazar_itens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_item_imagens" ADD CONSTRAINT "bazar_item_imagens_imagem_id_fkey" FOREIGN KEY ("imagem_id") REFERENCES "imagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedidos" ADD CONSTRAINT "apadrinhamento_pedidos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_tags" ADD CONSTRAINT "apadrinhamento_tags_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedido_imagens" ADD CONSTRAINT "apadrinhamento_pedido_imagens_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedido_imagens" ADD CONSTRAINT "apadrinhamento_pedido_imagens_imagem_id_fkey" FOREIGN KEY ("imagem_id") REFERENCES "imagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrinho_itens" ADD CONSTRAINT "carrinho_itens_carrinho_id_fkey" FOREIGN KEY ("carrinho_id") REFERENCES "carrinhos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrinho_itens" ADD CONSTRAINT "carrinho_itens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bazar_itens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bazar_itens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_envios" ADD CONSTRAINT "email_envios_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =====================================================================
-- Restrições CHECK (regras que o banco garante sozinho)
-- =====================================================================
ALTER TABLE "eventos"
  ADD CONSTRAINT "eventos_periodo_valido_chk" CHECK ("data_fim" >= "data_inicio");

ALTER TABLE "bazar_itens"
  ADD CONSTRAINT "bazar_itens_preco_positivo_chk" CHECK ("preco" > 0),
  ADD CONSTRAINT "bazar_itens_quantidade_nao_negativa_chk" CHECK ("quantidade_disponivel" >= 0);

ALTER TABLE "apadrinhamento_pedidos"
  ADD CONSTRAINT "apadrinhamento_pedidos_valor_positivo_chk" CHECK ("valor" > 0);

ALTER TABLE "carrinho_itens"
  ADD CONSTRAINT "carrinho_itens_quantidade_positiva_chk" CHECK ("quantidade" > 0);

ALTER TABLE "pedidos"
  ADD CONSTRAINT "pedidos_valor_positivo_chk" CHECK ("valor_total" > 0),
  ADD CONSTRAINT "pedidos_cpf_digitos_chk" CHECK ("cpf" ~ '^[0-9]{11}$'),
  ADD CONSTRAINT "pedidos_telefone_digitos_chk" CHECK ("telefone" ~ '^[0-9]{10,11}$'),
  ADD CONSTRAINT "pedidos_apadrinhamento_coerente_chk" CHECK (
    ("tipo_pedido" = 'APADRINHAMENTO' AND "apadrinhamento_pedido_id" IS NOT NULL)
    OR ("tipo_pedido" = 'BAZAR' AND "apadrinhamento_pedido_id" IS NULL)
  );

ALTER TABLE "pedido_itens"
  ADD CONSTRAINT "pedido_itens_quantidade_positiva_chk" CHECK ("quantidade" > 0),
  ADD CONSTRAINT "pedido_itens_preco_positivo_chk" CHECK ("preco_unitario" > 0);
