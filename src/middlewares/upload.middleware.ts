// =================================================================
// MIDDLEWARE DE UPLOAD (multer) — fotos guardadas no próprio servidor
// -----------------------------------------------------------------
// - Pasta: UPLOAD_PASTA (padrão "uploads/"), servida em /uploads.
// - Nome do arquivo: aleatório (uuid). Nunca usamos o nome enviado,
//   que poderia ter "../" ou caracteres estranhos.
// - Só JPG, PNG e WEBP; até UPLOAD_TAMANHO_MAXIMO_MB (padrão 5 MB).
// - O ImagemService ainda confere o conteúdo do arquivo.
// =================================================================
import { randomUUID } from "node:crypto"
import { mkdirSync } from "node:fs"
import multer from "multer"
import { EXTENSAO_POR_MIME, MIME_TYPES_IMAGEM, MimeTypeImagem } from "../models/imagem.model"
import { ValidacaoError } from "../utils/AppError"

export function criarUploadDeImagem(pasta: string, tamanhoMaximoBytes: number) {
  mkdirSync(pasta, { recursive: true })

  return multer({
    storage: multer.diskStorage({
      destination: pasta,
      filename: (_req, arquivo, cb) =>
        cb(null, `${randomUUID()}${EXTENSAO_POR_MIME[arquivo.mimetype as MimeTypeImagem]}`),
    }),
    limits: { fileSize: tamanhoMaximoBytes, files: 1 },
    fileFilter: (_req, arquivo, cb) => {
      if (MIME_TYPES_IMAGEM.includes(arquivo.mimetype as MimeTypeImagem)) cb(null, true)
      else cb(new ValidacaoError("Formato não aceito. Envie JPG, PNG ou WEBP."))
    },
  }).single("arquivo")
}
