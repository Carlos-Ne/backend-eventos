// Testes do Pix: BR Code (copia e cola) e tradução de status do Asaas.
import { describe, expect, it } from "vitest"
import { crc16, gerarBrCode } from "../../src/gateways/pagamento/pix-brcode"
import { traduzirStatusAsaas } from "../../src/gateways/pagamento/asaas.gateway"

describe("BR Code", () => {
  it("CRC16 confere com o exemplo do manual do Banco Central", () => {
    const semCrc =
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304"
    expect(crc16(semCrc)).toBe("1D3D")
  })

  it("gera o copia e cola com valor, recebedor sem acento e CRC", () => {
    const codigo = gerarBrCode({
      chave: "pix@casa.org",
      nomeRecebedor: "Casa São Domingos Sávio",
      cidade: "Campina Grande",
      valorCentavos: 2550,
      txid: "PED42",
    })
    expect(codigo.startsWith("000201")).toBe(true)
    expect(codigo).toContain("540525.50")
    expect(codigo).toContain("CASA SAO DOMINGOS SAVIO")
    expect(codigo.slice(-4)).toBe(crc16(codigo.slice(0, -4)))
  })
})

describe("Asaas", () => {
  it("traduz o status da cobrança para o nosso sistema", () => {
    expect(traduzirStatusAsaas("PENDING")).toBe("PENDENTE")
    expect(traduzirStatusAsaas("RECEIVED")).toBe("PAGO")
    expect(traduzirStatusAsaas("REFUNDED")).toBe("ESTORNADO")
    expect(traduzirStatusAsaas("PENDING", true)).toBe("CANCELADO")
  })
})
