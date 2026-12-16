// =================================================================
// SERVICE: Carrinho (do bazar)
// -----------------------------------------------------------------
// Regras:
//  1. Não há login: o front cria um carrinho, guarda o TOKEN dele (no
//     localStorage) e usa nas próximas chamadas.
//  2. Só entram itens DISPONIVEIS de evento que está vendendo (ABERTO).
//  3. Um carrinho tem itens de UM evento só (o pedido é por evento).
//  4. Adicionar um item que já está lá SOMA a quantidade.
//  5. A quantidade nunca passa do estoque atual.
//  6. O total considera só os itens marcados (checkbox) e disponíveis.
//  7. O carrinho NÃO segura estoque. Se um item acabar, aparece um
//     aviso; quem confere de verdade é a criação do pedido.
// =================================================================
import { AdicionarItemCarrinhoDTO, AtualizarItemCarrinhoDTO } from "../dtos/carrinho.dto"
import { Carrinho, CarrinhoItem, CarrinhoResumo } from "../models/carrinho.model"
import { eventoAceitaPedidos } from "../models/evento.model"
import { IBazarItemRepository } from "../repositories/bazar-item.repository"
import { ICarrinhoRepository } from "../repositories/carrinho.repository"
import { IEventoRepository } from "../repositories/evento.repository"
import { NaoEncontradoError, RegraNegocioError } from "../utils/AppError"
import { Relogio } from "./tipos"

export class CarrinhoService {
  constructor(
    private readonly carrinhos: ICarrinhoRepository,
    private readonly itens: IBazarItemRepository,
    private readonly eventos: IEventoRepository,
    private readonly agora: Relogio = () => new Date(),
  ) {}

  async criar(): Promise<CarrinhoResumo> {
    return this.resumir(await this.carrinhos.criar())
  }

  async buscar(token: string): Promise<CarrinhoResumo> {
    return this.resumir(await this.buscarCarrinho(token))
  }

  async adicionarItem(token: string, dto: AdicionarItemCarrinhoDTO): Promise<CarrinhoResumo> {
    const carrinho = await this.buscarCarrinho(token)

    const item = await this.itens.buscarPorId(dto.item_id)
    if (!item || item.status !== "DISPONIVEL") throw new RegraNegocioError("Este item não está mais disponível.")

    const evento = await this.eventos.buscarPorId(item.evento_id)
    if (!evento || !eventoAceitaPedidos(evento, this.agora())) {
      throw new RegraNegocioError("Este evento não está vendendo no momento.")
    }
    if (carrinho.itens.some((ci) => ci.item.evento_id !== item.evento_id)) {
      throw new RegraNegocioError("O carrinho já tem itens de outro evento. Finalize ou remova esses itens antes.")
    }

    const linha = carrinho.itens.find((ci) => ci.item_id === item.id)
    const total = (linha?.quantidade ?? 0) + dto.quantidade
    if (total > item.quantidade_disponivel) {
      throw new RegraNegocioError(`Só há ${item.quantidade_disponivel} unidade(s) de "${item.nome}".`)
    }

    if (linha) await this.carrinhos.atualizarItem(linha.id, { quantidade: total, selecionado: true })
    else await this.carrinhos.adicionarItem(carrinho.id, item.id, dto.quantidade)
    return this.buscar(token)
  }

  async atualizarItem(token: string, carrinho_item_id: number, dto: AtualizarItemCarrinhoDTO): Promise<CarrinhoResumo> {
    const linha = await this.buscarLinha(token, carrinho_item_id)
    if (dto.quantidade !== undefined && dto.quantidade > linha.item.quantidade_disponivel) {
      throw new RegraNegocioError(`Só há ${linha.item.quantidade_disponivel} unidade(s) de "${linha.item.nome}".`)
    }
    await this.carrinhos.atualizarItem(carrinho_item_id, dto)
    return this.buscar(token)
  }

  // Checkbox "Selecionar todos".
  async marcarTodos(token: string, selecionado: boolean): Promise<CarrinhoResumo> {
    const carrinho = await this.buscarCarrinho(token)
    await this.carrinhos.marcarTodos(carrinho.id, selecionado)
    return this.buscar(token)
  }

  async removerItem(token: string, carrinho_item_id: number): Promise<CarrinhoResumo> {
    await this.buscarLinha(token, carrinho_item_id)
    await this.carrinhos.removerItem(carrinho_item_id)
    return this.buscar(token)
  }

  // Botão "Remover selecionados".
  async removerSelecionados(token: string): Promise<CarrinhoResumo> {
    const carrinho = await this.buscarCarrinho(token)
    await this.carrinhos.removerSelecionados(carrinho.id)
    return this.buscar(token)
  }

  // ----------------------------- ajudantes -----------------------------

  private async buscarCarrinho(token: string): Promise<Carrinho> {
    const carrinho = await this.carrinhos.buscarPorToken(token)
    if (!carrinho) throw new NaoEncontradoError("Carrinho")
    return carrinho
  }

  // Garante que a linha é DESTE carrinho (não dá para mexer no dos outros).
  private async buscarLinha(token: string, carrinho_item_id: number): Promise<CarrinhoItem> {
    const linha = (await this.buscarCarrinho(token)).itens.find((ci) => ci.id === carrinho_item_id)
    if (!linha) throw new NaoEncontradoError("Item do carrinho")
    return linha
  }

  // Calcula total e avisos. Função "pura": só faz contas.
  private resumir(carrinho: Carrinho): CarrinhoResumo {
    const avisos: string[] = []
    let total = 0
    let quantidade = 0
    for (const ci of carrinho.itens) {
      const disponivel = ci.item.status === "DISPONIVEL" && ci.quantidade <= ci.item.quantidade_disponivel
      if (ci.item.status !== "DISPONIVEL") avisos.push(`"${ci.item.nome}" não está mais disponível.`)
      else if (!disponivel) avisos.push(`"${ci.item.nome}": restam só ${ci.item.quantidade_disponivel} unidade(s).`)
      if (ci.selecionado && disponivel) {
        total += ci.item.preco * ci.quantidade
        quantidade += ci.quantidade
      }
    }
    const { id: _idInterno, ...publico } = carrinho
    return {
      ...publico,
      evento_id: carrinho.itens[0]?.item.evento_id ?? null,
      total_selecionado: total,
      quantidade_selecionada: quantidade,
      avisos,
    }
  }
}
