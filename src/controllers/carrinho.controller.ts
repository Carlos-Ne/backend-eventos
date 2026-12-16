// CONTROLLER: Carrinho (identificado pelo token, nunca pelo id).
import { Request, Response } from "express"
import { CarrinhoService } from "../services/carrinho.service"
import { lerId, lerToken } from "../utils/validacao"
import {
  validarAdicionarItemCarrinho,
  validarAtualizarItemCarrinho,
  validarSelecaoCarrinho,
} from "../validators/carrinho.validator"

export class CarrinhoController {
  constructor(private readonly service: CarrinhoService) {}

  criar = async (_req: Request, res: Response) => {
    res.status(201).json(await this.service.criar())
  }

  buscar = async (req: Request, res: Response) => {
    res.json(await this.service.buscar(lerToken(req.params.token)))
  }

  adicionarItem = async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await this.service.adicionarItem(lerToken(req.params.token), validarAdicionarItemCarrinho(req.body)))
  }

  atualizarItem = async (req: Request, res: Response) => {
    res.json(
      await this.service.atualizarItem(
        lerToken(req.params.token),
        lerId(req.params.itemCarrinhoId, "itemCarrinhoId"),
        validarAtualizarItemCarrinho(req.body),
      ),
    )
  }

  marcarTodos = async (req: Request, res: Response) => {
    res.json(await this.service.marcarTodos(lerToken(req.params.token), validarSelecaoCarrinho(req.body)))
  }

  removerItem = async (req: Request, res: Response) => {
    res.json(
      await this.service.removerItem(lerToken(req.params.token), lerId(req.params.itemCarrinhoId, "itemCarrinhoId")),
    )
  }

  removerSelecionados = async (req: Request, res: Response) => {
    res.json(await this.service.removerSelecionados(lerToken(req.params.token)))
  }
}
