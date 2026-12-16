// Testes das funções de validação (formato dos dados).
import { describe, expect, it } from "vitest"
import { cpfValido, lerCpf, lerData, lerEnum, lerTags, lerTelefone, lerTexto } from "../../src/utils/validacao"
import { ValidacaoError } from "../../src/utils/AppError"

describe("CPF", () => {
  it("aceita CPF válido com ou sem pontuação e guarda só os dígitos", () => {
    expect(lerCpf("529.982.247-25")).toBe("52998224725")
    expect(cpfValido("11144477735")).toBe(true)
  })
  it("recusa dígito verificador errado e números repetidos", () => {
    expect(cpfValido("52998224724")).toBe(false)
    expect(cpfValido("11111111111")).toBe(false)
    expect(() => lerCpf("123")).toThrow(ValidacaoError)
  })
})

describe("datas", () => {
  it("data sem hora usa o fuso da Casa e o fim do dia conta inteiro", () => {
    expect(lerData("2026-12-24", "d")!.toISOString()).toBe("2026-12-24T03:00:00.000Z")
    expect(lerData("2026-12-24", "d", { fimDoDia: true })!.toISOString()).toBe("2026-12-25T02:59:59.999Z")
  })
  it("recusa data impossível", () => {
    expect(() => lerData("2026-02-31", "d")).toThrow("não é uma data válida")
  })
})

describe("outros campos", () => {
  it("telefone fica só com dígitos", () => {
    expect(lerTelefone("(83) 98888-7777")).toBe("83988887777")
    expect(() => lerTelefone("9999")).toThrow()
  })
  it("tags: tira #, passa para minúsculas e remove repetidas", () => {
    expect(lerTags(["#Desenho", "desenho", " Música "])).toEqual(["desenho", "música"])
    expect(() => lerTags(["<script>"])).toThrow("Tag inválida")
  })
  it("enum aceita minúsculas e recusa valor fora da lista", () => {
    expect(lerEnum("bazar", "tipo", ["BAZAR", "APADRINHAMENTO"])).toBe("BAZAR")
    expect(() => lerEnum("feira", "tipo", ["BAZAR"])).toThrow("Use: BAZAR")
  })
  it("texto: tira espaços repetidos e confere tamanho", () => {
    expect(lerTexto("  Bazar   de  Natal ", "n")).toBe("Bazar de Natal")
    expect(() => lerTexto("ab", "n", { min: 3 })).toThrow("pelo menos 3")
  })
})
