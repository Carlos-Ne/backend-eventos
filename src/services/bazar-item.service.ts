// =================================================================
// SERVICE: Item do Bazar
// -----------------------------------------------------------------
// Regras:
//  1. Item só entra em evento do tipo BAZAR que ainda esteja editável
//     (RASCUNHO ou PUBLICADO). Itens doados já chegam pela equipe de
//     Doações; aqui o admin só cadastra.
//  2. Preço em centavos, maior que zero.
//  3. DISPONIVEL/ESGOTADO acompanha a quantidade sozinho. O admin só
//     escolhe INATIVO (tirar da vitrine) ou volta para DISPONIVEL.
//  4. O cliente só vê itens DISPONIVEIS de eventos PUBLICADOS.
//  5. Item que já foi vendido não pode ser excluído (o pedido aponta
//     para ele): o certo é deixar INATIVO.
// =================================================================
import { AtualizarBazarItemDTO, CriarBazarItemDTO, FiltrosBazarItemDTO } from "../dtos/bazar-item.dto"
import { BazarItem, StatusItem, statusPelaQuantidade } from "../models/bazar-item.model"
import { IBazarItemRepository } from "../repositories/bazar-item.repository"
import { IEventoRepository } from "../repositories/evento.repository"
import { ConflitoError, NaoEncontradoError, RegraNegocioError } from "../utils/AppError"
import { Pagina, Paginacao, montarPagina } from "../utils/paginacao"
import { buscarEventoEditavelDoTipo, buscarEventoPublicoDoTipo } from "./regras-comuns"
import { VerificadorDeImagens } from "./tipos"

export class BazarItemService {
  constructor(
    private readonly itens: IBazarItemRepository,
    private readonly eventos: IEventoRepository,
    private readonly imagens: VerificadorDeImagens,
  ) {}

  // ---------------------------- Cliente ----------------------------

  // Vitrine do bazar (filtros, busca, ordenação e páginas).
  async listarPublicosDoEvento(
    evento_id: number,
    filtros: FiltrosBazarItemDTO,
    p: Paginacao,
  ): Promise<Pagina<BazarItem>> {
    await buscarEventoPublicoDoTipo(this.eventos, evento_id, "BAZAR")
    const { itens, total } = await this.itens.listarPaginado({ ...filtros, evento_id, status: ["DISPONIVEL"] }, p)
    return montarPagina(itens, total, p)
  }

  // Página do anúncio (carrossel de fotos). Esgotado ainda aparece, com o aviso.
  async buscarPublico(id: number): Promise<BazarItem> {
    const item = await this.itens.buscarPorId(id)
    if (!item || item.status === "INATIVO") throw new NaoEncontradoError("Item")
    await buscarEventoPublicoDoTipo(this.eventos, item.evento_id, "BAZAR").catch(() => {
      throw new NaoEncontradoError("Item")
    })
    return item
  }

  // ----------------------------- Admin -----------------------------

  async listarDoEvento(evento_id: number, filtros: FiltrosBazarItemDTO, p: Paginacao): Promise<Pagina<BazarItem>> {
    if (!(await this.eventos.buscarPorId(evento_id))) throw new NaoEncontradoError("Evento")
    const { itens, total } = await this.itens.listarPaginado({ ...filtros, evento_id }, p)
    return montarPagina(itens, total, p)
  }

  async buscar(id: number): Promise<BazarItem> {
    const item = await this.itens.buscarPorId(id)
    if (!item) throw new NaoEncontradoError("Item")
    return item
  }

  async criar(evento_id: number, dto: CriarBazarItemDTO): Promise<BazarItem> {
    await buscarEventoEditavelDoTipo(this.eventos, evento_id, "BAZAR")
    await this.imagens.garantirQueExistem(dto.imagem_ids ?? [])
    return this.itens.criar({
      ...dto,
      evento_id,
      status: statusPelaQuantidade("DISPONIVEL", dto.quantidade_disponivel),
    })
  }

  async atualizar(id: number, dto: AtualizarBazarItemDTO): Promise<BazarItem> {
    const item = await this.buscar(id)
    await buscarEventoEditavelDoTipo(this.eventos, item.evento_id, "BAZAR")
    if (dto.imagem_ids) await this.imagens.garantirQueExistem(dto.imagem_ids)

    const quantidade = dto.quantidade_disponivel ?? item.quantidade_disponivel
    const status = this.calcularStatus(item.status, dto.status, quantidade)
    return this.itens.atualizar(id, { ...dto, status })
  }

  async remover(id: number): Promise<void> {
    const item = await this.buscar(id)
    await buscarEventoEditavelDoTipo(this.eventos, item.evento_id, "BAZAR")
    if (await this.itens.possuiPedidos(id)) {
      throw new ConflitoError("Este item já tem pedidos e não pode ser excluído. Mude o status para INATIVO.")
    }
    await this.itens.remover(id)
  }

  // O admin pediu `pedido` (ou nada); a quantidade decide o resto.
  private calcularStatus(
    atual: StatusItem,
    pedido: "DISPONIVEL" | "INATIVO" | undefined,
    quantidade: number,
  ): StatusItem {
    if (pedido === "INATIVO") return "INATIVO"
    if (pedido === "DISPONIVEL" && quantidade === 0) {
      throw new RegraNegocioError("Não dá para deixar DISPONÍVEL um item com quantidade 0.")
    }
    const base = pedido ?? (atual === "INATIVO" ? "INATIVO" : "DISPONIVEL")
    return statusPelaQuantidade(base, quantidade)
  }
}
