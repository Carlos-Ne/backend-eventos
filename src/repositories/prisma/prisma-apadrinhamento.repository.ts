// REPOSITÓRIO de Pedido de Apadrinhamento usando Prisma.
import { Prisma, PrismaClient } from "@prisma/client"
import { AtualizarApadrinhamentoDTO, FiltrosApadrinhamentoDTO } from "../../dtos/apadrinhamento.dto"
import { ApadrinhamentoPedido, StatusApadrinhamento } from "../../models/apadrinhamento.model"
import { Paginacao } from "../../utils/paginacao"
import { IApadrinhamentoRepository, NovoApadrinhamento } from "../apadrinhamento.repository"
import { contem, imagensNaOrdem, imagensParaModel, incluirImagensOrdenadas } from "./mapeadores"

const incluir = {
  tags: { orderBy: { id: "asc" } },
  imagens: incluirImagensOrdenadas,
} satisfies Prisma.ApadrinhamentoPedidoInclude
type ApDoBanco = Prisma.ApadrinhamentoPedidoGetPayload<{ include: typeof incluir }>

function paraModel(a: ApDoBanco): ApadrinhamentoPedido {
  return {
    ...a,
    // A coluna é Json; sempre gravamos uma lista de textos.
    produtos_solicitados: Array.isArray(a.produtos_solicitados) ? (a.produtos_solicitados as string[]) : [],
    tags: a.tags.map((t) => t.tag),
    imagens: imagensParaModel(a.imagens),
  }
}

const tagsParaCriar = (tags: string[]) => tags.map((tag) => ({ tag }))

export class PrismaApadrinhamentoRepository implements IApadrinhamentoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criar(dados: NovoApadrinhamento): Promise<ApadrinhamentoPedido> {
    const ap = await this.prisma.apadrinhamentoPedido.create({
      data: {
        evento_id: dados.evento_id,
        codigo: dados.codigo,
        nome_pedido: dados.nome_pedido,
        produtos_solicitados: dados.produtos_solicitados,
        bilhete: dados.bilhete ?? null,
        valor: dados.valor,
        status: dados.status,
        codigo_crianca_core: dados.codigo_crianca_core ?? null,
        tags: { create: tagsParaCriar(dados.tags ?? []) },
        imagens: { create: imagensNaOrdem(dados.imagem_ids ?? []) },
      },
      include: incluir,
    })
    return paraModel(ap)
  }

  async listarPaginado(f: FiltrosApadrinhamentoDTO, p: Paginacao) {
    const busca = f.busca?.toLowerCase()
    const where: Prisma.ApadrinhamentoPedidoWhereInput = {
      evento_id: f.evento_id,
      status: f.status ? { in: f.status } : undefined,
      // "Buscar por tag ou código" (tela do Figma).
      OR: busca
        ? [{ codigo: contem(busca) }, { nome_pedido: contem(busca) }, { tags: { some: { tag: { contains: busca } } } }]
        : undefined,
    }
    const [total, itens] = await this.prisma.$transaction([
      this.prisma.apadrinhamentoPedido.count({ where }),
      this.prisma.apadrinhamentoPedido.findMany({
        where,
        include: incluir,
        orderBy: { codigo: "asc" },
        skip: p.skip,
        take: p.take,
      }),
    ])
    return { total, itens: itens.map(paraModel) }
  }

  async buscarPorId(id: number): Promise<ApadrinhamentoPedido | null> {
    const ap = await this.prisma.apadrinhamentoPedido.findUnique({ where: { id }, include: incluir })
    return ap ? paraModel(ap) : null
  }

  async atualizar(id: number, dados: AtualizarApadrinhamentoDTO): Promise<ApadrinhamentoPedido> {
    const { tags, imagem_ids, ...campos } = dados
    const ap = await this.prisma.apadrinhamentoPedido.update({
      where: { id },
      data: {
        ...campos,
        ...(tags && { tags: { deleteMany: {}, create: tagsParaCriar(tags) } }),
        ...(imagem_ids && { imagens: { deleteMany: {}, create: imagensNaOrdem(imagem_ids) } }),
      },
      include: incluir,
    })
    return paraModel(ap)
  }

  async mudarStatus(id: number, de: StatusApadrinhamento, para: StatusApadrinhamento): Promise<boolean> {
    // updateMany com o status no WHERE: só muda se ainda estiver em `de`.
    const { count } = await this.prisma.apadrinhamentoPedido.updateMany({
      where: { id, status: de },
      data: { status: para },
    })
    return count === 1
  }

  async remover(id: number): Promise<void> {
    await this.prisma.apadrinhamentoPedido.delete({ where: { id } })
  }

  async possuiPedidos(id: number): Promise<boolean> {
    return (await this.prisma.pedido.count({ where: { apadrinhamento_pedido_id: id } })) > 0
  }

  async ultimoCodigoDoEvento(evento_id: number): Promise<string | null> {
    const ultimo = await this.prisma.apadrinhamentoPedido.findFirst({
      where: { evento_id },
      orderBy: { id: "desc" },
      select: { codigo: true },
    })
    return ultimo?.codigo ?? null
  }
}
