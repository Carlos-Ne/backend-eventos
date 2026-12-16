// =================================================================
// INTEGRAÇÃO: fluxo completo do BAZAR (rotas HTTP + banco de teste)
// admin cria e publica -> cliente usa o carrinho -> paga o Pix -> e-mail
// -> admin marca a retirada. Mais: proteção contra compra simultânea.
// =================================================================
import request from "supertest"
import { beforeAll, describe, expect, it } from "vitest"
import { app } from "../../src/app"
import { notificacaoService } from "../../src/container"
import { CPF_TESTE, recarregarDados, sql } from "../support/banco"

let admin = ""
const comprador = {
  nome_completo: "Bia Lima Souza",
  email: "bia@teste.com",
  telefone: "(83) 98888-1111",
  cpf: CPF_TESTE,
}

beforeAll(async () => {
  await recarregarDados()
  admin = (await request(app).post("/auth/dev-token").send({ perfil: "ADMIN" })).body.token
})

const comAdmin = (r: request.Test) => r.set("Authorization", `Bearer ${admin}`)

describe("Bazar: do cadastro à retirada", () => {
  let eventoId = 0
  let itemId = 0

  it("admin cria o evento como RASCUNHO e o checklist aponta o que falta", async () => {
    const r = await comAdmin(request(app).post("/admin/eventos")).send({
      tipo_evento: "BAZAR",
      nome_evento: "Bazar de Teste",
      data_inicio: "2026-01-01",
      data_fim: "2099-12-31",
    })
    expect(r.status).toBe(201)
    expect(r.body.status_evento).toBe("RASCUNHO")
    eventoId = r.body.id

    const revisao = await comAdmin(request(app).get(`/admin/eventos/${eventoId}/revisao`))
    expect(revisao.body.pode_publicar).toBe(false)
    const publicar = await comAdmin(request(app).patch(`/admin/eventos/${eventoId}/publicar`))
    expect(publicar.status).toBe(422)
  })

  it("cliente não vê o rascunho", async () => {
    expect((await request(app).get(`/eventos/${eventoId}`)).status).toBe(404)
  })

  it("admin cadastra um item, informa a retirada e publica", async () => {
    const item = await comAdmin(request(app).post(`/admin/eventos/${eventoId}/itens`)).send({
      nome: "Tênis nº 40",
      preco: 4000,
      categoria: "calcados",
      qualidade: "novo",
      quantidade_disponivel: 1,
    })
    expect(item.status).toBe(201)
    itemId = item.body.id

    await comAdmin(request(app).patch(`/admin/eventos/${eventoId}`)).send({
      local_retirada: "Casa São Domingos Sávio",
      instrucoes_retirada: "Seg a sex, 8h às 17h",
    })
    const pub = await comAdmin(request(app).patch(`/admin/eventos/${eventoId}/publicar`))
    expect(pub.status).toBe(200)
    expect(pub.body.situacao).toBe("ABERTO")
  })

  it("carrinho soma, respeita o estoque e só conta os marcados", async () => {
    const { token } = (await request(app).post("/carrinhos")).body
    let r = await request(app).post(`/carrinhos/${token}/itens`).send({ item_id: itemId })
    expect(r.body.total_selecionado).toBe(4000)

    r = await request(app).post(`/carrinhos/${token}/itens`).send({ item_id: itemId })
    expect(r.status).toBe(422) // só 1 unidade

    r = await request(app).post(`/carrinhos/${token}/itens`).send({ item_id: 1 }) // item de outro evento
    expect(r.body.message).toContain("outro evento")

    r = await request(app).patch(`/carrinhos/${token}/selecao`).send({ selecionado: false })
    expect(r.body.total_selecionado).toBe(0)
  })

  it("valor vem do banco, o estoque é baixado e o Pix é gerado", async () => {
    const r = await request(app)
      .post("/pedidos")
      .send({ tipo_pedido: "BAZAR", evento_id: eventoId, itens: [{ item_id: itemId, quantidade: 1 }], ...comprador })
    expect(r.status).toBe(201)
    expect(r.body.valor_total).toBe(4000)
    expect(r.body.pix.codigo_pix).toMatch(/^000201/)
    expect(r.body).not.toHaveProperty("cpf")

    const [item] = await sql<{ quantidade_disponivel: number; status: string }>(
      "select quantidade_disponivel, status from bazar_itens where id = $1",
      [itemId],
    )
    expect(item).toEqual({ quantidade_disponivel: 0, status: "ESGOTADO" })

    // Simula o pagamento: vira PAGO e mostra onde retirar.
    const pago = await request(app).post(`/pedidos/${r.body.token}/simular-pagamento`)
    expect(pago.body.status_pagamento).toBe("PAGO")
    expect(pago.body.retirada.local).toBe("Casa São Domingos Sávio")
    expect(pago.body.pix).toBeNull()

    // E-mails: Pix, confirmação para o comprador e aviso para a equipe.
    await notificacaoService.aguardarFila()
    const emails = await sql<{ tipo: string; status: string }>(
      "select tipo, status from email_envios where pedido_id = (select id from pedidos where token = $1) order by id",
      [r.body.token],
    )
    expect(emails.map((e) => e.tipo)).toEqual(["PEDIDO_CRIADO", "PAGAMENTO_CONFIRMADO", "AVISO_EQUIPE"])
    expect(emails.every((e) => e.status === "ENVIADO")).toBe(true)
  })

  it("admin marca a retirada (só uma vez) e não consegue excluir item vendido", async () => {
    const lista = await comAdmin(request(app).get(`/admin/pedidos?evento_id=${eventoId}&status_pagamento=PAGO`))
    const pedidoId = lista.body.data[0].id
    expect(lista.body.data[0].cpf_mascarado).toBe("***.982.247-**")
    expect((await comAdmin(request(app).patch(`/admin/pedidos/${pedidoId}/retirada`))).status).toBe(200)
    expect((await comAdmin(request(app).patch(`/admin/pedidos/${pedidoId}/retirada`))).status).toBe(422)
    expect((await comAdmin(request(app).delete(`/admin/itens/${itemId}`))).status).toBe(409)
  })
})

describe("Bazar: proteção contra compra simultânea", () => {
  it("5 pessoas comprando o último item ao mesmo tempo: só 1 consegue", async () => {
    // Item 4 da carga inicial (Mochila escolar) tem 1 unidade.
    const pedidos = Array.from({ length: 5 }, (_, i) =>
      request(app)
        .post("/pedidos")
        .send({
          tipo_pedido: "BAZAR",
          evento_id: 1,
          itens: [{ item_id: 4, quantidade: 1 }],
          ...comprador,
          email: `pessoa${i}@teste.com`,
        }),
    )
    const respostas = await Promise.all(pedidos)
    expect(respostas.filter((r) => r.status === 201)).toHaveLength(1)
    expect(respostas.filter((r) => r.status === 409 || r.status === 422)).toHaveLength(4)
  })

  it("pedido vencido expira e o estoque volta", async () => {
    await sql("update pedidos set expira_em = now() - interval '1 minute' where status_pagamento = 'PENDENTE'")
    const [p] = await sql<{ token: string }>("select token from pedidos where status_pagamento = 'PENDENTE' limit 1")
    const r = await request(app).get(`/pedidos/${p.token}`)
    expect(r.body.status_pagamento).toBe("EXPIRADO")
    const [item] = await sql<{ quantidade_disponivel: number; status: string }>(
      "select quantidade_disponivel, status from bazar_itens where id = 4",
    )
    expect(item).toEqual({ quantidade_disponivel: 1, status: "DISPONIVEL" })
  })
})
