// =================================================================
// DTOs de Evento
// -----------------------------------------------------------------
// DTO (Data Transfer Object) = formato do dado que ENTRA na API, já
// validado. É diferente do model: quem cria um evento não manda id,
// status nem datas de criação, porque o sistema preenche.
// =================================================================
import { StatusEvento, TipoEvento } from "../models/evento.model"

// POST /admin/eventos — etapas 1 (Tipo) e 2 (Dados) do Figma.
export interface CriarEventoDTO {
  tipo_evento: TipoEvento
  nome_evento: string
  descricao?: string | null
  data_inicio: Date
  data_fim: Date
  imagem_capa_id?: number | null
  local_retirada?: string | null
  instrucoes_retirada?: string | null
}

// PATCH /admin/eventos/:id — só o que mudou. O tipo não muda depois de
// criado e o status só muda pelas rotas /publicar, /encerrar e /cancelar.
export type AtualizarEventoDTO = Partial<Omit<CriarEventoDTO, "tipo_evento">>

// ?tipo_evento=BAZAR&status_evento=RASCUNHO
export interface FiltrosEventoDTO {
  tipo_evento?: TipoEvento
  status_evento?: StatusEvento
}
