// Testa o AsaasGateway contra um "Asaas de mentira" rodando localmente.
// Assim conferimos as chamadas HTTP sem internet e sem conta no Asaas.
import { AddressInfo } from "node:net"
import express from "express"
import { Server } from "node:http"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { AsaasGateway } from "../../src/gateways/pagamento/asaas.gateway"

let servidor: Server
let base = ""
const chamadas: { metodo: string; caminho: string; token?: string; corpo?: unknown }[] = []

beforeAll(async () => {
  const fake = express()
  fake.use(express.json())
  fake.use((req, _res, next) => {
    chamadas.push({ metodo: req.method, caminho: req.originalUrl, token: req.header("access_token"), corpo: req.body })
    next()
  })
  fake.get("/v3/customers", (_req, res) => res.json({ data: [] }))
  fake.post("/v3/customers", (_req, res) => res.json({ id: "cus_1" }))
  fake.post("/v3/payments", (req, res) => {
    if (req.body.value <= 0)
      return res.status(400).json({ errors: [{ code: "invalid_value", description: "Valor inválido" }] })
    res.json({ id: "pay_1", status: "PENDING" })
  })
  fake.get("/v3/payments/pay_1/pixQrCode", (_req, res) => res.json({ encodedImage: "BASE64", payload: "000201PIX" }))
  fake.get("/v3/payments/pay_1", (_req, res) => res.json({ id: "pay_1", status: "RECEIVED" }))
  fake.delete("/v3/payments/pay_1", (_req, res) => res.json({ deleted: true }))
  await new Promise<void>((ok) => {
    servidor = fake.listen(0, () => ok())
  })
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`
})

afterAll(() => servidor.close())

const dados = {
  pedido_id: 9,
  codigo_pedido: "PED-000009",
  valor_centavos: 2550,
  descricao: "Bazar",
  expira_em: new Date("2026-12-15T15:00:00Z"),
  comprador: { nome: "Maria Silva", cpf: "52998224725", email: "m@x.com", telefone: "83988887777" },
}

describe("AsaasGateway", () => {
  it("cria cliente, cobrança Pix e devolve QR Code e copia e cola", async () => {
    const gw = new AsaasGateway({ apiKey: "chave-teste", baseUrl: base })
    const r = await gw.criarCobranca(dados)
    expect(r).toEqual({ cobranca_id: "pay_1", txid: null, codigo_pix: "000201PIX", qr_code_base64: "BASE64" })

    const pagamento = chamadas.find((c) => c.metodo === "POST" && c.caminho === "/v3/payments")!
    expect(pagamento.token).toBe("chave-teste")
    expect(pagamento.corpo).toMatchObject({
      customer: "cus_1",
      billingType: "PIX",
      value: 25.5, // centavos -> reais
      dueDate: "2026-12-15",
      externalReference: "pedido-9",
    })
    const cliente = chamadas.find((c) => c.metodo === "POST" && c.caminho === "/v3/customers")!
    expect(cliente.corpo).toMatchObject({ cpfCnpj: "52998224725", notificationDisabled: true })
  })

  it("consulta a situação e traduz RECEIVED para PAGO", async () => {
    const gw = new AsaasGateway({ apiKey: "k", baseUrl: base })
    expect(await gw.consultarSituacao("pay_1")).toBe("PAGO")
  })

  it("transforma erro do Asaas em erro 502 com a explicação", async () => {
    const gw = new AsaasGateway({ apiKey: "k", baseUrl: base })
    await expect(gw.criarCobranca({ ...dados, valor_centavos: 0 })).rejects.toThrow("Valor inválido")
  })

  it("só permite simular pagamento no sandbox", () => {
    expect(new AsaasGateway({ apiKey: "k", baseUrl: "https://api.asaas.com" }).permiteSimularPagamento).toBe(false)
    expect(new AsaasGateway({ apiKey: "k", baseUrl: "https://api-sandbox.asaas.com" }).permiteSimularPagamento).toBe(
      true,
    )
  })
})
