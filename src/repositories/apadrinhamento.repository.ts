// CONTRATO do repositório de Pedido de Apadrinhamento.
import {
  AtualizarApadrinhamentoDTO,
  CriarApadrinhamentoDTO,
  FiltrosApadrinhamentoDTO,
} from "../dtos/apadrinhamento.dto"
import { ApadrinhamentoPedido, StatusApadrinhamento } from "../models/apadrinhamento.model"
import { Paginacao } from "../utils/paginacao"

export interface NovoApadrinhamento extends CriarApadrinhamentoDTO {
  evento_id: number
  codigo: string
  status: StatusApadrinhamento
}

export interface IApadrinhamentoRepository {
  criar(dados: NovoApadrinhamento): Promise<ApadrinhamentoPedido>
  listarPaginado(
    filtros: FiltrosApadrinhamentoDTO,
    paginacao: Paginacao,
  ): Promise<{ itens: ApadrinhamentoPedido[]; total: number }>
  buscarPorId(id: number): Promise<ApadrinhamentoPedido | null>
  atualizar(id: number, dados: AtualizarApadrinhamentoDTO): Promise<ApadrinhamentoPedido>
  // Muda o status SÓ SE ele ainda for `de` (proteção contra dois cliques/duas pessoas).
  mudarStatus(id: number, de: StatusApadrinhamento, para: StatusApadrinhamento): Promise<boolean>
  remover(id: number): Promise<void>
  possuiPedidos(id: number): Promise<boolean>
  // Último código usado no evento (ex.: "AP-007"), para gerar o próximo.
  ultimoCodigoDoEvento(evento_id: number): Promise<string | null>
}
