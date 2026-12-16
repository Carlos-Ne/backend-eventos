// =================================================================
// CONTRATO do gateway de pagamento (Pix)
// -----------------------------------------------------------------
// O PedidoService precisa gerar um Pix e saber se foi pago, mas NÃO
// precisa saber se quem faz isso é o Asaas, o Mercado Pago ou um
// simulador. Ele conversa só com esta interface.
//
// Hoje existem duas implementações:
//   - AsaasGateway    : Pix dinâmico de verdade (sandbox ou produção).
//   - SimuladoGateway : Pix de mentira para desenvolver sem internet.
// Trocar de uma para outra é mudar UMA variável no .env (PAGAMENTO_MODO).
// Isso é o "O", o "L" e o "D" do SOLID na prática.
// =================================================================
import { GatewayPagamento } from "../../models/pedido.model"

export interface DadosCobranca {
  pedido_id: number
  codigo_pedido: string
  valor_centavos: number
  descricao: string
  expira_em: Date
  comprador: { nome: string; cpf: string; email: string; telefone: string }
}

export interface CobrancaCriada {
  cobranca_id: string // id da cobrança no gateway (no Asaas: pay_...)
  txid: string | null
  codigo_pix: string // "copia e cola"
  qr_code_base64: string // imagem PNG do QR Code, em base64
}

// Situação da cobrança traduzida para a linguagem do nosso sistema.
export type SituacaoCobranca = "PENDENTE" | "PAGO" | "ESTORNADO" | "CANCELADO"

export interface IGatewayPagamento {
  readonly nome: GatewayPagamento
  // O botão "Simular pagamento" só existe no simulador e no sandbox do Asaas.
  readonly permiteSimularPagamento: boolean
  criarCobranca(dados: DadosCobranca): Promise<CobrancaCriada>
  consultarSituacao(cobranca_id: string): Promise<SituacaoCobranca>
  cancelarCobranca(cobranca_id: string): Promise<void>
  simularPagamento(cobranca_id: string): Promise<void>
}
