// =================================================================
// MAPEADORES: linha do banco (Prisma) -> model do sistema
// -----------------------------------------------------------------
// Ficam juntos porque mais de um repositório usa o mesmo formato de
// imagem. Assim o resto do sistema nunca vê os tipos do Prisma.
// =================================================================
import { Prisma } from "@prisma/client"
import { ImagemResumo } from "../../models/imagem.model"

// O que buscamos junto com uma lista de imagens ordenadas (carrossel).
export const incluirImagensOrdenadas = {
  include: { imagem: { select: { url_imagem: true } } },
  orderBy: { ordem: "asc" },
} as const

type VinculoImagem = { imagem_id: number; ordem: number; imagem: { url_imagem: string } }

export function imagensParaModel(vinculos: VinculoImagem[]): ImagemResumo[] {
  return vinculos.map((v) => ({ id: v.imagem_id, url_imagem: v.imagem.url_imagem, ordem: v.ordem }))
}

// [10, 4, 7] -> [{ imagem_id: 10, ordem: 1 }, { imagem_id: 4, ordem: 2 }, ...]
export function imagensNaOrdem(ids: number[]) {
  return ids.map((imagem_id, i) => ({ imagem_id, ordem: i + 1 }))
}

// Busca por texto sem diferenciar maiúsculas de minúsculas.
export function contem(texto: string): Prisma.StringFilter {
  return { contains: texto, mode: "insensitive" }
}
