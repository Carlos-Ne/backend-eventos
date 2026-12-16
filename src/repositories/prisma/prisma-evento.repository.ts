// =================================================================
// REPOSITÓRIO de Evento usando Prisma (implementação real)
// -----------------------------------------------------------------
// ÚNICA camada que fala com o banco. Não decide regra nenhuma:
// só busca, grava e converte a linha do banco no model.
// =================================================================
import { Prisma, PrismaClient } from "@prisma/client"
import { FiltrosEventoDTO } from "../../dtos/evento.dto"
import { Evento, ResumoEvento } from "../../models/evento.model"
import { DadosAtualizacaoEvento, IEventoRepository, NovoEvento } from "../evento.repository"

const incluir = { imagem_capa: { select: { id: true, url_imagem: true } } } satisfies Prisma.EventoInclude
type EventoDoBanco = Prisma.EventoGetPayload<{ include: typeof incluir }>

function paraModel(e: EventoDoBanco): Evento {
  const { imagem_capa, ...resto } = e
  return { ...resto, imagem_capa: imagem_capa ? { ...imagem_capa, ordem: 1 } : null }
}

function resumoVazio(): ResumoEvento {
  return {
    itens_total: 0,
    itens_disponiveis: 0,
    apadrinhamentos_total: 0,
    apadrinhamentos_disponiveis: 0,
    apadrinhamentos_concluidos: 0,
    pedidos_pagos: 0,
    valor_arrecadado: 0,
  }
}

export class PrismaEventoRepository implements IEventoRepository {
  // Recebe o PrismaClient pronto (não faz `new PrismaClient()` aqui).
  constructor(private readonly prisma: PrismaClient) {}

  async criar(dados: NovoEvento): Promise<Evento> {
    const evento = await this.prisma.evento.create({
      data: {
        tipo_evento: dados.tipo_evento,
        nome_evento: dados.nome_evento,
        descricao: dados.descricao ?? null,
        data_inicio: dados.data_inicio,
        data_fim: dados.data_fim,
        status_evento: dados.status_evento,
        imagem_capa_id: dados.imagem_capa_id ?? null,
        local_retirada: dados.local_retirada ?? null,
        instrucoes_retirada: dados.instrucoes_retirada ?? null,
        criado_por_usuario_id: dados.criado_por_usuario_id,
      },
      include: incluir,
    })
    return paraModel(evento)
  }

  async listar(filtros: FiltrosEventoDTO): Promise<Evento[]> {
    const eventos = await this.prisma.evento.findMany({
      where: { tipo_evento: filtros.tipo_evento, status_evento: filtros.status_evento },
      include: incluir,
      orderBy: [{ data_inicio: "desc" }, { id: "desc" }],
    })
    return eventos.map(paraModel)
  }

  async buscarPorId(id: number): Promise<Evento | null> {
    const evento = await this.prisma.evento.findUnique({ where: { id }, include: incluir })
    return evento ? paraModel(evento) : null
  }

  async atualizar(id: number, dados: DadosAtualizacaoEvento): Promise<Evento> {
    // `undefined` = não mexe no campo; `null` = apaga o valor.
    const evento = await this.prisma.evento.update({ where: { id }, data: dados, include: incluir })
    return paraModel(evento)
  }

  async removerComConteudo(id: number): Promise<void> {
    // $transaction com lista: ou apaga tudo, ou nada.
    // Imagens, tags e linhas de carrinho caem junto (onDelete: Cascade).
    await this.prisma.$transaction([
      this.prisma.bazarItem.deleteMany({ where: { evento_id: id } }),
      this.prisma.apadrinhamentoPedido.deleteMany({ where: { evento_id: id } }),
      this.prisma.evento.delete({ where: { id } }),
    ])
  }

  async resumos(ids: number[]): Promise<Map<number, ResumoEvento>> {
    const mapa = new Map<number, ResumoEvento>(ids.map((id) => [id, resumoVazio()]))
    if (ids.length === 0) return mapa

    // groupBy = SELECT evento_id, status, COUNT(*) ... GROUP BY evento_id, status
    const [itens, aps, pedidos] = await Promise.all([
      this.prisma.bazarItem.groupBy({
        by: ["evento_id", "status"],
        where: { evento_id: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.apadrinhamentoPedido.groupBy({
        by: ["evento_id", "status"],
        where: { evento_id: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.pedido.groupBy({
        by: ["evento_id"],
        where: { evento_id: { in: ids }, status_pagamento: "PAGO" },
        _count: { _all: true },
        _sum: { valor_total: true },
      }),
    ])

    for (const g of itens) {
      const r = mapa.get(g.evento_id)!
      r.itens_total += g._count._all
      if (g.status === "DISPONIVEL") r.itens_disponiveis += g._count._all
    }
    for (const g of aps) {
      const r = mapa.get(g.evento_id)!
      if (g.status !== "CANCELADO") r.apadrinhamentos_total += g._count._all
      if (g.status === "DISPONIVEL") r.apadrinhamentos_disponiveis += g._count._all
      if (g.status === "APADRINHADO" || g.status === "ENTREGUE") r.apadrinhamentos_concluidos += g._count._all
    }
    for (const g of pedidos) {
      const r = mapa.get(g.evento_id)!
      r.pedidos_pagos = g._count._all
      r.valor_arrecadado = g._sum.valor_total ?? 0
    }
    return mapa
  }

  async listarIdsPublicadosVencidos(agora: Date): Promise<number[]> {
    const lista = await this.prisma.evento.findMany({
      where: { status_evento: "PUBLICADO", data_fim: { lt: agora } },
      select: { id: true },
    })
    return lista.map((e) => e.id)
  }
}
