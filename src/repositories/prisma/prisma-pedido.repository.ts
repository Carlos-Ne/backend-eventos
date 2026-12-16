// =================================================================
// REPOSITÓRIO de Pedido usando Prisma
// -----------------------------------------------------------------
// O ponto mais delicado do sistema: duas pessoas clicando em
// "comprar" no ÚLTIMO item ao mesmo tempo.
//
// Jeito errado (condição de corrida):
//   1. A lê estoque = 1        2. B lê estoque = 1
//   3. A grava estoque = 0     4. B grava estoque = 0
//   -> os dois "compraram" a mesma peça.
//
// Jeito certo (o que fazemos): UPDATE com a condição no WHERE.
//   UPDATE bazar_itens SET quantidade_disponivel = quantidade_disponivel - 1
//   WHERE id = X AND status = 'DISPONIVEL' AND quantidade_disponivel >= 1
// O banco executa um de cada vez. O segundo encontra 0 unidades,
// atualiza 0 linhas, e nós desfazemos a transação inteira.
// O mesmo vale para reservar um pedido escolar (DISPONIVEL -> RESERVADO).
// =================================================================
import { Prisma, PrismaClient } from "@prisma/client"
import { FiltrosPedidoDTO } from "../../dtos/pedido.dto"
import { Pedido, StatusDeDevolucao } from "../../models/pedido.model"
import { ConflitoError } from "../../utils/AppError"
import { Paginacao } from "../../utils/paginacao"
import { CobrancaRegistrada, IPedidoRepository, NovoPedido, ResultadoPagamentoAtrasado } from "../pedido.repository"
import { contem } from "./mapeadores"

const incluir = {
  itens: { orderBy: { id: "asc" }, omit: { pedido_id: true } },
} satisfies Prisma.PedidoInclude

type Tx = Prisma.TransactionClient

// Erro interno só para desfazer a transação do pagamento atrasado.
class SemEstoqueParaReativar extends Error {}

export class PrismaPedidoRepository implements IPedidoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criarComReserva(dados: NovoPedido): Promise<Pedido> {
    // Tudo dentro do callback roda numa transação. Se qualquer linha
    // lançar erro, o banco desfaz (rollback) o que foi feito antes.
    return this.prisma.$transaction(async (tx) => {
      for (const linha of dados.itens) {
        await this.baixarEstoque(tx, linha.item_id, linha.quantidade, linha.nome_item_snapshot)
      }

      if (dados.apadrinhamento_pedido_id) {
        const { count } = await tx.apadrinhamentoPedido.updateMany({
          where: { id: dados.apadrinhamento_pedido_id, status: "DISPONIVEL" },
          data: { status: "RESERVADO" },
        })
        if (count === 0) {
          throw new ConflitoError("Este pedido escolar acabou de ser escolhido por outra pessoa.")
        }
      }

      const { itens, carrinho_id, ...pedido } = dados
      const criado = await tx.pedido.create({
        data: { ...pedido, status_pagamento: "PENDENTE", itens: { create: itens } },
        include: incluir,
      })

      // Os itens comprados saem do carrinho; os não marcados continuam lá.
      if (carrinho_id) {
        await tx.carrinhoItem.deleteMany({
          where: { carrinho_id, item_id: { in: itens.map((i) => i.item_id) } },
        })
      }
      return criado
    })
  }

  async registrarCobranca(id: number, cobranca: CobrancaRegistrada): Promise<Pedido> {
    return this.prisma.pedido.update({ where: { id }, data: cobranca, include: incluir })
  }

  async finalizar(id: number, para: "PAGO" | StatusDeDevolucao, agora: Date): Promise<Pedido | null> {
    return this.prisma.$transaction(async (tx) => {
      // Só muda se AINDA estiver PENDENTE: dois cliques em "confirmar" não
      // confirmam duas vezes, e "expirar" e "pagar" não acontecem os dois.
      const { count } = await tx.pedido.updateMany({
        where: { id, status_pagamento: "PENDENTE" },
        data: { status_pagamento: para, data_pagamento: para === "PAGO" ? agora : undefined },
      })
      if (count === 0) return null

      const pedido = await tx.pedido.findUniqueOrThrow({ where: { id }, include: incluir })

      if (para === "PAGO") {
        if (pedido.apadrinhamento_pedido_id) {
          await tx.apadrinhamentoPedido.updateMany({
            where: { id: pedido.apadrinhamento_pedido_id, status: "RESERVADO" },
            data: { status: "APADRINHADO" },
          })
        }
      } else {
        // CANCELADO ou EXPIRADO: devolve o que tinha sido reservado.
        for (const linha of pedido.itens) {
          await this.devolverEstoque(tx, linha.item_id, linha.quantidade)
        }
        if (pedido.apadrinhamento_pedido_id) {
          await tx.apadrinhamentoPedido.updateMany({
            where: { id: pedido.apadrinhamento_pedido_id, status: "RESERVADO" },
            data: { status: "DISPONIVEL" },
          })
        }
      }
      return pedido
    })
  }

  async reativarComoPago(id: number, agora: Date): Promise<ResultadoPagamentoAtrasado> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const pedido = await tx.pedido.findUniqueOrThrow({ where: { id }, include: incluir })
        if (pedido.status_pagamento !== "EXPIRADO" && pedido.status_pagamento !== "CANCELADO") {
          throw new SemEstoqueParaReativar()
        }
        // Tenta reservar de novo, com a mesma proteção contra corrida.
        for (const linha of pedido.itens) {
          const { count } = await tx.bazarItem.updateMany({
            where: { id: linha.item_id, status: "DISPONIVEL", quantidade_disponivel: { gte: linha.quantidade } },
            data: { quantidade_disponivel: { decrement: linha.quantidade } },
          })
          if (count === 0) throw new SemEstoqueParaReativar()
          await this.marcarEsgotadoSeZerou(tx, linha.item_id)
        }
        if (pedido.apadrinhamento_pedido_id) {
          const { count } = await tx.apadrinhamentoPedido.updateMany({
            where: { id: pedido.apadrinhamento_pedido_id, status: "DISPONIVEL" },
            data: { status: "APADRINHADO" },
          })
          if (count === 0) throw new SemEstoqueParaReativar()
        }
        await tx.pedido.update({ where: { id }, data: { status_pagamento: "PAGO", data_pagamento: agora } })
      })
      return "PAGO"
    } catch (erro) {
      if (erro instanceof SemEstoqueParaReativar) return "SEM_ESTOQUE"
      throw erro
    }
  }

  async marcarEstornado(id: number): Promise<Pedido | null> {
    const { count } = await this.prisma.pedido.updateMany({
      where: { id, status_pagamento: "PAGO" },
      data: { status_pagamento: "ESTORNADO" },
    })
    return count === 0 ? null : this.buscarPorId(id)
  }

  async marcarRetirado(id: number, agora: Date): Promise<Pedido | null> {
    const { count } = await this.prisma.pedido.updateMany({
      where: { id, status_pagamento: "PAGO", tipo_pedido: "BAZAR", retirado_em: null },
      data: { retirado_em: agora },
    })
    return count === 0 ? null : this.buscarPorId(id)
  }

  async anotar(id: number, observacao: string): Promise<void> {
    await this.prisma.pedido.update({ where: { id }, data: { observacao_interna: observacao.slice(0, 500) } })
  }

  buscarPorId(id: number): Promise<Pedido | null> {
    return this.prisma.pedido.findUnique({ where: { id }, include: incluir })
  }

  buscarPorToken(token: string): Promise<Pedido | null> {
    return this.prisma.pedido.findUnique({ where: { token }, include: incluir })
  }

  buscarPorCobranca(gateway_cobranca_id: string): Promise<Pedido | null> {
    return this.prisma.pedido.findUnique({ where: { gateway_cobranca_id }, include: incluir })
  }

  buscarPagoDoApadrinhamento(apadrinhamento_pedido_id: number): Promise<Pedido | null> {
    return this.prisma.pedido.findFirst({
      where: { apadrinhamento_pedido_id, status_pagamento: "PAGO" },
      include: incluir,
      orderBy: { id: "desc" },
    })
  }

  async listarPaginado(f: FiltrosPedidoDTO, p: Paginacao) {
    // "PED-000123" ou "123" na busca também acham pelo número do pedido.
    const numero = f.busca && /^(PED-)?0*\d+$/i.test(f.busca) ? Number(f.busca.replace(/\D/g, "")) : undefined
    const where: Prisma.PedidoWhereInput = {
      evento_id: f.evento_id,
      tipo_pedido: f.tipo_pedido,
      status_pagamento: f.status_pagamento ? { in: f.status_pagamento } : undefined,
      retirado_em: f.retirado === undefined ? undefined : f.retirado ? { not: null } : null,
      OR: f.busca
        ? [
            { nome_completo: contem(f.busca) },
            { email: contem(f.busca) },
            ...(numero && numero <= 2_147_483_647 ? [{ id: numero }] : []),
          ]
        : undefined,
    }
    const [total, itens] = await this.prisma.$transaction([
      this.prisma.pedido.count({ where }),
      this.prisma.pedido.findMany({ where, include: incluir, orderBy: { id: "desc" }, skip: p.skip, take: p.take }),
    ])
    return { total, itens }
  }

  async listarIdsPendentesVencidos(agora: Date): Promise<number[]> {
    const lista = await this.prisma.pedido.findMany({
      where: { status_pagamento: "PENDENTE", expira_em: { lt: agora } },
      select: { id: true },
    })
    return lista.map((p) => p.id)
  }

  async listarIdsPendentesDoEvento(evento_id: number): Promise<number[]> {
    const lista = await this.prisma.pedido.findMany({
      where: { evento_id, status_pagamento: "PENDENTE" },
      select: { id: true },
    })
    return lista.map((p) => p.id)
  }

  // ---------------- ajudantes de estoque (só usados aqui dentro) ----------------

  private async baixarEstoque(tx: Tx, item_id: number, quantidade: number, nome: string) {
    const { count } = await tx.bazarItem.updateMany({
      where: { id: item_id, status: "DISPONIVEL", quantidade_disponivel: { gte: quantidade } },
      data: { quantidade_disponivel: { decrement: quantidade } },
    })
    if (count === 0) throw new ConflitoError(`O item "${nome}" acabou de ser vendido ou não tem estoque suficiente.`)
    await this.marcarEsgotadoSeZerou(tx, item_id)
  }

  private async marcarEsgotadoSeZerou(tx: Tx, item_id: number) {
    await tx.bazarItem.updateMany({
      where: { id: item_id, quantidade_disponivel: 0, status: "DISPONIVEL" },
      data: { status: "ESGOTADO" },
    })
  }

  private async devolverEstoque(tx: Tx, item_id: number, quantidade: number) {
    await tx.bazarItem.update({
      where: { id: item_id },
      data: { quantidade_disponivel: { increment: quantidade } },
    })
    // Voltou a ter estoque: ESGOTADO -> DISPONIVEL (INATIVO continua INATIVO).
    await tx.bazarItem.updateMany({
      where: { id: item_id, status: "ESGOTADO", quantidade_disponivel: { gt: 0 } },
      data: { status: "DISPONIVEL" },
    })
  }
}
