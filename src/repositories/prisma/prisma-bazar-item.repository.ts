// REPOSITÓRIO de Item do Bazar usando Prisma.
import { Prisma, PrismaClient } from "@prisma/client"
import { FiltrosBazarItemDTO } from "../../dtos/bazar-item.dto"
import { BazarItem, OrdenacaoItem } from "../../models/bazar-item.model"
import { Paginacao } from "../../utils/paginacao"
import { DadosAtualizacaoBazarItem, IBazarItemRepository, NovoBazarItem } from "../bazar-item.repository"
import { contem, imagensNaOrdem, imagensParaModel, incluirImagensOrdenadas } from "./mapeadores"

const incluir = { imagens: incluirImagensOrdenadas } satisfies Prisma.BazarItemInclude
type ItemDoBanco = Prisma.BazarItemGetPayload<{ include: typeof incluir }>

function paraModel(i: ItemDoBanco): BazarItem {
  return { ...i, imagens: imagensParaModel(i.imagens) }
}

const ORDENACAO: Record<OrdenacaoItem, Prisma.BazarItemOrderByWithRelationInput[]> = {
  recentes: [{ criado_em: "desc" }, { id: "desc" }],
  menor_preco: [{ preco: "asc" }, { id: "asc" }],
  maior_preco: [{ preco: "desc" }, { id: "asc" }],
  nome: [{ nome: "asc" }, { id: "asc" }],
}

export class PrismaBazarItemRepository implements IBazarItemRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criar(dados: NovoBazarItem): Promise<BazarItem> {
    const { imagem_ids, descricao, ...campos } = dados
    const item = await this.prisma.bazarItem.create({
      data: { ...campos, descricao: descricao ?? null, imagens: { create: imagensNaOrdem(imagem_ids ?? []) } },
      include: incluir,
    })
    return paraModel(item)
  }

  async listarPaginado(f: FiltrosBazarItemDTO, p: Paginacao) {
    const where: Prisma.BazarItemWhereInput = {
      evento_id: f.evento_id,
      categoria: f.categorias ? { in: f.categorias } : undefined,
      qualidade: f.qualidades ? { in: f.qualidades } : undefined,
      status: f.status ? { in: f.status } : undefined,
      preco:
        f.preco_min !== undefined || f.preco_max !== undefined ? { gte: f.preco_min, lte: f.preco_max } : undefined,
      OR: f.busca ? [{ nome: contem(f.busca) }, { descricao: contem(f.busca) }] : undefined,
    }
    // Contagem e página na mesma ida ao banco.
    const [total, itens] = await this.prisma.$transaction([
      this.prisma.bazarItem.count({ where }),
      this.prisma.bazarItem.findMany({
        where,
        include: incluir,
        orderBy: ORDENACAO[f.ordenar ?? "recentes"],
        skip: p.skip,
        take: p.take,
      }),
    ])
    return { total, itens: itens.map(paraModel) }
  }

  async buscarPorId(id: number): Promise<BazarItem | null> {
    const item = await this.prisma.bazarItem.findUnique({ where: { id }, include: incluir })
    return item ? paraModel(item) : null
  }

  async buscarPorIds(ids: number[]): Promise<BazarItem[]> {
    const itens = await this.prisma.bazarItem.findMany({ where: { id: { in: ids } }, include: incluir })
    return itens.map(paraModel)
  }

  async atualizar(id: number, dados: DadosAtualizacaoBazarItem): Promise<BazarItem> {
    const { imagem_ids, ...campos } = dados
    const item = await this.prisma.bazarItem.update({
      where: { id },
      data: {
        ...campos,
        // Imagens novas: apaga os vínculos antigos e cria os novos (na ordem enviada).
        ...(imagem_ids && { imagens: { deleteMany: {}, create: imagensNaOrdem(imagem_ids) } }),
      },
      include: incluir,
    })
    return paraModel(item)
  }

  async remover(id: number): Promise<void> {
    // Linhas de carrinho e vínculos de imagem caem junto (Cascade).
    await this.prisma.bazarItem.delete({ where: { id } })
  }

  async possuiPedidos(id: number): Promise<boolean> {
    return (await this.prisma.pedidoItem.count({ where: { item_id: id } })) > 0
  }
}
