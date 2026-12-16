// REPOSITÓRIO de Carrinho usando Prisma.
import { Prisma, PrismaClient } from "@prisma/client"
import { Carrinho, CarrinhoItem } from "../../models/carrinho.model"
import { ICarrinhoRepository } from "../carrinho.repository"

const incluirItem = {
  item: {
    include: {
      // Só a primeira foto, para a miniatura da tela do carrinho.
      imagens: { take: 1, orderBy: { ordem: "asc" }, include: { imagem: { select: { url_imagem: true } } } },
    },
  },
} satisfies Prisma.CarrinhoItemInclude
type LinhaDoBanco = Prisma.CarrinhoItemGetPayload<{ include: typeof incluirItem }>

function linhaParaModel(ci: LinhaDoBanco): CarrinhoItem {
  return {
    id: ci.id,
    item_id: ci.item_id,
    quantidade: ci.quantidade,
    selecionado: ci.selecionado,
    adicionado_em: ci.adicionado_em,
    item: {
      evento_id: ci.item.evento_id,
      nome: ci.item.nome,
      preco: ci.item.preco,
      categoria: ci.item.categoria,
      qualidade: ci.item.qualidade,
      quantidade_disponivel: ci.item.quantidade_disponivel,
      status: ci.item.status,
      imagem_url: ci.item.imagens[0]?.imagem.url_imagem ?? null,
    },
  }
}

export class PrismaCarrinhoRepository implements ICarrinhoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criar(): Promise<Carrinho> {
    const c = await this.prisma.carrinho.create({ data: {} })
    return { ...c, itens: [] }
  }

  async buscarPorToken(token: string): Promise<Carrinho | null> {
    const c = await this.prisma.carrinho.findUnique({
      where: { token },
      include: { itens: { include: incluirItem, orderBy: { adicionado_em: "asc" } } },
    })
    return c ? { ...c, itens: c.itens.map(linhaParaModel) } : null
  }

  async adicionarItem(carrinho_id: number, item_id: number, quantidade: number): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.carrinhoItem.create({ data: { carrinho_id, item_id, quantidade } }),
      this.tocar(carrinho_id),
    ])
  }

  async atualizarItem(carrinho_item_id: number, dados: { quantidade?: number; selecionado?: boolean }): Promise<void> {
    const ci = await this.prisma.carrinhoItem.update({ where: { id: carrinho_item_id }, data: dados })
    await this.tocar(ci.carrinho_id)
  }

  async marcarTodos(carrinho_id: number, selecionado: boolean): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.carrinhoItem.updateMany({ where: { carrinho_id }, data: { selecionado } }),
      this.tocar(carrinho_id),
    ])
  }

  async removerItem(carrinho_item_id: number): Promise<void> {
    const ci = await this.prisma.carrinhoItem.delete({ where: { id: carrinho_item_id } })
    await this.tocar(ci.carrinho_id)
  }

  async removerSelecionados(carrinho_id: number): Promise<number> {
    const [r] = await this.prisma.$transaction([
      this.prisma.carrinhoItem.deleteMany({ where: { carrinho_id, selecionado: true } }),
      this.tocar(carrinho_id),
    ])
    return r.count
  }

  // Atualiza "atualizado_em" (útil para limpar carrinhos abandonados no futuro).
  private tocar(carrinho_id: number) {
    return this.prisma.carrinho.update({ where: { id: carrinho_id }, data: { atualizado_em: new Date() } })
  }
}
