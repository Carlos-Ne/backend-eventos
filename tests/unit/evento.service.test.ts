// Testes das regras do EventoService com repositório FALSO (sem banco).
import { beforeEach, describe, expect, it } from "vitest"
import { EventoService } from "../../src/services/evento.service"
import { RegraNegocioError } from "../../src/utils/AppError"
import {
  CanceladorFalso,
  EventoRepositoryFalso,
  imagensSempreExistem,
  relogioEm,
  resumo,
  usuarioAdmin,
} from "../support/fakes"

const AGORA = "2026-12-10T12:00:00-03:00"
const bazar = {
  tipo_evento: "BAZAR" as const,
  nome_evento: "Bazar de Natal",
  data_inicio: new Date("2026-12-09T00:00:00-03:00"),
  data_fim: new Date("2026-12-24T23:59:59-03:00"),
  local_retirada: "Casa São Domingos Sávio",
}

describe("EventoService", () => {
  let repo: EventoRepositoryFalso
  let cancelador: CanceladorFalso
  let service: EventoService

  beforeEach(() => {
    repo = new EventoRepositoryFalso()
    cancelador = new CanceladorFalso()
    service = new EventoService(repo, imagensSempreExistem, cancelador, relogioEm(AGORA))
  })

  it("todo evento nasce RASCUNHO e guarda quem criou", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    expect(e.status_evento).toBe("RASCUNHO")
    expect(e.criado_por_usuario_id).toBe("u-1")
  })

  it("recusa término antes do início ou no passado", async () => {
    await expect(service.criar({ ...bazar, data_fim: new Date("2026-12-01") }, usuarioAdmin)).rejects.toThrow(
      RegraNegocioError,
    )
    await expect(
      service.criar({ ...bazar, data_inicio: new Date("2026-11-01"), data_fim: new Date("2026-11-30") }, usuarioAdmin),
    ).rejects.toThrow("no passado")
  })

  it("não publica bazar sem itens nem sem local de retirada", async () => {
    const e = await service.criar({ ...bazar, local_retirada: null }, usuarioAdmin)
    await expect(service.publicar(e.id)).rejects.toThrow("Cadastre pelo menos 1 produto")
    repo.resumoPadrao = resumo({ itens_disponiveis: 3 })
    await expect(service.publicar(e.id)).rejects.toThrow("local de retirada")
  })

  it("publica quando o checklist obrigatório está completo (capa é opcional)", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    repo.resumoPadrao = resumo({ itens_disponiveis: 3 })
    const revisao = await service.revisao(e.id)
    expect(revisao.pode_publicar).toBe(true)
    expect(revisao.checklist.find((c) => !c.obrigatorio)?.ok).toBe(false)
    const publicado = await service.publicar(e.id)
    expect(publicado.status_evento).toBe("PUBLICADO")
    expect(publicado.situacao).toBe("ABERTO")
  })

  it("respeita as transições: não publica duas vezes nem encerra rascunho", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    await expect(service.encerrar(e.id)).rejects.toThrow("RASCUNHO para ENCERRADO")
    repo.resumoPadrao = resumo({ itens_disponiveis: 1 })
    await service.publicar(e.id)
    await expect(service.publicar(e.id)).rejects.toThrow("PUBLICADO para PUBLICADO")
  })

  it("cliente não enxerga rascunho", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    await expect(service.buscarPublico(e.id)).rejects.toThrow("não encontrado")
  })

  it("cancelar o evento cancela os pedidos pendentes", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    const r = await service.cancelar(e.id)
    expect(r.evento.status_evento).toBe("CANCELADO")
    expect(r.pedidos_cancelados).toBe(2)
    expect(cancelador.chamadas).toEqual([e.id])
  })

  it("evento encerrado não é editado nem excluído", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    repo.resumoPadrao = resumo({ itens_disponiveis: 1 })
    await service.publicar(e.id)
    await service.encerrar(e.id)
    await expect(service.atualizar(e.id, { nome_evento: "Outro" })).rejects.toThrow("não pode mais ser alterado")
    await expect(service.remover(e.id)).rejects.toThrow("RASCUNHO")
  })

  it("encerrarVencidos encerra só os publicados com prazo acabado", async () => {
    const e = await service.criar(bazar, usuarioAdmin)
    repo.resumoPadrao = resumo({ itens_disponiveis: 1 })
    await service.publicar(e.id)
    const depois = new EventoService(repo, imagensSempreExistem, cancelador, relogioEm("2027-01-05"))
    expect(await depois.encerrarVencidos()).toBe(1)
    expect((await repo.buscarPorId(e.id))!.status_evento).toBe("ENCERRADO")
  })
})
