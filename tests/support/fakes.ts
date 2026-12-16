// =================================================================
// REPOSITÓRIO FALSO (em memória) para testes unitários
// -----------------------------------------------------------------
// Graças à Inversão de Dependência, o service aceita QUALQUER objeto que
// siga a interface. Este guarda tudo num array: sem banco, sem Docker,
// e cada teste roda em milissegundos.
// =================================================================
import { Evento, ResumoEvento } from "../../src/models/evento.model"
import { DadosAtualizacaoEvento, IEventoRepository, NovoEvento } from "../../src/repositories/evento.repository"
import { CanceladorDePedidosDoEvento, VerificadorDeImagens } from "../../src/services/tipos"

export function resumo(parcial: Partial<ResumoEvento> = {}): ResumoEvento {
  return {
    itens_total: 0,
    itens_disponiveis: 0,
    apadrinhamentos_total: 0,
    apadrinhamentos_disponiveis: 0,
    apadrinhamentos_concluidos: 0,
    pedidos_pagos: 0,
    valor_arrecadado: 0,
    ...parcial,
  }
}

export class EventoRepositoryFalso implements IEventoRepository {
  eventos: Evento[] = []
  resumoPadrao: ResumoEvento = resumo()
  private proximoId = 1

  async criar(d: NovoEvento): Promise<Evento> {
    const agora = new Date()
    const evento: Evento = {
      id: this.proximoId++,
      tipo_evento: d.tipo_evento,
      nome_evento: d.nome_evento,
      descricao: d.descricao ?? null,
      data_inicio: d.data_inicio,
      data_fim: d.data_fim,
      status_evento: d.status_evento,
      imagem_capa_id: d.imagem_capa_id ?? null,
      imagem_capa: null,
      local_retirada: d.local_retirada ?? null,
      instrucoes_retirada: d.instrucoes_retirada ?? null,
      criado_por_usuario_id: d.criado_por_usuario_id,
      publicado_em: null,
      criado_em: agora,
      atualizado_em: agora,
    }
    this.eventos.push(evento)
    return evento
  }

  async listar(f: { tipo_evento?: string; status_evento?: string }) {
    return this.eventos.filter(
      (e) =>
        (!f.tipo_evento || e.tipo_evento === f.tipo_evento) &&
        (!f.status_evento || e.status_evento === f.status_evento),
    )
  }

  async buscarPorId(id: number) {
    return this.eventos.find((e) => e.id === id) ?? null
  }

  async atualizar(id: number, dados: DadosAtualizacaoEvento) {
    const evento = (await this.buscarPorId(id))!
    for (const [k, v] of Object.entries(dados)) if (v !== undefined) Object.assign(evento, { [k]: v })
    return evento
  }

  async removerComConteudo(id: number) {
    this.eventos = this.eventos.filter((e) => e.id !== id)
  }

  async resumos(ids: number[]) {
    return new Map(ids.map((id) => [id, { ...this.resumoPadrao }]))
  }

  async listarIdsPublicadosVencidos(agora: Date) {
    return this.eventos.filter((e) => e.status_evento === "PUBLICADO" && e.data_fim < agora).map((e) => e.id)
  }
}

export const imagensSempreExistem: VerificadorDeImagens = { garantirQueExistem: async () => undefined }

export class CanceladorFalso implements CanceladorDePedidosDoEvento {
  chamadas: number[] = []
  async cancelarPendentesDoEvento(evento_id: number) {
    this.chamadas.push(evento_id)
    return 2
  }
}

export const relogioEm = (iso: string) => () => new Date(iso)
export const usuarioAdmin = { id: "u-1", perfil: "ADMIN" as const }
