// =================================================================
// INTEGRAÇÃO: fluxo do APADRINHAMENTO + LGPD
// =================================================================
import request from "supertest"
import { beforeAll, describe, expect, it } from "vitest"
import { app } from "../../src/app"
import { notificacaoService } from "../../src/container"
import { CPF_TESTE_2, recarregarDados, sql } from "../support/banco"

let admin = ""
const padrinho = {
  nome_completo: "Carla Dias Moura",
  email: "carla@teste.com",
  telefone: "83977776666",
  cpf: CPF_TESTE_2,
}

beforeAll(async () => {
  await recarregarDados()
  admin = (await request(app).post("/auth/dev-token").send({ perfil: "COORDENADOR" })).body.token
})

describe("Apadrinhamento", () => {
  it("lista pública não expõe o vínculo com a criança (LGPD) e busca por tag", async () => {
    const r = await request(app).get("/eventos/2/apadrinhamentos?busca=%23desenho")
    expect(r.body.data.map((a: { codigo: string }) => a.codigo)).toEqual(["AP-001"])
    expect(r.body.data[0]).not.toHaveProperty("codigo_crianca_core")
    const apadrinhados = await request(app).get("/eventos/2/apadrinhamentos?situacao=apadrinhados")
    expect(apadrinhados.body.data.map((a: { codigo: string }) => a.codigo)).toEqual(["AP-003"])
  })

  it("admin cria pedido escolar com código automático e recusa dados da criança", async () => {
    const auth = { Authorization: `Bearer ${admin}` }
    const ok = await request(app)
      .post("/admin/eventos/2/apadrinhamentos")
      .set(auth)
      .send({ nome_pedido: "Kit de leitura", produtos_solicitados: ["Livro"], valor: 3000, tags: ["#Leitura"] })
    expect(ok.status).toBe(201)
    expect(ok.body.codigo).toBe("AP-006")
    expect(ok.body.tags).toEqual(["leitura"])

    const lgpd = await request(app)
      .post("/admin/eventos/2/apadrinhamentos")
      .set(auth)
      .send({ nome_pedido: "Kit", produtos_solicitados: ["Livro"], valor: 3000, nome_crianca: "Fulano" })
    expect(lgpd.status).toBe(400)
  })

  it("reserva, paga, entrega e avisa o padrinho por e-mail", async () => {
    const pedido = await request(app)
      .post("/pedidos")
      .send({ tipo_pedido: "APADRINHAMENTO", evento_id: 2, apadrinhamento_pedido_id: 1, ...padrinho })
    expect(pedido.status).toBe(201)
    expect(pedido.body.valor_total).toBe(6800)

    // Outra pessoa não consegue escolher o mesmo pedido escolar.
    const outra = await request(app)
      .post("/pedidos")
      .send({ tipo_pedido: "APADRINHAMENTO", evento_id: 2, apadrinhamento_pedido_id: 1, ...padrinho })
    expect(outra.status).toBe(422)

    const pago = await request(app).post(`/pedidos/${pedido.body.token}/simular-pagamento`)
    expect(pago.body.status_pagamento).toBe("PAGO")
    expect(pago.body.retirada).toBeNull() // apadrinhamento não tem retirada

    const entregue = await request(app)
      .patch("/admin/apadrinhamentos/1/entregar")
      .set("Authorization", `Bearer ${admin}`)
    expect(entregue.body.status).toBe("ENTREGUE")

    await notificacaoService.aguardarFila()
    const emails = await sql<{ tipo: string }>("select tipo from email_envios where destinatario = $1 order by id", [
      "carla@teste.com",
    ])
    expect(emails.map((e) => e.tipo)).toEqual(["PEDIDO_CRIADO", "PAGAMENTO_CONFIRMADO", "APADRINHAMENTO_ENTREGUE"])
  })
})
