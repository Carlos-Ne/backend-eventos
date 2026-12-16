// Testes das regras "puras" dos models (sem banco nem service).
import { describe, expect, it } from "vitest"
import { paraPublico } from "../../src/models/apadrinhamento.model"
import { statusPelaQuantidade } from "../../src/models/bazar-item.model"
import { calcularSituacao, eventoAceitaPedidos, podeMudarStatusEvento } from "../../src/models/evento.model"
import { codigoPedido, mascararCpf } from "../../src/models/pedido.model"

const periodo = { data_inicio: new Date("2026-12-10T00:00:00-03:00"), data_fim: new Date("2026-12-24T23:59:59-03:00") }

describe("Evento", () => {
  it("segue a tabela de transições de status", () => {
    expect(podeMudarStatusEvento("RASCUNHO", "PUBLICADO")).toBe(true)
    expect(podeMudarStatusEvento("PUBLICADO", "CANCELADO")).toBe(true)
    expect(podeMudarStatusEvento("RASCUNHO", "ENCERRADO")).toBe(false)
    expect(podeMudarStatusEvento("ENCERRADO", "PUBLICADO")).toBe(false)
  })

  it("calcula a situação pelo status + datas", () => {
    const publicado = { ...periodo, status_evento: "PUBLICADO" as const }
    expect(calcularSituacao(publicado, new Date("2026-12-01"))).toBe("AGENDADO")
    expect(calcularSituacao(publicado, new Date("2026-12-15"))).toBe("ABERTO")
    expect(calcularSituacao(publicado, new Date("2026-12-26"))).toBe("ENCERRADO")
    expect(calcularSituacao({ ...periodo, status_evento: "RASCUNHO" }, new Date("2026-12-15"))).toBe("RASCUNHO")
  })

  it("só evento ABERTO aceita pedidos", () => {
    expect(eventoAceitaPedidos({ ...periodo, status_evento: "PUBLICADO" }, new Date("2026-12-15"))).toBe(true)
    expect(eventoAceitaPedidos({ ...periodo, status_evento: "PUBLICADO" }, new Date("2026-12-01"))).toBe(false)
  })
})

describe("Item do bazar", () => {
  it("quantidade 0 vira ESGOTADO e INATIVO não muda sozinho", () => {
    expect(statusPelaQuantidade("DISPONIVEL", 0)).toBe("ESGOTADO")
    expect(statusPelaQuantidade("ESGOTADO", 2)).toBe("DISPONIVEL")
    expect(statusPelaQuantidade("INATIVO", 2)).toBe("INATIVO")
  })
})

describe("LGPD", () => {
  it("a versão pública do pedido escolar não tem o vínculo com a criança", () => {
    const publico = paraPublico({ codigo: "AP-001", codigo_crianca_core: "CORE-1" } as never)
    expect(publico).not.toHaveProperty("codigo_crianca_core")
  })
  it("CPF aparece mascarado para o admin", () => {
    expect(mascararCpf("52998224725")).toBe("***.982.247-**")
  })
  it("código amigável do pedido", () => {
    expect(codigoPedido(42)).toBe("PED-000042")
  })
})
