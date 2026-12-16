// CONTRATO do repositório de Item do Bazar.
import { CriarBazarItemDTO, FiltrosBazarItemDTO } from "../dtos/bazar-item.dto"
import { BazarItem, CategoriaItem, QualidadeItem, StatusItem } from "../models/bazar-item.model"
import { Paginacao } from "../utils/paginacao"

export interface NovoBazarItem extends CriarBazarItemDTO {
  evento_id: number
  status: StatusItem
}

export interface DadosAtualizacaoBazarItem {
  nome?: string
  descricao?: string | null
  preco?: number
  categoria?: CategoriaItem
  qualidade?: QualidadeItem
  quantidade_disponivel?: number
  status?: StatusItem
  imagem_ids?: number[]
}

export interface IBazarItemRepository {
  criar(dados: NovoBazarItem): Promise<BazarItem>
  listarPaginado(filtros: FiltrosBazarItemDTO, paginacao: Paginacao): Promise<{ itens: BazarItem[]; total: number }>
  buscarPorId(id: number): Promise<BazarItem | null>
  buscarPorIds(ids: number[]): Promise<BazarItem[]>
  atualizar(id: number, dados: DadosAtualizacaoBazarItem): Promise<BazarItem>
  remover(id: number): Promise<void>
  // Já foi vendido alguma vez? (pedido guarda o item: não pode apagar)
  possuiPedidos(id: number): Promise<boolean>
}
