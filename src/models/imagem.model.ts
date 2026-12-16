// =================================================================
// MODEL: Imagem (arquivo guardado na pasta uploads/ do servidor)
// =================================================================
export interface Imagem {
  id: number
  url_imagem: string // caminho público, ex.: /uploads/abc.jpg
  nome_arquivo: string
  mime_type: string
  tamanho_bytes: number
  criado_em: Date
}

// Versão curta usada dentro de itens, eventos e apadrinhamentos.
export interface ImagemResumo {
  id: number
  url_imagem: string
  ordem: number
}

// Só fotos comuns. SVG fica de fora porque pode carregar script.
export const MIME_TYPES_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const
export type MimeTypeImagem = (typeof MIME_TYPES_IMAGEM)[number]

export const EXTENSAO_POR_MIME: Record<MimeTypeImagem, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
}
