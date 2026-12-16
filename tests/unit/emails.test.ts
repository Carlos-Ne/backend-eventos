// Testes dos templates de e-mail (conteúdo, segurança e LGPD).
import { describe, expect, it } from "vitest"
import {
  emailPagamentoConfirmadoApadrinhamento,
  emailPagamentoConfirmadoBazar,
} from "../../src/templates/emails/templates"
import { Pedido } from "../../src/models/pedido.model"
import { Evento } from "../../src/models/evento.model"

const evento = {
  id: 1,
  nome_evento: "Bazar de Natal",
  local_retirada: "Casa São Domingos Sávio",
  instrucoes_retirada: "Seg a sex, 8h às 17h",
} as Evento
const pedido = {
  id: 7,
  token: "t",
  nome_completo: "Maria <b>Silva</b>",
  email: "m@x.com",
  valor_total: 2500,
  local_retirada: "Casa São Domingos Sávio",
  itens: [{ id: 1, item_id: 1, nome_item_snapshot: "Tênis nº 37", quantidade: 1, preco_unitario: 2500 }],
} as Pedido

describe("e-mails", () => {
  it("confirmação do bazar traz local, instruções e o código do pedido", () => {
    const m = emailPagamentoConfirmadoBazar({ pedido, evento, apadrinhamento: null, linkPedido: "http://x/pedidos/t" })
    expect(m.assunto).toContain("PED-000007")
    expect(m.html).toContain("Casa São Domingos Sávio")
    expect(m.html).toContain("Seg a sex, 8h às 17h")
    expect(m.texto).toContain("R$")
  })

  it("escapa HTML vindo do usuário", () => {
    const m = emailPagamentoConfirmadoBazar({ pedido, evento, apadrinhamento: null, linkPedido: "http://x" })
    expect(m.html).not.toContain("<b>Silva</b>")
    expect(m.html).toContain("&lt;b&gt;")
  })

  it("apadrinhamento não cita o vínculo com a criança (LGPD)", () => {
    const ap = {
      codigo: "AP-001",
      nome_pedido: "Kit escolar",
      produtos_solicitados: ["Caderno"],
      codigo_crianca_core: "CORE-SECRETO",
    } as never
    const m = emailPagamentoConfirmadoApadrinhamento({ pedido, evento, apadrinhamento: ap, linkPedido: "http://x" })
    expect(m.html).toContain("AP-001")
    expect(m.html).not.toContain("CORE-SECRETO")
    expect(m.texto).not.toContain("CORE-SECRETO")
  })
})
