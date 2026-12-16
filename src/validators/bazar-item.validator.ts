// VALIDATOR: Item do Bazar (formato dos dados).
import { AtualizarBazarItemDTO, CriarBazarItemDTO, FiltrosBazarItemDTO } from "../dtos/bazar-item.dto"
import { CATEGORIAS_ITEM, ORDENACOES_ITEM, QUALIDADES_ITEM, STATUS_ITEM } from "../models/bazar-item.model"
import { ValidacaoError } from "../utils/AppError"
import {
  exigirAlgumCampo,
  lerCorpo,
  lerEnum,
  lerInteiro,
  lerListaEnum,
  lerListaIds,
  lerOpcao,
  lerTexto,
  proibirCampos,
} from "../utils/validacao"

// Limites contra erro de digitação (ex.: 1500000 = R$ 15.000,00).
const PRECO_MAXIMO = 1_000_000 // R$ 10.000,00
const QUANTIDADE_MAXIMA = 10_000
const MAX_IMAGENS = 8

export function validarCriarBazarItem(body: unknown): CriarBazarItemDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["status"], "o status é definido pela quantidade.")
  proibirCampos(c, ["evento_id"], "o evento vem da URL.")

  return {
    nome: lerTexto(c.nome, "nome", { obrigatorio: true, min: 2, max: 120 })!,
    descricao: lerTexto(c.descricao, "descricao", { max: 1000, aceitaNulo: true }),
    preco: lerInteiro(c.preco, "preco", { obrigatorio: true, min: 1, max: PRECO_MAXIMO })!,
    categoria: lerEnum(c.categoria, "categoria", CATEGORIAS_ITEM, { obrigatorio: true })!,
    qualidade: lerEnum(c.qualidade, "qualidade", QUALIDADES_ITEM, { obrigatorio: true })!,
    quantidade_disponivel: lerInteiro(c.quantidade_disponivel ?? 1, "quantidade_disponivel", {
      obrigatorio: true,
      min: 0,
      max: QUANTIDADE_MAXIMA,
    })!,
    imagem_ids: lerListaIds(c.imagem_ids, "imagem_ids", { maxItens: MAX_IMAGENS }),
  }
}

export function validarAtualizarBazarItem(body: unknown): AtualizarBazarItemDTO {
  const c = lerCorpo(body)
  proibirCampos(c, ["evento_id"], "um item não muda de evento.")

  const status = lerEnum(c.status, "status", STATUS_ITEM)
  if (status === "ESGOTADO") {
    throw new ValidacaoError('ESGOTADO é automático: para isso, zere a "quantidade_disponivel".')
  }

  const dto: AtualizarBazarItemDTO = {
    nome: lerTexto(c.nome, "nome", { min: 2, max: 120 }) ?? undefined,
    descricao: lerTexto(c.descricao, "descricao", { max: 1000, aceitaNulo: true }),
    preco: lerInteiro(c.preco, "preco", { min: 1, max: PRECO_MAXIMO }) ?? undefined,
    categoria: lerEnum(c.categoria, "categoria", CATEGORIAS_ITEM),
    qualidade: lerEnum(c.qualidade, "qualidade", QUALIDADES_ITEM),
    quantidade_disponivel:
      lerInteiro(c.quantidade_disponivel, "quantidade_disponivel", { min: 0, max: QUANTIDADE_MAXIMA }) ?? undefined,
    status,
    imagem_ids: lerListaIds(c.imagem_ids, "imagem_ids", { maxItens: MAX_IMAGENS }),
  }
  exigirAlgumCampo(dto)
  return dto
}

// ?categoria=CALCADOS,ROUPA_INFANTIL&preco_min=500&preco_max=3000&busca=casaco&ordenar=menor_preco
export function validarFiltrosBazarItem(query: Record<string, unknown>): FiltrosBazarItemDTO {
  const filtros: FiltrosBazarItemDTO = {
    categorias: lerListaEnum(query.categoria, "categoria", CATEGORIAS_ITEM),
    qualidades: lerListaEnum(query.qualidade, "qualidade", QUALIDADES_ITEM),
    status: lerListaEnum(query.status, "status", STATUS_ITEM),
    busca: lerTexto(query.busca, "busca", { max: 60 }) ?? undefined,
    preco_min: lerInteiro(query.preco_min, "preco_min", { min: 0 }) ?? undefined,
    preco_max: lerInteiro(query.preco_max, "preco_max", { min: 0 }) ?? undefined,
    ordenar: lerOpcao(query.ordenar, "ordenar", ORDENACOES_ITEM),
  }
  if (filtros.preco_min !== undefined && filtros.preco_max !== undefined && filtros.preco_min > filtros.preco_max) {
    throw new ValidacaoError('"preco_min" não pode ser maior que "preco_max".')
  }
  return filtros
}
