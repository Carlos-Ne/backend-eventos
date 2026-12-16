// CONTROLLER: Imagem (upload multipart, campo "arquivo").
import { Request, Response } from "express"
import { ImagemService } from "../services/imagem.service"
import { lerId } from "../utils/validacao"

export class ImagemController {
  constructor(private readonly service: ImagemService) {}

  enviar = async (req: Request, res: Response) => {
    const arquivo = req.file
    const imagem = await this.service.registrarUpload(
      arquivo && {
        caminho_disco: arquivo.path,
        nome_arquivo: arquivo.filename,
        nome_original: arquivo.originalname,
        mime_type: arquivo.mimetype,
        tamanho_bytes: arquivo.size,
      },
    )
    res.status(201).json(imagem)
  }

  buscar = async (req: Request, res: Response) => {
    res.json(await this.service.buscar(lerId(req.params.id)))
  }

  remover = async (req: Request, res: Response) => {
    await this.service.remover(lerId(req.params.id))
    res.status(204).send()
  }
}
