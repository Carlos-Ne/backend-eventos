import { Prisma, PrismaClient } from '@prisma/client';
import {
  AtualizarBazarItemDTO,
  CriarBazarItemDTO,
  ListarBazarItensFiltroDTO,
} from '../dtos/bazar-item.dto';

export class BazarItemRepository {
  constructor(private readonly prisma: PrismaClient = new PrismaClient()) {}

  async criar(data: CriarBazarItemDTO & { status: string }) {
    return this.prisma.bazarItem.create({
      data: {
        evento_id: data.evento_id,
        nome: data.nome,
        descricao: data.descricao ?? null,
        preco: data.preco,
        categoria: data.categoria,
        qualidade: data.qualidade,
        quantidade_disponivel: data.quantidade_disponivel,
        status: data.status,
      },
      include: {
        imagens: {
          include: { imagem: true },
          orderBy: { ordem: 'asc' },
        },
      },
    });
  }

  async listar(filtros: ListarBazarItensFiltroDTO = {}) {
    const where: Prisma.BazarItemWhereInput = {};

    if (filtros.evento_id !== undefined) {
      where.evento_id = filtros.evento_id;
    }
    if (filtros.categoria) {
      where.categoria = filtros.categoria;
    }
    if (filtros.status) {
      where.status = filtros.status;
    }

    return this.prisma.bazarItem.findMany({
      where,
      include: {
        imagens: {
          include: { imagem: true },
          orderBy: { ordem: 'asc' },
        },
      },
      orderBy: { criado_em: 'desc' },
    });
  }

  async buscarPorId(id: number) {
    return this.prisma.bazarItem.findUnique({
      where: { id },
      include: {
        evento: true,
        imagens: {
          include: { imagem: true },
          orderBy: { ordem: 'asc' },
        },
      },
    });
  }

  async atualizar(id: number, data: AtualizarBazarItemDTO) {
    return this.prisma.bazarItem.update({
      where: { id },
      data,
      include: {
        imagens: {
          include: { imagem: true },
          orderBy: { ordem: 'asc' },
        },
      },
    });
  }

  async remover(id: number) {
    return this.prisma.bazarItem.delete({
      where: { id },
    });
  }
}
