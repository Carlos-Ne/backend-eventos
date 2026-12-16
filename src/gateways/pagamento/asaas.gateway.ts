// =================================================================
// GATEWAY ASAAS — Pix dinâmico de verdade
// -----------------------------------------------------------------
// Documentação: https://docs.asaas.com
// Fluxo para cada pedido:
//   1. acha (ou cria) o cliente pelo CPF ......... GET/POST /v3/customers
//   2. cria a cobrança Pix ....................... POST /v3/payments
//   3. pega o QR Code e o "copia e cola" ......... GET  /v3/payments/{id}/pixQrCode
// Quando a pessoa paga, o Asaas chama o nosso webhook (POST /webhooks/asaas)
// com o evento PAYMENT_RECEIVED. Como no computador local o Asaas não
// alcança a API, a tela também pode consultar a situação (GET /v3/payments/{id}).
//
// Autenticação: cabeçalho "access_token" com a chave de API.
// Sandbox: https://api-sandbox.asaas.com · Produção: https://api.asaas.com
// =================================================================
import { ServicoExternoError } from "../../utils/AppError"
import { centavosParaReais } from "../../utils/dinheiro"
import { hojeNoFuso } from "../../utils/datas"
import { CobrancaCriada, DadosCobranca, IGatewayPagamento, SituacaoCobranca } from "./pagamento.gateway"

interface ConfigAsaas {
  apiKey: string
  baseUrl: string
}

// Resposta de erro do Asaas: { errors: [{ code, description }] }
interface ErroAsaas {
  errors?: { code?: string; description?: string }[]
}

// Situações do Asaas -> situações do nosso sistema.
// Pix pago chega como RECEIVED. CONFIRMED aparece em cartão/boleto,
// mas tratamos igual por segurança.
const SITUACAO_POR_STATUS_ASAAS: Record<string, SituacaoCobranca> = {
  PENDING: "PENDENTE",
  OVERDUE: "PENDENTE",
  AWAITING_RISK_ANALYSIS: "PENDENTE",
  RECEIVED: "PAGO",
  CONFIRMED: "PAGO",
  RECEIVED_IN_CASH: "PAGO",
  REFUNDED: "ESTORNADO",
  REFUND_REQUESTED: "ESTORNADO",
  REFUND_IN_PROGRESS: "ESTORNADO",
}

export function traduzirStatusAsaas(status: string, removida = false): SituacaoCobranca {
  if (removida) return "CANCELADO"
  return SITUACAO_POR_STATUS_ASAAS[status] ?? "PENDENTE"
}

export class AsaasGateway implements IGatewayPagamento {
  readonly nome = "ASAAS" as const
  readonly permiteSimularPagamento: boolean

  constructor(private readonly config: ConfigAsaas) {
    // A rota de simular pagamento só existe no sandbox.
    this.permiteSimularPagamento = config.baseUrl.includes("sandbox")
  }

  async criarCobranca(dados: DadosCobranca): Promise<CobrancaCriada> {
    const clienteId = await this.obterCliente(dados.comprador)

    const cobranca = await this.chamar<{ id: string }>("POST", "/v3/payments", {
      customer: clienteId,
      billingType: "PIX",
      value: centavosParaReais(dados.valor_centavos),
      // O Pix vence no fim do dia; o NOSSO prazo (30 min) é controlado pelo
      // sistema, que cancela a cobrança quando o pedido expira.
      dueDate: hojeNoFuso(dados.expira_em),
      description: dados.descricao.slice(0, 500),
      externalReference: `pedido-${dados.pedido_id}`,
    })

    const qr = await this.chamar<{ encodedImage: string; payload: string }>(
      "GET",
      `/v3/payments/${encodeURIComponent(cobranca.id)}/pixQrCode`,
    )
    return { cobranca_id: cobranca.id, txid: null, codigo_pix: qr.payload, qr_code_base64: qr.encodedImage }
  }

  async consultarSituacao(cobranca_id: string): Promise<SituacaoCobranca> {
    const cobranca = await this.chamar<{ status: string; deleted?: boolean }>(
      "GET",
      `/v3/payments/${encodeURIComponent(cobranca_id)}`,
    )
    return traduzirStatusAsaas(cobranca.status, cobranca.deleted === true)
  }

  async cancelarCobranca(cobranca_id: string): Promise<void> {
    await this.chamar("DELETE", `/v3/payments/${encodeURIComponent(cobranca_id)}`)
  }

  async simularPagamento(cobranca_id: string): Promise<void> {
    if (!this.permiteSimularPagamento) {
      throw new ServicoExternoError("Simular pagamento só funciona no sandbox do Asaas.")
    }
    await this.chamar("POST", `/v3/sandbox/payment/${encodeURIComponent(cobranca_id)}/confirm`)
  }

  // ---------------- ajudantes ----------------

  // Reaproveita o cliente se o CPF já existir (o Asaas deixa duplicar).
  private async obterCliente(c: DadosCobranca["comprador"]): Promise<string> {
    const busca = await this.chamar<{ data: { id: string }[] }>("GET", `/v3/customers?cpfCnpj=${c.cpf}`)
    if (busca.data?.length) return busca.data[0].id

    const novo = await this.chamar<{ id: string }>("POST", "/v3/customers", {
      name: c.nome,
      cpfCnpj: c.cpf,
      email: c.email,
      mobilePhone: c.telefone,
      // Quem manda os e-mails é o nosso sistema, não o Asaas.
      notificationDisabled: true,
    })
    return novo.id
  }

  private async chamar<T = unknown>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
    let resposta: Response
    try {
      resposta = await fetch(`${this.config.baseUrl}${caminho}`, {
        method: metodo,
        headers: {
          access_token: this.config.apiKey,
          "Content-Type": "application/json",
          "User-Agent": "modulo-eventos-csds",
        },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        signal: AbortSignal.timeout(15_000),
      })
    } catch {
      throw new ServicoExternoError("Não foi possível falar com o Asaas agora. Tente novamente em instantes.")
    }

    const texto = await resposta.text()
    const json = texto ? (JSON.parse(texto) as T & ErroAsaas) : ({} as T & ErroAsaas)
    if (!resposta.ok) {
      const detalhe = json.errors?.[0]?.description ?? `HTTP ${resposta.status}`
      throw new ServicoExternoError(`Asaas recusou a operação: ${detalhe}`)
    }
    return json
  }
}
