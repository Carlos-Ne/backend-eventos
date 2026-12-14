import { Prisma, PrismaClient } from '@prisma/client';
import {
  AtualizarPagamentoPedidoDTO,
  CriarPedidoDTO,
  ListarPedidosFiltroDTO,
} from '../dtos/pedido.dto';
import { AppError } from '../utils/AppError';

export class PedidoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criarComItens(data: CriarPedidoDTO) {
    return this.prisma.$transaction(async (tx) => {
      const itemIds = [...new Set(data.itens.map((i) => i.item_id))];

      const itensBanco = await tx.bazarItem.findMany({
        where: {
          id: { in: itemIds },
          evento_id: data.evento_id,
        },
      });

      if (itensBanco.length !== itemIds.length) {
        throw new AppError('Um ou mais itens não foram encontrados para este evento.', 400);
      }

      const mapaItens = new Map(itensBanco.map((item) => [item.id, item]));

      let valorTotal = 0;
      const itensParaCriar: Prisma.PedidoItemCreateWithoutPedidoInput[] = [];

      for (const itemSolicitado of data.itens) {
        if (itemSolicitado.quantidade <= 0) {
          throw new AppError(`Quantidade inválida para o item ${itemSolicitado.item_id}.`, 400);
        }

        const itemDb = mapaItens.get(itemSolicitado.item_id)!;

        if (itemDb.quantidade_disponivel < itemSolicitado.quantidade) {
          throw new AppError(`Estoque insuficiente para "${itemDb.nome}".`, 409);
        }

        valorTotal += itemDb.preco * itemSolicitado.quantidade;

        itensParaCriar.push({
          item_id: itemDb.id,
          nome_item_snapshot: itemDb.nome,
          quantidade: itemSolicitado.quantidade,
          preco_unitario: itemDb.preco,
        });

        await tx.bazarItem.update({
          where: { id: itemDb.id },
          data: {
            quantidade_disponivel: {
              decrement: itemSolicitado.quantidade,
            },
          },
        });
      }

      return tx.pedido.create({
        data: {
          tipo_pedido: data.tipo_pedido,
          evento_id: data.evento_id,
          apadrinhamento_pedido_id: data.apadrinhamento_pedido_id ?? null,
          nome_completo: data.nome_completo,
          email: data.email,
          telefone: data.telefone,
          forma_retirada: data.forma_retirada,
          endereco_entrega: data.endereco_entrega ?? null,
          local_retirada: data.local_retirada ?? null,
          valor_total: valorTotal,
          status_pagamento: 'PENDENTE',
          itens: {
            create: itensParaCriar,
          },
        },
        include: {
          itens: true,
          evento: true,
          apadrinhamento_pedido: true,
        },
      });
    });
  }

  async listar(filtros: ListarPedidosFiltroDTO = {}) {
    const where: Prisma.PedidoWhereInput = {};

    if (filtros.evento_id !== undefined) {
      where.evento_id = filtros.evento_id;
    }
    if (filtros.status_pagamento) {
      where.status_pagamento = filtros.status_pagamento;
    }
    if (filtros.email) {
      where.email = { contains: filtros.email, mode: 'insensitive' };
    }

    return this.prisma.pedido.findMany({
      where,
      include: {
        itens: true,
        evento: {
          select: { id: true, nome_evento: true, tipo_evento: true },
        },
      },
      orderBy: { criado_em: 'desc' },
    });
  }

  async buscarPorId(id: number) {
    return this.prisma.pedido.findUnique({
      where: { id },
      include: {
        itens: true,
        evento: true,
        apadrinhamento_pedido: true,
      },
    });
  }

  async atualizarPagamento(id: number, data: AtualizarPagamentoPedidoDTO) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        status_pagamento: data.status_pagamento,
        txid: data.txid,
        codigo_pix: data.codigo_pix,
        qr_code: data.qr_code,
        expira_em: data.expira_em ? new Date(data.expira_em) : undefined,
        data_pagamento: data.data_pagamento ? new Date(data.data_pagamento) : undefined,
      },
      include: {
        itens: true,
      },
    });
  }
}
