// =================================================================
// SERVICE: Pedido — compra no bazar e apadrinhamento, pagos com Pix
// -----------------------------------------------------------------
// Regras:
//  1. O evento precisa estar ABERTO (publicado e dentro do período) e
//     ser do mesmo tipo do pedido.
//  2. O valor_total é SEMPRE calculado aqui, com os preços do banco.
//  3. BAZAR: os itens vêm do "Comprar agora" (itens) ou do carrinho
//     (só os marcados). Todos do mesmo evento, disponíveis e com
//     estoque. O estoque é baixado na hora em que o pedido nasce.
//  4. APADRINHAMENTO: o padrinho paga o valor; a Casa compra o material.
//     O pedido escolar fica RESERVADO até o pagamento.
//  5. Por enquanto só RETIRADA_LOCAL (decisão da equipe). O local é o
//     do evento e vai no e-mail de confirmação.
//  6. Todo pedido nasce PENDENTE com um Pix que vence em N minutos
//     (PIX_EXPIRACAO_MINUTOS). Se o Pix não puder ser gerado, o pedido
//     é cancelado na hora e o estoque volta.
//  7. Só pedido PENDENTE muda de status. CANCELADO/EXPIRADO devolvem o
//     estoque; PAGO dispara os e-mails.
//  8. Pagamento que chega DEPOIS de expirar: tenta reservar de novo; se
//     não der, a equipe é avisada para estornar.
//  9. A rota pública mostra só o necessário (LGPD); o admin vê o CPF
//     mascarado.
// =================================================================
import { CriarPedidoDTO, FiltrosPedidoDTO, LinhaPedidoDTO } from "../dtos/pedido.dto"
import { ApadrinhamentoPedido } from "../models/apadrinhamento.model"
import { EmailEnvio } from "../models/email.model"
import { Evento, eventoAceitaPedidos } from "../models/evento.model"
import {
  Pedido,
  PedidoAdmin,
  PedidoItem,
  PedidoPublico,
  codigoPedido,
  paraPedidoAdmin,
  paraPedidoPublico,
} from "../models/pedido.model"
import { IGatewayPagamento, SituacaoCobranca } from "../gateways/pagamento/pagamento.gateway"
import { IApadrinhamentoRepository } from "../repositories/apadrinhamento.repository"
import { IBazarItemRepository } from "../repositories/bazar-item.repository"
import { ICarrinhoRepository } from "../repositories/carrinho.repository"
import { IEventoRepository } from "../repositories/evento.repository"
import { IPedidoRepository } from "../repositories/pedido.repository"
import { NaoEncontradoError, RegraNegocioError, ServicoExternoError } from "../utils/AppError"
import { somarMinutos } from "../utils/datas"
import { Pagina, Paginacao, montarPagina } from "../utils/paginacao"
import { CanceladorDePedidosDoEvento, NotificadorDePedidos, Relogio } from "./tipos"

export interface OpcoesPedido {
  expiracaoMinutos: number
}

// O admin vê o histórico de e-mails do pedido (ISP: só esse método).
export interface HistoricoDeEmails {
  listarDoPedido(pedido_id: number): Promise<EmailEnvio[]>
}

// Formato do webhook do Asaas que nos interessa.
export interface EventoWebhookAsaas {
  event: string
  payment?: { id?: string }
}

type ItemNovo = Omit<PedidoItem, "id">

// Eventos do Asaas -> o que significam para nós. O resto é ignorado.
const SITUACAO_POR_EVENTO_ASAAS: Record<string, SituacaoCobranca> = {
  PAYMENT_RECEIVED: "PAGO", // Pix pago
  PAYMENT_CONFIRMED: "PAGO",
  PAYMENT_REFUNDED: "ESTORNADO",
  PAYMENT_PARTIALLY_REFUNDED: "ESTORNADO",
  PAYMENT_DELETED: "CANCELADO",
}

export class PedidoService implements CanceladorDePedidosDoEvento {
  constructor(
    private readonly pedidos: IPedidoRepository,
    private readonly eventos: IEventoRepository,
    private readonly itens: IBazarItemRepository,
    private readonly apadrinhamentos: IApadrinhamentoRepository,
    private readonly carrinhos: ICarrinhoRepository,
    private readonly gateway: IGatewayPagamento,
    private readonly notificador: NotificadorDePedidos,
    private readonly historico: HistoricoDeEmails,
    private readonly opcoes: OpcoesPedido,
    private readonly agora: Relogio = () => new Date(),
  ) {}

  // =========================== Cliente ===========================

  async criar(dto: CriarPedidoDTO): Promise<PedidoPublico> {
    const evento = await this.buscarEventoQueAceitaPedidos(dto)

    if (dto.forma_retirada !== "RETIRADA_LOCAL") {
      throw new RegraNegocioError("No momento só é possível retirar na Casa São Domingos Sávio.")
    }

    // Cada tipo monta o pedido do seu jeito (itens x pedido escolar).
    const montado =
      dto.tipo_pedido === "BAZAR" ? await this.montarBazar(dto, evento) : await this.montarApadrinhamento(dto, evento)

    // 1) Grava o pedido e reserva o estoque (transação no banco).
    const expira_em = somarMinutos(this.agora(), this.opcoes.expiracaoMinutos)
    let pedido = await this.pedidos.criarComReserva({
      tipo_pedido: dto.tipo_pedido,
      evento_id: evento.id,
      apadrinhamento_pedido_id: montado.apadrinhamento?.id ?? null,
      nome_completo: dto.nome_completo,
      email: dto.email,
      telefone: dto.telefone,
      cpf: dto.cpf,
      forma_retirada: "RETIRADA_LOCAL",
      endereco_entrega: null,
      local_retirada: dto.tipo_pedido === "BAZAR" ? evento.local_retirada : null,
      valor_total: montado.valor_total,
      gateway: this.gateway.nome,
      expira_em,
      itens: montado.itens,
      carrinho_id: montado.carrinho_id,
    })

    // 2) Gera o Pix no gateway. Se falhar, desfaz a reserva.
    try {
      const cobranca = await this.gateway.criarCobranca({
        pedido_id: pedido.id,
        codigo_pedido: codigoPedido(pedido.id),
        valor_centavos: pedido.valor_total,
        descricao: montado.descricao,
        expira_em,
        comprador: { nome: dto.nome_completo, cpf: dto.cpf, email: dto.email, telefone: dto.telefone },
      })
      pedido = await this.pedidos.registrarCobranca(pedido.id, {
        gateway_cobranca_id: cobranca.cobranca_id,
        txid: cobranca.txid,
        codigo_pix: cobranca.codigo_pix,
        qr_code: cobranca.qr_code_base64,
      })
    } catch (erro) {
      await this.pedidos.finalizar(pedido.id, "CANCELADO", this.agora())
      await this.pedidos.anotar(pedido.id, `Falha ao gerar o Pix: ${(erro as Error).message}`)
      if (erro instanceof ServicoExternoError) throw erro
      throw new ServicoExternoError("Não foi possível gerar o Pix agora. Tente novamente em instantes.")
    }

    // 3) E-mail com o Pix (vai para a fila; não atrasa a resposta).
    await this.notificar(() => this.notificador.pedidoCriado(pedido.id))
    return this.paraPublico(pedido)
  }

  // A tela de pagamento consulta esta rota até ver PAGO.
  async buscarPublico(token: string): Promise<PedidoPublico> {
    return this.paraPublico(await this.buscarPorToken(token))
  }

  // Botão "Já paguei, verificar": pergunta ao gateway na hora (útil quando
  // o webhook não chega, como no computador local).
  async verificarPagamento(token: string): Promise<PedidoPublico> {
    const pedido = await this.buscarPorToken(token)
    if (pedido.status_pagamento === "PENDENTE" && pedido.gateway_cobranca_id) {
      await this.sincronizarComGateway(pedido)
    }
    return this.buscarPublico(token)
  }

  // Botão "Simular pagamento" (só no simulador e no sandbox do Asaas).
  async simularPagamento(token: string): Promise<PedidoPublico> {
    const pedido = await this.buscarPorToken(token)
    if (!this.gateway.permiteSimularPagamento || pedido.gateway !== this.gateway.nome) {
      throw new RegraNegocioError("Simular pagamento não está disponível neste ambiente.")
    }
    if (pedido.status_pagamento !== "PENDENTE" || !pedido.gateway_cobranca_id) {
      throw new RegraNegocioError(`Este pedido não está aguardando pagamento (situação: ${pedido.status_pagamento}).`)
    }
    await this.gateway.simularPagamento(pedido.gateway_cobranca_id)
    await this.sincronizarComGateway(pedido)
    return this.buscarPublico(token)
  }

  // =========================== Webhook ===========================

  // POST /webhooks/asaas — o Asaas avisa que algo mudou numa cobrança.
  // Sempre respondemos 200 (mesmo se ignorarmos), senão o Asaas reenvia.
  // É idempotente: receber o mesmo aviso duas vezes não muda nada.
  async processarWebhookAsaas(evento: EventoWebhookAsaas): Promise<{ processado: boolean; motivo?: string }> {
    const situacao = SITUACAO_POR_EVENTO_ASAAS[evento.event]
    if (!situacao) return { processado: false, motivo: `evento ${evento.event} ignorado` }
    const cobrancaId = evento.payment?.id
    if (!cobrancaId) return { processado: false, motivo: "sem id de cobrança" }

    const pedido = await this.pedidos.buscarPorCobranca(cobrancaId)
    if (!pedido) return { processado: false, motivo: "cobrança de outro sistema" }

    await this.aplicarSituacao(pedido, situacao)
    return { processado: true }
  }

  // ============================ Admin ============================

  async listar(filtros: FiltrosPedidoDTO, p: Paginacao): Promise<Pagina<PedidoAdmin>> {
    const { itens, total } = await this.pedidos.listarPaginado(filtros, p)
    return montarPagina(itens.map(paraPedidoAdmin), total, p)
  }

  async buscarAdmin(id: number): Promise<PedidoAdmin & { emails: Omit<EmailEnvio, "corpo_html" | "corpo_texto">[] }> {
    const pedido = await this.expirarSeVenceu(await this.buscarPorId(id))
    const emails = (await this.historico.listarDoPedido(id)).map(
      ({ corpo_html: _html, corpo_texto: _texto, ...resto }) => resto,
    )
    return { ...paraPedidoAdmin(pedido), emails }
  }

  // Consulta o gateway e acerta o pedido (quando o webhook falhou).
  async sincronizar(id: number): Promise<PedidoAdmin> {
    const pedido = await this.buscarPorId(id)
    if (pedido.gateway_cobranca_id) await this.sincronizarComGateway(pedido)
    return paraPedidoAdmin(await this.buscarPorId(id))
  }

  // Confirmação manual: só para o SIMULADO (no Asaas a fonte da verdade é o Asaas).
  async confirmarManualmente(id: number): Promise<PedidoAdmin> {
    const pedido = await this.expirarSeVenceu(await this.buscarPorId(id))
    if (pedido.gateway !== "SIMULADO") {
      throw new RegraNegocioError('Pedidos do Asaas são confirmados pelo próprio Asaas. Use "sincronizar".')
    }
    if (pedido.status_pagamento !== "PENDENTE") {
      throw new RegraNegocioError(`Só pedido PENDENTE pode ser confirmado (situação: ${pedido.status_pagamento}).`)
    }
    await this.confirmarPagamento(pedido)
    return paraPedidoAdmin(await this.buscarPorId(id))
  }

  async cancelar(id: number): Promise<PedidoAdmin> {
    const pedido = await this.buscarPorId(id)
    const cancelado = await this.pedidos.finalizar(id, "CANCELADO", this.agora())
    if (!cancelado) {
      throw new RegraNegocioError(`Só pedido PENDENTE pode ser cancelado (situação: ${pedido.status_pagamento}).`)
    }
    await this.cancelarNoGateway(cancelado)
    return paraPedidoAdmin(cancelado)
  }

  // Bazar: o comprador veio buscar os itens.
  async marcarRetirado(id: number): Promise<PedidoAdmin> {
    const pedido = await this.buscarPorId(id)
    const retirado = await this.pedidos.marcarRetirado(id, this.agora())
    if (!retirado) {
      if (pedido.tipo_pedido !== "BAZAR") throw new RegraNegocioError("Apadrinhamento não tem retirada.")
      if (pedido.retirado_em) throw new RegraNegocioError("Este pedido já foi retirado.")
      throw new RegraNegocioError(`Só pedido PAGO pode ser retirado (situação: ${pedido.status_pagamento}).`)
    }
    return paraPedidoAdmin(retirado)
  }

  async reenviarConfirmacao(id: number): Promise<{ mensagem: string }> {
    const pedido = await this.buscarPorId(id)
    if (pedido.status_pagamento !== "PAGO") throw new RegraNegocioError("Só pedido PAGO tem e-mail de confirmação.")
    await this.notificador.pagamentoConfirmado(id)
    return { mensagem: "E-mail de confirmação colocado na fila de envio." }
  }

  // ===================== Usados por outras partes =====================

  async cancelarPendentesDoEvento(evento_id: number): Promise<number> {
    let total = 0
    for (const id of await this.pedidos.listarIdsPendentesDoEvento(evento_id)) {
      const cancelado = await this.pedidos.finalizar(id, "CANCELADO", this.agora())
      if (cancelado) {
        total++
        await this.cancelarNoGateway(cancelado)
      }
    }
    return total
  }

  // Agendador do server.ts (a cada minuto).
  async expirarVencidos(): Promise<number> {
    let total = 0
    for (const id of await this.pedidos.listarIdsPendentesVencidos(this.agora())) {
      if (await this.expirar(id)) total++
    }
    return total
  }

  // ======================== montagem do pedido ========================

  private async buscarEventoQueAceitaPedidos(dto: CriarPedidoDTO): Promise<Evento> {
    const evento = await this.eventos.buscarPorId(dto.evento_id)
    if (!evento || !eventoAceitaPedidos(evento, this.agora())) {
      throw new RegraNegocioError("Este evento não está aceitando pedidos no momento.")
    }
    if (evento.tipo_evento !== dto.tipo_pedido) {
      throw new RegraNegocioError(`Este evento é de ${evento.tipo_evento}, não de ${dto.tipo_pedido}.`)
    }
    return evento
  }

  private async montarBazar(dto: CriarPedidoDTO, evento: Evento) {
    const { linhas, carrinho_id } = await this.linhasDoBazar(dto)
    const encontrados = await this.itens.buscarPorIds(linhas.map((l) => l.item_id))

    const itens: ItemNovo[] = linhas.map((linha) => {
      const item = encontrados.find((i) => i.id === linha.item_id)
      if (!item || item.evento_id !== evento.id) {
        throw new RegraNegocioError(`O item ${linha.item_id} não pertence a este evento.`)
      }
      if (item.status !== "DISPONIVEL") throw new RegraNegocioError(`O item "${item.nome}" não está mais disponível.`)
      if (linha.quantidade > item.quantidade_disponivel) {
        throw new RegraNegocioError(`Só há ${item.quantidade_disponivel} unidade(s) de "${item.nome}".`)
      }
      // Snapshot: nome e preço de AGORA ficam gravados no pedido.
      return {
        item_id: item.id,
        nome_item_snapshot: item.nome,
        quantidade: linha.quantidade,
        preco_unitario: item.preco,
      }
    })

    const valor_total = itens.reduce((soma, i) => soma + i.preco_unitario * i.quantidade, 0)
    return {
      itens,
      valor_total,
      carrinho_id,
      apadrinhamento: null as ApadrinhamentoPedido | null,
      descricao: `${evento.nome_evento} - ${itens.length} item(ns)`,
    }
  }

  // "Comprar agora" manda os itens; o carrinho usa só os MARCADOS.
  private async linhasDoBazar(dto: CriarPedidoDTO): Promise<{ linhas: LinhaPedidoDTO[]; carrinho_id: number | null }> {
    if (dto.itens) return { linhas: juntarRepetidos(dto.itens), carrinho_id: null }

    const carrinho = await this.carrinhos.buscarPorToken(dto.carrinho_token!)
    if (!carrinho) throw new NaoEncontradoError("Carrinho")
    const marcados = carrinho.itens.filter((ci) => ci.selecionado)
    if (marcados.length === 0) throw new RegraNegocioError("Marque pelo menos 1 item do carrinho para finalizar.")
    return {
      linhas: marcados.map((ci) => ({ item_id: ci.item_id, quantidade: ci.quantidade })),
      carrinho_id: carrinho.id,
    }
  }

  private async montarApadrinhamento(dto: CriarPedidoDTO, evento: Evento) {
    const ap = await this.apadrinhamentos.buscarPorId(dto.apadrinhamento_pedido_id!)
    if (!ap || ap.evento_id !== evento.id)
      throw new RegraNegocioError("Este pedido escolar não pertence a este evento.")
    if (ap.status !== "DISPONIVEL")
      throw new RegraNegocioError("Este pedido escolar já foi escolhido por outra pessoa.")
    return {
      itens: [] as ItemNovo[],
      valor_total: ap.valor,
      carrinho_id: null,
      apadrinhamento: ap,
      descricao: `${evento.nome_evento} - apadrinhamento ${ap.codigo}`,
    }
  }

  // ======================== mudança de situação ========================

  private async sincronizarComGateway(pedido: Pedido): Promise<void> {
    const situacao = await this.gateway.consultarSituacao(pedido.gateway_cobranca_id!)
    await this.aplicarSituacao(pedido, situacao)
  }

  // Ponto único que traduz "o gateway disse X" em mudança no pedido.
  private async aplicarSituacao(pedido: Pedido, situacao: SituacaoCobranca): Promise<void> {
    if (situacao === "PAGO") await this.confirmarPagamento(pedido)
    else if (situacao === "ESTORNADO") await this.pedidos.marcarEstornado(pedido.id)
    else if (situacao === "CANCELADO" && pedido.status_pagamento === "PENDENTE") {
      await this.pedidos.finalizar(pedido.id, "CANCELADO", this.agora())
    }
  }

  private async confirmarPagamento(pedido: Pedido): Promise<void> {
    if (pedido.status_pagamento === "PAGO") return // aviso repetido: nada a fazer

    if (pedido.status_pagamento === "PENDENTE") {
      const pago = await this.pedidos.finalizar(pedido.id, "PAGO", this.agora())
      if (pago) {
        await this.notificar(() => this.notificador.pagamentoConfirmado(pedido.id))
        return
      }
      // Não estava mais PENDENTE (expirou no meio do caminho): cai no caso abaixo.
      pedido = await this.buscarPorId(pedido.id)
      if (pedido.status_pagamento === "PAGO") return
    }

    if (pedido.status_pagamento === "EXPIRADO" || pedido.status_pagamento === "CANCELADO") {
      const resultado = await this.pedidos.reativarComoPago(pedido.id, this.agora())
      if (resultado === "PAGO") {
        await this.pedidos.anotar(pedido.id, "Pago após o prazo; estoque reservado novamente.")
        await this.notificar(() => this.notificador.pagamentoConfirmado(pedido.id))
      } else {
        await this.pedidos.anotar(pedido.id, "Pago após o prazo e sem estoque/pedido escolar disponível: ESTORNAR.")
        await this.notificar(() => this.notificador.pagamentoForaDoPrazo(pedido.id))
      }
    }
  }

  private async expirar(id: number): Promise<boolean> {
    const expirado = await this.pedidos.finalizar(id, "EXPIRADO", this.agora())
    if (expirado) await this.cancelarNoGateway(expirado)
    return !!expirado
  }

  // Se o Pix venceu e o agendador ainda não passou, expira agora.
  private async expirarSeVenceu(pedido: Pedido): Promise<Pedido> {
    const venceu = pedido.status_pagamento === "PENDENTE" && pedido.expira_em && pedido.expira_em < this.agora()
    if (!venceu) return pedido
    await this.expirar(pedido.id)
    return this.buscarPorId(pedido.id)
  }

  // Cancela o Pix no gateway para ninguém pagar um pedido que já acabou.
  // Se falhar, só registra: o pedido já está cancelado no nosso banco.
  private async cancelarNoGateway(pedido: Pedido): Promise<void> {
    if (!pedido.gateway_cobranca_id || pedido.gateway !== this.gateway.nome) return
    try {
      await this.gateway.cancelarCobranca(pedido.gateway_cobranca_id)
    } catch (erro) {
      console.warn(`[pedido ${pedido.id}] não foi possível cancelar a cobrança no gateway:`, (erro as Error).message)
    }
  }

  // Avisos por e-mail nunca derrubam o pagamento.
  private async notificar(acao: () => Promise<void>): Promise<void> {
    try {
      await acao()
    } catch (erro) {
      console.error("[pedido] falha ao enfileirar e-mail:", erro)
    }
  }

  // ============================ consultas ============================

  private async buscarPorId(id: number): Promise<Pedido> {
    const pedido = await this.pedidos.buscarPorId(id)
    if (!pedido) throw new NaoEncontradoError("Pedido")
    return pedido
  }

  private async buscarPorToken(token: string): Promise<Pedido> {
    const pedido = await this.pedidos.buscarPorToken(token)
    if (!pedido) throw new NaoEncontradoError("Pedido")
    return this.expirarSeVenceu(pedido)
  }

  private async paraPublico(pedido: Pedido): Promise<PedidoPublico> {
    const evento = await this.eventos.buscarPorId(pedido.evento_id)
    const ap = pedido.apadrinhamento_pedido_id
      ? await this.apadrinhamentos.buscarPorId(pedido.apadrinhamento_pedido_id)
      : null
    return paraPedidoPublico(pedido, {
      evento: evento ?? { id: pedido.evento_id, nome_evento: "", instrucoes_retirada: null },
      apadrinhamento: ap
        ? { codigo: ap.codigo, nome_pedido: ap.nome_pedido, produtos_solicitados: ap.produtos_solicitados }
        : null,
      podeSimular: this.gateway.permiteSimularPagamento && pedido.gateway === this.gateway.nome,
    })
  }
}

// [{item 1, qtd 2}, {item 1, qtd 1}] -> [{item 1, qtd 3}]
function juntarRepetidos(linhas: LinhaPedidoDTO[]): LinhaPedidoDTO[] {
  const mapa = new Map<number, number>()
  for (const l of linhas) mapa.set(l.item_id, (mapa.get(l.item_id) ?? 0) + l.quantidade)
  return [...mapa].map(([item_id, quantidade]) => ({ item_id, quantidade }))
}
