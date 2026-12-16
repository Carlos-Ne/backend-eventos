// =================================================================
// MODEL: Evento
// -----------------------------------------------------------------
// Um MODEL descreve o dado DENTRO do sistema, com os tipos certos.
// Não acessa banco nem conhece HTTP.
//
// STATUS (gravado no banco) x SITUAÇÃO (calculada para exibir)
// ------------------------------------------------------------
// O status é o que o admin decide:
//
//   RASCUNHO ──publicar──> PUBLICADO ──encerrar──> ENCERRADO
//       │                      │
//       └───────cancelar───────┴──────────────────> CANCELADO
//
// A situação junta o status com as datas, para não precisar de um
// "robô" mudando status a cada minuto:
//
//   PUBLICADO + antes da data_inicio   -> AGENDADO (aparece, ainda não vende)
//   PUBLICADO + dentro do período      -> ABERTO   (vende / aceita apadrinhamento)
//   PUBLICADO + depois da data_fim     -> ENCERRADO (o agendador grava ENCERRADO)
// =================================================================
import { ImagemResumo } from "./imagem.model"

export const TIPOS_EVENTO = ["BAZAR", "APADRINHAMENTO"] as const
export type TipoEvento = (typeof TIPOS_EVENTO)[number]

export const STATUS_EVENTO = ["RASCUNHO", "PUBLICADO", "ENCERRADO", "CANCELADO"] as const
export type StatusEvento = (typeof STATUS_EVENTO)[number]

export const SITUACOES_EVENTO = ["RASCUNHO", "AGENDADO", "ABERTO", "ENCERRADO", "CANCELADO"] as const
export type SituacaoEvento = (typeof SITUACOES_EVENTO)[number]

// Tabela de transições: para onde cada status pode ir.
// Status novo no futuro? Só mexer aqui (SOLID: aberto para extensão).
export const TRANSICOES_EVENTO: Record<StatusEvento, readonly StatusEvento[]> = {
  RASCUNHO: ["PUBLICADO", "CANCELADO"],
  PUBLICADO: ["ENCERRADO", "CANCELADO"],
  ENCERRADO: [],
  CANCELADO: [],
}

export function podeMudarStatusEvento(de: StatusEvento, para: StatusEvento): boolean {
  return TRANSICOES_EVENTO[de].includes(para)
}

// Dados (nome, datas, itens...) só mudam nestes status.
export const STATUS_EVENTO_EDITAVEL: readonly StatusEvento[] = ["RASCUNHO", "PUBLICADO"]

// Números mostrados nos cards ("124 itens à venda", "18 de 30 apadrinhados").
export interface ResumoEvento {
  itens_total: number
  itens_disponiveis: number
  apadrinhamentos_total: number
  apadrinhamentos_disponiveis: number
  apadrinhamentos_concluidos: number // APADRINHADO + ENTREGUE
  pedidos_pagos: number
  valor_arrecadado: number // centavos
}

export interface Evento {
  id: number
  tipo_evento: TipoEvento
  nome_evento: string
  descricao: string | null
  data_inicio: Date
  data_fim: Date
  status_evento: StatusEvento
  imagem_capa_id: number | null
  imagem_capa: ImagemResumo | null
  local_retirada: string | null
  instrucoes_retirada: string | null
  criado_por_usuario_id: string | null
  publicado_em: Date | null
  criado_em: Date
  atualizado_em: Date
}

export interface EventoComResumo extends Evento {
  situacao: SituacaoEvento
  resumo: ResumoEvento
}

export function calcularSituacao(
  evento: Pick<Evento, "status_evento" | "data_inicio" | "data_fim">,
  agora: Date,
): SituacaoEvento {
  if (evento.status_evento !== "PUBLICADO") return evento.status_evento
  if (agora < evento.data_inicio) return "AGENDADO"
  if (agora > evento.data_fim) return "ENCERRADO"
  return "ABERTO"
}

// Só evento ABERTO vende e aceita apadrinhamento.
export function eventoAceitaPedidos(
  evento: Pick<Evento, "status_evento" | "data_inicio" | "data_fim">,
  agora: Date,
): boolean {
  return calcularSituacao(evento, agora) === "ABERTO"
}
