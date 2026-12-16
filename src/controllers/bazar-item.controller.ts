// CONTROLLER: Item do Bazar (só traduz HTTP <-> service).
import { Request, Response } from "express"
import { BazarItemService } from "../services/bazar-item.service"
import { lerPaginacao } from "../utils/paginacao"
import { lerId } from "../utils/validacao"
import {
  validarAtualizarBazarItem,
  validarCriarBazarItem,
  validarFiltrosBazarItem,
} from "../validators/bazar-item.validator"

type Query = Record<string, unknown>

export class BazarItemController {
  constructor(private readonly service: BazarItemService) {}

  // ---------------- Cliente ----------------
  listarPublicosDoEvento = async (req: Request, res: Response) => {
    const q = req.query as Query
    res.json(
      await this.service.listarPublicosDoEvento(
        lerId(req.params.eventoId, "eventoId"),
        validarFiltrosBazarItem(q),
        lerPaginacao(q, 12),
      ),
    )
  }

  buscarPublico = async (req: Request, res: Response) => {
    res.json(await this.service.buscarPublico(lerId(req.params.id)))
  }

  // ---------------- Admin ----------------
  listarDoEvento = async (req: Request, res: Response) => {
    const q = req.query as Query
    res.json(
      await this.service.listarDoEvento(
        lerId(req.params.eventoId, "eventoId"),
        validarFiltrosBazarItem(q),
        lerPaginacao(q),
      ),
    )
  }

  buscar = async (req: Request, res: Response) => {
    res.json(await this.service.buscar(lerId(req.params.id)))
  }

  criar = async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await this.service.criar(lerId(req.params.eventoId, "eventoId"), validarCriarBazarItem(req.body)))
  }

  atualizar = async (req: Request, res: Response) => {
    res.json(await this.service.atualizar(lerId(req.params.id), validarAtualizarBazarItem(req.body)))
  }

  remover = async (req: Request, res: Response) => {
    await this.service.remover(lerId(req.params.id))
    res.status(204).send()
  }
}
