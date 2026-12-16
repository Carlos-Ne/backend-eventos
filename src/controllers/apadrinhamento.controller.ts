// CONTROLLER: Pedido de Apadrinhamento.
import { Request, Response } from "express"
import { ApadrinhamentoService } from "../services/apadrinhamento.service"
import { lerPaginacao } from "../utils/paginacao"
import { lerId } from "../utils/validacao"
import {
  validarAtualizarApadrinhamento,
  validarCriarApadrinhamento,
  validarFiltrosApadrinhamentoAdmin,
  validarFiltrosApadrinhamentoPublico,
} from "../validators/apadrinhamento.validator"

type Query = Record<string, unknown>

export class ApadrinhamentoController {
  constructor(private readonly service: ApadrinhamentoService) {}

  // ---------------- Cliente ----------------
  listarPublicosDoEvento = async (req: Request, res: Response) => {
    const q = req.query as Query
    res.json(
      await this.service.listarPublicosDoEvento(
        lerId(req.params.eventoId, "eventoId"),
        validarFiltrosApadrinhamentoPublico(q),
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
        validarFiltrosApadrinhamentoAdmin(q),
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
      .json(await this.service.criar(lerId(req.params.eventoId, "eventoId"), validarCriarApadrinhamento(req.body)))
  }

  atualizar = async (req: Request, res: Response) => {
    res.json(await this.service.atualizar(lerId(req.params.id), validarAtualizarApadrinhamento(req.body)))
  }

  entregar = async (req: Request, res: Response) => {
    res.json(await this.service.entregar(lerId(req.params.id)))
  }

  cancelar = async (req: Request, res: Response) => {
    res.json(await this.service.cancelar(lerId(req.params.id)))
  }

  remover = async (req: Request, res: Response) => {
    await this.service.remover(lerId(req.params.id))
    res.status(204).send()
  }
}
