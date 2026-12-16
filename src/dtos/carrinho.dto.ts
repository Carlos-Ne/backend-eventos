// DTOs do Carrinho.

// POST /carrinhos/:token/itens
export interface AdicionarItemCarrinhoDTO {
  item_id: number
  quantidade: number
}

// PATCH /carrinhos/:token/itens/:itemCarrinhoId (checkbox ou quantidade)
export interface AtualizarItemCarrinhoDTO {
  quantidade?: number
  selecionado?: boolean
}
