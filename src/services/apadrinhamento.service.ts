// =================================================================
// SERVICE: Pedido de Apadrinhamento (campanhas como Volta às Aulas e Natal)
// -----------------------------------------------------------------
// Regras:
//  1. Só em evento do tipo APADRINHAMENTO e ainda editável.
//  2. O código (AP-001, AP-002...) é gerado em sequência por evento.
//  3. Só dá para alterar enquanto está DISPONIVEL: depois que alguém
//     escolheu, o valor e os produtos não podem mudar.
//  4. RESERVADO e APADRINHADO vêm do fluxo de pedido/pagamento. O admin
//     só faz APADRINHADO -> ENTREGUE (a Casa comprou e entregou o
//     material; o padrinho recebe um e-mail) e DISPONIVEL -> CANCELADO.
//  5. LGPD: as rotas públicas nunca devolvem `codigo_crianca_core`.
//  6. Pedido escolar que já teve pedido de pagamento não é excluído.
// =================================================================
import {
  AtualizarApadrinhamentoDTO,
  CriarApadrinhamentoDTO,
  FiltrosApadrinhamentoDTO,
} from "../dtos/apadrinhamento.dto"
import {
  ApadrinhamentoPedido,
  ApadrinhamentoPublico,
  StatusApadrinhamento,
  paraPublico,
} from "../models/apadrinhamento.model"
import { IApadrinhamentoRepository } from "../repositories/apadrinhamento.repository"
import { IEventoRepository } from "../repositories/evento.repository"
import { ConflitoError, NaoEncontradoError, RegraNegocioError } from "../utils/AppError"
import { Pagina, Paginacao, montarPagina } from "../utils/paginacao"
import { buscarEventoEditavelDoTipo, buscarEventoPublicoDoTipo } from "./regras-comuns"
import { NotificadorDeApadrinhamento, VerificadorDeImagens } from "./tipos"

export class ApadrinhamentoService {
  constructor(
    private readonly apadrinhamentos: IApadrinhamentoRepository,
    private readonly eventos: IEventoRepository,
    private readonly imagens: VerificadorDeImagens,
    private readonly notificador: NotificadorDeApadrinhamento,
  ) {}

  // ---------------------------- Cliente ----------------------------

  // "Escolha um pedido para apadrinhar" (abas Disponíveis / Já apadrinhados).
  async listarPublicosDoEvento(
    evento_id: number,
    filtros: FiltrosApadrinhamentoDTO,
    p: Paginacao,
  ): Promise<Pagina<ApadrinhamentoPublico>> {
    await buscarEventoPublicoDoTipo(this.eventos, evento_id, "APADRINHAMENTO")
    const { itens, total } = await this.apadrinhamentos.listarPaginado({ ...filtros, evento_id }, p)
    return montarPagina(itens.map(paraPublico), total, p)
  }

  async buscarPublico(id: number): Promise<ApadrinhamentoPublico> {
    const ap = await this.apadrinhamentos.buscarPorId(id)
    if (!ap || ap.status === "CANCELADO") throw new NaoEncontradoError("Pedido escolar")
    await buscarEventoPublicoDoTipo(this.eventos, ap.evento_id, "APADRINHAMENTO").catch(() => {
      throw new NaoEncontradoError("Pedido escolar")
    })
    return paraPublico(ap)
  }

  // ----------------------------- Admin -----------------------------

  async listarDoEvento(evento_id: number, filtros: FiltrosApadrinhamentoDTO, p: Paginacao) {
    if (!(await this.eventos.buscarPorId(evento_id))) throw new NaoEncontradoError("Evento")
    const { itens, total } = await this.apadrinhamentos.listarPaginado({ ...filtros, evento_id }, p)
    return montarPagina(itens, total, p)
  }

  async buscar(id: number): Promise<ApadrinhamentoPedido> {
    const ap = await this.apadrinhamentos.buscarPorId(id)
    if (!ap) throw new NaoEncontradoError("Pedido escolar")
    return ap
  }

  async criar(evento_id: number, dto: CriarApadrinhamentoDTO): Promise<ApadrinhamentoPedido> {
    await buscarEventoEditavelDoTipo(this.eventos, evento_id, "APADRINHAMENTO")
    await this.imagens.garantirQueExistem(dto.imagem_ids ?? [])

    const codigo = await this.proximoCodigo(evento_id)
    return this.apadrinhamentos.criar({ ...dto, evento_id, codigo, status: "DISPONIVEL" })
  }

  async atualizar(id: number, dto: AtualizarApadrinhamentoDTO): Promise<ApadrinhamentoPedido> {
    const ap = await this.buscar(id)
    await buscarEventoEditavelDoTipo(this.eventos, ap.evento_id, "APADRINHAMENTO")
    if (ap.status !== "DISPONIVEL") {
      throw new RegraNegocioError(`Pedido escolar ${ap.status} não pode ser alterado.`)
    }
    if (dto.imagem_ids) await this.imagens.garantirQueExistem(dto.imagem_ids)
    return this.apadrinhamentos.atualizar(id, dto)
  }

  // A Casa comprou e entregou o material. O padrinho recebe um e-mail.
  async entregar(id: number): Promise<ApadrinhamentoPedido> {
    const ap = await this.mudarStatus(id, "APADRINHADO", "ENTREGUE")
    await this.notificador.apadrinhamentoEntregue(id).catch((e) => console.error("[apadrinhamento] e-mail:", e))
    return ap
  }

  cancelar(id: number): Promise<ApadrinhamentoPedido> {
    return this.mudarStatus(id, "DISPONIVEL", "CANCELADO")
  }

  async remover(id: number): Promise<void> {
    const ap = await this.buscar(id)
    await buscarEventoEditavelDoTipo(this.eventos, ap.evento_id, "APADRINHAMENTO")
    if (await this.apadrinhamentos.possuiPedidos(id)) {
      throw new ConflitoError('Este pedido escolar já teve pagamento iniciado e não pode ser excluído. Use "cancelar".')
    }
    await this.apadrinhamentos.remover(id)
  }

  private async mudarStatus(id: number, de: StatusApadrinhamento, para: StatusApadrinhamento) {
    const ap = await this.buscar(id)
    if (!(await this.apadrinhamentos.mudarStatus(id, de, para))) {
      throw new RegraNegocioError(`Só pedido escolar ${de} pode virar ${para} (situação atual: ${ap.status}).`)
    }
    return this.buscar(id)
  }

  // "AP-007" -> "AP-008". Nenhum ainda -> "AP-001".
  private async proximoCodigo(evento_id: number): Promise<string> {
    const ultimo = await this.apadrinhamentos.ultimoCodigoDoEvento(evento_id)
    const numero = ultimo ? Number(ultimo.replace(/\D/g, "")) || 0 : 0
    return `AP-${String(numero + 1).padStart(3, "0")}`
  }
}
