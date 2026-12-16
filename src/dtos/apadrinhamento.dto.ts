// DTOs do Pedido de Apadrinhamento. Valor em centavos.
import { StatusApadrinhamento } from "../models/apadrinhamento.model"

// POST /admin/eventos/:eventoId/apadrinhamentos
// O código (AP-001, AP-002...) é gerado pelo sistema.
export interface CriarApadrinhamentoDTO {
  nome_pedido: string
  produtos_solicitados: string[]
  valor: number
  bilhete?: string | null
  tags?: string[]
  imagem_ids?: number[] // obras feitas pela criança
  codigo_crianca_core?: string | null
}

// PATCH /admin/apadrinhamentos/:id — só enquanto DISPONIVEL.
export type AtualizarApadrinhamentoDTO = Partial<CriarApadrinhamentoDTO>

export interface FiltrosApadrinhamentoDTO {
  evento_id?: number
  status?: StatusApadrinhamento[]
  busca?: string // código (AP-001) ou tag (#desenho)
}
