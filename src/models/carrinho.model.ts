// =================================================================
// MODEL: Carrinho
// -----------------------------------------------------------------
// O carrinho NÃO reserva estoque: é uma lista de intenção. O estoque
// só é baixado quando o pedido é criado. Por isso ele mostra avisos se
// algum item acabou enquanto estava lá.
// =================================================================
import { StatusItem } from "./bazar-item.model"

export interface CarrinhoItem {
  id: number
  item_id: number
  quantidade: number
  selecionado: boolean
  adicionado_em: Date
  item: {
    evento_id: number
    nome: string
    preco: number
    categoria: string
    qualidade: string
    quantidade_disponivel: number
    status: StatusItem
    imagem_url: string | null
  }
}

export interface Carrinho {
  id: number
  token: string
  itens: CarrinhoItem[]
  criado_em: Date
  atualizado_em: Date
}

// O que a API devolve: sem o id interno, com as contas prontas.
export interface CarrinhoResumo extends Omit<Carrinho, "id"> {
  evento_id: number | null
  total_selecionado: number
  quantidade_selecionada: number
  avisos: string[]
}
