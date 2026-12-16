// =================================================================
// SERVICE: Notificações por e-mail
// -----------------------------------------------------------------
// Como funciona (padrão "caixa de saída"):
//   1. Quando algo acontece (pedido pago, entrega feita...), o e-mail
//      é MONTADO e GRAVADO na tabela email_envios como PENDENTE.
//   2. Logo em seguida, a fila é processada em segundo plano: cada
//      e-mail é enviado e marcado ENVIADO (ou FALHOU, com o erro).
//   3. O agendador (server.ts) tenta de novo os que falharam, até
//      EMAIL_MAX_TENTATIVAS vezes.
// Vantagens: o pagamento nunca espera o e-mail, nenhum e-mail se perde
// se o servidor de e-mail cair, e o admin vê o histórico no pedido.
//
// Quem recebe:
//   - comprador/padrinho: Pix do pedido, confirmação (com retirada) e entrega;
//   - equipe da Casa (EMAIL_EQUIPE): aviso de pedido pago e de problema.
// =================================================================
import { EmailEnvio, MensagemEmail, TipoEmail } from "../models/email.model"
import { IEnviadorDeEmail } from "../gateways/email/email.gateway"
import { IApadrinhamentoRepository } from "../repositories/apadrinhamento.repository"
import { IEmailRepository } from "../repositories/email.repository"
import { IEventoRepository } from "../repositories/evento.repository"
import { IPedidoRepository } from "../repositories/pedido.repository"
import {
  ContextoEmailPedido,
  emailApadrinhamentoEntregue,
  emailAvisoEquipe,
  emailPagamentoConfirmadoApadrinhamento,
  emailPagamentoConfirmadoBazar,
  emailPagamentoForaDoPrazo,
  emailPedidoCriado,
} from "../templates/emails/templates"
import { HistoricoDeEmails } from "./pedido.service"
import { NotificadorDeApadrinhamento, NotificadorDePedidos, Relogio } from "./tipos"

export interface OpcoesNotificacao {
  frontendUrl: string
  emailEquipe: string // vazio = equipe não recebe aviso
  maxTentativas: number
}

export class NotificacaoService implements NotificadorDePedidos, NotificadorDeApadrinhamento, HistoricoDeEmails {
  // Evita processar a fila duas vezes ao mesmo tempo (um servidor só).
  private processando: Promise<number> | null = null
  private repetir = false

  constructor(
    private readonly emails: IEmailRepository,
    private readonly enviador: IEnviadorDeEmail,
    private readonly pedidos: IPedidoRepository,
    private readonly eventos: IEventoRepository,
    private readonly apadrinhamentos: IApadrinhamentoRepository,
    private readonly opcoes: OpcoesNotificacao,
    private readonly agora: Relogio = () => new Date(),
  ) {}

  // ---------------- O que dispara cada e-mail ----------------

  async pedidoCriado(pedido_id: number): Promise<void> {
    const c = await this.contexto(pedido_id)
    await this.enfileirar(pedido_id, "PEDIDO_CRIADO", c.pedido.email, emailPedidoCriado(c))
    this.processarEmSegundoPlano()
  }

  async pagamentoConfirmado(pedido_id: number): Promise<void> {
    const c = await this.contexto(pedido_id)
    const mensagem = c.apadrinhamento ? emailPagamentoConfirmadoApadrinhamento(c) : emailPagamentoConfirmadoBazar(c)
    await this.enfileirar(pedido_id, "PAGAMENTO_CONFIRMADO", c.pedido.email, mensagem)
    if (this.opcoes.emailEquipe) {
      await this.enfileirar(pedido_id, "AVISO_EQUIPE", this.opcoes.emailEquipe, emailAvisoEquipe(c))
    }
    this.processarEmSegundoPlano()
  }

  async pagamentoForaDoPrazo(pedido_id: number): Promise<void> {
    if (!this.opcoes.emailEquipe) return
    const c = await this.contexto(pedido_id)
    await this.enfileirar(pedido_id, "PAGAMENTO_FORA_DO_PRAZO", this.opcoes.emailEquipe, emailPagamentoForaDoPrazo(c))
    this.processarEmSegundoPlano()
  }

  async apadrinhamentoEntregue(apadrinhamento_pedido_id: number): Promise<void> {
    const pedido = await this.pedidos.buscarPagoDoApadrinhamento(apadrinhamento_pedido_id)
    if (!pedido) return // entregue sem pedido pago (ex.: doação fora do sistema)
    const c = await this.contexto(pedido.id)
    await this.enfileirar(pedido.id, "APADRINHAMENTO_ENTREGUE", pedido.email, emailApadrinhamentoEntregue(c))
    this.processarEmSegundoPlano()
  }

  listarDoPedido(pedido_id: number): Promise<EmailEnvio[]> {
    return this.emails.listarDoPedido(pedido_id)
  }

  // ---------------- Fila ----------------

  // Envia os pendentes/falhos. Devolve quantos foram enviados com sucesso.
  // Envia o que estiver na fila. Se chegar e-mail novo enquanto uma rodada
  // está em andamento, faz mais uma rodada logo em seguida (sem esperar o
  // agendador de 1 minuto).
  async processarFila(): Promise<number> {
    if (this.processando) {
      this.repetir = true
      return this.processando
    }
    this.processando = (async () => {
      let total = 0
      do {
        this.repetir = false
        total += await this.enviarPendentes()
      } while (this.repetir)
      return total
    })().finally(() => {
      this.processando = null
    })
    return this.processando
  }

  // Para os testes: espera a fila terminar.
  async aguardarFila(): Promise<void> {
    while (this.processando) await this.processando
  }

  private processarEmSegundoPlano(): void {
    // setImmediate: responde ao cliente primeiro, envia logo depois.
    setImmediate(() => {
      this.processarFila().catch((erro) => console.error("[e-mail] erro ao processar a fila:", erro))
    })
  }

  private async enviarPendentes(): Promise<number> {
    const fila = await this.emails.listarParaEnvio(this.opcoes.maxTentativas, 50)
    let enviados = 0
    for (const email of fila) {
      // Outro processo já pegou este e-mail? Pula.
      if (!(await this.emails.reservarParaEnvio(email.id, email.tentativas))) continue
      try {
        await this.enviador.enviar({
          para: email.destinatario,
          assunto: email.assunto,
          html: email.corpo_html,
          texto: email.corpo_texto,
        })
        await this.emails.marcarEnviado(email.id, this.agora())
        enviados++
      } catch (erro) {
        await this.emails.marcarFalha(email.id, (erro as Error).message ?? String(erro))
        console.warn(`[e-mail ${email.id}] falhou (tentativa ${email.tentativas + 1}):`, (erro as Error).message)
      }
    }
    return enviados
  }

  private async enfileirar(pedido_id: number, tipo: TipoEmail, para: string, m: MensagemEmail): Promise<void> {
    await this.emails.enfileirar({
      pedido_id,
      tipo,
      destinatario: para,
      assunto: m.assunto,
      corpo_html: m.html,
      corpo_texto: m.texto,
    })
  }

  // Junta tudo que os templates precisam.
  private async contexto(pedido_id: number): Promise<ContextoEmailPedido> {
    const pedido = await this.pedidos.buscarPorId(pedido_id)
    if (!pedido) throw new Error(`Pedido ${pedido_id} não encontrado para e-mail.`)
    const evento = await this.eventos.buscarPorId(pedido.evento_id)
    if (!evento) throw new Error(`Evento ${pedido.evento_id} não encontrado para e-mail.`)
    const apadrinhamento = pedido.apadrinhamento_pedido_id
      ? await this.apadrinhamentos.buscarPorId(pedido.apadrinhamento_pedido_id)
      : null
    return { pedido, evento, apadrinhamento, linkPedido: `${this.opcoes.frontendUrl}/pedidos/${pedido.token}` }
  }
}
