-- CreateTable
CREATE TABLE "pedidos" (
    "id" SERIAL NOT NULL,
    "tipo_pedido" TEXT NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "apadrinhamento_pedido_id" INTEGER,
    "nome_completo" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "forma_retirada" TEXT NOT NULL,
    "endereco_entrega" TEXT,
    "local_retirada" TEXT,
    "valor_total" INTEGER NOT NULL,
    "status_pagamento" TEXT NOT NULL,
    "txid" TEXT,
    "codigo_pix" TEXT,
    "qr_code" TEXT,
    "expira_em" TIMESTAMP(3),
    "data_pagamento" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_itens" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "nome_item_snapshot" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "preco_unitario" INTEGER NOT NULL,

    CONSTRAINT "pedido_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apadrinhamento_pedidos" (
    "id" SERIAL NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome_pedido" TEXT NOT NULL,
    "produtos_solicitados" JSONB NOT NULL,
    "bilhete" TEXT,
    "valor" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "codigo_crianca_core" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "apadrinhamento_pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apadrinhamento_tags" (
    "id" SERIAL NOT NULL,
    "apadrinhamento_pedido_id" INTEGER NOT NULL,
    "tag" TEXT NOT NULL,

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
CREATE TABLE "eventos" (
    "id" SERIAL NOT NULL,
    "tipo_evento" TEXT NOT NULL,
    "nome_evento" TEXT NOT NULL,
    "descricao" TEXT,
    "data_inicio" TIMESTAMP(3) NOT NULL,
    "data_fim" TIMESTAMP(3) NOT NULL,
    "status_evento" TEXT NOT NULL,
    "imagem_capa_id" INTEGER,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bazar_itens" (
    "id" SERIAL NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "preco" INTEGER NOT NULL,
    "categoria" TEXT NOT NULL,
    "qualidade" TEXT NOT NULL,
    "quantidade_disponivel" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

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
CREATE TABLE "imagens" (
    "id" SERIAL NOT NULL,
    "url_imagem" TEXT NOT NULL,
    "nome_arquivo" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "tamanho_bytes" INTEGER NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "imagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrinhos" (
    "id" SERIAL NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrinhos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrinho_itens" (
    "id" SERIAL NOT NULL,
    "carrinho_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "selecionado" BOOLEAN NOT NULL DEFAULT true,
    "adicionado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carrinho_itens_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedidos" ADD CONSTRAINT "apadrinhamento_pedidos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_tags" ADD CONSTRAINT "apadrinhamento_tags_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedido_imagens" ADD CONSTRAINT "apadrinhamento_pedido_imagens_apadrinhamento_pedido_id_fkey" FOREIGN KEY ("apadrinhamento_pedido_id") REFERENCES "apadrinhamento_pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apadrinhamento_pedido_imagens" ADD CONSTRAINT "apadrinhamento_pedido_imagens_imagem_id_fkey" FOREIGN KEY ("imagem_id") REFERENCES "imagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_imagem_capa_id_fkey" FOREIGN KEY ("imagem_capa_id") REFERENCES "imagens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_itens" ADD CONSTRAINT "bazar_itens_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_item_imagens" ADD CONSTRAINT "bazar_item_imagens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bazar_itens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bazar_item_imagens" ADD CONSTRAINT "bazar_item_imagens_imagem_id_fkey" FOREIGN KEY ("imagem_id") REFERENCES "imagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrinho_itens" ADD CONSTRAINT "carrinho_itens_carrinho_id_fkey" FOREIGN KEY ("carrinho_id") REFERENCES "carrinhos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrinho_itens" ADD CONSTRAINT "carrinho_itens_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bazar_itens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
