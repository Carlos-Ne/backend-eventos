// =================================================================
// GATEWAY SIMULADO (só desenvolvimento)
// -----------------------------------------------------------------
// Gera um Pix "copia e cola" e um QR Code com a mesma cara do real,
// mas o dinheiro não vai a lugar nenhum. O pagamento é "feito" pelo
// botão "Simular pagamento" da tela (POST /pedidos/:token/simular-pagamento).
// Bloqueado em produção (ver config/env.ts).
// =================================================================
import { randomUUID } from "node:crypto"
import QRCode from "qrcode"
import { CobrancaCriada, DadosCobranca, IGatewayPagamento, SituacaoCobranca } from "./pagamento.gateway"
import { gerarBrCode } from "./pix-brcode"

interface ConfigSimulado {
  chave: string
  nomeRecebedor: string
  cidade: string
}

export class SimuladoGateway implements IGatewayPagamento {
  readonly nome = "SIMULADO" as const
  readonly permiteSimularPagamento = true

  // Guarda em memória quais cobranças foram "pagas" ou canceladas.
  // Basta para testar; reiniciar o servidor zera (o pedido no banco não muda).
  private readonly situacoes = new Map<string, SituacaoCobranca>()

  constructor(private readonly config: ConfigSimulado) {}

  async criarCobranca(dados: DadosCobranca): Promise<CobrancaCriada> {
    const cobranca_id = `sim_${randomUUID()}`
    const txid = `EV${dados.pedido_id}X${randomUUID().replace(/-/g, "")}`.slice(0, 25).toUpperCase()
    const codigo_pix = gerarBrCode({ ...this.config, valorCentavos: dados.valor_centavos, txid })
    // "data:image/png;base64,AAAA" -> "AAAA" (mesmo formato que o Asaas devolve).
    const dataUrl = await QRCode.toDataURL(codigo_pix, { margin: 1, width: 320 })
    this.situacoes.set(cobranca_id, "PENDENTE")
    return { cobranca_id, txid, codigo_pix, qr_code_base64: dataUrl.split(",")[1] }
  }

  async consultarSituacao(cobranca_id: string): Promise<SituacaoCobranca> {
    return this.situacoes.get(cobranca_id) ?? "PENDENTE"
  }

  async cancelarCobranca(cobranca_id: string): Promise<void> {
    this.situacoes.set(cobranca_id, "CANCELADO")
  }

  async simularPagamento(cobranca_id: string): Promise<void> {
    this.situacoes.set(cobranca_id, "PAGO")
  }
}
