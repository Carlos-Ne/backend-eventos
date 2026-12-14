import {
  AtualizarPagamentoPedidoDTO,
  CriarPedidoDTO,
  ListarPedidosFiltroDTO,
} from '../dtos/pedido.dto';
import { PedidoRepository } from '../repositories/pedido.repository';
import { AppError } from '../utils/AppError';

export class PedidoService {
  constructor(private readonly pedidoRepository: PedidoRepository) {}

  async criar(data: CriarPedidoDTO) {
    if (!data.nome_completo?.trim() || !data.email?.trim() || !data.telefone?.trim()) {
      throw new AppError('Nome completo, e-mail e telefone são obrigatórios.', 400);
    }

    if (!data.evento_id || !data.tipo_pedido?.trim() || !data.forma_retirada?.trim()) {
      throw new AppError('Evento, tipo de pedido e forma de retirada são obrigatórios.', 400);
    }

    if (!Array.isArray(data.itens) || data.itens.length === 0) {
      throw new AppError('O pedido deve conter ao menos um item.', 400);
    }

    return this.pedidoRepository.criarComItens(data);
  }

  async listar(filtros: ListarPedidosFiltroDTO) {
    return this.pedidoRepository.listar(filtros);
  }

  async buscarPorId(id: number) {
    const pedido = await this.pedidoRepository.buscarPorId(id);
    if (!pedido) {
      throw new AppError('Pedido não encontrado.', 404);
    }
    return pedido;
  }

  async atualizarPagamento(id: number, data: AtualizarPagamentoPedidoDTO) {
    if (!data.status_pagamento?.trim()) {
      throw new AppError('status_pagamento é obrigatório.', 400);
    }

    await this.buscarPorId(id);
    return this.pedidoRepository.atualizarPagamento(id, data);
  }
}
