// REPOSITÓRIO de E-mails usando Prisma.
import { PrismaClient } from "@prisma/client"
import { EmailEnvio } from "../../models/email.model"
import { IEmailRepository, NovoEmail } from "../email.repository"

export class PrismaEmailRepository implements IEmailRepository {
  constructor(private readonly prisma: PrismaClient) {}

  enfileirar(dados: NovoEmail): Promise<EmailEnvio> {
    return this.prisma.emailEnvio.create({ data: { ...dados, status: "PENDENTE" } })
  }

  listarParaEnvio(maxTentativas: number, limite: number): Promise<EmailEnvio[]> {
    return this.prisma.emailEnvio.findMany({
      where: { status: { in: ["PENDENTE", "FALHOU"] }, tentativas: { lt: maxTentativas } },
      orderBy: { id: "asc" },
      take: limite,
    })
  }

  // UPDATE condicional: só um processo consegue mudar "tentativas" de N para N+1.
  async reservarParaEnvio(id: number, tentativasLidas: number): Promise<boolean> {
    const { count } = await this.prisma.emailEnvio.updateMany({
      where: { id, tentativas: tentativasLidas, status: { in: ["PENDENTE", "FALHOU"] } },
      data: { tentativas: { increment: 1 } },
    })
    return count === 1
  }

  async marcarEnviado(id: number, quando: Date): Promise<void> {
    await this.prisma.emailEnvio.update({
      where: { id },
      data: { status: "ENVIADO", enviado_em: quando, ultimo_erro: null },
    })
  }

  async marcarFalha(id: number, erro: string): Promise<void> {
    await this.prisma.emailEnvio.update({
      where: { id },
      data: { status: "FALHOU", ultimo_erro: erro.slice(0, 500) },
    })
  }

  listarDoPedido(pedido_id: number): Promise<EmailEnvio[]> {
    return this.prisma.emailEnvio.findMany({ where: { pedido_id }, orderBy: { id: "asc" } })
  }
}
