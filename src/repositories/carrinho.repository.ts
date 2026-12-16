// CONTRATO do repositório de Carrinho.
import { Carrinho } from "../models/carrinho.model"

export interface ICarrinhoRepository {
  criar(): Promise<Carrinho>
  buscarPorToken(token: string): Promise<Carrinho | null>
  adicionarItem(carrinho_id: number, item_id: number, quantidade: number): Promise<void>
  atualizarItem(carrinho_item_id: number, dados: { quantidade?: number; selecionado?: boolean }): Promise<void>
  // Checkbox "Selecionar todos".
  marcarTodos(carrinho_id: number, selecionado: boolean): Promise<void>
  removerItem(carrinho_item_id: number): Promise<void>
  // Botão "Remover selecionados".
  removerSelecionados(carrinho_id: number): Promise<number>
}
