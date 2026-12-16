// =================================================================
// MODEL: Pedido (compra no bazar OU apadrinhamento) — pago por Pix
// -----------------------------------------------------------------
//   PENDENTE ──pagou──────────> PAGO
//      ├──cancelado──────────> CANCELADO  (devolve estoque / libera o pedido escolar)
//      └──passou do prazo────> EXPIRADO   (devolve estoque / libera o pedido escolar)
//   PAGO ──estorno no Asaas──> ESTORNADO
// =================================================================
import { TipoEvento } from "./evento.model"

export type TipoPedido = TipoEvento

export const FORMAS_RETIRADA = ["RETIRADA_LOCAL", "ENTREGA"] as const
export type FormaRetirada = (typeof FORMAS_RETIRADA)[number]

export const STATUS_PAGAMENTO = ["PENDENTE", "PAGO", "CANCELADO", "EXPIRADO", "ESTORNADO"] as const
export type StatusPagamento = (typeof STATUS_PAGAMENTO)[number]

// Status finais que devolvem estoque ou liberam o pedido escolar.
export type StatusDeDevolucao = "CANCELADO" | "EXPIRADO"

export const GATEWAYS_PAGAMENTO = ["ASAAS", "SIMULADO"] as const
export type GatewayPagamento = (typeof GATEWAYS_PAGAMENTO)[number]

export interface PedidoItem {
  id: number
  item_id: number
  // Nome e preço no momento da compra: mudar o item depois não muda o pedido.
  nome_item_snapshot: string
  quantidade: number
  preco_unitario: number
}

export interface Pedido {
  id: number
  token: string
  tipo_pedido: TipoPedido
  evento_id: number
  apadrinhamento_pedido_id: number | null
  nome_completo: string
  email: string
  telefone: string
  cpf: string
  forma_retirada: FormaRetirada
  endereco_entrega: string | null
  local_retirada: string | null
  valor_total: number
  status_pagamento: StatusPagamento
  gateway: GatewayPagamento
  gateway_cobranca_id: string | null
  txid: string | null
  codigo_pix: string | null
  qr_code: string | null
  expira_em: Date | null
  data_pagamento: Date | null
  retirado_em: Date | null
  observacao_interna: string | null
  itens: PedidoItem[]
  criado_em: Date
  atualizado_em: Date
}

// Código amigável para e-mail e balcão: id 42 -> "PED-000042".
export function codigoPedido(id: number): string {
  return `PED-${String(id).padStart(6, "0")}`
}

// LGPD: na tela do admin o CPF aparece mascarado. "12345678909" -> "***.456.789-**"
export function mascararCpf(cpf: string): string {
  return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`
}

// -----------------------------------------------------------------
// O que o CLIENTE vê do pedido (tela de pagamento e de confirmação).
// Nada de CPF, e-mail ou telefone: quem tem o link vê só o necessário.
// O Pix só aparece enquanto está PENDENTE; o local de retirada só
// aparece depois de PAGO (é o que o Figma mostra na confirmação).
// -----------------------------------------------------------------
export interface PedidoPublico {
  token: string
  codigo: string
  tipo_pedido: TipoPedido
  status_pagamento: StatusPagamento
  valor_total: number
  evento: { id: number; nome_evento: string }
  itens: { item_id: number; nome: string; quantidade: number; preco_unitario: number }[]
  apadrinhamento: { codigo: string; nome_pedido: string; produtos_solicitados: string[] } | null
  pix: { codigo_pix: string; qr_code_base64: string; expira_em: Date | null } | null
  data_pagamento: Date | null
  retirada: { forma: FormaRetirada; local: string | null; instrucoes: string | null; retirado_em: Date | null } | null
  pode_simular_pagamento: boolean
  criado_em: Date
}

interface ContextoPublico {
  evento: { id: number; nome_evento: string; instrucoes_retirada: string | null }
  apadrinhamento: { codigo: string; nome_pedido: string; produtos_solicitados: string[] } | null
  podeSimular: boolean
}

export function paraPedidoPublico(p: Pedido, ctx: ContextoPublico): PedidoPublico {
  const pendente = p.status_pagamento === "PENDENTE"
  return {
    token: p.token,
    codigo: codigoPedido(p.id),
    tipo_pedido: p.tipo_pedido,
    status_pagamento: p.status_pagamento,
    valor_total: p.valor_total,
    evento: { id: ctx.evento.id, nome_evento: ctx.evento.nome_evento },
    itens: p.itens.map((i) => ({
      item_id: i.item_id,
      nome: i.nome_item_snapshot,
      quantidade: i.quantidade,
      preco_unitario: i.preco_unitario,
    })),
    apadrinhamento: ctx.apadrinhamento,
    pix:
      pendente && p.codigo_pix && p.qr_code
        ? { codigo_pix: p.codigo_pix, qr_code_base64: p.qr_code, expira_em: p.expira_em }
        : null,
    data_pagamento: p.data_pagamento,
    retirada:
      p.status_pagamento === "PAGO" && p.tipo_pedido === "BAZAR"
        ? {
            forma: p.forma_retirada,
            local: p.local_retirada,
            instrucoes: ctx.evento.instrucoes_retirada,
            retirado_em: p.retirado_em,
          }
        : null,
    pode_simular_pagamento: pendente && ctx.podeSimular,
    criado_em: p.criado_em,
  }
}

// -----------------------------------------------------------------
// O que o ADMIN vê: tudo, menos o CPF completo e a imagem do QR Code
// (pesada e inútil para a gestão).
// -----------------------------------------------------------------
export type PedidoAdmin = Omit<Pedido, "cpf" | "qr_code" | "codigo_pix"> & { codigo: string; cpf_mascarado: string }

export function paraPedidoAdmin(p: Pedido): PedidoAdmin {
  const { cpf, qr_code: _qr, codigo_pix: _pix, ...resto } = p
  return { ...resto, codigo: codigoPedido(p.id), cpf_mascarado: mascararCpf(cpf) }
}
