// REPOSITÓRIO de Imagem usando Prisma.
import { PrismaClient } from "@prisma/client"
import { Imagem } from "../../models/imagem.model"
import { IImagemRepository, NovaImagem } from "../imagem.repository"

export class PrismaImagemRepository implements IImagemRepository {
  constructor(private readonly prisma: PrismaClient) {}

  criar(dados: NovaImagem): Promise<Imagem> {
    return this.prisma.imagem.create({ data: dados })
  }

  buscarPorId(id: number): Promise<Imagem | null> {
    return this.prisma.imagem.findUnique({ where: { id } })
  }

  async filtrarIdsExistentes(ids: number[]): Promise<number[]> {
    if (ids.length === 0) return []
    const achadas = await this.prisma.imagem.findMany({ where: { id: { in: ids } }, select: { id: true } })
    return achadas.map((i) => i.id)
  }

  async estaEmUso(id: number): Promise<boolean> {
    const [capas, itens, obras] = await Promise.all([
      this.prisma.evento.count({ where: { imagem_capa_id: id } }),
      this.prisma.bazarItemImagem.count({ where: { imagem_id: id } }),
      this.prisma.apadrinhamentoPedidoImagem.count({ where: { imagem_id: id } }),
    ])
    return capas + itens + obras > 0
  }

  async remover(id: number): Promise<void> {
    await this.prisma.imagem.delete({ where: { id } })
  }
}
