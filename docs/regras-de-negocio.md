# Regras de negócio — Módulo 2 (Eventos) · v1.0.0

Cada regra abaixo tem um "dono" no código (o service indicado) e, quando faz sentido, um teste automatizado.
Os valores em dinheiro são **centavos** (`4990` = R$ 49,90). As datas seguem o fuso **America/Fortaleza**.

## 1. Eventos (`EventoService`)

| Status guardado | Pode ir para                               | Quem pode                                             |
| --------------- | ------------------------------------------ | ----------------------------------------------------- |
| `RASCUNHO`      | `PUBLICADO`, `CANCELADO` (ou ser excluído) | ADMIN, COORDENADOR                                    |
| `PUBLICADO`     | `ENCERRADO`, `CANCELADO`                   | ADMIN, COORDENADOR (e o sistema, quando a data passa) |
| `ENCERRADO`     | —                                          | —                                                     |
| `CANCELADO`     | —                                          | —                                                     |

**Situação** (calculada, devolvida em todo evento): `RASCUNHO` · `AGENDADO` (publicado, antes do início) · `ABERTO`
(publicado, dentro do período) · `ENCERRADO` · `CANCELADO`.

1. O tipo (`BAZAR` ou `APADRINHAMENTO`) é escolhido na criação e **não muda**.
2. `data_fim` precisa ser igual ou depois de `data_inicio`. Datas só com dia (`2026-12-20`) valem do começo do dia
   inicial até 23:59:59 do dia final, no fuso da Casa.
3. Só `RASCUNHO` e `PUBLICADO` podem ser editados; o conteúdo (itens/pedidos) também.
4. **Publicar** exige o checklist da etapa 4: nome e datas; data de término no futuro; pelo menos 1 produto
   disponível (bazar) ou 1 pedido escolar disponível (apadrinhamento); **local de retirada** (bazar — vai no e-mail).
   A imagem de capa é recomendada, não obrigatória.
5. Só evento `ABERTO` aparece com botões de compra e aceita carrinho/pedido. `AGENDADO` aparece na lista, sem compra.
6. Encerrar ou cancelar tira o evento da vitrine. **Cancelar** também cancela os Pix ainda pendentes (o estoque volta,
   a cobrança no Asaas é removida). Pedidos já pagos continuam válidos.
7. A cada minuto, eventos publicados com `data_fim` vencida viram `ENCERRADO`.
8. Excluir só rascunho (apaga junto os itens e pedidos escolares dele). Os arquivos de foto continuam no servidor e
   podem ser apagados depois pelo admin (`DELETE /admin/imagens/:id`), já que não estarão mais em uso.

## 2. Bazar (`BazarItemService`, `CarrinhoService`)

1. Item: nome, preço (> 0), categoria, qualidade, quantidade (≥ 0) e até 8 fotos (a primeira é a capa).
2. `DISPONIVEL`/`ESGOTADO` é **automático** pela quantidade. `INATIVO` é escolha do admin (some da vitrine).
3. Item que já apareceu em algum pedido não pode ser excluído (409): use `INATIVO`.
4. Vitrine: só itens `DISPONIVEL` de evento visível; filtros por categoria (várias), faixa de preço, busca por nome
   e ordenação (`recentes`, `menor_preco`, `maior_preco`, `nome`).
5. Carrinho: sem login, identificado por um token UUID. Só itens de **um evento** por carrinho. Adicionar o mesmo item
   soma a quantidade, sem passar do estoque. Cada linha tem um checkbox; o total considera só as marcadas.
6. O carrinho **não reserva** estoque: a reserva acontece ao gerar o Pix. Se algo esgotou, o carrinho mostra um aviso.

## 3. Apadrinhamento (`ApadrinhamentoService`)

| Status        | Significa                                   | Próximo                                                         |
| ------------- | ------------------------------------------- | --------------------------------------------------------------- |
| `DISPONIVEL`  | aparece na aba "Disponíveis"                | `RESERVADO` (Pix gerado) · `CANCELADO` (admin)                  |
| `RESERVADO`   | alguém gerou o Pix (30 min)                 | `APADRINHADO` (pagou) · volta a `DISPONIVEL` (expirou/cancelou) |
| `APADRINHADO` | pago; a Casa vai comprar o material         | `ENTREGUE` (admin)                                              |
| `ENTREGUE`    | material entregue; o padrinho recebe e-mail | —                                                               |
| `CANCELADO`   | retirado da campanha                        | —                                                               |

1. O código (`AP-001`, `AP-002`...) é gerado por evento e não se repete.
2. **O padrinho paga o valor; a Casa compra o material.** O pedido lista o que está incluso e o valor.
3. **LGPD:** não existe campo para nome, foto, idade, sexo ou escola da criança (a API recusa esses campos). A foto é
   da obra feita pela criança. `codigo_crianca_core` liga ao cadastro do aluno no core e só aparece no admin.
4. Só pode ser alterado enquanto `DISPONIVEL`. Excluir só se nunca teve pagamento iniciado.
5. Um pedido escolar só pode ter **um** padrinho: a reserva é um update condicional (`DISPONIVEL → RESERVADO`).

## 4. Pedidos e pagamento (`PedidoService`)

1. Dados obrigatórios: nome completo (nome e sobrenome), e-mail, telefone (10 ou 11 dígitos) e CPF válido.
2. O valor **nunca** vem do cliente (a API recusa `valor_total`, `preco`...): é calculado com os preços do banco, que
   ficam copiados no pedido (`preco_unitario`, `nome_item_snapshot`).
3. Bazar: os itens vêm de `itens` (Comprar agora) **ou** de `carrinho_token` (as linhas marcadas). Ao gerar o Pix, o
   estoque é reservado numa transação; as linhas compradas saem do carrinho.
4. Forma de retirada: por enquanto só `RETIRADA_LOCAL` (na Casa). Outro valor → 422.
5. Pix dinâmico com validade de `PIX_EXPIRACAO_MINUTOS`. Se o gateway falhar, o pedido é cancelado, o estoque volta e
   a resposta é 502 com a mensagem do Asaas.
6. Situações: `PENDENTE → PAGO | CANCELADO | EXPIRADO`; `PAGO → ESTORNADO` (estorno feito no Asaas).
7. A confirmação chega pelo **webhook** do Asaas (token conferido em tempo constante; o mesmo aviso repetido não
   duplica nada) ou pela **consulta** (botão "Já paguei, verificar", ação do admin e tarefa de 1 minuto).
8. A cada minuto, pedidos pendentes vencidos viram `EXPIRADO`, o estoque volta e a cobrança é cancelada.
9. Pagamento que chega **depois** de expirado: se o estoque/pedido escolar ainda está livre, o pedido volta a `PAGO`;
   se não, fica registrado e o comprador recebe um e-mail dizendo que a equipe vai entrar em contato.
10. Retirada: o admin marca uma vez (`retirado_em`), só em pedido de bazar `PAGO`.
11. A tela pública do pedido (por token) não mostra CPF, e-mail nem telefone. O admin vê o CPF mascarado
    (`***.982.247-**`).

## 5. E-mails (`NotificacaoService`)

1. Os e-mails entram numa fila (`email_envios`) na mesma hora e são enviados em segundo plano. Falhou? Nova tentativa
   a cada minuto, até `EMAIL_MAX_TENTATIVAS` (3). O histórico aparece no detalhe do pedido (admin).
2. O e-mail de pagamento confirmado do bazar leva o **local de retirada**, os **dias/horários** e o que levar (código do
   pedido e documento com foto), tirados do evento.
3. O admin pode reenviar o e-mail de confirmação de um pedido pago.

## 6. Imagens (`ImagemService`)

1. JPG, PNG ou WEBP até `UPLOAD_TAMANHO_MAXIMO_MB` (5). O tipo é conferido pelos primeiros bytes do arquivo.
2. Gravadas no servidor com nome UUID; servidas em `/uploads/...` com `X-Content-Type-Options: nosniff`.
3. Imagem em uso não pode ser excluída (409).

## 7. Segurança

1. `/admin/*`: token válido **e** perfil ADMIN ou COORDENADOR.
2. Limite de requisições por IP nas rotas públicas de escrita (criar carrinho, criar pedido, verificar/simular pagamento).
3. `helmet` com os cabeçalhos de segurança; CORS só para `CORS_ORIGIN`.
4. Mensagens de erro nunca mostram detalhes internos (stack, SQL); o erro completo vai só para o log.
