-- =====================================================================
-- DML — CARGA INICIAL DE DESENVOLVIMENTO — Módulo de Eventos
-- PostgreSQL 18
-- ---------------------------------------------------------------------
-- ATENÇÃO: este script APAGA os dados do módulo e recria tudo.
-- Use só em desenvolvimento/teste. Rode com:  npm run db:seed
-- (ou direto:  psql "$DATABASE_URL" -f prisma/sql/dml.sql)
--
-- As datas são relativas a "agora" (now()), então os eventos de exemplo
-- estão sempre abertos quando você roda o script.
-- Os dados podem mudar conforme a equipe for testando.
-- CPFs de exemplo são números de TESTE (válidos só no cálculo).
-- =====================================================================

BEGIN;

-- Limpa tudo e reinicia os contadores de id.
TRUNCATE TABLE
  email_envios, pedido_itens, pedidos, carrinho_itens, carrinhos,
  bazar_item_imagens, bazar_itens, apadrinhamento_tags,
  apadrinhamento_pedido_imagens, apadrinhamento_pedidos, eventos, imagens
RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- IMAGENS (arquivos em uploads/seed/)
-- ---------------------------------------------------------------------
INSERT INTO imagens (id, url_imagem, nome_arquivo, mime_type, tamanho_bytes) VALUES
  (1,  '/uploads/seed/capa-bazar-natal.png',          'capa-bazar-natal.png',          'image/png', 20000),
  (2,  '/uploads/seed/capa-volta-aulas.png',          'capa-volta-aulas.png',          'image/png', 20000),
  (3,  '/uploads/seed/capa-apadrinhamento-natal.png', 'capa-apadrinhamento-natal.png', 'image/png', 20000),
  (4,  '/uploads/seed/capa-bazar-pascoa.png',         'capa-bazar-pascoa.png',         'image/png', 20000),
  (5,  '/uploads/seed/casaco-1.png',                  'casaco-1.png',                  'image/png', 20000),
  (6,  '/uploads/seed/casaco-2.png',                  'casaco-2.png',                  'image/png', 20000),
  (7,  '/uploads/seed/tenis-1.png',                   'tenis-1.png',                   'image/png', 20000),
  (8,  '/uploads/seed/livros-1.png',                  'livros-1.png',                  'image/png', 20000),
  (9,  '/uploads/seed/mochila-1.png',                 'mochila-1.png',                 'image/png', 20000),
  (10, '/uploads/seed/camiseta-1.png',                'camiseta-1.png',                'image/png', 20000),
  (11, '/uploads/seed/boneca-1.png',                  'boneca-1.png',                  'image/png', 20000),
  (12, '/uploads/seed/bola-1.png',                    'bola-1.png',                    'image/png', 20000),
  (13, '/uploads/seed/vestido-1.png',                 'vestido-1.png',                 'image/png', 20000),
  (14, '/uploads/seed/bone-1.png',                    'bone-1.png',                    'image/png', 20000),
  (15, '/uploads/seed/obra-desenho-1.png',            'obra-desenho-1.png',            'image/png', 20000),
  (16, '/uploads/seed/obra-desenho-2.png',            'obra-desenho-2.png',            'image/png', 20000),
  (17, '/uploads/seed/obra-desenho-3.png',            'obra-desenho-3.png',            'image/png', 20000),
  (18, '/uploads/seed/obra-artesanato-1.png',         'obra-artesanato-1.png',         'image/png', 20000),
  (19, '/uploads/seed/obra-desenho-4.png',            'obra-desenho-4.png',            'image/png', 20000);

-- ---------------------------------------------------------------------
-- EVENTOS
--   1 Bazar de Natal ............... PUBLICADO (aberto)
--   2 Volta às Aulas ............... PUBLICADO (aberto, apadrinhamento)
--   3 Apadrinhamento de Natal ...... RASCUNHO (o cliente não vê)
--   4 Bazar de Páscoa .............. RASCUNHO (futuro)
-- ---------------------------------------------------------------------
INSERT INTO eventos
  (id, tipo_evento, nome_evento, descricao, data_inicio, data_fim, status_evento, imagem_capa_id,
   local_retirada, instrucoes_retirada, criado_por_usuario_id, publicado_em, atualizado_em)
VALUES
  (1, 'BAZAR', 'Bazar de Natal 2026',
   'Roupas, calçados, livros e brinquedos doados pela comunidade. Toda a renda vai para as atividades da Casa.',
   now() - interval '2 days', now() + interval '20 days', 'PUBLICADO', 1,
   'Casa São Domingos Sávio — Rua Exemplo, 100, Campina Grande/PB',
   'Segunda a sexta, das 8h às 17h. Leve o código do pedido e um documento com foto.',
   'seed', now() - interval '2 days', now()),
  (2, 'APADRINHAMENTO', 'Apadrinhamento Volta às Aulas 2027',
   'Apadrinhe o material escolar de uma criança da Casa. Você paga via Pix e a equipe compra e entrega o material.',
   now() - interval '1 day', now() + interval '40 days', 'PUBLICADO', 2,
   NULL, NULL, 'seed', now() - interval '1 day', now()),
  (3, 'APADRINHAMENTO', 'Apadrinhamento de Natal 2026',
   'Presentes de Natal escolhidos pelas próprias crianças.',
   now() + interval '1 day', now() + interval '15 days', 'RASCUNHO', 3,
   NULL, NULL, 'seed', NULL, now()),
  (4, 'BAZAR', 'Bazar de Páscoa 2027', NULL,
   now() + interval '100 days', now() + interval '107 days', 'RASCUNHO', 4,
   NULL, NULL, 'seed', NULL, now());

-- ---------------------------------------------------------------------
-- ITENS DO BAZAR (preço em centavos: 1500 = R$ 15,00)
-- ---------------------------------------------------------------------
INSERT INTO bazar_itens
  (id, evento_id, nome, descricao, preco, categoria, qualidade, quantidade_disponivel, status, atualizado_em)
VALUES
  (1,  1, 'Casaco infantil 8 anos', 'Casaco de frio, tamanho 8 anos, em bom estado de conservação.', 1500, 'ROUPA_INFANTIL', 'BOM_ESTADO', 1, 'DISPONIVEL', now()),
  (2,  1, 'Tênis nº 37', 'Tênis novo, ainda com etiqueta.', 2500, 'CALCADOS', 'NOVO', 1, 'DISPONIVEL', now()),
  (3,  1, 'Kit de livros infantis', 'Kit com 4 volumes de histórias infantis.', 1000, 'BRINQUEDOS_LIVROS', 'BOM_ESTADO', 2, 'DISPONIVEL', now()),
  (4,  1, 'Mochila escolar', 'Mochila reforçada com dois bolsos.', 3000, 'ACESSORIOS', 'BOM_ESTADO', 1, 'DISPONIVEL', now()),
  (5,  1, 'Camiseta adulta P', 'Camiseta de algodão, tamanho P.', 800, 'ROUPA_ADULTA', 'USADO', 5, 'DISPONIVEL', now()),
  (6,  1, 'Boneca de pano', 'Feita à mão por voluntárias da Casa.', 2000, 'BRINQUEDOS_LIVROS', 'NOVO', 3, 'DISPONIVEL', now()),
  (7,  1, 'Bola de futebol', 'Bola nº 5, pouco usada.', 1800, 'BRINQUEDOS_LIVROS', 'BOM_ESTADO', 1, 'DISPONIVEL', now()),
  (8,  1, 'Vestido infantil 6 anos', 'Vestido de festa, tamanho 6.', 2200, 'ROUPA_INFANTIL', 'BOM_ESTADO', 1, 'DISPONIVEL', now()),
  (9,  1, 'Boné', 'Boné ajustável.', 700, 'ACESSORIOS', 'USADO', 0, 'ESGOTADO', now()),
  (10, 1, 'Sandália nº 34', 'Sandália infantil.', 1200, 'CALCADOS', 'USADO', 1, 'INATIVO', now());

INSERT INTO bazar_item_imagens (item_id, imagem_id, ordem) VALUES
  (1, 5, 1), (1, 6, 2), (2, 7, 1), (3, 8, 1), (4, 9, 1), (5, 10, 1),
  (6, 11, 1), (7, 12, 1), (8, 13, 1), (9, 14, 1);

-- ---------------------------------------------------------------------
-- PEDIDOS ESCOLARES (apadrinhamento). LGPD: sem nome, foto ou idade.
-- codigo_crianca_core é só o vínculo interno com o core.
-- ---------------------------------------------------------------------
INSERT INTO apadrinhamento_pedidos
  (id, evento_id, codigo, nome_pedido, produtos_solicitados, bilhete, valor, status, codigo_crianca_core, atualizado_em)
VALUES
  (1, 2, 'AP-001', 'Kit de material escolar',
   '["Caderno de 96 folhas", "Kit de lápis de cor (12 cores)", "Contribuição em dinheiro: R$ 20,00"]',
   'Espero que você goste do meu desenho! Eu gosto muito de histórias com bichos que sabem falar.',
   6800, 'DISPONIVEL', 'CORE-1001', now()),
  (2, 2, 'AP-002', 'Uniforme e tênis',
   '["Camiseta do uniforme", "Bermuda", "Tênis escolar"]',
   'Obrigado por ajudar a gente a estudar!',
   12000, 'DISPONIVEL', 'CORE-1002', now()),
  (3, 2, 'AP-003', 'Mochila escolar',
   '["Mochila reforçada para o ano letivo"]',
   'Eu adoro ler livros sobre a natureza.',
   4500, 'APADRINHADO', 'CORE-1003', now()),
  (4, 2, 'AP-004', 'Material de reforço',
   '["Livro de matemática", "Caderno de exercícios"]',
   NULL,
   4500, 'DISPONIVEL', 'CORE-1004', now()),
  (5, 2, 'AP-005', 'Kit de pintura',
   '["Tinta guache (6 cores)", "Pincéis", "Bloco de desenho A4"]',
   'Quando crescer quero ser artista!',
   5500, 'DISPONIVEL', 'CORE-1005', now()),
  (6, 3, 'AP-001', 'Presente de Natal',
   '["Bola de futebol"]',
   'Meu sonho é jogar bola com meus amigos.',
   6000, 'DISPONIVEL', 'CORE-1006', now());

INSERT INTO apadrinhamento_tags (apadrinhamento_pedido_id, tag) VALUES
  (1, 'desenho'), (1, 'histórias'), (1, 'animais'),
  (2, 'música'), (2, 'esportes'),
  (3, 'natureza'), (3, 'leitura'),
  (4, 'artesanato'), (4, 'matemática'),
  (5, 'pintura'), (5, 'arte'),
  (6, 'futebol');

INSERT INTO apadrinhamento_pedido_imagens (apadrinhamento_pedido_id, imagem_id, ordem) VALUES
  (1, 15, 1), (1, 16, 2), (2, 19, 1), (3, 17, 1), (4, 18, 1), (5, 17, 1), (6, 19, 1);

-- ---------------------------------------------------------------------
-- PEDIDOS JÁ PAGOS (para o painel do admin ter o que mostrar)
--   1: bazar, 1 livro infantil (já descontado do estoque acima: 3 -> 2)
--   2: apadrinhamento do AP-003
-- ---------------------------------------------------------------------
INSERT INTO pedidos
  (id, tipo_pedido, evento_id, apadrinhamento_pedido_id, nome_completo, email, telefone, cpf,
   forma_retirada, local_retirada, valor_total, status_pagamento, gateway, gateway_cobranca_id,
   expira_em, data_pagamento, criado_em, atualizado_em)
VALUES
  (1, 'BAZAR', 1, NULL, 'Ana Clara Souza', 'ana.souza@exemplo.com', '83988887777', '52998224725',
   'RETIRADA_LOCAL', 'Casa São Domingos Sávio — Rua Exemplo, 100, Campina Grande/PB', 1000, 'PAGO', 'SIMULADO', 'sim_seed_1',
   now() - interval '1 day' + interval '30 minutes', now() - interval '1 day' + interval '5 minutes', now() - interval '1 day', now()),
  (2, 'APADRINHAMENTO', 2, 3, 'Lucas Ferreira Lima', 'lucas.lima@exemplo.com', '83999990000', '11144477735',
   'RETIRADA_LOCAL', NULL, 4500, 'PAGO', 'SIMULADO', 'sim_seed_2',
   now() - interval '12 hours' + interval '30 minutes', now() - interval '12 hours' + interval '3 minutes', now() - interval '12 hours', now());

INSERT INTO pedido_itens (pedido_id, item_id, nome_item_snapshot, quantidade, preco_unitario) VALUES
  (1, 3, 'Kit de livros infantis', 1, 1000);

-- Acerta os contadores de id depois dos INSERTs com id fixo.
SELECT setval(pg_get_serial_sequence('imagens', 'id'), (SELECT MAX(id) FROM imagens));
SELECT setval(pg_get_serial_sequence('eventos', 'id'), (SELECT MAX(id) FROM eventos));
SELECT setval(pg_get_serial_sequence('bazar_itens', 'id'), (SELECT MAX(id) FROM bazar_itens));
SELECT setval(pg_get_serial_sequence('apadrinhamento_pedidos', 'id'), (SELECT MAX(id) FROM apadrinhamento_pedidos));
SELECT setval(pg_get_serial_sequence('pedidos', 'id'), (SELECT MAX(id) FROM pedidos));

COMMIT;
