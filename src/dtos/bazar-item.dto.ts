// DTOs do Item do Bazar. Preço sempre em centavos.
import { CategoriaItem, OrdenacaoItem, QualidadeItem, StatusItem } from "../models/bazar-item.model"

// POST /admin/eventos/:eventoId/itens (o evento vem da URL)
export interface CriarBazarItemDTO {
  nome: string
  descricao?: string | null
  preco: number
  categoria: CategoriaItem
  qualidade: QualidadeItem
  quantidade_disponivel: number
  imagem_ids?: number[] // na ordem do carrossel
}

// PATCH /admin/itens/:id
// O admin escolhe só DISPONIVEL ou INATIVO. ESGOTADO é automático.
export interface AtualizarBazarItemDTO {
  nome?: string
  descricao?: string | null
  preco?: number
  categoria?: CategoriaItem
  qualidade?: QualidadeItem
  quantidade_disponivel?: number
  status?: "DISPONIVEL" | "INATIVO"
  imagem_ids?: number[] // se vier, SUBSTITUI as imagens
}

// Filtros da vitrine (tela "Bazar" do Figma) e da lista do admin.
export interface FiltrosBazarItemDTO {
  evento_id?: number
  categorias?: CategoriaItem[]
  qualidades?: QualidadeItem[]
  status?: StatusItem[]
  busca?: string
  preco_min?: number
  preco_max?: number
  ordenar?: OrdenacaoItem
}
