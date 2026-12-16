// =================================================================
// CONTRATO do repositório de Pedido
// -----------------------------------------------------------------
// Criar e finalizar um pedido mexe em várias tabelas ao mesmo tempo
// (pedido, itens, estoque, apadrinhamento, carrinho). Isso tem que
// acontecer TUDO ou NADA, numa transação do banco. Por isso essas
// operações ficam inteiras aqui, e o service só decide SE e QUANDO.
// =================================================================
import { FiltrosPedidoDTO } from "../dtos/pedido.dto"
import {
  FormaRetirada,
  GatewayPagamento,
  Pedido,
  PedidoItem,
  StatusDeDevolucao,
  TipoPedido,
} from "../models/pedido.model"
import { Paginacao } from "../utils/paginacao"

export interface NovoPedido {
  tipo_pedido: TipoPedido
  evento_id: number
  apadrinhamento_pedido_id: number | null
  nome_completo: string
  email: string
  telefone: string
  cpf: string
  forma_retirada: FormaRetirada
  endereco_entrega: string | null
  local_retirada: string | null
  valor_total: number
  gateway: GatewayPagamento
  expira_em: Date
  itens: Omit<PedidoItem, "id">[]
  // Veio do carrinho? Os itens comprados saem dele.
  carrinho_id: number | null
}

export interface CobrancaRegistrada {
  gateway_cobranca_id: string
  txid: string | null
  codigo_pix: string
  qr_code: string
}

export type ResultadoPagamentoAtrasado = "PAGO" | "SEM_ESTOQUE"

export interface IPedidoRepository {
  // Mesma transação: baixa o estoque (ou reserva o pedido escolar) e grava
  // o pedido PENDENTE. Se faltar estoque, lança ConflitoError e nada é gravado.
  criarComReserva(dados: NovoPedido): Promise<Pedido>
  registrarCobranca(id: number, cobranca: CobrancaRegistrada): Promise<Pedido>

  // Tira o pedido de PENDENTE. PAGO marca o apadrinhamento como APADRINHADO;
  // CANCELADO/EXPIRADO devolvem estoque e liberam o pedido escolar.
  // Devolve null se o pedido já não estava PENDENTE (alguém chegou antes).
  finalizar(id: number, para: "PAGO" | StatusDeDevolucao, agora: Date): Promise<Pedido | null>

  // Pagamento que chegou DEPOIS de o pedido expirar: tenta reservar de novo.
  reativarComoPago(id: number, agora: Date): Promise<ResultadoPagamentoAtrasado>

  marcarEstornado(id: number): Promise<Pedido | null>
  marcarRetirado(id: number, agora: Date): Promise<Pedido | null>
  anotar(id: number, observacao: string): Promise<void>

  buscarPorId(id: number): Promise<Pedido | null>
  buscarPorToken(token: string): Promise<Pedido | null>
  buscarPorCobranca(gateway_cobranca_id: string): Promise<Pedido | null>
  buscarPagoDoApadrinhamento(apadrinhamento_pedido_id: number): Promise<Pedido | null>
  listarPaginado(filtros: FiltrosPedidoDTO, paginacao: Paginacao): Promise<{ itens: Pedido[]; total: number }>
  listarIdsPendentesVencidos(agora: Date): Promise<number[]>
  listarIdsPendentesDoEvento(evento_id: number): Promise<number[]>
}
