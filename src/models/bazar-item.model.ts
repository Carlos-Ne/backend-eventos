// =================================================================
// MODEL: Item do Bazar
// -----------------------------------------------------------------
// Preço em CENTAVOS: R$ 15,00 = 1500.
// =================================================================
import { ImagemResumo } from "./imagem.model"

export const CATEGORIAS_ITEM = [
  "ROUPA_INFANTIL",
  "ROUPA_ADULTA",
  "CALCADOS",
  "BRINQUEDOS_LIVROS",
  "ACESSORIOS",
  "OUTROS",
] as const
export type CategoriaItem = (typeof CATEGORIAS_ITEM)[number]

export const QUALIDADES_ITEM = ["NOVO", "BOM_ESTADO", "USADO"] as const
export type QualidadeItem = (typeof QUALIDADES_ITEM)[number]

// DISPONIVEL: tem estoque e aparece para o cliente.
// ESGOTADO:   estoque chegou a 0 (o sistema coloca sozinho).
// INATIVO:    o admin tirou da vitrine (no lugar de excluir).
export const STATUS_ITEM = ["DISPONIVEL", "ESGOTADO", "INATIVO"] as const
export type StatusItem = (typeof STATUS_ITEM)[number]

export const ORDENACOES_ITEM = ["recentes", "menor_preco", "maior_preco", "nome"] as const
export type OrdenacaoItem = (typeof ORDENACOES_ITEM)[number]

export interface BazarItem {
  id: number
  evento_id: number
  nome: string
  descricao: string | null
  preco: number
  categoria: CategoriaItem
  qualidade: QualidadeItem
  quantidade_disponivel: number
  status: StatusItem
  imagens: ImagemResumo[]
  criado_em: Date
  atualizado_em: Date
}

// DISPONIVEL/ESGOTADO é consequência da quantidade; INATIVO não muda sozinho.
export function statusPelaQuantidade(statusAtual: StatusItem, quantidade: number): StatusItem {
  if (statusAtual === "INATIVO") return "INATIVO"
  return quantidade > 0 ? "DISPONIVEL" : "ESGOTADO"
}
