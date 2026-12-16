// =================================================================
// VALIDATOR: Evento
// -----------------------------------------------------------------
// Responsabilidade ÚNICA (o "S" do SOLID): conferir o FORMATO do que
// chegou e devolver um DTO tipado. Regras que dependem do banco ou do
// estado do evento ("só rascunho pode ser publicado") ficam no service.
// =================================================================
import { AtualizarEventoDTO, CriarEventoDTO, FiltrosEventoDTO } from "../dtos/evento.dto"
import { STATUS_EVENTO, TIPOS_EVENTO } from "../models/evento.model"
import { exigirAlgumCampo, lerCorpo, lerData, lerEnum, lerInteiro, lerTexto, proibirCampos } from "../utils/validacao"

export function validarCriarEvento(body: unknown): CriarEventoDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["status_evento", "id"], "todo evento nasce como RASCUNHO.")

  return {
    tipo_evento: lerEnum(c.tipo_evento, "tipo_evento", TIPOS_EVENTO, { obrigatorio: true })!,
    nome_evento: lerTexto(c.nome_evento, "nome_evento", { obrigatorio: true, min: 3, max: 120 })!,
    descricao: lerTexto(c.descricao, "descricao", { max: 2000, aceitaNulo: true }),
    data_inicio: lerData(c.data_inicio, "data_inicio", { obrigatorio: true })!,
    data_fim: lerData(c.data_fim, "data_fim", { obrigatorio: true, fimDoDia: true })!,
    imagem_capa_id: lerInteiro(c.imagem_capa_id, "imagem_capa_id", { min: 1, aceitaNulo: true }),
    local_retirada: lerTexto(c.local_retirada, "local_retirada", { min: 5, max: 200, aceitaNulo: true }),
    instrucoes_retirada: lerTexto(c.instrucoes_retirada, "instrucoes_retirada", { max: 500, aceitaNulo: true }),
  }
}

export function validarAtualizarEvento(body: unknown): AtualizarEventoDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["tipo_evento"], "o tipo não muda depois de criado.")
  proibirCampos(c, ["status_evento"], "use /publicar, /encerrar ou /cancelar.")

  const dto: AtualizarEventoDTO = {
    nome_evento: lerTexto(c.nome_evento, "nome_evento", { min: 3, max: 120 }) ?? undefined,
    descricao: lerTexto(c.descricao, "descricao", { max: 2000, aceitaNulo: true }),
    data_inicio: lerData(c.data_inicio, "data_inicio"),
    data_fim: lerData(c.data_fim, "data_fim", { fimDoDia: true }),
    imagem_capa_id: lerInteiro(c.imagem_capa_id, "imagem_capa_id", { min: 1, aceitaNulo: true }),
    local_retirada: lerTexto(c.local_retirada, "local_retirada", { min: 5, max: 200, aceitaNulo: true }),
    instrucoes_retirada: lerTexto(c.instrucoes_retirada, "instrucoes_retirada", { max: 500, aceitaNulo: true }),
  }
  exigirAlgumCampo(dto)
  return dto
}

// Filtros vêm de req.query (tudo texto).
export function validarFiltrosEvento(query: Record<string, unknown>): FiltrosEventoDTO {
  return {
    tipo_evento: lerEnum(query.tipo_evento, "tipo_evento", TIPOS_EVENTO),
    status_evento: lerEnum(query.status_evento, "status_evento", STATUS_EVENTO),
  }
}
