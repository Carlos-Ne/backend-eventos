// =================================================================
// CONTROLLER: Webhooks (avisos automáticos vindos do Asaas)
// -----------------------------------------------------------------
// O Asaas manda o token cadastrado no painel no cabeçalho
// "asaas-access-token". Sem ele (ou errado), recusamos com 401: assim
// ninguém consegue "fingir" um pagamento chamando esta rota.
// =================================================================
import { timingSafeEqual } from "node:crypto"
import { Request, Response } from "express"
import { PedidoService } from "../services/pedido.service"
import { NaoAutenticadoError, ServicoExternoError } from "../utils/AppError"
import { lerCorpo, lerTexto } from "../utils/validacao"

// Compara sem vazar o tamanho/tempo (evita ataque de "adivinhação").
function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export class WebhookController {
  constructor(
    private readonly service: PedidoService,
    private readonly tokenEsperado: string,
  ) {}

  asaas = async (req: Request, res: Response) => {
    if (!this.tokenEsperado) {
      throw new ServicoExternoError("ASAAS_WEBHOOK_TOKEN não configurado no servidor.")
    }
    const recebido = req.header("asaas-access-token") ?? ""
    if (!iguais(recebido, this.tokenEsperado)) throw new NaoAutenticadoError("Token do webhook inválido.")

    const corpo = lerCorpo(req.body)
    const payment = corpo.payment && typeof corpo.payment === "object" ? (corpo.payment as Record<string, unknown>) : {}
    const resultado = await this.service.processarWebhookAsaas({
      event: lerTexto(corpo.event, "event", { obrigatorio: true, max: 60 })!,
      payment: { id: typeof payment.id === "string" ? payment.id : undefined },
    })
    res.status(200).json(resultado)
  }
}
