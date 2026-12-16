// =================================================================
// SERVICE: Evento — as REGRAS DE NEGÓCIO do evento
// -----------------------------------------------------------------
// Regras:
//  1. Todo evento nasce RASCUNHO (o admin vai montando pelas etapas).
//  2. data_fim não pode ser antes de data_inicio nem estar no passado.
//  3. O status só muda pelos caminhos da tabela TRANSICOES_EVENTO,
//     cada um com a sua rota (/publicar, /encerrar, /cancelar).
//  4. Para publicar (checklist da etapa 4 do Figma):
//       - prazo não pode ter acabado;
//       - BAZAR: pelo menos 1 item disponível e o local de retirada;
//       - APADRINHAMENTO: pelo menos 1 pedido escolar disponível.
//     A capa é recomendada, mas não obrigatória.
//  5. ENCERRADO e CANCELADO não são editados. O tipo nunca muda.
//  6. Só RASCUNHO pode ser excluído (publicado pode ter pedidos).
//  7. Cancelar o evento cancela os pedidos PENDENTES (o estoque volta).
//  8. O cliente só vê eventos PUBLICADOS (situação AGENDADO ou ABERTO).
//  9. Evento PUBLICADO com o prazo vencido é encerrado sozinho
//     (encerrarVencidos, chamado pelo agendador do server.ts).
//
// O service NÃO conhece HTTP (req, res) nem Prisma: recebe DTOs, aplica
// as regras e usa os repositórios pelas interfaces.
// =================================================================
import { AtualizarEventoDTO, CriarEventoDTO, FiltrosEventoDTO } from "../dtos/evento.dto"
import {
  Evento,
  EventoComResumo,
  STATUS_EVENTO_EDITAVEL,
  StatusEvento,
  TipoEvento,
  calcularSituacao,
  podeMudarStatusEvento,
} from "../models/evento.model"
import { UsuarioAutenticado } from "../models/usuario.model"
import { IEventoRepository } from "../repositories/evento.repository"
import { NaoEncontradoError, RegraNegocioError } from "../utils/AppError"
import { CanceladorDePedidosDoEvento, Relogio, VerificadorDeImagens } from "./tipos"

export interface ItemChecklist {
  texto: string
  ok: boolean
  obrigatorio: boolean
}

export interface RevisaoPublicacao {
  pode_publicar: boolean
  checklist: ItemChecklist[]
}

export class EventoService {
  constructor(
    private readonly eventos: IEventoRepository,
    private readonly imagens: VerificadorDeImagens,
    private readonly pedidos: CanceladorDePedidosDoEvento,
    private readonly agora: Relogio = () => new Date(),
  ) {}

  // ---------------------------- Cliente ----------------------------

  // "Eventos abertos" (tela inicial do cliente).
  async listarPublicos(tipo_evento?: TipoEvento): Promise<EventoComResumo[]> {
    const publicados = await this.eventos.listar({ tipo_evento, status_evento: "PUBLICADO" })
    const comResumo = await this.comResumo(publicados)
    return comResumo.filter((e) => e.situacao === "ABERTO" || e.situacao === "AGENDADO")
  }

  async buscarPublico(id: number): Promise<EventoComResumo> {
    const evento = await this.eventos.buscarPorId(id)
    if (!evento || evento.status_evento !== "PUBLICADO") throw new NaoEncontradoError("Evento")
    return (await this.comResumo([evento]))[0]
  }

  // ----------------------------- Admin -----------------------------

  async listar(filtros: FiltrosEventoDTO): Promise<EventoComResumo[]> {
    return this.comResumo(await this.eventos.listar(filtros))
  }

  async buscar(id: number): Promise<EventoComResumo> {
    return (await this.comResumo([await this.buscarEvento(id)]))[0]
  }

  async criar(dto: CriarEventoDTO, usuario: UsuarioAutenticado): Promise<EventoComResumo> {
    this.validarDatas(dto.data_inicio, dto.data_fim)
    if (dto.imagem_capa_id) await this.imagens.garantirQueExistem([dto.imagem_capa_id])

    const evento = await this.eventos.criar({ ...dto, status_evento: "RASCUNHO", criado_por_usuario_id: usuario.id })
    return (await this.comResumo([evento]))[0]
  }

  async atualizar(id: number, dto: AtualizarEventoDTO): Promise<EventoComResumo> {
    const evento = await this.buscarEvento(id)
    this.garantirEditavel(evento)

    // Confere as datas juntando o que veio com o que já existe.
    this.validarDatas(dto.data_inicio ?? evento.data_inicio, dto.data_fim ?? evento.data_fim)
    if (dto.imagem_capa_id) await this.imagens.garantirQueExistem([dto.imagem_capa_id])

    // Bazar publicado não pode ficar sem local de retirada (vai no e-mail).
    if (evento.status_evento === "PUBLICADO" && evento.tipo_evento === "BAZAR" && dto.local_retirada === null) {
      throw new RegraNegocioError("O bazar publicado precisa de um local de retirada.")
    }

    const atualizado = await this.eventos.atualizar(id, dto)
    return (await this.comResumo([atualizado]))[0]
  }

  // Etapa 4 do Figma ("Revisão do evento"): mostra o que falta para publicar.
  async revisao(id: number): Promise<RevisaoPublicacao> {
    const evento = await this.buscar(id)
    return this.montarChecklist(evento)
  }

  async publicar(id: number): Promise<EventoComResumo> {
    const evento = await this.buscar(id)
    this.garantirTransicao(evento, "PUBLICADO")

    const { pode_publicar, checklist } = this.montarChecklist(evento)
    if (!pode_publicar) {
      const faltando = checklist.filter((c) => c.obrigatorio && !c.ok).map((c) => c.texto)
      throw new RegraNegocioError(`Ainda não dá para publicar: ${faltando.join("; ")}.`)
    }

    const publicado = await this.eventos.atualizar(id, { status_evento: "PUBLICADO", publicado_em: this.agora() })
    return (await this.comResumo([publicado]))[0]
  }

  async encerrar(id: number): Promise<EventoComResumo> {
    const evento = await this.buscarEvento(id)
    this.garantirTransicao(evento, "ENCERRADO")
    // Pedidos já PENDENTES continuam valendo até o prazo do Pix (já estão reservados).
    const encerrado = await this.eventos.atualizar(id, { status_evento: "ENCERRADO" })
    return (await this.comResumo([encerrado]))[0]
  }

  async cancelar(id: number): Promise<{ evento: EventoComResumo; pedidos_cancelados: number }> {
    const evento = await this.buscarEvento(id)
    this.garantirTransicao(evento, "CANCELADO")

    // Primeiro muda o status (ninguém cria pedido novo), depois cancela os
    // pendentes (o estoque volta e o Pix é cancelado no gateway).
    const cancelado = await this.eventos.atualizar(id, { status_evento: "CANCELADO" })
    const pedidos_cancelados = await this.pedidos.cancelarPendentesDoEvento(id)
    return { evento: (await this.comResumo([cancelado]))[0], pedidos_cancelados }
  }

  async remover(id: number): Promise<void> {
    const evento = await this.buscarEvento(id)
    if (evento.status_evento !== "RASCUNHO") {
      throw new RegraNegocioError('Só eventos em RASCUNHO podem ser excluídos. Para tirar do ar, use "cancelar".')
    }
    await this.eventos.removerComConteudo(id)
  }

  // Chamado pelo agendador do server.ts a cada minuto.
  async encerrarVencidos(): Promise<number> {
    const ids = await this.eventos.listarIdsPublicadosVencidos(this.agora())
    for (const id of ids) await this.eventos.atualizar(id, { status_evento: "ENCERRADO" })
    return ids.length
  }

  // ------------------------ regras reutilizadas ------------------------

  private async buscarEvento(id: number): Promise<Evento> {
    const evento = await this.eventos.buscarPorId(id)
    if (!evento) throw new NaoEncontradoError("Evento")
    return evento
  }

  private async comResumo(eventos: Evento[]): Promise<EventoComResumo[]> {
    const resumos = await this.eventos.resumos(eventos.map((e) => e.id))
    const agora = this.agora()
    return eventos.map((e) => ({ ...e, situacao: calcularSituacao(e, agora), resumo: resumos.get(e.id)! }))
  }

  // Cada item mostra o que está certo ("✓ 124 produtos cadastrados") ou o
  // que falta fazer ("Cadastre pelo menos 1 produto disponível").
  private montarChecklist(evento: EventoComResumo): RevisaoPublicacao {
    const item = (ok: boolean, feito: string, falta: string, obrigatorio = true): ItemChecklist => ({
      texto: ok ? feito : falta,
      ok,
      obrigatorio,
    })
    const checklist: ItemChecklist[] = [
      item(true, "Dados do evento completos", ""),
      item(evento.data_fim > this.agora(), "Período do evento válido", "Ajuste a data de término (ela já passou)"),
    ]
    if (evento.tipo_evento === "BAZAR") {
      const n = evento.resumo.itens_disponiveis
      checklist.push(
        item(n > 0, `${n} produto(s) disponível(is) cadastrado(s)`, "Cadastre pelo menos 1 produto disponível"),
        item(!!evento.local_retirada, "Local de retirada informado", "Informe o local de retirada (vai no e-mail)"),
      )
    } else {
      const n = evento.resumo.apadrinhamentos_disponiveis
      checklist.push(
        item(n > 0, `${n} pedido(s) de apadrinhamento cadastrado(s)`, "Cadastre pelo menos 1 pedido escolar"),
      )
    }
    checklist.push(item(!!evento.imagem_capa_id, "Imagem de capa enviada", "Sem imagem de capa (recomendado)", false))

    return { pode_publicar: checklist.every((c) => c.ok || !c.obrigatorio), checklist }
  }

  private validarDatas(inicio: Date, fim: Date): void {
    if (fim < inicio) throw new RegraNegocioError("A data de término não pode ser antes da data de início.")
    if (fim < this.agora()) throw new RegraNegocioError("A data de término não pode estar no passado.")
  }

  private garantirEditavel(evento: Evento): void {
    if (!STATUS_EVENTO_EDITAVEL.includes(evento.status_evento)) {
      throw new RegraNegocioError(`Evento ${evento.status_evento} não pode mais ser alterado.`)
    }
  }

  private garantirTransicao(evento: Evento, para: StatusEvento): void {
    if (!podeMudarStatusEvento(evento.status_evento, para)) {
      throw new RegraNegocioError(`Não é possível mudar o evento de ${evento.status_evento} para ${para}.`)
    }
  }
}
