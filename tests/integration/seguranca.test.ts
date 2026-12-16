// =================================================================
// INTEGRAÇÃO: login/perfis, webhook do Asaas e formato dos erros
// =================================================================
import request from "supertest"
import { beforeAll, describe, expect, it } from "vitest"
import { app } from "../../src/app"
import { CPF_TESTE, recarregarDados, sql } from "../support/banco"

beforeAll(recarregarDados)

describe("Permissões do admin", () => {
  it("sem token: 401; professor: 403; coordenação: 200", async () => {
    expect((await request(app).get("/admin/eventos")).status).toBe(401)
    const prof = (await request(app).post("/auth/dev-token").send({ perfil: "PROFESSOR" })).body.token
    expect((await request(app).get("/admin/eventos").set("Authorization", `Bearer ${prof}`)).status).toBe(403)
    const coord = (await request(app).post("/auth/dev-token").send({ perfil: "COORDENADOR" })).body.token
    expect((await request(app).get("/admin/eventos").set("Authorization", `Bearer ${coord}`)).status).toBe(200)
  })

  it("token adulterado é recusado", async () => {
    const token = (await request(app).post("/auth/dev-token").send({ perfil: "ADMIN" })).body.token as string
    const adulterado = token.slice(0, -3) + "abc"
    expect((await request(app).get("/admin/eventos").set("Authorization", `Bearer ${adulterado}`)).status).toBe(401)
  })
})

describe("Webhook do Asaas", () => {
  it("recusa sem o token do webhook e confirma o pagamento com ele", async () => {
    const pedido = await request(app)
      .post("/pedidos")
      .send({
        tipo_pedido: "BAZAR",
        evento_id: 1,
        itens: [{ item_id: 2, quantidade: 1 }],
        nome_completo: "Teste Webhook",
        email: "w@teste.com",
        telefone: "83988887777",
        cpf: CPF_TESTE,
      })
    const [{ gateway_cobranca_id }] = await sql<{ gateway_cobranca_id: string }>(
      "select gateway_cobranca_id from pedidos where token = $1",
      [pedido.body.token],
    )
    const corpo = { event: "PAYMENT_RECEIVED", payment: { id: gateway_cobranca_id, status: "RECEIVED" } }

    expect((await request(app).post("/webhooks/asaas").send(corpo)).status).toBe(401)

    const ok = await request(app).post("/webhooks/asaas").set("asaas-access-token", "token-webhook-teste").send(corpo)
    expect(ok.body).toEqual({ processado: true })
    // Aviso repetido não muda nada (idempotente).
    await request(app).post("/webhooks/asaas").set("asaas-access-token", "token-webhook-teste").send(corpo)

    const r = await request(app).get(`/pedidos/${pedido.body.token}`)
    expect(r.body.status_pagamento).toBe("PAGO")

    const ignorado = await request(app)
      .post("/webhooks/asaas")
      .set("asaas-access-token", "token-webhook-teste")
      .send({ event: "PAYMENT_CREATED", payment: { id: "pay_x" } })
    expect(ignorado.body.processado).toBe(false)
  })
})

describe("Formato dos erros (igual ao core)", () => {
  it("JSON quebrado, rota inexistente e id inválido", async () => {
    const quebrado = await request(app).post("/pedidos").set("Content-Type", "application/json").send("{nao json")
    expect(quebrado.body).toEqual({ status: "error", message: "JSON inválido no corpo da requisição." })
    expect((await request(app).get("/nao-existe")).status).toBe(404)
    expect((await request(app).get("/eventos/abc")).status).toBe(400)
    expect((await request(app).get("/pedidos/nao-e-uuid")).status).toBe(400)
  })
})
