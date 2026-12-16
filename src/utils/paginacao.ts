// =================================================================
// PAGINAÇÃO — mesmo formato do backend-csds (core)
// -----------------------------------------------------------------
// Entrada: ?page=2&limit=20   (limite máximo 100)
// Saída:   { data: [...], meta: { page, limit, total, totalPages } }
// =================================================================
import { lerInteiro } from "./validacao"

export interface Paginacao {
  page: number
  limit: number
  skip: number
  take: number
}

export interface Pagina<T> {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export function lerPaginacao(query: Record<string, unknown>, limitePadrao = 20): Paginacao {
  const page = (lerInteiro(query.page, "page", { min: 1 }) as number | undefined) ?? 1
  const pedido = (lerInteiro(query.limit, "limit", { min: 1 }) as number | undefined) ?? limitePadrao
  const limit = Math.min(pedido, 100)
  return { page, limit, skip: (page - 1) * limit, take: limit }
}

export function montarPagina<T>(data: T[], total: number, p: Paginacao): Pagina<T> {
  return { data, meta: { page: p.page, limit: p.limit, total, totalPages: Math.ceil(total / p.limit) } }
}
