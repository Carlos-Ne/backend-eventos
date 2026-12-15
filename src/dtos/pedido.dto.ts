export type FormaRetirada = 'RETIRADA_LOCAL' | 'ENTREGA';
export type StatusPagamento = 'PENDENTE' | 'PAGO' | 'CANCELADO' | 'EXPIRADO';

export interface CriarPedidoItemDTO {
  item_id: number;
  quantidade: number;
}

export interface CriarPedidoDTO {
  tipo_pedido: string;
  evento_id: number;
  apadrinhamento_pedido_id?: number | null;
  nome_completo: string;
  email: string;
  telefone: string;
  forma_retirada: FormaRetirada | string;
  endereco_entrega?: string | null;
  local_retirada?: string | null;
  itens: CriarPedidoItemDTO[];
}

export interface AtualizarPagamentoPedidoDTO {
  status_pagamento: StatusPagamento | string;
  txid?: string | null;
  codigo_pix?: string | null;
  qr_code?: string | null;
  expira_em?: string | Date | null;
  data_pagamento?: string | Date | null;
}

export interface ListarPedidosFiltroDTO {
  evento_id?: number;
  status_pagamento?: string;
  email?: string;
}
