// =================================================================
// SERVICE: Imagem (fotos dos itens, capas e obras das crianças)
// -----------------------------------------------------------------
// Regras:
//  1. Só JPG, PNG ou WEBP, até 5 MB (o upload.middleware já limita).
//  2. O conteúdo do arquivo precisa bater com o tipo declarado: um
//     ".jpg" que na verdade é um programa é recusado (conferimos os
//     primeiros bytes, a "assinatura" do arquivo).
//  3. Imagem em uso (capa, item ou obra) não pode ser apagada.
// =================================================================
import { open, unlink } from "node:fs/promises"
import path from "node:path"
import { ArquivoRecebidoDTO } from "../dtos/imagem.dto"
import { Imagem, MIME_TYPES_IMAGEM, MimeTypeImagem } from "../models/imagem.model"
import { IImagemRepository } from "../repositories/imagem.repository"
import { ConflitoError, NaoEncontradoError, RegraNegocioError, ValidacaoError } from "../utils/AppError"
import { VerificadorDeImagens } from "./tipos"

// Primeiros bytes de cada formato.
function tipoPelaAssinatura(b: Buffer): MimeTypeImagem | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg"
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png"
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP")
    return "image/webp"
  return null
}

export class ImagemService implements VerificadorDeImagens {
  constructor(
    private readonly imagens: IImagemRepository,
    private readonly pastaUploads: string,
  ) {}

  async registrarUpload(arquivo: ArquivoRecebidoDTO | undefined): Promise<Imagem> {
    if (!arquivo) throw new ValidacaoError('Envie a imagem no campo "arquivo" (multipart/form-data).')

    const assinatura = await this.lerInicio(arquivo.caminho_disco)
    const tipoReal = tipoPelaAssinatura(assinatura)
    if (!tipoReal || tipoReal !== arquivo.mime_type || !MIME_TYPES_IMAGEM.includes(tipoReal)) {
      await unlink(arquivo.caminho_disco).catch(() => undefined)
      throw new ValidacaoError("O arquivo não é uma imagem JPG, PNG ou WEBP válida.")
    }

    return this.imagens.criar({
      url_imagem: `/uploads/${arquivo.nome_arquivo}`,
      nome_arquivo: arquivo.nome_original.slice(0, 255),
      mime_type: tipoReal,
      tamanho_bytes: arquivo.tamanho_bytes,
    })
  }

  async buscar(id: number): Promise<Imagem> {
    const imagem = await this.imagens.buscarPorId(id)
    if (!imagem) throw new NaoEncontradoError("Imagem", true)
    return imagem
  }

  async remover(id: number): Promise<void> {
    const imagem = await this.buscar(id)
    if (await this.imagens.estaEmUso(id)) {
      throw new ConflitoError("Esta imagem está em uso (capa, item ou pedido escolar). Remova o vínculo antes.")
    }
    await this.imagens.remover(id)
    // Imagens da carga inicial (uploads/seed) não são apagadas do disco.
    if (imagem.url_imagem.startsWith("/uploads/") && !imagem.url_imagem.startsWith("/uploads/seed/")) {
      await unlink(path.join(this.pastaUploads, path.basename(imagem.url_imagem))).catch(() => undefined)
    }
  }

  async garantirQueExistem(ids: number[]): Promise<void> {
    if (ids.length === 0) return
    const existentes = await this.imagens.filtrarIdsExistentes(ids)
    const faltando = ids.filter((id) => !existentes.includes(id))
    if (faltando.length > 0) {
      throw new RegraNegocioError(`Imagem(ns) não encontrada(s): ${faltando.join(", ")}.`)
    }
  }

  private async lerInicio(caminho: string): Promise<Buffer> {
    const arquivo = await open(caminho, "r")
    try {
      const buffer = Buffer.alloc(12)
      await arquivo.read(buffer, 0, 12, 0)
      return buffer
    } finally {
      await arquivo.close()
    }
  }
}
