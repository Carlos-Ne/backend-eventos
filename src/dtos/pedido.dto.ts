// DTOs de Pedido.
import { FormaRetirada, StatusPagamento, TipoPedido } from "../models/pedido.model"

export interface LinhaPedidoDTO {
  item_id: number
  quantidade: number
}

// POST /pedidos — tela "Finalizar compra" do Figma.
// Repare: NÃO existe valor_total. O valor é sempre calculado no
// servidor com os preços do banco. Se viesse do navegador, dava para
// "pagar R$ 0,01" num item de R$ 100.
export interface CriarPedidoDTO {
  tipo_pedido: TipoPedido
  evento_id: number
  nome_completo: string
  email: string
  telefone: string
  cpf: string
  forma_retirada: FormaRetirada
  endereco_entrega?: string

  // BAZAR: um dos dois.
  //   itens         -> "Comprar agora" direto do anúncio
  //   carrinho_token -> finaliza os itens MARCADOS do carrinho
  itens?: LinhaPedidoDTO[]
  carrinho_token?: string

  // APADRINHAMENTO: qual pedido escolar.
  apadrinhamento_pedido_id?: number
}

export interface FiltrosPedidoDTO {
  evento_id?: number
  tipo_pedido?: TipoPedido
  status_pagamento?: StatusPagamento[]
  busca?: string // nome, e-mail ou código PED-000123
  retirado?: boolean
}
